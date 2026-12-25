import { describe, expect, it, vi } from "vitest";
import { intakeRequestSchema, leadCaptureRequestSchema } from "@/lib/schema";
import {
  reconcileLlmBudgetIfConfirmed,
  reserveLlmBudget,
  type BudgetStore,
} from "@/lib/server/budget";
import { clampDailyBudgetUsd } from "@/lib/server/env";
import {
  GEMINI_INTAKE_RESPONSE_SCHEMA,
  buildIntakeSystemPrompt,
  enforceInferredModelFlags,
  extractConfirmedUsage,
  parseAndValidateIntakeJson,
  runGeminiIntake,
} from "@/lib/server/gemini-intake";

const VALID_EXTRACTION = {
  lines: [
    {
      label: "Support chat bot",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40000,
      avgInputTokens: 2500,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
      inferredFields: ["avgInputTokens", "avgOutputTokens", "qualityRequirement"],
    },
  ],
  notes: ["Estimated token counts from 'long system prompt'."],
};

describe("LLM intake output validation", () => {
  it("accepts valid structured JSON with catalog models and inferredFields", () => {
    const res = parseAndValidateIntakeJson(JSON.stringify(VALID_EXTRACTION));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.lines).toHaveLength(1);
      const firstLine = res.data.lines[0]!;
      expect(firstLine.modelId).toBe("gpt-6.3-astra");
      expect(firstLine.inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects malformed JSON and markdown-fenced output without heuristic repair", () => {
    expect(parseAndValidateIntakeJson("not json at all").ok).toBe(false);
    expect(
      parseAndValidateIntakeJson(
        "```json\n" + JSON.stringify(VALID_EXTRACTION) + "\n```",
      ).ok,
    ).toBe(false);
  });

  it("rejects unknown modelId, mismatched provider, extra keys, and out-of-range shares", () => {
    // Unknown model
    const unknownModel = structuredClone(VALID_EXTRACTION);
    unknownModel.lines[0]!.modelId = "gpt-99-fake";
    expect(parseAndValidateIntakeJson(JSON.stringify(unknownModel)).ok).toBe(false);

    // Mismatched provider
    const mismatched = structuredClone(VALID_EXTRACTION);
    mismatched.lines[0]!.provider = "anthropic";
    expect(parseAndValidateIntakeJson(JSON.stringify(mismatched)).ok).toBe(false);

    // Out-of-range repeatedPrefixShare (> 1)
    const badShare = structuredClone(VALID_EXTRACTION);
    badShare.lines[0]!.repeatedPrefixShare = 1.5;
    expect(parseAndValidateIntakeJson(JSON.stringify(badShare)).ok).toBe(false);

    // Extra unexpected field rejected by .strict()
    const extraKey = {
      ...VALID_EXTRACTION,
      lines: [{ ...VALID_EXTRACTION.lines[0]!, estimatedSavingsUsd: 999 }],
    };
    expect(parseAndValidateIntakeJson(JSON.stringify(extraKey)).ok).toBe(false);
  });

  it("enforces the 2,000-character intake input cap", () => {
    expect(intakeRequestSchema.safeParse({ description: "" }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: "a".repeat(2000) }).success,
    ).toBe(true);
    expect(
      intakeRequestSchema.safeParse({ description: "a".repeat(2001) }).success,
    ).toBe(false);
  });

  it("instructs the model to infer unstated provider/model and apply all 5 request-volume timeframe rules", () => {
    const systemPrompt = buildIntakeSystemPrompt();
    expect(systemPrompt).toContain(
      "Whenever the user does NOT explicitly name a provider, include `provider` in `inferredFields`",
    );
    expect(systemPrompt).toContain(
      "Whenever the user does NOT explicitly name an exact catalog model",
    );
    expect(systemPrompt).toContain(
      "Timeframes are strictly per workload line — 'a month' on one line MUST NOT apply to another line",
    );
    expect(systemPrompt).toContain(
      "Put EVERY volume/timeframe note in that specific line's `volumeNote` field",
    );
    expect(systemPrompt).toContain("NEVER infer `must_stay_frontier`");
    expect(systemPrompt).toContain("day or night * 30; week * 52/12");
    expect(systemPrompt).toContain("40k chats every night = 1,200,000 per month");
    expect(systemPrompt).toContain("Is this per day/night or per month?");
    expect(systemPrompt).toContain("assume 200k per night = 6,000,000 per month");
    expect(systemPrompt).toContain("change it to 200,000");

    // Per-line volumeNote defaults to "" when omitted
    const explicitMonthly = parseAndValidateIntakeJson(
      JSON.stringify({
        lines: [
          {
            label: "Support chats",
            provider: "openai",
            modelId: "gpt-6.3-astra",
            requestsPerMonth: 40000,
            avgInputTokens: 1500,
            avgOutputTokens: 300,
            taskType: "chat",
            qualityRequirement: "good_enough_is_fine",
            repeatedPrefixShare: 0.4,
            batchableShare: 0,
            inferredFields: ["avgInputTokens", "avgOutputTokens"],
          },
        ],
        notes: [],
      }),
    );
    expect(explicitMonthly.ok).toBe(true);
    if (explicitMonthly.ok) {
      expect(explicitMonthly.data.lines[0]!.volumeNote).toBe("");
      expect(explicitMonthly.data.lines[0]!.inferredFields).not.toContain(
        "requestsPerMonth",
      );
    }
  });

  it("validates lead capture intents (report_email, price_drop_alert, meterline_call)", () => {
    const baseWorkload = {
      lines: [
        {
          id: "w-1",
          label: "Support chat",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 200,
          taskType: "chat" as const,
          qualityRequirement: "good_enough_is_fine" as const,
          repeatedPrefixShare: 0.4,
          batchableShare: 0,
        },
      ],
    };

    const defaultRes = leadCaptureRequestSchema.safeParse({
      email: "user@example.com",
      workload: baseWorkload,
    });
    expect(defaultRes.success).toBe(true);
    if (defaultRes.success) expect(defaultRes.data.intent).toBe("report_email");

    expect(
      leadCaptureRequestSchema.safeParse({
        email: "user@example.com",
        intent: "price_drop_alert",
        workload: baseWorkload,
      }).success,
    ).toBe(true);

    expect(
      leadCaptureRequestSchema.safeParse({
        email: "user@example.com",
        intent: "meterline_call",
        workload: baseWorkload,
      }).success,
    ).toBe(true);

    expect(
      leadCaptureRequestSchema.safeParse({
        email: "user@example.com",
        intent: "unknown_intent",
        workload: baseWorkload,
      }).success,
    ).toBe(false);
  });
});

describe("Gemini intake timeout & budget safety", () => {
  it("clamps LLM_DAILY_BUDGET_USD to [0, 5] and fails closed on invalid values", () => {
    expect(clampDailyBudgetUsd(undefined)).toBe(5);
    expect(clampDailyBudgetUsd("")).toBe(5);
    expect(clampDailyBudgetUsd("2.5")).toBe(2.5);
    expect(clampDailyBudgetUsd("50")).toBe(5);
    expect(clampDailyBudgetUsd("-1")).toBe(0);
    expect(clampDailyBudgetUsd("abc")).toBe(0);
  });

  it("returns timeout fallback with usage=null when Gemini times out", async () => {
    const timeoutError = new Error("The operation timed out.");
    timeoutError.name = "TimeoutError";
    const mockFetch = vi.fn().mockRejectedValue(timeoutError);

    const res = await runGeminiIntake({
      description: "40k chats per month on GPT-4-class models",
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      timeoutMs: 100,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("timeout");
      expect(res.usage).toBeNull();
    }
  });

  it("never reconciles or refunds reservation when usageMetadata is missing", async () => {
    const reconcileSpy = vi.fn().mockResolvedValue(undefined);
    const store: BudgetStore = {
      reserve: vi.fn().mockResolvedValue(true),
      reconcile: reconcileSpy,
    };

    // Missing usageMetadata returns null
    expect(extractConfirmedUsage({ candidates: [] })).toBeNull();
    expect(
      extractConfirmedUsage({ usageMetadata: { promptTokenCount: 100 } }),
    ).toBeNull();

    // Reconcile is a no-op when usage is null -> full reservation stays held
    const reconciled = await reconcileLlmBudgetIfConfirmed({
      day: "2026-12-25",
      reservedUsd: 0.01,
      modelId: "gemini-3.5-flash-lite",
      usage: null,
      store,
    });

    expect(reconciled).toBe(false);
    expect(reconcileSpy).not.toHaveBeenCalled();
  });

  it("blocks reservation when daily cap is reached or store is unavailable", async () => {
    const capStore: BudgetStore = {
      reserve: vi.fn().mockResolvedValue(false),
      reconcile: vi.fn(),
    };
    const capResult = await reserveLlmBudget({
      modelId: "gemini-3.5-flash-lite",
      dailyCapUsd: 5,
      store: capStore,
    });
    expect(capResult).toEqual({ reserved: false, reason: "cap_reached" });

    const downStore: BudgetStore = {
      reserve: vi.fn().mockResolvedValue(null),
      reconcile: vi.fn(),
    };
    const downResult = await reserveLlmBudget({
      modelId: "gemini-3.5-flash-lite",
      dailyCapUsd: 5,
      store: downStore,
    });
    expect(downResult).toEqual({ reserved: false, reason: "unavailable" });
  });

  it("keeps Gemini responseSchema free of state-exploding length caps and large enums (regression)", () => {
    const linesSchema = GEMINI_INTAKE_RESPONSE_SCHEMA.properties.lines;
    const itemProps = linesSchema.items.properties;

    expect("minItems" in linesSchema).toBe(false);
    expect("maxItems" in linesSchema).toBe(false);
    expect("enum" in itemProps.provider).toBe(false);
    expect("enum" in itemProps.modelId).toBe(false);
    expect("enum" in itemProps.inferredFields.items).toBe(false);
  });

  it("logs upstream HTTP status, error message, and Zod issues without leaking API key or user text", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const secretKey = "AIza-SECRET-DO-NOT-LOG";
    const userText = "ConfidentialAcmeCompany workload description";

    try {
      // 1. Upstream 400 error logging
      const badRes = new Response(
        JSON.stringify({
          error: {
            code: 400,
            status: "INVALID_ARGUMENT",
            message: "Schema has too many states for serving",
          },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
      await runGeminiIntake({
        description: userText,
        apiKey: secretKey,
        model: "gemini-3.5-flash-lite",
        fetchImpl: vi.fn().mockResolvedValue(badRes) as unknown as typeof fetch,
      });

      // 2. HTTP 200 with Zod validation failure logging
      const invalidPayload = {
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ lines: [], notes: [] }) }],
            },
          },
        ],
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20 },
      };
      const okBadZodRes = new Response(JSON.stringify(invalidPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
      await runGeminiIntake({
        description: userText,
        apiKey: secretKey,
        model: "gemini-3.5-flash-lite",
        fetchImpl: vi
          .fn()
          .mockResolvedValue(okBadZodRes) as unknown as typeof fetch,
      });

      const logged = JSON.stringify(errSpy.mock.calls);
      expect(logged).toContain("400");
      expect(logged).toContain("INVALID_ARGUMENT");
      expect(logged).toContain("Schema has too many states for serving");
      expect(logged).toContain("zod_validation_failed");
      expect(logged).not.toContain(secretKey);
      expect(logged).not.toContain(userText);
    } finally {
      errSpy.mockRestore();
    }
  });

  it("deterministically marks modelId as inferred when exact model name/version is missing, without cross-line clearing", () => {
    // 1. Single line: "Claude Sonnet" (missing "5.6") -> MUST mark modelId inferred even if Gemini omitted it
    const partialModel = enforceInferredModelFlags(
      {
        lines: [
          {
            label: "Nightly chats",
            provider: "anthropic",
            modelId: "claude-sonnet-5-6",
            requestsPerMonth: 1200000,
            avgInputTokens: 1000,
            avgOutputTokens: 200,
            taskType: "chat",
            qualityRequirement: "good_enough_is_fine",
            repeatedPrefixShare: 0,
            batchableShare: 1,
            inferredFields: ["requestsPerMonth"],
            volumeNote: "",
          },
        ],
        notes: [],
      },
      "We run 40k chats every night on Claude Sonnet",
    );
    expect(partialModel.lines[0]!.inferredFields).toContain("modelId");

    // 2. Single line: exact "Claude Sonnet 5.6" -> NOT forced inferred
    const exactModel = enforceInferredModelFlags(
      {
        lines: [
          {
            label: "Nightly chats",
            provider: "anthropic",
            modelId: "claude-sonnet-5-6",
            requestsPerMonth: 1200000,
            avgInputTokens: 1000,
            avgOutputTokens: 200,
            taskType: "chat",
            qualityRequirement: "good_enough_is_fine",
            repeatedPrefixShare: 0,
            batchableShare: 1,
            inferredFields: ["requestsPerMonth"],
            volumeNote: "",
          },
        ],
        notes: [],
      },
      "We run 40k chats every night on Claude Sonnet 5.6",
    );
    expect(exactModel.lines[0]!.inferredFields).not.toContain("modelId");

    // 3. Multi-line same modelId: line 1 says exact "Claude Sonnet 5.6", line 2 says only "Claude Sonnet"
    //    Line 1's exact name MUST NOT clear line 2's inferred badge.
    const multiLine = enforceInferredModelFlags(
      {
        lines: [
          {
            label: "Support chat",
            provider: "anthropic",
            modelId: "claude-sonnet-5-6",
            requestsPerMonth: 40000,
            avgInputTokens: 1500,
            avgOutputTokens: 300,
            taskType: "chat",
            qualityRequirement: "good_enough_is_fine",
            repeatedPrefixShare: 0.4,
            batchableShare: 0,
            inferredFields: [],
            volumeNote: "",
          },
          {
            label: "Nightly ticket tagging",
            provider: "anthropic",
            modelId: "claude-sonnet-5-6",
            requestsPerMonth: 6000000,
            avgInputTokens: 600,
            avgOutputTokens: 80,
            taskType: "classification_extraction",
            qualityRequirement: "cheapest_that_works",
            repeatedPrefixShare: 0,
            batchableShare: 1,
            inferredFields: [],
            volumeNote: "",
          },
        ],
        notes: [],
      },
      "Support chat runs 40k a month on Claude Sonnet 5.6 and a nightly ticket tagging job handles 200k tickets on Claude Sonnet.",
    );
    expect(multiLine.lines[0]!.inferredFields).not.toContain("modelId");
    expect(multiLine.lines[1]!.inferredFields).toContain("modelId");
  });

  it("handles the live multi-line test: per-line volumeNote, exact monthly not inferred, 200k nightly note, and defaults quality to good_enough_is_fine", () => {
    const rawFromGemini = {
      lines: [
        {
          label: "Support bot",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40000,
          avgInputTokens: 2500,
          avgOutputTokens: 400,
          taskType: "chat" as const,
          qualityRequirement: "must_stay_frontier" as const,
          repeatedPrefixShare: 0.6,
          batchableShare: 0,
          // Simulate Gemini wrongly inferring requestsPerMonth & copying line 2 note
          inferredFields: ["provider" as const, "modelId" as const, "requestsPerMonth" as const],
          volumeNote: "Nightly ticket note should be cleared on line 1",
        },
        {
          label: "Nightly ticket tagging",
          provider: "anthropic",
          modelId: "claude-opus-5-6",
          requestsPerMonth: 200000,
          avgInputTokens: 500,
          avgOutputTokens: 50,
          taskType: "classification_extraction" as const,
          qualityRequirement: "must_stay_frontier" as const,
          repeatedPrefixShare: 0,
          batchableShare: 1,
          inferredFields: ["provider" as const, "modelId" as const],
          volumeNote: "",
        },
      ],
      notes: [],
    };

    const result = enforceInferredModelFlags(
      rawFromGemini,
      "We run a support bot on GPT-4-class models, 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets on Claude Opus.",
    );

    const [line1, line2] = result.lines;
    // Fix 1 & 2: line 1 explicit exact monthly -> NOT inferred and NO volumeNote
    expect(line1!.requestsPerMonth).toBe(40000);
    expect(line1!.inferredFields).not.toContain("requestsPerMonth");
    expect(line1!.volumeNote).toBe("");

    // Fix 3: line 2 ambiguous nightly job -> 6,000,000, inferred, note says change to 200,000
    expect(line2!.requestsPerMonth).toBe(6000000);
    expect(line2!.inferredFields).toContain("requestsPerMonth");
    expect(line2!.volumeNote).toContain("6,000,000");
    expect(line2!.volumeNote).toContain("200,000");
    expect(line2!.volumeNote).toMatch(/monthly total/i);

    // Fix 4: neither line stated qualityRequirement -> BOTH default to good_enough_is_fine & inferred
    expect(line1!.qualityRequirement).toBe("good_enough_is_fine");
    expect(line1!.inferredFields).toContain("qualityRequirement");
    expect(line2!.qualityRequirement).toBe("good_enough_is_fine");
    expect(line2!.inferredFields).toContain("qualityRequirement");

    // Both modelIds were vague ("GPT-4-class", "Claude Opus") -> both inferred
    expect(line1!.inferredFields).toContain("modelId");
    expect(line2!.inferredFields).toContain("modelId");
  });

  it("keeps explicit must_stay_frontier when the user actually asks for it", () => {
    const result = enforceInferredModelFlags(
      {
        lines: [
          {
            label: "Critical review",
            provider: "anthropic",
            modelId: "claude-opus-5-6",
            requestsPerMonth: 10000,
            avgInputTokens: 2000,
            avgOutputTokens: 500,
            taskType: "code_generation",
            qualityRequirement: "must_stay_frontier",
            repeatedPrefixShare: 0,
            batchableShare: 0,
            inferredFields: [],
            volumeNote: "",
          },
        ],
        notes: [],
      },
      "Critical review runs 10k requests a month on Claude Opus 5.6 and must stay frontier quality.",
    );

    expect(result.lines[0]!.qualityRequirement).toBe("must_stay_frontier");
    expect(result.lines[0]!.inferredFields).not.toContain("qualityRequirement");
  });
});
