# Pricing Sources

Official per-1M-token pricing verified on **2026-12-23** for TokenTrim's six supported providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together AI as the hosted open-weight provider).

- Every listed model is currently available (no deprecated, shut-down, or retiring models are included in the active catalog below).
- Each model includes its exact API model ID next to its display name.
- All prices are in **USD per 1M tokens**.
- Any rate, discount, or eligibility that could not be verified directly from an official provider page is marked **`TODO`** rather than estimated. **Engine rule:** any lever marked **`TODO`** is treated as **$0 savings** until verified.
- **Engine default caching assumption:** `cacheHitRate = 0.90` (90% of `repeatedPrefixShare` input tokens are cache reads; 10% are cache writes). Shown as an explicit assumption in engine outputs and results.

---

## OpenAI

- **Flagship** — GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens (short context `<= 272K` input tokens); input $16.00 / output $60.00 per 1M tokens (long context `> 272K`) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write (30m) $10.00 / write (12h) $20.00 / read $0.40 per 1M tokens (short context); write (30m) $20.00 / write (12h) $40.00 / read $0.80 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch API (50% off, up to 24h; **officially stacks with prompt caching** — cached input rate is also cut 50%): input $4.00 / output $20.00 / cached read $0.20 per 1M tokens (short context); input $8.00 / output $30.00 / cached read $0.40 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing and https://developers.openai.com/api/docs/guides/batch — checked 2026-12-23
- **Mid** — GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens (short context `<= 272K`); input $4.00 / output $15.00 per 1M tokens (long context `> 272K`) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write (30m) $2.50 / write (12h) $5.00 / read $0.10 per 1M tokens (short context); write (30m) $5.00 / write (12h) $10.00 / read $0.20 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch API (50% off, up to 24h): input $1.00 / output $5.00 / cached read $0.05 per 1M tokens (short context); input $2.00 / output $7.50 / cached read $0.10 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
- **Small** — GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens (short context `<= 272K`); input $0.20 / output $0.75 per 1M tokens (long context `> 272K`) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Prompt caching: write (30m) $0.125 / write (12h) $0.25 / read $0.01 per 1M tokens (short context); write (30m) $0.25 / write (12h) $0.50 / read $0.02 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
  - Batch API (50% off, up to 24h): input $0.05 / output $0.25 / cached read $0.005 per 1M tokens (short context); input $0.10 / output $0.375 / cached read $0.01 per 1M tokens (long context) — https://developers.openai.com/api/docs/pricing — checked 2026-12-23
- Notes:
  - Long-context rates apply to the entire request when total input (including cached input) exceeds 272,000 tokens.
  - Background requests also offer 30% off Standard (2h window) and 40% off Standard (8h window); Fast speed is 2x Standard.
  - Deprecation reference: https://platform.openai.com/docs/deprecations — checked 2026-12-23
  - Batch API guide: https://developers.openai.com/api/docs/guides/batch — checked 2026-12-23

---

## Anthropic

- **Flagship** — Claude Fable 5.2 (`claude-fable-5-2`): input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write (5m) $10.00 / write (1h) $16.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch API (50% off, stackable with prompt caching): input $4.00 / output $20.00 / cache read $0.10 / cache write (5m) $5.00 / cache write (1h) $8.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- **Flagship (alternative)** — Claude Opus 5.6 (`claude-opus-5-6`): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write (5m) $5.00 / write (1h) $8.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch API (50% off, stackable with prompt caching): input $2.00 / output $10.00 / cache read $0.10 / cache write (5m) $2.50 / cache write (1h) $4.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- **Mid** — Claude Sonnet 5.6 (`claude-sonnet-5-6`): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write (5m) $2.50 / write (1h) $4.00 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch API (50% off, stackable with prompt caching): input $1.00 / output $5.00 / cache read $0.05 / cache write (5m) $1.25 / cache write (1h) $2.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- **Small** — Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 per 1M tokens (prompts `<= 100K` tokens); input $0.50 / output $2.50 per 1M tokens (prompts `> 100K` tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Prompt caching: write (5m) $0.125 / write (1h) $0.20 / read $0.01 per 1M tokens (`<= 100K`); write (5m) $0.625 / write (1h) $1.00 / read $0.05 per 1M tokens (`> 100K`) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
  - Batch API (50% off, stackable with prompt caching): input $0.05 / output $0.25 / cache read $0.005 / cache write (5m) $0.0625 / cache write (1h) $0.10 per 1M tokens (`<= 100K`); input $0.25 / output $1.25 / cache read $0.025 / cache write (5m) $0.3125 / cache write (1h) $0.50 per 1M tokens (`> 100K`) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-23
- Notes:
  - Cache write multipliers are 1.25x base input (5-minute TTL) and 2x base input (1-hour TTL).
  - Message Batches API applies a flat 50% discount across base input, output, cache reads, and cache writes (batch cache-write values above reflect that 50% rule applied to verified standard rates).
  - US-only inference (`inference_geo`) adds a 1.1x multiplier across all token categories.

---

## Google (Gemini API)

- **Provider-wide Batch API policy:** Official Gemini API pricing docs specify that the Paid tier **Batch API** offers a **50% cost reduction** compared to standard synchronous rates (24-hour target turnaround). For Gemini 3 and later models, **cache and batch discounts officially stack**, capped at a **95% total discount** on cached input tokens (`batchStacksWithCaching = true` only for models with verified Batch support, currently `gemini-4-hydrogen`) — https://ai.google.dev/gemini-api/docs/pricing and https://ai.google.dev/gemini-api/docs/batch-api — checked 2026-12-23
- **Flagship** — Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens (global endpoint; output includes reasoning tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching (implicit only, prefixes `>= 4,096` tokens; explicit caching not supported): read $0.20 per 1M tokens (95% discount); write: no additional surcharge or storage fee as of 2026-12-23 (starting **Jan 12, 2027**, cache writes move to 1.25x base input = $5.00 per 1M for a guaranteed 5-minute TTL) — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-23
  - Batch API: TODO — provider-wide 50% discount is documented above, but exact per-model `gemini-4-carbon` Batch table availability/row was not directly verified (advanced/preview models can have feature limits); **engine treats `gemini-4-carbon` batch saving as $0 until verified** — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- **Mid** — Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens (global endpoint; output includes reasoning tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching (implicit only, prefixes `>= 4,096` tokens; explicit caching not supported): read $0.075 per 1M tokens (95% discount); write: no additional surcharge or storage fee as of 2026-12-23 (starting **Jan 12, 2027**, cache writes move to 1.25x base input = $1.875 per 1M for a guaranteed 5-minute TTL) — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-23
  - Batch API (50% off standard, documented as supported on `gemini-4-hydrogen`): input $0.75 / output $3.75 per 1M tokens (derived from official provider-wide 50% Batch discount; verify exact row on Batch tab if changed) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- **Small** — Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens (output includes thinking tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Prompt caching: read $0.03 per 1M tokens; storage $1.00 per 1M tokens per hour; write surcharge: TODO (not separately verified; **engine assumes no extra write discount/saving**) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
  - Batch API: TODO — provider-wide 50% discount is documented above, but exact per-model `gemini-3.5-flash-lite` Batch table row was not directly verified; **engine treats `gemini-3.5-flash-lite` batch saving as $0 until verified** — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- Notes:
  - Excluded models: `gemini-4-argon` (deprecated/shut down Dec 15, 2026; auto-routes to `gemini-4-carbon`), `gemini-3.8-flash` (introductory pricing ends Dec 31, 2026, doubling from $0.75/$3.75 to $1.50/$7.50 on Jan 1, 2027), and `gemini-2.5-flash-lite` (legacy tier; Google recommends newer Flash-Lite).
  - Model catalog reference: https://ai.google.dev/gemini-api/docs/models — checked 2026-12-23
  - Google Batch API docs note batch jobs continue using implicit caching without cache-write surcharges during the transition period.

---

## Mistral AI

- **Provider-wide Batch Processing policy:** Official Mistral Batch Processing docs state asynchronous batch jobs (24-hour window, `/v1/chat/completions`, `/v1/embeddings`, `/v1/fim/completions`, `/v1/moderations`, OCR, transcriptions) run at a **50% discount** off standard synchronous rates for GA models on La Plateforme, including the **Mistral Large**, **Mistral Small**, and **Ministral 3** families — https://docs.mistral.ai/capabilities/batch — checked 2026-12-23
- **Provider-wide Prompt Caching policy:** Official Mistral docs state prompt caching (via `prompt_cache_key`, 64-token blocks) bills cached prompt tokens at **10% of the model's standard input token price** unless specified otherwise on the pricing page. No separate cache-write surcharge is documented — https://docs.mistral.ai — checked 2026-12-23
- **Flagship** — Mistral Large 4 (`mistral-large-4-0`; alias `mistral-large-latest`): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-23
  - Prompt caching (`prompt_cache_key`, 64-token blocks): read $0.07 per 1M tokens (explicitly listed as 10% of standard input); no separate write surcharge documented — https://mistral.ai/pricing — checked 2026-12-23
  - Batch API (provider-wide 50% discount on GA models, incl. Mistral Large): input $0.35 / output $1.05 per 1M tokens — https://docs.mistral.ai/capabilities/batch — checked 2026-12-23
- **Mid** — Mistral Small 4 (`mistral-small-4-0-26-03`; alias `mistral-small-latest`): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-23
  - Prompt caching: TODO — not listed as a separate cached-input row on the official pricing matrix snippet (provider-wide docs describe 10% cached input generally, without an exhaustive per-model list); **engine treats `mistral-small-4-0-26-03` caching saving as $0 until verified** — https://mistral.ai/pricing — checked 2026-12-23
  - Batch API (provider-wide 50% discount on GA models, incl. Mistral Small): input $0.075 / output $0.30 per 1M tokens — https://docs.mistral.ai/capabilities/batch — checked 2026-12-23
- **Small** — Ministral 3 3B (`ministral-3b-2512`; alias `ministral-3b-latest`): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-23
  - Prompt caching: TODO — not listed as a separate cached-input row on the official pricing matrix snippet; **engine treats `ministral-3b-2512` caching saving as $0 until verified** — https://mistral.ai/pricing — checked 2026-12-23
  - Batch API (provider-wide 50% discount on GA models, incl. Ministral 3): input $0.05 / output $0.05 per 1M tokens — https://docs.mistral.ai/capabilities/batch — checked 2026-12-23
- Notes:
  - Excluded model: Mistral Medium 3.5 (phased out / superseded on the active API rate card).
  - Additional active compact variants seen on the rate card: Ministral 3 8B (`ministral-8b-2512`, $0.15/$0.15) and Ministral 3 14B (`ministral-14b-2512`, $0.20/$0.20).
  - Cache + Batch stackability: TODO — official docs do not explicitly confirm whether `prompt_cache_key` discounts stack inside Batch jobs; **engine treats any extra combined cache+batch saving as $0** (does not double-count).
  - Regional data-processing endpoints (US/EU) add a 1.1x multiplier; Priority tier (`service_tier="auto"`) applies a 1.75x multiplier.

---

## DeepSeek

- **Catalog note:** DeepSeek's official **Models & Pricing** page lists **only two public chat/reasoning API models**: `deepseek-v4-pro` and `deepseek-flash` — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23. No third active public model exists on the official page; TokenTrim does **not** invent a third tier. Legacy identifiers (`deepseek-v4-flash`, `deepseek-v4-flash-vision-exp`) are accepted aliases auto-routed to `DeepSeek-V4.1-Flash-1214` (not separate models).
- **Engine baseline rule (Peak vs. Off-Peak):** Peak hours apply **Monday to Friday only** (`01:00–04:00` and `06:00–10:00` UTC, excluding Chinese public holidays); weekends and all other hours are off-peak (50% lower).
  - **Current model = DeepSeek** (switching away): engine uses **off-peak** prices for the baseline so savings are not overstated.
  - **Recommended target = DeepSeek** (switching in): engine uses **peak** prices for the target so savings are not overstated.
  - **Staying on the same DeepSeek model** (current === target): engine uses **one price set (off-peak)** for both baseline and optimised so caching savings are not overstated. **Note:** spend may be understated for peak-hour traffic.
- **Flagship** — DeepSeek-V4-Pro (`deepseek-v4-pro`, backed by `DeepSeek-V4-Pro-0813`):
  - Standard / cache miss: **peak input $1.32 / output $3.96 per 1M tokens** (off-peak: input $0.66 / output $1.98 per 1M tokens) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Prompt caching (automatic context caching, cache hit): **peak read $0.044 per 1M tokens** (off-peak: $0.022 per 1M tokens); no separate cache-write surcharge documented — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Batch API: Not supported natively (no `/v1/batches` asynchronous batch endpoint in official API docs; **engine treats batch saving as $0**) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
- **Mid / Small** — DeepSeek-V4.1-Flash (`deepseek-flash`, backed by `DeepSeek-V4.1-Flash-1214`):
  - Standard / cache miss: **peak input $0.30 / output $1.20 per 1M tokens** (off-peak: input $0.15 / output $0.60 per 1M tokens) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Prompt caching (automatic context caching, cache hit): **peak read $0.006 per 1M tokens** (off-peak: $0.003 per 1M tokens); no separate cache-write surcharge documented — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
  - Batch API: Not supported natively (see note above; **engine treats batch saving as $0**) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23

---

## Together AI (Hosted Open-Weight)

- **Provider-wide Batch API policy:** Official Together AI docs state most serverless models support asynchronous batch jobs (`/v1/chat/completions`, 24-hour best-effort completion window), **but the 50% batch discount applies only to selected serverless models** (docs cite `openai/whisper-large-v3` and `nvidia/parakeet-tdt-0.6b-v3` as examples); **models not explicitly listed on the discount tier run at standard serverless rates** — https://docs.together.ai/docs/batch-inference — checked 2026-12-23
- **Provider-wide Prompt Caching policy:** Automatic, prefix-based prompt caching applies only to supported serverless models that explicitly publish a cached-input price column in the catalog (no special headers or write surcharge documented) — https://docs.together.ai/docs/prompt-caching — checked 2026-12-23
- **Flagship** — Kimi K3.1 Pro (`moonshotai/Kimi-K3.1-Pro`): input $2.00 / output $10.00 per 1M tokens (serverless, 1,048,576 context) — https://docs.together.ai/docs/serverless/models — checked 2026-12-23
  - Prompt caching (automatic prefix-based): read $0.20 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-23
  - Batch API: TODO — `moonshotai/Kimi-K3.1-Pro` is not explicitly confirmed on Together AI's 50% batch discount list; **engine treats batch saving as $0** (runs at standard serverless rates unless verified on discount tier) — https://docs.together.ai/docs/batch-inference — checked 2026-12-23
- **Mid** — GLM-5.3 (`zai-org/GLM-5.3`): input $1.26 / output $3.96 per 1M tokens (serverless, 1M context) — https://docs.together.ai/docs/serverless-models — checked 2026-12-23 *(replaces `deepseek-ai/DeepSeek-V4.1-Flash` to avoid repeating DeepSeek)*
  - Prompt caching (automatic prefix-based): read $0.234 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-23
  - Batch API: TODO — `zai-org/GLM-5.3` is not explicitly confirmed on Together AI's 50% batch discount list; **engine treats batch saving as $0** — https://docs.together.ai/docs/batch-inference — checked 2026-12-23
- **Small** — Qwen3.5 9B (`Qwen/Qwen3.5-9B`): input $0.17 / output $0.25 per 1M tokens (serverless, 262K context) — https://docs.together.ai/docs/serverless-models — checked 2026-12-23
  - Prompt caching: TODO — no explicit cached-input price column verified for `Qwen/Qwen3.5-9B` in the official serverless catalog; **engine treats caching saving as $0 until verified** — https://docs.together.ai/docs/prompt-caching — checked 2026-12-23
  - Batch API: Supported (`Qwen/Qwen3.5-9B` is used in Together AI's batch job tutorial); discount: TODO — not confirmed on the 50% discount list; **engine treats batch saving as $0** — https://docs.together.ai/docs/batch-inference — checked 2026-12-23
- Notes:
  - Additional verified non-DeepSeek active serverless models spotted on official `together.ai` pages (available for optional Phase 2 expansion): `zai-org/GLM-5.3-Flash` ($0.15 input / $0.03 cached input / $0.50 output per 1M), `zai-org/GLM-5.2` ($1.40 input / $0.26 cached input / $4.40 output per 1M), and `Qwen/Qwen4-Max` ($1.425 input / $0.07125 cached input / $4.275 output per 1M).
  - US-only geo-specific inference (`us-api.together.ai`) adds a 1.25x multiplier on standard, cached input, and output rates.
  - Batch job tutorial: https://docs.together.ai/docs/run-a-batch-job — checked 2026-12-23

---

## Remaining `TODO`s (Engine Treats Each as $0 Saving Until Verified)

1. **Google (`ai.google.dev/gemini-api/docs/pricing`):** Confirm exact per-model Batch API rows for `gemini-4-carbon` and `gemini-3.5-flash-lite`; confirm whether `gemini-3.5-flash-lite` has any cache-write surcharge; re-verify Gemini 4 cache-write rate after Jan 12, 2027 (announced 1.25x base input).
2. **Mistral (`mistral.ai/pricing`):** Confirm whether `mistral-small-4-0-26-03` and `ministral-3b-2512` publish a cached-input rate (10% of input); confirm whether prompt caching stacks inside Batch API jobs.
3. **Together AI (`docs.together.ai/docs/serverless/models` & `docs.together.ai/docs/batch-inference`):** Confirm whether `moonshotai/Kimi-K3.1-Pro`, `zai-org/GLM-5.3`, or `Qwen/Qwen3.5-9B` are on the 50% batch discount tier (unlisted models run at standard serverless rates). *(Note: `Qwen/Qwen3.5-9B` cached-input column confirmed `-` / unavailable on the live serverless catalog.)*

---

## Phase 2 Schema Notes (for `lib/pricing.ts`, not modified in Phase 1)

- `ModelPricing` currently models flat `inputPerMillionUsd`, `outputPerMillionUsd`, `cacheWritePerMillionUsd`, `cacheReadPerMillionUsd`, and `batchDiscountRatio`.
- Pricing nuances documented above to decide how to handle in Phase 2:
  - **Context-length tiers:** OpenAI (`> 272K` input) and Anthropic Haiku 5.5 (`> 100K` input).
  - **Cache write TTLs:** OpenAI (30m vs. 12h) and Anthropic (5m vs. 1h).
  - **Cache storage fee:** Google `gemini-3.5-flash-lite` ($1.00 / 1M tokens / hour).
  - **Peak vs. off-peak scheduling:** DeepSeek — peak applies Monday to Friday only (`01:00–04:00` and `06:00–10:00` UTC, excl. Chinese public holidays). Engine uses **off-peak** when leaving DeepSeek, **peak** when switching to DeepSeek, and **off-peak for both** when staying on the same DeepSeek model (note: spend may be understated for peak-hour traffic). No native Batch API.
  - **Batch + caching stackability (`batchStacksWithCaching`):** `true` only where an official page explicitly confirms stacking — OpenAI (`https://developers.openai.com/api/docs/pricing`, `https://developers.openai.com/api/docs/guides/batch`), Anthropic (`https://platform.claude.com/docs/en/about-claude/pricing`), and Google `gemini-4-hydrogen` (`https://ai.google.dev/gemini-api/docs/pricing`, `https://ai.google.dev/gemini-api/docs/batch-api`, capped at 95% off base input). `false` for Mistral (`TODO`), DeepSeek (no Batch API), Together AI (`TODO`), and Google models with unverified Batch rows.
  - **Regional surcharges:** Anthropic US-only (`1.1x`), Mistral regional (`1.1x`), Together AI US-only (`1.25x`).
