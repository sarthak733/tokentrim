# PROMPTS.md

TokenTrim uses an LLM in **exactly one place**: optional plain-English workload intake (`POST /api/intake`). All pricing, model-tier selection, savings math, routing splits, and recommendations are 100% deterministic TypeScript in [`lib/engine.ts`](lib/engine.ts).

## Model & Runtime Configuration

- **Provider:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/${LLM_MODEL}:generateContent`)
- **Model (`LLM_MODEL`):** `gemini-3.5-flash-lite`
  - Chosen because `gemini-2.5-flash` was deprecated on 2026-12-01 and auto-routes to `gemini-3.5-flash-lite` (official docs: <https://ai.google.dev/gemini-api/docs/models>).
  - Verified paid-tier pricing ([`PRICING_SOURCES.md`](PRICING_SOURCES.md)): **$0.30 / 1M input**, **$2.50 / 1M output** (output includes thinking tokens).
- **Generation settings:**
  - `temperature: 0` (repeatable extraction, fewer creative guesses)
  - `maxOutputTokens: 2048` (hard output ceiling)
  - `thinkingConfig: { thinkingLevel: "minimal" }` (low latency and minimal thinking token cost)
  - `responseMimeType: "application/json"` + explicit OpenAPI `responseSchema`
  - HTTP timeout: `12,000 ms` (`AbortSignal.timeout(12_000)`)
  - Max user description length: `2,000` characters (enforced client-side and server-side via Zod)

## Cost Cap Math

- Worst-case input per call (system prompt + dynamic model catalog + 2,000-char user text): **4,000 tokens** → `$0.00120`
- Max output per call (including minimal thinking tokens): **2,048 tokens** → `$0.00512`
- Exact worst-case ceiling per call: `$0.00632`
- Reserved atomically in Postgres (`reserve_llm_budget`) **before** each Gemini call: **`$0.01 / call`** (conservative rounded-up ceiling)
- Daily budget (`LLM_DAILY_BUDGET_USD`): hard-clamped to **`[0, 5.00]`** in both [`lib/server/env.ts`](lib/server/env.ts) and [`supabase/schema.sql`](supabase/schema.sql).
- **No refunds on ambiguity:** if Gemini times out, errors, or omits `usageMetadata` (`promptTokenCount` or `candidatesTokenCount`), the full `$0.01` reservation stays held permanently against the daily cap.

---

## System Prompt

Built dynamically in [`lib/server/gemini-intake.ts`](lib/server/gemini-intake.ts) (`buildIntakeSystemPrompt()`), embedding the exact live catalog from [`lib/pricing.ts`](lib/pricing.ts):

```text
You convert a plain-English description of LLM API workloads into structured JSON for TokenTrim's deterministic cost calculator.
Never calculate prices or savings. Only extract structured workload lines.

Rules:
1. Return strictly JSON matching the provided schema. One object per distinct workload mentioned (1 to 20 lines).
2. Choose `provider` and `modelId` ONLY from the exact catalog below. Whenever the user does NOT explicitly name a provider, include `provider` in `inferredFields`. Whenever the user does NOT explicitly name an exact catalog model (e.g. 'GPT-4-class', 'Claude Opus', or no model stated), pick the closest matching catalog model and include `modelId` in `inferredFields`.
3. Request-volume timeframe rules for `requestsPerMonth` (convert words like '40k' to 40000). Timeframes are strictly per workload line — 'a month' on one line MUST NOT apply to another line. Put EVERY volume/timeframe note in that specific line's `volumeNote` field (NOT in top-level `notes`). Use `""` for `volumeNote` when no volume caveat applies:
   - Explicit monthly timeframe (e.g. '40k chats a month'): use that number as monthly (40000), set `volumeNote` to `""`, and mark `requestsPerMonth` in `inferredFields` ONLY if the number is approximate (e.g. 'about 40k').
   - Explicit non-monthly timeframe (per night/day/week): convert to monthly (day or night * 30; week * 52/12 rounded to an integer), mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to show the conversion (e.g. '40k chats every night = 1,200,000 per month').
   - No timeframe given (e.g. '40k chats'): assume the number is monthly, mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to ask: 'Is this per day/night or per month?'
   - Ambiguous cadence + volume (e.g. 'a nightly job that tags 200k tickets' — unclear whether 200k is per night or per month in total): assume 200k per night = 6,000,000 per month, mark `requestsPerMonth` in `inferredFields`, and set that line's `volumeNote` to say: 'Assumed 200k per night = 6,000,000 per month. If 200k is the monthly total, change it to 200,000.'
4. Estimate realistic `avgInputTokens` and `avgOutputTokens` when missing or described qualitatively (e.g. 'long system prompt'), and ALWAYS list estimated fields in `inferredFields`.
5. Express `repeatedPrefixShare` and `batchableShare` as decimals between 0 and 1 (e.g. 0.5 for 50%, 1 for nightly batch jobs).
6. `taskType` must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step.
7. `qualityRequirement` must be one of: must_stay_frontier, good_enough_is_fine, cheapest_that_works. If the user did NOT explicitly state a quality requirement, ALWAYS default to `good_enough_is_fine` and mark `qualityRequirement` in `inferredFields`. NEVER infer `must_stay_frontier` just because the current model is a frontier model (like GPT-4-class or Claude Opus).
8. Every field you assumed, defaulted, or estimated MUST appear in that line's `inferredFields` array (exact allowed values: label, provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchableShare).
9. Keep `label` short (2-5 words) and omit company names when unnecessary.
10. Use `notes` (0-3 short sentences) only to flag major assumptions the user should double-check.

Allowed provider + modelId catalog:
- provider="...", modelId="..." (Display Name)
... (generated directly from MODEL_PRICING in lib/pricing.ts)
```

## User Prompt Template

Built in `buildIntakeUserPrompt(description)`:

```text
Extract structured LLM workload lines from the description below:

"""
<trimmed user description, max 2,000 characters>
"""
```

---

## Output Schema (Gemini `responseSchema` + Zod)

Gemini enforces the compact OpenAPI schema (`GEMINI_INTAKE_RESPONSE_SCHEMA` in [`lib/server/gemini-intake.ts`](lib/server/gemini-intake.ts)), and the server **re-validates strictly** with Zod (`intakeResponseSchema` in [`lib/schema.ts`](lib/schema.ts)):

```json
{
  "lines": [
    {
      "label": "STRING (Zod: 1..120 chars)",
      "provider": "STRING (no Gemini enum; Zod checks exact ProviderId from MODEL_PRICING)",
      "modelId": "STRING (no Gemini enum; Zod checks exact model id from MODEL_PRICING and matching provider)",
      "requestsPerMonth": "INTEGER (Zod: 1..1,000,000,000)",
      "avgInputTokens": "INTEGER (Zod: 1..2,000,000)",
      "avgOutputTokens": "INTEGER (Zod: 1..2,000,000)",
      "taskType": "STRING enum: chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multi_step",
      "qualityRequirement": "STRING enum: must_stay_frontier | good_enough_is_fine | cheapest_that_works",
      "repeatedPrefixShare": "NUMBER (Zod: 0..1)",
      "batchableShare": "NUMBER (Zod: 0..1)",
      "inferredFields": "ARRAY<STRING> (no Gemini enum; Zod checks subset of the 10 line field names, max 10)",
      "volumeNote": "STRING (Zod: per-line request-volume/timeframe note, defaults to \"\", max 240 chars)"
    }
  ],
  "notes": "ARRAY<STRING> (Zod: 0..5 items, max 300 chars each)"
}
```

Both `intakeLineSchema` and `intakeResponseSchema` use `.strict()` and a `.superRefine()` check confirming:
1. `modelId` exists in `MODEL_PRICING`.
2. `provider` matches that model's actual `provider`.

---

## Deterministic Post-Validation Safeguards

After `JSON.parse` and Zod validation succeed, [`lib/server/gemini-intake.ts`](lib/server/gemini-intake.ts) runs two deterministic post-processing functions before returning staged lines to the user:

1. **`enforceInferredModelFlags(data, description)`:** Forces `modelId` into `inferredFields` whenever the user's description does not contain the exact catalog `modelId` or `displayName` (keeping version digits exact). For multi-line workloads that resolve to the same `modelId`, each exact mention in the text can clear at most one line (matched by clause when possible), preventing one line's exact model name from clearing another line's `Inferred` badge.
2. **`enforceQualityAndVolumeRules(data, clauses)`:**
   - **Explicit exact monthly volume** (e.g. `"40k chats a month"` without approximate words like `"about"`): removes `requestsPerMonth` from `inferredFields` and clears `volumeNote`.
   - **Ambiguous nightly/daily cadence** (e.g. `"nightly job that tags 200k tickets"` with no explicit `"per night"` or `"per month"`): sets `requestsPerMonth` to `baseCount × 30`, marks `requestsPerMonth` in `inferredFields`, and ensures `volumeNote` states the assumed monthly conversion and how to change it back to the monthly total.
   - **Unstated quality requirement:** if the matched clause contains no explicit quality phrase, forces `qualityRequirement` to `good_enough_is_fine` and marks `qualityRequirement` in `inferredFields` (never infers `must_stay_frontier` just because the current model is frontier).

Additionally, the Gemini request passes the API key via the `x-goog-api-key` header and skips any candidate part with `thought: true` when extracting JSON text.

---

## Why It's Written This Way

1. **Dynamic catalog injection** prevents drift when models are added, renamed, or removed in [`lib/pricing.ts`](lib/pricing.ts). Both the system prompt list and the Zod catalog check read straight from `MODEL_PRICING`.
2. **`inferredFields` as a first-class field** forces honesty: users rarely know token counts or exact repeated-prefix shares, so the UI flags every guessed value with an `Inferred` badge, surfaces relevant timeframe/conversion notes right next to the `Requests / month` input in the staging review step, and calculates **nothing** until the user reviews, edits, and clicks **Confirm & calculate**.
3. **Strict JSON parse with no heuristic repair**: markdown-fenced JSON, extra hallucinated keys, unknown models, or out-of-range decimals fail validation and trigger a clean manual-form fallback rather than silently inventing numbers.
4. **Triple-delimited user input + explicit "never calculate prices"** keeps prompt injection from steering dollar estimates (and the deterministic engine ignores the LLM completely anyway).
5. **Privacy boundary**: user-written `label` values and AI-written `notes` are kept in the user's staging/browser view only. Public saved reports at `/r/[id]` strip all labels and AI notes and render `Workload 1`, `Workload 2`, etc.

## What We Deliberately Avoided (and Failure Modes)

- **No markdown-fence stripping or regex JSON recovery:** early JSON-extraction patterns that strip ```` ```json ```` fences hide upstream formatting regressions and accept partial outputs. Using `responseMimeType: "application/json"` + `responseSchema` + strict `JSON.parse` + Zod fails safely to the manual form instead.
- **No large enums or `minItems`/`maxItems` inside Gemini's `responseSchema`:** our first version put `minItems: 1`, `maxItems: 20` on `lines`, an 18-item `modelId` enum, a 6-item `provider` enum, and a 10-item `inferredFields` enum in Gemini's `responseSchema`, which caused Gemini 3.5 Flash-Lite to reject every call with HTTP `400 INVALID_ARGUMENT` (`"The specified schema produces a constraint that has too many states for serving"`). Moving `provider`, `modelId`, `inferredFields`, and line-count limits to the system prompt + strict server-side Zod validation fixed it (HTTP 200) while keeping validation identical.
- **No `thinkingBudget` on `gemini-3.5-flash-lite`:** newer Gemini 3.5+ models use `thinkingLevel` (`"minimal" | "low" | "medium" | "high"`) instead of integer `thinkingBudget` (passing `thinkingBudget` triggers API validation errors on this model family).
- **No automatic calculation after extraction:** auto-populating and immediately showing a dollar savings figure makes guessed token counts look authoritative. Staging the lines first prevents false confidence.
- **No refunds on timeout or missing `usageMetadata`:** treating a timeout as `$0` spent lets an attacker repeatedly abort slow calls and exceed the `$5/day` cap. Keeping the full `$0.01` reservation preserves the hard spend bound.
