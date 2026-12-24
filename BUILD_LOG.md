## Day 1 — 2026-12-22
**Hours worked:** 1
**Shipped today:** No code. Read the brief and made a day-wise plan with Claude's help.
**Learned:** Cost math has to be deterministic code, with the LLM used only for plain-English intake. The submission needs exact file names, real customer conversations and commits on at least 5 days.
**Stuck on:** Figuring out how the pricing levers interact without counting the same saving twice.
**Tomorrow:** Project setup, CI, pricing research and the cost engine.

## Day 2 — 2026-12-23
**Hours worked:** 2
**Shipped today:** Scaffolded TokenTrim (Next.js 16, strict TypeScript, Tailwind CSS v4, Vitest, ESLint, GitHub Actions CI in `3207c41`). Verified official pricing for 6 providers (OpenAI, Anthropic, Google, Mistral AI, DeepSeek, Together AI) with exact API model IDs, caching/batch rules, and `TODO` markers for unverified levers in `PRICING_SOURCES.md` (`0f806a3`). Implemented `lib/pricing.ts`, `lib/tiers.ts`, and pure deterministic `lib/engine.ts` with non-double-counting lever order (downgrade OR routing, caching with write/storage costs, stackable-only batch, separate 20% Meterline commitment), long-context thresholds, DeepSeek peak/off-peak asymmetry, and 13 passing tests (`87962c1`, `6928bee`). Audited every URL in `MODEL_TIERS.md` directly over HTTP (`200 OK`), replaced `moonshotai/Kimi-K3` with `moonshotai/Kimi-K3.1-Pro`, and re-tiered `deepseek-v4-pro`, `deepseek-flash`, `mistral-large-4-0`, and `zai-org/GLM-5.3` using live Artificial Analysis and Hugging Face benchmark evidence (`c2a8c6d`).
**Learned:** Opening every cited URL directly caught real issues that search summaries missed — `docs.together.ai/docs/serverless-models` returned a 308 redirect, `mistral.ai/pricing` omitted Mistral Small 4 and Ministral 3, `Qwen/Qwen3.5-9B` has no cached-input price (`-`), and live Artificial Analysis benchmarks showed `DeepSeek-V4.1-Flash-1214` outperforming `DeepSeek-V4-Pro-0813` and `Kimi-K3.1-Pro` outperforming `GLM-5.3` across shared coding/agentic suites.
**Stuck on:** Some provider docs do not publish per-model Batch API rows (Google `gemini-4-carbon`, `gemini-3.5-flash-lite`; Together AI discount tier) or Mistral Small 4 / Ministral 3 cached-input pricing and cache+batch stackability. Kept all unverified levers as `TODO` so the engine treats those savings as `$0` rather than guessing.
**Tomorrow:** Build the workload input form (persisted across reloads) and the plain-English intake endpoint with Zod schema validation, graceful fallback, and bounded daily spend cap.
