/**
 * Server-only Gemini structured-output intake parser.
 * Uses the Gemini REST API (`generateContent`) with `responseMimeType: "application/json"`
 * and an explicit OpenAPI `responseSchema`, then strictly validates the parsed JSON
 * with Zod (`intakeResponseSchema`) before returning anything to the caller.
 */

import { MODEL_PRICING, getModelPricing } from "@/lib/pricing";
import {
  INFERRED_FIELD_NAMES,
  intakeResponseSchema,
  type IntakeResponse,
} from "@/lib/schema";
import {
  INTAKE_MAX_OUTPUT_TOKENS,
  type ConfirmedTokenUsage,
} from "@/lib/server/budget";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/tiers";

export const INTAKE_TIMEOUT_MS = 12_000;

export function buildCatalogPromptList(): string {
  return MODEL_PRICING.map(
    (m) => `- provider="${m.provider}", modelId="${m.id}" (${m.displayName})`,
  ).join("\n");
}

export function buildIntakeSystemPrompt(): string {
  return [
    "You convert a plain-English description of LLM API workloads into structured JSON for TokenTrim's deterministic cost calculator.",
    "Never calculate prices or savings. Only extract structured workload lines.",
    "",
    "Rules:",
    "1. Return strictly JSON matching the provided schema. One object per distinct workload mentioned (1 to 20 lines).",
    "2. Choose `provider` and `modelId` ONLY from the exact catalog below. Whenever the user does NOT explicitly name a provider, include `provider` in `inferredFields`. Whenever the user does NOT explicitly name an exact catalog model (e.g. 'GPT-4-class', 'Claude Opus', or no model stated), pick the closest matching catalog model and include `modelId` in `inferredFields`.",
    "3. Request-volume timeframe rules for `requestsPerMonth` (convert words like '40k' to 40000). Timeframes are strictly per workload line — 'a month' on one line MUST NOT apply to another line. Put EVERY volume/timeframe note in that specific line's `volumeNote` field (NOT in top-level `notes`). Use `\"\"` for `volumeNote` when no volume caveat applies:",
    "   - Explicit monthly timeframe (e.g. '40k chats a month'): use that number as monthly (40000), set `volumeNote` to `\"\"`, and mark `requestsPerMonth` in `inferredFields` ONLY if the number is approximate (e.g. 'about 40k').",
    "   - Explicit non-monthly timeframe (per night/day/week): convert to monthly (day or night * 30; week * 52/12 rounded to an integer), mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to show the conversion (e.g. '40k chats every night = 1,200,000 per month').",
    "   - No timeframe given (e.g. '40k chats'): assume the number is monthly, mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to ask: 'Is this per day/night or per month?'",
    "   - Ambiguous cadence + volume (e.g. 'a nightly job that tags 200k tickets' — unclear whether 200k is per night or per month in total): assume 200k per night = 6,000,000 per month, mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to say: 'Assumed 200k per night = 6,000,000 per month. If 200k is the monthly total, change it to 200,000.'",
    "4. Estimate realistic `avgInputTokens` and `avgOutputTokens` when missing or described qualitatively (e.g. 'long system prompt'), and ALWAYS list estimated fields in `inferredFields`.",
    "5. Express `repeatedPrefixShare` and `batchableShare` as decimals between 0 and 1 (e.g. 0.5 for 50%, 1 for nightly batch jobs).",
    "6. `taskType` must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step.",
    "7. `qualityRequirement` must be one of: must_stay_frontier, good_enough_is_fine, cheapest_that_works. If the user did NOT explicitly state a quality requirement, ALWAYS default to `good_enough_is_fine` and mark `qualityRequirement` in `inferredFields`. NEVER infer `must_stay_frontier` just because the current model is a frontier model (like GPT-4-class or Claude Opus).",
    "8. Every field you assumed, defaulted, or estimated MUST appear in that line's `inferredFields` array (exact allowed values: " +
      INFERRED_FIELD_NAMES.join(", ") +
      ").",
    "9. Keep `label` short (2-5 words) and omit company names when unnecessary.",
    "10. Use `notes` (0-3 short sentences) only to flag major assumptions the user should double-check.",
    "",
    "Allowed provider + modelId catalog:",
    buildCatalogPromptList(),
  ].join("\n");
}

export function buildIntakeUserPrompt(description: string): string {
  return `Extract structured LLM workload lines from the description below:\n\n"""\n${description.trim()}\n"""`;
}

/**
 * Intentionally kept compact so Gemini's structured-output FSM compiler stays
 * well within serving limits (large model-ID/inferredFields enums plus
 * `minItems`/`maxItems` on `lines` trigger HTTP 400 INVALID_ARGUMENT:
 * "too many states for serving"). Exact provider, modelId, inferredFields,
 * array length, and numeric bounds are enforced strictly by Zod below.
 */
export const GEMINI_INTAKE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    lines: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          label: { type: "STRING" },
          provider: { type: "STRING" },
          modelId: { type: "STRING" },
          requestsPerMonth: { type: "INTEGER" },
          avgInputTokens: { type: "INTEGER" },
          avgOutputTokens: { type: "INTEGER" },
          taskType: { type: "STRING", enum: [...TASK_TYPES] },
          qualityRequirement: {
            type: "STRING",
            enum: [...QUALITY_REQUIREMENTS],
          },
          repeatedPrefixShare: { type: "NUMBER" },
          batchableShare: { type: "NUMBER" },
          inferredFields: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          volumeNote: { type: "STRING" },
        },
        required: [
          "label",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchableShare",
          "inferredFields",
          "volumeNote",
        ],
      },
    },
    notes: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
  required: ["lines", "notes"],
} as const;

export type GeminiIntakeResult =
  | {
      ok: true;
      data: IntakeResponse;
      usage: ConfirmedTokenUsage | null;
    }
  | {
      ok: false;
      code: "timeout" | "upstream_error" | "invalid_output";
      message: string;
      usage: ConfirmedTokenUsage | null;
    };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildExactModelRegex(modelId: string): RegExp | null {
  const model = getModelPricing(modelId);
  if (!model) return null;

  const variants = new Set<string>();
  const rawVariants = [model.id, model.displayName];

  for (const raw of rawVariants) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    // Match exact string, allowing spaces/hyphens/dots flexibly only as separators
    // while keeping every version digit exact (e.g. "5.6" or "5-6", never matching bare "Sonnet").
    const pattern = escapeRegExp(trimmed)
      .replace(/\\\.|-|\s+/g, "[\\s.-]+");
    variants.add(pattern);
  }

  if (variants.size === 0) return null;
  return new RegExp(
    `(?<![A-Za-z0-9.])(?:${Array.from(variants).join("|")})(?![A-Za-z0-9.])`,
    "gi",
  );
}

function countExactModelMentions(text: string, modelId: string): number {
  const re = buildExactModelRegex(modelId);
  if (!re) return 0;
  const matches = text.match(re);
  return matches ? matches.length : 0;
}

function splitClauses(text: string): string[] {
  return text
    .split(/(?:\r?\n+|;\s+|\.\s+|,\s+and\s+(?:a\s+|an\s+|the\s+)?|\s+and\s+(?:a|an|the)\s+)/i)
    .map((c) => c.trim())
    .filter(Boolean);
}

function matchClauseIndexForLine(
  clauses: readonly string[],
  label: string,
  requestsPerMonth: number,
): number {
  const labelWords = label
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && w !== "with" && w !== "that" && w !== "from");
  const kShort =
    requestsPerMonth >= 1000 && requestsPerMonth % 1000 === 0
      ? `${requestsPerMonth / 1000}k`
      : "";
  const nightlyKShort =
    requestsPerMonth >= 30000 && requestsPerMonth % 30000 === 0
      ? `${requestsPerMonth / 30000}k`
      : "";

  let bestIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < clauses.length; i += 1) {
    const clause = clauses[i]!.toLowerCase();
    let score = 0;
    for (const word of labelWords) {
      if (clause.includes(word)) score += 2;
    }
    if (kShort && clause.includes(kShort)) score += 1;
    if (nightlyKShort && clause.includes(nightlyKShort)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestScore > 0 ? bestIdx : -1;
}

/**
 * Deterministic safeguard so we never rely solely on Gemini to flag inferred models:
 * - If the user's text does not contain the exact model name/version (or ID),
 *   `modelId` is forced into `inferredFields`.
 * - With multiple lines mapped to the same modelId, each exact mention in the
 *   user's text can clear at most one line (matched by clause when possible) so
 *   one line's exact model name never clears another line's badge incorrectly.
 */
export function enforceInferredModelFlags(
  data: IntakeResponse,
  description: string,
): IntakeResponse {
  const lines = data.lines.map((line) => ({
    ...line,
    inferredFields: [...line.inferredFields],
    volumeNote: line.volumeNote ?? "",
  }));

  const clauses = splitClauses(description);

  // Group line indices by resolved modelId
  const indicesByModel = new Map<string, number[]>();
  for (let i = 0; i < lines.length; i += 1) {
    const modelId = lines[i]!.modelId;
    const list = indicesByModel.get(modelId) ?? [];
    list.push(i);
    indicesByModel.set(modelId, list);
  }

  for (const [modelId, lineIndices] of indicesByModel.entries()) {
    const totalExactMentions = countExactModelMentions(description, modelId);
    const re = buildExactModelRegex(modelId);

    const forceInfer = (idx: number) => {
      const target = lines[idx]!;
      if (!target.inferredFields.includes("modelId")) {
        target.inferredFields.push("modelId");
      }
    };

    if (totalExactMentions === 0 || !re) {
      for (const idx of lineIndices) forceInfer(idx);
      continue;
    }

    if (lineIndices.length === 1) {
      // Single line using this model and text has >= 1 exact mention -> leave Gemini's flag as-is.
      continue;
    }

    // Multiple lines mapped to the same modelId: consume at most one exact mention per line,
    // preferring lines whose matching clause explicitly contains the exact model name/version.
    let remainingMentions = totalExactMentions;
    const clauseRemaining = clauses.map((c) => countExactModelMentions(c, modelId));
    const cleared = new Set<number>();

    if (clauses.length > 1) {
      for (const idx of lineIndices) {
        if (remainingMentions <= 0) break;
        const line = lines[idx]!;
        const clauseIdx = matchClauseIndexForLine(
          clauses,
          line.label,
          line.requestsPerMonth,
        );
        if (clauseIdx >= 0 && (clauseRemaining[clauseIdx] ?? 0) > 0) {
          clauseRemaining[clauseIdx] = (clauseRemaining[clauseIdx] ?? 1) - 1;
          remainingMentions -= 1;
          cleared.add(idx);
        }
      }
    }

    // If total exact mentions already cover every line using this model AND we had no clause ambiguity,
    // clear remaining lines up to the remaining mention budget (only when mentions >= lines).
    if (remainingMentions >= lineIndices.length - cleared.size) {
      for (const idx of lineIndices) {
        if (cleared.has(idx)) continue;
        cleared.add(idx);
      }
    }

    for (const idx of lineIndices) {
      if (!cleared.has(idx)) forceInfer(idx);
    }
  }

  return enforceQualityAndVolumeRules({ ...data, lines }, clauses);
}

const APPROX_VOLUME_PATTERN =
  /\b(about|around|roughly|approx(?:imately)?|almost|nearly|maybe|estimated|over|under)\s+$/i;

const EXPLICIT_QUALITY_PATTERN =
  /\b(must\s+stay\s+frontier|frontier(?:\s+only|\s+quality)?|highest\s+quality|best\s+possible|cannot\s+downgrade|can'?t\s+downgrade|no\s+quality\s+loss|max(?:imum)?\s+quality|mission[- ]critical|cheapest(?:\s+that\s+works|\s+possible|\s+model)?|lowest\s+cost|as\s+cheap\s+as\s+possible|good\s+enough|acceptable\s+quality|don'?t\s+need\s+frontier|doesn'?t\s+need\s+frontier)\b/i;

function parseScaledCount(numStr: string, suffix?: string): number | null {
  const raw = Number(numStr.replaceAll(",", ""));
  if (!Number.isFinite(raw) || raw <= 0) return null;
  const s = (suffix ?? "").toLowerCase();
  const multiplier = s === "m" ? 1_000_000 : s === "k" ? 1_000 : 1;
  return Math.round(raw * multiplier);
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000 && n % 1_000_000 === 0) return `${n / 1_000_000}m`;
  if (n >= 1_000 && n % 1_000 === 0) return `${n / 1_000}k`;
  return n.toLocaleString("en-US");
}

function hasExplicitExactMonthlyMatch(
  clause: string,
  requestsPerMonth: number,
): boolean {
  if (/\b(nightly|daily|weekly|per\s+(?:day|night|week)|every\s+(?:day|night|week))\b/i.test(clause)) {
    return false;
  }

  const re =
    /(\d[\d,]*(?:\.\d+)?)\s*(k|m)?\s*(?:[a-z]+\s+){0,2}(?:a\s+month|per\s+month|\/\s*mo(?:nth)?|monthly)\b/gi;
  for (const match of clause.matchAll(re)) {
    const start = match.index ?? 0;
    const prefix = clause.slice(Math.max(0, start - 20), start);
    if (APPROX_VOLUME_PATTERN.test(prefix) || /~\s*$/.test(prefix)) {
      continue;
    }
    const parsed = parseScaledCount(match[1] ?? "", match[2]);
    if (parsed === requestsPerMonth) {
      return true;
    }
  }
  return false;
}

function detectAmbiguousCadenceVolume(clause: string): {
  unit: "night" | "day";
  baseCount: number;
} | null {
  const cadenceMatch = clause.match(/\b(nightly|daily)\b/i);
  if (!cadenceMatch) return null;

  // Already explicit per night/day/every night/day/per month -> not ambiguous cadence
  if (
    /\b(?:per|every|each)\s+(?:night|day|month)\b|\b(?:a\s+month|\/\s*(?:night|day|mo|month))\b/i.test(
      clause,
    )
  ) {
    return null;
  }

  const numMatch = clause.match(
    /\b(\d[\d,]*(?:\.\d+)?)\s*(k|m)?\s+(?:tickets?|jobs?|requests?|chats?|docs?|documents?|emails?|items?|calls?)\b/i,
  );
  if (!numMatch) return null;

  const baseCount = parseScaledCount(numMatch[1] ?? "", numMatch[2]);
  if (!baseCount) return null;

  const unit = cadenceMatch[1]!.toLowerCase() === "daily" ? "day" : "night";
  return { unit, baseCount };
}

/**
 * Deterministic post-validation safeguards on top of Gemini output:
 * 1. Explicit exact monthly volume (e.g. "40k chats a month") -> NOT inferred, clears volumeNote.
 * 2. Ambiguous nightly/daily cadence (e.g. "nightly job that tags 200k tickets") ->
 *    assumes per-night/day (* 30), marks inferred, and sets a clear note explaining how to change
 *    it back to the monthly total.
 * 3. Unstated qualityRequirement -> defaults to `good_enough_is_fine` and marks inferred
 *    (never infers `must_stay_frontier` just because the current model is frontier).
 */
export function enforceQualityAndVolumeRules(
  data: IntakeResponse,
  clauses: readonly string[],
): IntakeResponse {
  const lines = data.lines.map((line) => {
    const inferredSet = new Set(line.inferredFields);
    let requestsPerMonth = line.requestsPerMonth;
    let qualityRequirement = line.qualityRequirement;
    let volumeNote = line.volumeNote ?? "";

    const clauseIdx = matchClauseIndexForLine(
      clauses,
      line.label,
      line.requestsPerMonth,
    );
    const clause = clauseIdx >= 0 ? clauses[clauseIdx]! : "";

    if (clause) {
      // Fix 2: Explicit exact monthly -> NOT inferred
      if (hasExplicitExactMonthlyMatch(clause, requestsPerMonth)) {
        inferredSet.delete("requestsPerMonth");
        volumeNote = "";
      } else {
        // Fix 3: Ambiguous nightly/daily job volume -> assume * 30 and explain clearly
        const ambiguous = detectAmbiguousCadenceVolume(clause);
        if (ambiguous) {
          const monthly = ambiguous.baseCount * 30;
          if (
            requestsPerMonth === ambiguous.baseCount ||
            requestsPerMonth === monthly
          ) {
            requestsPerMonth = monthly;
            inferredSet.add("requestsPerMonth");
            const compact = formatCompactCount(ambiguous.baseCount);
            const monthlyFormatted = monthly.toLocaleString("en-US");
            const baseFormatted = ambiguous.baseCount.toLocaleString("en-US");
            const hasClearChangeNote =
              volumeNote.includes(baseFormatted) &&
              /monthly\s+total|change\s+it\s+to/i.test(volumeNote);
            if (!hasClearChangeNote) {
              volumeNote = `Assumed ${compact} per ${ambiguous.unit} = ${monthlyFormatted} per month. If ${compact} is the monthly total, change it to ${baseFormatted}.`;
            }
          }
        }
      }
    }

    // Fix 4: Never infer `must_stay_frontier` (or any unstated requirement) when user didn't state one
    if (clause && !EXPLICIT_QUALITY_PATTERN.test(clause)) {
      qualityRequirement = "good_enough_is_fine";
      inferredSet.add("qualityRequirement");
    }

    return {
      ...line,
      requestsPerMonth,
      qualityRequirement,
      inferredFields: Array.from(inferredSet),
      volumeNote,
    };
  });

  return {
    ...data,
    lines,
  };
}
function isFiniteNonNegInt(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

/**
 * Extracts confirmed token usage from Gemini's `usageMetadata`.
 * Returns `null` if either promptTokenCount or candidatesTokenCount is missing
 * or invalid — callers MUST keep the full reservation when this returns null.
 */
export function extractConfirmedUsage(
  payload: unknown,
): ConfirmedTokenUsage | null {
  if (!payload || typeof payload !== "object") return null;
  const usageMetadata = (payload as { usageMetadata?: unknown }).usageMetadata;
  if (!usageMetadata || typeof usageMetadata !== "object") return null;

  const meta = usageMetadata as {
    promptTokenCount?: unknown;
    candidatesTokenCount?: unknown;
    thoughtsTokenCount?: unknown;
  };

  if (
    !isFiniteNonNegInt(meta.promptTokenCount) ||
    !isFiniteNonNegInt(meta.candidatesTokenCount)
  ) {
    return null;
  }

  const thoughts = isFiniteNonNegInt(meta.thoughtsTokenCount)
    ? meta.thoughtsTokenCount
    : 0;

  return {
    promptTokens: meta.promptTokenCount,
    outputTokens: meta.candidatesTokenCount + thoughts,
  };
}

/**
 * Strictly parses raw text returned by Gemini as JSON and validates it against
 * `intakeResponseSchema`. No markdown fence stripping or heuristic repair is
 * attempted — invalid output falls back cleanly to the manual form.
 */
export function parseAndValidateIntakeJson(rawText: string):
  | { ok: true; data: IntakeResponse }
  | {
      ok: false;
      error: string;
      zodIssues?: Array<{ path: PropertyKey[]; code: string; message: string }>;
    } {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "AI returned malformed JSON." };
  }

  const parsed = intakeResponseSchema.safeParse(json);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue
        ? `AI output failed validation: ${firstIssue.message}`
        : "AI output failed schema validation.",
      zodIssues: parsed.error.issues.map((issue) => ({
        path: issue.path,
        code: issue.code,
        message: issue.message,
      })),
    };
  }

  return { ok: true, data: parsed.data };
}

function extractUpstreamErrorSummary(rawBody: string): {
  upstreamStatus?: string;
  upstreamMessage?: string;
} {
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (parsed && typeof parsed === "object") {
      const errObj = (parsed as { error?: unknown }).error;
      if (errObj && typeof errObj === "object") {
        const status = (errObj as { status?: unknown }).status;
        const message = (errObj as { message?: unknown }).message;
        return {
          upstreamStatus: typeof status === "string" ? status : undefined,
          upstreamMessage:
            typeof message === "string" ? message.slice(0, 500) : undefined,
        };
      }
    }
  } catch {
    // Non-JSON upstream error body; omit raw body to avoid leaking unexpected text.
  }
  return {};
}

function extractFinishReason(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return undefined;
  const reason = (candidates[0] as { finishReason?: unknown })?.finishReason;
  return typeof reason === "string" ? reason : undefined;
}

function extractGeminiCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0];
  if (!first || typeof first !== "object") return null;
  const content = (first as { content?: unknown }).content;
  if (!content || typeof content !== "object") return null;
  const parts = (content as { parts?: unknown }).parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;

  const textParts: string[] = [];
  for (const part of parts) {
    if (
      part &&
      typeof part === "object" &&
      typeof (part as { text?: unknown }).text === "string"
    ) {
      // Skip internal thought summary parts if ever present
      if ((part as { thought?: unknown }).thought === true) continue;
      textParts.push((part as { text: string }).text);
    }
  }
  return textParts.length > 0 ? textParts.join("") : null;
}

export async function runGeminiIntake(params: {
  description: string;
  apiKey: string;
  model: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<GeminiIntakeResult> {
  const fetchFn = params.fetchImpl ?? fetch;
  const timeoutMs = params.timeoutMs ?? INTAKE_TIMEOUT_MS;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model,
  )}:generateContent`;

  const body = {
    systemInstruction: {
      parts: [{ text: buildIntakeSystemPrompt() }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: buildIntakeUserPrompt(params.description) }],
      },
    ],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
      responseMimeType: "application/json",
      responseSchema: GEMINI_INTAKE_RESPONSE_SCHEMA,
      thinkingConfig: {
        thinkingLevel: "minimal",
      },
    },
  };

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": params.apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    console.error("[gemini-intake] request failed", {
      model: params.model,
      errorName: err instanceof Error ? err.name : "UnknownError",
      isTimeout,
    });
    return {
      ok: false,
      code: isTimeout ? "timeout" : "upstream_error",
      message: isTimeout
        ? "AI extraction timed out. Please use the manual form below."
        : "Could not reach the AI extraction service. Please use the manual form below.",
      usage: null,
    };
  }

  if (!response.ok) {
    const rawErr = await response.text().catch(() => "");
    const { upstreamStatus, upstreamMessage } =
      extractUpstreamErrorSummary(rawErr);
    console.error("[gemini-intake] upstream HTTP error", {
      model: params.model,
      httpStatus: response.status,
      upstreamStatus,
      upstreamMessage,
    });
    return {
      ok: false,
      code: "upstream_error",
      message:
        "AI extraction is unavailable right now. Please use the manual form below.",
      usage: null,
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    console.error("[gemini-intake] unreadable upstream JSON", {
      model: params.model,
      httpStatus: response.status,
    });
    return {
      ok: false,
      code: "invalid_output",
      message:
        "AI extraction returned an unreadable response. Please use the manual form below.",
      usage: null,
    };
  }

  const usage = extractConfirmedUsage(payload);
  const rawText = extractGeminiCandidateText(payload);
  if (!rawText) {
    console.error("[gemini-intake] missing candidate text", {
      model: params.model,
      httpStatus: response.status,
      finishReason: extractFinishReason(payload),
    });
    return {
      ok: false,
      code: "invalid_output",
      message:
        "AI extraction returned no structured workload. Please use the manual form below.",
      usage,
    };
  }

  const validated = parseAndValidateIntakeJson(rawText);
  if (!validated.ok) {
    console.error("[gemini-intake] invalid model output", {
      model: params.model,
      httpStatus: response.status,
      reason: validated.zodIssues ? "zod_validation_failed" : "json_parse_error",
      zodIssues: validated.zodIssues,
    });
    return {
      ok: false,
      code: "invalid_output",
      message:
        "AI extraction returned invalid workload data. Please use the manual form below.",
      usage,
    };
  }

  return {
    ok: true,
    data: enforceInferredModelFlags(validated.data, params.description),
    usage,
  };
}
