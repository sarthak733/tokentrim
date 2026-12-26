# Automated Tests

TokenTrim uses **Vitest 3** (`vitest.config.ts`) for automated unit tests. The current suite contains **6 test files** and **46 tests**, covering the deterministic cost engine, LLM intake validation and safety guards, public report anonymization, Open Graph text/metadata generation, security helpers, and UI/storage helpers.

## How to Run

```bash
npm test              # Run all 46 tests once (vitest run)
npm run test:watch    # Re-run on file changes
npm run lint          # ESLint (eslint .)
npm run typecheck     # TypeScript check (tsc --noEmit)
npm run build         # Production Next.js build
```

**CI (`.github/workflows/ci.yml`):** On every push and pull request to `main`, GitHub Actions (`ubuntu-latest`, Node.js `22`) runs `npm ci`, `npm run lint`, `npx tsc --noEmit`, and `npm test`.

**Latest local run** (recorded before writing these docs): `6 passed (6)` test files, `46 passed (46)` tests (`vitest run`). No end-to-end browser tests or live Supabase/Gemini integration tests are included in the automated suite.

## Test Inventory (46 Tests)

### 1. `tests/engine.test.ts` — Deterministic cost engine (10 tests)

- Proves no double-counting across downgrade, caching (with 5-minute write), and stackable batch pricing (`sum of levers === totalLeverSavingsUsd`, Meterline 20% reported separately).
- Allows optional frontier routing on `chat` while disabling it on `code_generation` and `agentic_multi_step`.
- Does not stack batch and caching on Mistral where stackability is unverified (`TODO`).
- Caps stacked batch + caching on `gemini-4-hydrogen` at 95% off base input.
- Treats every `TODO` lever as `$0` savings (`Qwen/Qwen3.5-9B`, `moonshotai/Kimi-K3.1-Pro`, `gemini-4-carbon`).
- Applies DeepSeek off-peak when leaving, peak when switching in, and a single off-peak set when staying on the same DeepSeek model.
- Applies long-context pricing thresholds for OpenAI (`> 272K`) and Claude Haiku 5.5 (`> 100K`).
- Never recommends negative-net caching (`cacheHitRate: 0`) or changes that increase cost.
- Handles `must_stay_frontier` when the current model is below frontier tier without downgrading lower (lists frontier options only and attaches a note).
- Keeps `MODEL_PRICING` and `MODEL_TIERS` in sync and verifies Meterline's 20% discount is reported separately and downgrade/routing never co-occur on one line.

### 2. `tests/intake-validation.test.ts` — LLM output validation & budget safety (15 tests)

- Accepts valid structured JSON with catalog models and `inferredFields`.
- Rejects malformed JSON and markdown-fenced output without heuristic repair.
- Rejects unknown `modelId`, mismatched `provider`, extra unexpected keys (`.strict()`), and out-of-range shares (`> 1`).
- Enforces the `2,000`-character intake description cap (rejects empty and `2,001` chars).
- Verifies system prompt includes unstated provider/model rules and all request-volume timeframe rules, plus `volumeNote` defaulting to `""`.
- Validates lead capture intents (`report_email`, `price_drop_alert`, `meterline_call`) and rejects unknown intents.
- Clamps `LLM_DAILY_BUDGET_USD` to `[0, 5]` and fails closed (`0`) on negative or non-numeric values.
- Returns timeout fallback with `usage: null` when Gemini throws `TimeoutError`.
- Never reconciles or refunds a budget reservation when `usageMetadata` is missing or incomplete.
- Blocks reservation cleanly when daily cap is reached or the budget store is unavailable.
- Regression guard keeping Gemini `responseSchema` free of state-exploding `minItems`/`maxItems` and large enums.
- Verifies upstream HTTP error and Zod validation logging without leaking API keys or user text.
- Verifies `enforceInferredModelFlags` marks missing exact model versions as inferred without cross-line clearing.
- Verifies the live multi-line case: per-line `volumeNote`, explicit monthly volume not inferred, ambiguous `200k` nightly job converted to `6,000,000` with note, and unstated quality defaulted to `good_enough_is_fine`.
- Preserves explicit `must_stay_frontier` when the user actually asks for it.

### 3. `tests/public-report-og.test.ts` — OG summary, metadata & report id guard (10 tests)

- `normalizeSiteUrl` strips trailing slashes from valid `http`/`https` URLs.
- `normalizeSiteUrl` falls back to `http://localhost:3000` for missing, malformed, or non-`http(s)` URLs.
- Shows the annual savings figure for meaningful savings (`>= $50/mo`).
- Shows an honest `"Small savings found"` message for `$1` to `< $50/mo` (no headline boast).
- Shows `"Already efficient"` for `0`, near-zero (`0.42`), negative, and `NaN` savings.
- Handles unknown report (`null`) with `"Report not found"` copy.
- Never leaks unexpected `email`, `company`, or `label` properties passed on the object.
- Builds `openGraph` and `twitter` (`summary_large_image`) metadata with absolute URLs, `1200×630`, `image/png`, and `alt`.
- Handles unknown id metadata safely with `robots: { index: false, follow: false }` and URL-encoded paths.
- `isValidPublicReportId` accepts only safe 8–32 character alphanumeric/`_`/`-` IDs.

### 4. `tests/ui-helpers.test.ts` — UI helpers & persistence (5 tests)

- Exposes all six required providers in `PROVIDER_OPTIONS`.
- Validates the starter example workload and analyzes it cleanly.
- Rejects a blank custom line so no verdict is shown before valid input.
- Persists and recovers safely from corrupt JSON or throwing `localStorage`.
- Surfaces `TODO` lever notices directly for affected lines and formats trade-off descriptions.

### 5. `tests/public-report-and-security.test.ts` — Anonymization & rate-limit hashing (3 tests)

- Strips user-written labels and replaces them with `Workload 1`, `Workload 2`.
- Prefers `x-vercel-forwarded-for` and ignores spoofed `x-forwarded-for` on Vercel.
- Domain-separates IP and email HMAC-SHA256 hashes and normalizes email casing/whitespace.

### 6. `tests/smoke.test.ts` — Setup smoke checks (3 tests)

- Exports `APP_CONFIG.name` (`"TokenTrim"`) and `APP_CONFIG.slug` (`"tokentrim"`).
- Confirms `getEngineStatus()` reports `implemented: true` and `deterministicOnly: true`.
- Validates a minimal `workloadLineSchema` payload.
