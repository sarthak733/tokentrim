import { describe, expect, it } from "vitest";
import { buildFieldErrorMap } from "@/components/workload-form";
import {
  PROVIDER_OPTIONS,
  createBlankLineDraft,
  createExampleDraftLines,
  describeOptionTradeOff,
  draftsToWorkloadInput,
  getLineTodoNotices,
} from "@/lib/defaults";
import { analyzeWorkload } from "@/lib/engine";
import { workloadSchema } from "@/lib/schema";
import {
  clearWorkloadDraft,
  loadWorkloadDraft,
  saveWorkloadDraft,
} from "@/lib/storage";

describe("UI helpers and persistence", () => {
  it("exposes all six providers", () => {
    expect(PROVIDER_OPTIONS.map((p) => p.id)).toEqual([
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "hosted_open_weight",
    ]);
  });

  it("validates the example starter workload and analyzes it cleanly", () => {
    const parsed = workloadSchema.safeParse(
      draftsToWorkloadInput(createExampleDraftLines()),
    );
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const result = analyzeWorkload(parsed.data);
    expect(result.lines).toHaveLength(2);
    expect(result.annualSavingsUsd).toBeCloseTo(
      result.totalLeverSavingsUsd * 12,
      6,
    );
    expect(result.optimisedMonthlyUsd).toBeLessThanOrEqual(
      result.currentMonthlyUsd,
    );
  });

  it("rejects a blank custom line so no verdict is shown before valid input", () => {
    const parsed = workloadSchema.safeParse(
      draftsToWorkloadInput([createBlankLineDraft("blank-1")]),
    );
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const errors = buildFieldErrorMap(parsed.error.issues);
    expect(errors["0.label"]).toBeDefined();
    expect(errors["0.requestsPerMonth"]).toBeDefined();
    expect(errors["0.avgInputTokens"]).toBeDefined();
    expect(errors["0.avgOutputTokens"]).toBeDefined();
  });

  it("persists and recovers safely from corrupt or throwing localStorage", () => {
    const map = new Map<string, string>();
    const memoryStorage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
      removeItem: (key: string) => {
        map.delete(key);
      },
    };

    const sample = {
      lines: createExampleDraftLines(),
      isExample: false,
    };
    expect(saveWorkloadDraft(sample, memoryStorage)).toBe(true);
    expect(loadWorkloadDraft(memoryStorage)).toEqual(sample);
    expect(clearWorkloadDraft(memoryStorage)).toBe(true);
    expect(loadWorkloadDraft(memoryStorage)).toBeNull();

    // Corrupted JSON
    map.set("tokentrim:workload:v1", "{bad-json");
    expect(loadWorkloadDraft(memoryStorage)).toBeNull();

    // Throwing storage (private browsing / quota exceeded)
    const throwingStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadWorkloadDraft(throwingStorage)).toBeNull();
    expect(saveWorkloadDraft(sample, throwingStorage)).toBe(false);
    expect(clearWorkloadDraft(throwingStorage)).toBe(false);
  });

  it("surfaces TODO lever notices directly for affected lines", () => {
    const qwenNotices = getLineTodoNotices(
      {
        id: "l-qwen",
        label: "Qwen",
        provider: "hosted_open_weight",
        modelId: "Qwen/Qwen3.5-9B",
        requestsPerMonth: 1000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.5,
        batchableShare: 0.5,
      },
      "Qwen/Qwen3.5-9B",
    );
    expect(qwenNotices.join(" ")).toContain(
      "Prompt caching on Qwen3.5 9B: saving not verified, counted as $0.",
    );
    expect(qwenNotices.join(" ")).toContain(
      "Batch pricing on Qwen3.5 9B: saving not verified, counted as $0.",
    );

    const mistralNotices = getLineTodoNotices(
      {
        id: "l-mistral",
        label: "Mistral",
        provider: "mistral",
        modelId: "mistral-large-4-0",
        requestsPerMonth: 1000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: "chat",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixShare: 0.5,
        batchableShare: 0.5,
      },
      "mistral-large-4-0",
    );
    expect(mistralNotices.join(" ")).toContain(
      "Batch + caching stacking on Mistral Large 4: saving not verified, counted as $0 extra",
    );

    const tradeOff = describeOptionTradeOff({
      modelId: "deepseek-flash",
      tier: "mid",
      monthlyListCostUsd: 400,
      currentMonthlyUsd: 250,
      currentProviderLabel: "OpenAI",
      optionProviderLabel: "DeepSeek",
      usedLongContextTier: false,
      usedOffPeakRates: true,
      isCurrent: false,
    });
    expect(tradeOff).toContain("+$150.00/month more than today.");
    expect(tradeOff).toContain("AA II v5.1: 38 (Max).");
    expect(tradeOff).toContain("Provider change: OpenAI → DeepSeek.");
    expect(tradeOff).toContain("No native Batch API.");
    expect(tradeOff).toContain("Off-peak rate (Mon–Fri peak is 2×).");
  });
});
