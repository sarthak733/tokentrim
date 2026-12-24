# Model Quality Tiers

Quality tier placements (`frontier`, `mid`, `small`) for every active model in TokenTrim's catalog across all six task types (`chat`, `classification_extraction`, `summarisation`, `code_generation`, `rag_qa`, `agentic_multi_step`).

> **Source retrieval note:** Every URL below was **directly fetched over HTTP (`200 OK`) and inspected on 2026-12-23** (following all redirects to the final canonical URL). Where a page only lists pricing/specs or lacks task-specific quality/benchmark evidence supporting a tier placement, the placement is explicitly marked **`judgment call, unverified`**.
>
> **Scope limitation:** Public benchmark evidence below (Artificial Analysis and Hugging Face model cards) is **mostly agentic, coding, and reasoning benchmarks**. Therefore, tier placements for **`chat`**, **`summarisation`**, and **`classification_extraction`** across the catalog are **judgment calls** based on provider positioning and general capability tier rather than task-specific leaderboards.
>
> **Effort levels:** Artificial Analysis Intelligence Index v5.1 reference scores (checked **2026-12-23** on https://artificialanalysis.ai/leaderboards/models) are evaluated at **`Max`** effort for Claude Opus 5.6 (`65`), Claude Fable 5.2 (`62`), GPT-6.3 Astra (`61`), Claude Sonnet 5.6 (`59`), GPT-6.2 Sol (`54`), Kimi K3.1 Pro (`43`), DeepSeek V4.1 Flash 1214 (`38`), Claude Haiku 5.5 (`34`), and GPT-6 Luna (`24`); **`High`** effort for Gemini 4 Carbon (`55`) and Mistral Large 4 (`24`); and **`Xhigh`** effort for Gemini 4 Hydrogen (`50`). Individual benchmark comparisons below note the effort level for each model.

---

## Tier Classification Rule

- **`frontier`:** Current flagship models scoring **`>= 55`** on **AA Intelligence Index v5.1** (checked 2026-12-23): `Claude Opus 5.6` (`Max` = `65`), `Claude Fable 5.2` (`Max` = `62`), `GPT-6.3 Astra` (`Max` = `61`), and `Gemini 4 Carbon` (`High` = `55`). *(Exception noted as a judgment call: `Claude Sonnet 5.6`, `Max` = `59`, is kept `mid` to match Anthropic's official mid-tier positioning.)*
- **`mid`:** Balanced production models and leading open-weight models scoring roughly **`35–54`** on **AA Intelligence Index v5.1** (`GPT-6.2 Sol` `Max` = `54`, `Gemini 4 Hydrogen` `Xhigh` = `50`, `Kimi K3.1 Pro` `Max` = `43`, `DeepSeek V4.1 Flash 1214` `Max` = `38`), plus models without a v5.1 score that trail `mid` anchors like `Kimi K3.1 Pro` across shared independent benchmarks (`DeepSeek-V4-Pro-0813`, `GLM-5.3`).
- **`small`:** High-volume, latency-sensitive, or edge models scoring **`<= 34`** on **AA Intelligence Index v5.1** (`Claude Haiku 5.5` `Max` = `34`, `GPT-6 Luna` `Max` = `24`, `Mistral Large 4` `High` = `24`), models with very low scores across shared benchmarks (`Mistral Small 4` `Reasoning`: `0.0%` on TB 4.1 / FrontierCode 2.0 / CritPt v2), or official small/edge models without a v5.1 score (`Gemini 3.5 Flash-Lite`, `Ministral 3 3B`, `Qwen3.5 9B`).
- **Consistency rule:** No model may be placed in a higher tier than another model that beats it across the shared independent benchmarks for that task. (This rule moved `zai-org/GLM-5.3` down from `frontier` to `mid` to match `moonshotai/Kimi-K3.1-Pro`, and removed the earlier `mid` exception for `mistral-large-4-0` and `mistral-small-4-0-26-03`.)

---

## Tier Matrix

| Model (`modelId`) | Provider | `chat` | `classification_extraction` | `summarisation` | `code_generation` | `rag_qa` | `agentic_multi_step` | Opened Official Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra (`gpt-6.3-astra`) | OpenAI | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://developers.openai.com/api/docs/models |
| GPT-6.2 Sol (`gpt-6.2-sol`) | OpenAI | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://developers.openai.com/api/docs/models |
| GPT-6 Luna (`gpt-6-luna`) | OpenAI | `small` | `small` | `small` | `small` | `small` | `small` | https://developers.openai.com/api/docs/models |
| Claude Fable 5.2 (`claude-fable-5-2`) | Anthropic | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://platform.claude.com/docs/en/models/overview |
| Claude Opus 5.6 (`claude-opus-5-6`) | Anthropic | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://platform.claude.com/docs/en/models/overview |
| Claude Sonnet 5.6 (`claude-sonnet-5-6`) | Anthropic | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://platform.claude.com/docs/en/models/overview |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | Anthropic | `small` | `small` | `small` | `small` | `small` | `small` | https://platform.claude.com/docs/en/models/overview |
| Gemini 4 Carbon (`gemini-4-carbon`) | Google | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://aistudio.google.com/docs/models |
| Gemini 4 Hydrogen (`gemini-4-hydrogen`) | Google | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://aistudio.google.com/docs/models/gemini-4-hydrogen |
| Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | Google | `small` | `small` | `small` | `small` | `small` | `small` | https://aistudio.google.com/docs/models/gemini-3.5-flash-lite |
| Mistral Large 4 (`mistral-large-4-0`) | Mistral AI | `small` | `small` | `small` | `small` | `small` | `small` | https://artificialanalysis.ai/models/mistral-large-4 |
| Mistral Small 4 (`mistral-small-4-0-26-03`) | Mistral AI | `small` | `small` | `small` | `small` | `small` | `small` | https://artificialanalysis.ai/models/mistral-small-4 |
| Ministral 3 3B (`ministral-3b-2512`) | Mistral AI | `small` | `small` | `small` | `small` | `small` | `small` | https://artificialanalysis.ai/models/ministral-3-3b |
| DeepSeek-V4-Pro (`deepseek-v4-pro`) | DeepSeek | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://artificialanalysis.ai/models/deepseek-v4-pro |
| DeepSeek-V4.1-Flash (`deepseek-flash`) | DeepSeek | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://artificialanalysis.ai/models/deepseek-v4-1-flash |
| Kimi K3.1 Pro (`moonshotai/Kimi-K3.1-Pro`) | Together AI | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://artificialanalysis.ai/models/kimi-k3-1-pro |
| GLM-5.3 (`zai-org/GLM-5.3`) | Together AI | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://artificialanalysis.ai/models/glm-5-3 |
| Qwen3.5 9B (`Qwen/Qwen3.5-9B`) | Together AI | `small` | `small` | `small` | `small` | `small` | `small` | https://docs.together.ai/docs/inference/recommended-models |

---

## Per-Model Evidence & Judgment Calls

### OpenAI
*Replaced `https://developers.openai.com/api/docs/pricing` (pricing table only) with `https://developers.openai.com/api/docs/models` (opened `200 OK`, describes all three tiers directly). Removed earlier benchmark claims not present on the opened page.*

- **`gpt-6.3-astra`** (`frontier` across all tasks): Page states *"Our flagship model for your hardest projects"* and *"our flagship model for complex reasoning and coding."* Source: https://developers.openai.com/api/docs/models
- **`gpt-6.2-sol`** (`mid` across all tasks): Page states *"Our go-to model for everyday work, from coding to powering agents at scale"* and *"balance intelligence and cost."* *(judgment call: applied uniformly across classification, summarisation, and RAG because no per-task benchmark breakdown appears on this page.)* Source: https://developers.openai.com/api/docs/models
- **`gpt-6-luna`** (`small` across all tasks): Page states *"most efficient model for focused, high-volume tasks"* and *"cost-sensitive, high-volume workloads."* Source: https://developers.openai.com/api/docs/models

### Anthropic
*Replaced redirect `https://platform.claude.com/docs/en/about-claude/models` with final canonical URL `https://platform.claude.com/docs/en/models/overview` (opened `200 OK`).*

- **`claude-fable-5-2`** (`frontier` across all tasks): Page states *"For demanding reasoning and long-horizon agentic work, or when your evals on Claude Opus 5.6 at higher effort still fall short."* Source: https://platform.claude.com/docs/en/models/overview
- **`claude-opus-5-6`** (`frontier` across all tasks): Page states *"For long-running agentic coding and knowledge work."* Source: https://platform.claude.com/docs/en/models/overview
- **`claude-sonnet-5-6`** (`mid` across all tasks): Page states *"The best combination of speed and intelligence."* Source: https://platform.claude.com/docs/en/models/overview
- **`claude-haiku-5-5`** (`small` across all tasks): Page states *"For high-volume, latency-sensitive tasks such as classification, extraction, and routing."* Source: https://platform.claude.com/docs/en/models/overview

### Google (Gemini API)
*Replaced redirect `https://ai.google.dev/gemini-api/docs/models` with final canonical URL `https://aistudio.google.com/docs/models` (opened `200 OK`), and linked individual pages for Hydrogen and Flash-Lite where their descriptions actually live.*

- **`gemini-4-carbon`** (`frontier` across all tasks): Page states *"Our strongest reasoning model for complex software engineering, multimodal knowledge work, science, and cybersecurity defense."* Source: https://aistudio.google.com/docs/models
- **`gemini-4-hydrogen`** (`mid` across all tasks): Page states *"with speed and efficiency for everyday coding and agentic workflows."* *(judgment call: placed `mid` across all 6 tasks because this page compares speed/efficiency qualitatively rather than publishing per-task benchmarks.)* Source: https://aistudio.google.com/docs/models/gemini-4-hydrogen
- **`gemini-3.5-flash-lite`** (`small` across all tasks): Page states *"low-latency, cost-effective multimodal model optimized for high-throughput, low-cost execution for subagent tasks and document parsing... simple data extraction, and applications where latency and API cost are the primary constraints."* Source: https://aistudio.google.com/docs/models/gemini-3.5-flash-lite

### Mistral AI
*Opened live Artificial Analysis pages (`200 OK`, checked **2026-12-24**) and official Mistral model docs (`200 OK`, checked **2026-12-23**).*

- **`mistral-large-4-0`** (released October 29, 2026; **`small` across all tasks** — moved from `mid` after removing unjustified exception):
  - **Artificial Analysis** (**`High` effort**, checked 2026-12-24): https://artificialanalysis.ai/models/mistral-large-4 — **AA Intelligence Index v5.1: `24`** (`#15 / 18`; tied with `GPT-6 Luna` `Max` = `24`, 10 pts below `Claude Haiku 5.5` `Max` = `34`, 14 pts below `DeepSeek-V4.1-Flash-1214` `Max` = `38`); Terminal-Bench 4.1: `24.7%`; Terminal-Bench 4.0: `24.7%`; Terminal-Bench-Science 0.1: `4.3%`; FrontierCode-AA 2.0: `15.0%`; AutomationBench-AA v1.5: `58.8%`; HLE-Diamond: `17.3%`; CritPt v2 (Hard Subset): `27.0%`; AA-Briefcase v1.1: `1343`; AA-Omniscience v1.1 Accuracy: `26.00%` (Non-Hallucination: `71.80%`).
  - **Official model page** (checked 2026-12-23): https://docs.mistral.ai/models/mistral-large-4-0 — 1050B total / 52B active MoE.
  - **Rationale:** Under the tier rule (`small <= 34`), `AA Intelligence Index v5.1 = 24` places `mistral-large-4-0` firmly in `small`; the earlier `mid` exception is not justified against `DeepSeek-V4.1-Flash-1214` (`38`, `mid`). Placements for `chat`, `summarisation`, and `classification_extraction` are judgment calls.
- **`mistral-small-4-0-26-03`** (released March 16, 2026; **`small` across all tasks** — moved down from `mid`, **`judgment call`**):
  - **Artificial Analysis** (**`Reasoning` effort**, checked 2026-12-24): https://artificialanalysis.ai/models/mistral-small-4 — AA Intelligence Index v5.1: `N/A` (not published); Terminal-Bench 2.1: `21.0%`; Humanity's Last Exam: `9.9%`; GPQA Diamond: `76.9%`; SciCode: `38.8%`; AA-Briefcase v1.1: `250`; GDPval-AA v2.1: `375`; HLE-Diamond: `4.4%`; AutomationBench-AA v1.5: `0.6%`; Terminal-Bench 4.1: `0.0%`; Terminal-Bench 4.0: `0.0%`; Terminal-Bench-Science 0.1: `0.0%`; FrontierCode-AA 2.0: `0.0%`; CritPt v2 (Hard Subset): `0.0%`.
  - **Official model page** (checked 2026-12-23): https://docs.mistral.ai/models/mistral-small-4-0-26-03 — 119B total / 6.5B active MoE.
  - **Rationale:** **`judgment call`** because no AA Intelligence Index v5.1 score is published. Relying on the broader benchmark set rather than `0.0%` scores alone, `mistral-small-4-0-26-03` still trails `mid` anchors sharply across `Terminal-Bench 2.1` (`21.0%` vs. `DeepSeek-V4-Pro-0813` = `78.7%`, `GLM-5.3` = `83.9%`), `Humanity's Last Exam` (`9.9%` vs. `41.0%` / `42.3%` / `52.5%`), `GPQA Diamond` (`76.9%` vs. `92.8%` / `91.7%`), and `AA-Briefcase v1.1` (`250` vs. `1250–1662`). Placements for `chat`, `summarisation`, and `classification_extraction` are also judgment calls.
- **`ministral-3b-2512`** (released December 2, 2025; **`small` across all tasks**; alias `ministral-3-3b-25-12`):
  - **Artificial Analysis** (checked 2026-12-24): https://artificialanalysis.ai/models/ministral-3-3b — AA Intelligence Index v5.1: `N/A`; Terminal-Bench 4.1: `0.0%`; GPQA Diamond: `35.8%`; SciCode: `15.3%`; LiveCodeBench: `24.7%`; AA-Briefcase v1.1: `0`; GDPval-AA v2.1: `42`.
  - **Official model page** (checked 2026-12-23): https://docs.mistral.ai/models/ministral-3-3b-25-12 — 3B open edge model.

### DeepSeek
*Opened live Artificial Analysis pages (`200 OK`, checked **2026-12-23**) and official Hugging Face model cards (`200 OK`, checked **2026-12-23**).*

- **`deepseek-v4-pro`** (`DeepSeek-V4-Pro-0813`, released August 13, 2026; **`mid` across all tasks** — moved down from `frontier`):
  - **Artificial Analysis** (**`Max` effort**, checked 2026-12-23): https://artificialanalysis.ai/models/deepseek-v4-pro — AA Intelligence Index v5.1: `N/A`; Terminal-Bench 4.1: `14.1%`; Terminal-Bench-Science 0.1: `5.7%`; FrontierCode-AA 2.0: `17.1%`; HLE-Diamond: `19.5%`; CritPt v2 (Hard Subset): `23.5%`; AutomationBench-AA v1.5: `52.7%`; AA-Briefcase v1.1: `1250`; AA-Omniscience v1.1 Accuracy: `45.20%` (Non-Hallucination: `5.90%`); Terminal-Bench 2.1: `78.7%`; GPQA Diamond: `92.8%`; Humanity's Last Exam: `41.0%`; SciCode: `51.0%`; GDPval-AA v2.1: `1463`.
  - **Official HF model card** (**`max` reasoning effort**, `temperature = 1.0`, `top_p = 0.95`, checked 2026-12-23): https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro-0813 — HLE (wo / w tools): `42.7 / 60.0`; Terminal Bench 2.1: `87.9`; DeepSWE: `62.7`; NL2Repo: `61.5`; Cybergym: `83.3`; Toolathlon-Verified: `74.1`.
  - **Rationale:** Moved from `frontier` to `mid` because on Dec 2026 coding/agentic suites it trails the newer `DeepSeek-V4.1-Flash-1214` substantially. Placements for `chat`, `summarisation`, and `classification_extraction` are judgment calls (benchmark evidence is mostly agentic/coding/reasoning). Also note: Vision is not supported.
- **`deepseek-flash`** (`DeepSeek-V4.1-Flash-1214`, released December 2026; **`mid` across all tasks** — raised `agentic_multi_step` from `small` to `mid`):
  - **Artificial Analysis** (**`Max` effort**, checked 2026-12-23): https://artificialanalysis.ai/models/deepseek-v4-1-flash — **AA Intelligence Index v5.1: `38`** (#2/16 open-weights >150B; vs. `Claude Haiku 5.5` `Max` = `34`, `GPT-6 Luna` `Max` = `24`, `Gemini 4 Hydrogen` `Xhigh` = `50`, `GPT-6.2 Sol` `Max` = `54`, `Claude Sonnet 5.6` `Max` = `59`, `GPT-6.3 Astra` `Max` = `61`, `Claude Opus 5.6` `Max` = `65`); Terminal-Bench 4.1: `53.0%`; Terminal-Bench-Science 0.1: `30.5%`; FrontierCode-AA 2.0: `28.4%`; HLE-Diamond: `33.1%`; CritPt v2 (Hard Subset): `42.0%`; AutomationBench-AA v1.5: `75.8%`; AA-Briefcase v1.1: `1632`; AA-Omniscience v1.1 Accuracy: `38.77%` (Non-Hallucination: `35.82%`).
  - **Official HF model card** (Claude Code harness, checked 2026-12-23): https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 — Terminal-Bench 4.1: `61.1`; Terminal-Bench Science 0.1: `46.5`; SWE-sweep: `13.1`; OSWorld V2.1 (offline 82-task subset): `83.3*`; THU-ResearchMath: `65.7`.
  - **Rationale:** Outperforms `DeepSeek-V4-Pro-0813` across modern agentic/coding benchmarks and scores `38` on AA Intelligence Index v5.1 (above `Claude Haiku 5.5` at `34`, below `Gemini 4 Hydrogen` at `50`). Placements for `chat`, `summarisation`, and `classification_extraction` are judgment calls.

### Together AI (Hosted Open-Weight)
*Opened live Artificial Analysis + official Hugging Face pages and Together AI recommended-models docs (`200 OK`, checked **2026-12-23**).*

- **`moonshotai/Kimi-K3.1-Pro`** (released October 23, 2026; **proposed `mid` across all tasks** — replaces `moonshotai/Kimi-K3`, available on Together AI serverless at `$2.00` input / `$0.20` cached / `$10.00` output, 1,048,576 context: https://docs.together.ai/docs/serverless/models):
  - **Artificial Analysis** (**`Max` effort**, checked 2026-12-23): https://artificialanalysis.ai/models/kimi-k3-1-pro — **AA Intelligence Index v5.1: `43`** (`Max` effort, `#1 / 16` open-weights >150B; vs. `DeepSeek-V4.1-Flash-1214` `Max` = `38`, `Claude Haiku 5.5` `Max` = `34`, `Gemini 4 Hydrogen` `Xhigh` = `50`, `GPT-6.2 Sol` `Max` = `54`, `Gemini 4 Carbon` `High` = `55`, `Claude Sonnet 5.6` `Max` = `59`, `GPT-6.3 Astra` `Max` = `61`, `Claude Fable 5.2` `Max` = `62`, `Claude Opus 5.6` `Max` = `65`); Terminal-Bench 4.1: `68.2%`; Terminal-Bench-Science 0.1: `34.3%`; FrontierCode-AA 2.0: `25.5%`; HLE-Diamond: `37.3%`; CritPt v2 (Hard Subset): `39.0%`; AutomationBench-AA v1.5: `73.2%`; AA-Briefcase v1.1: `1662`; AA-Omniscience v1.1 Accuracy: `48.93%` (Non-Hallucination: `62.66%`); GDPval-AA v2.1: `1857`; Humanity's Last Exam: `52.5%`; SciCode: `60.8%`; AA-LCR v1.1: `86.3%`; MMMU-Pro: `84%`.
  - **Official HF model card** (**`max` reasoning effort**, `temperature = 1.0`, `top_p = 0.95`, checked 2026-12-23): https://huggingface.co/moonshotai/Kimi-K3.1-Pro — Terminal-Bench 4.0: `65.7` (vs. `GLM-5.3` `max` = `41.8`); Terminal-Bench-Science 0.1: `38.1` (vs. `GLM-5.3` `max` = `8.1`); SWE Marathon v1.1: `51.7`; DeepSWE v1.1: `75.5` (vs. `GLM-5.3` `max` = `66.9`); HLE-Full w/ tools: `70.0` (vs. `GLM-5.3` `max` = `62.5`); BrowseComp: `92.1`.
  - **Together AI recommended models** (checked 2026-12-23): https://docs.together.ai/docs/inference/recommended-models — #1 recommended model for **Chat** and **Reasoning**; alternative for **Coding agents**.
  - **Rationale:** Proposed `mid` across all 6 tasks because AA Intelligence Index v5.1 = `43` (`Max` effort) sits above `DeepSeek-V4.1-Flash-1214` (`38`) and `Claude Haiku 5.5` (`34`), yet below `Gemini 4 Hydrogen` (`50`, `Xhigh`), `GPT-6.2 Sol` (`54`, `Max`), and every current `frontier` model (`55–65`). *(Alternative to consider: split placement with `code_generation`/`agentic_multi_step` = `frontier` based on `Terminal-Bench 4.1 = 68.2%` and `DeepSWE v1.1 = 75.5` beating `GLM-5.3`.)* Placements for `chat`, `summarisation`, and `classification_extraction` are judgment calls.
- **`zai-org/GLM-5.3`** (**`mid` across all tasks** — moved `code_generation` and `agentic_multi_step` down from `frontier` for consistency with `moonshotai/Kimi-K3.1-Pro`):
  - **Artificial Analysis** (**`Max` effort**, checked 2026-12-23): https://artificialanalysis.ai/models/glm-5-3 — AA Intelligence Index v5.1: `N/A`; Terminal-Bench 4.1: `40.9%` (vs. `Kimi-K3.1-Pro` `Max` = `68.2%`); Terminal-Bench 4.0: `41.9%` (vs. `67.2%`); Terminal-Bench-Science 0.1: `9.5%` (vs. `34.3%`); FrontierCode-AA 2.0: `21.6%` (vs. `25.5%`); FrontierCode 1.1: `40.1%` (vs. `47.1%`); HLE-Diamond: `17.9%` (vs. `37.3%`); Humanity's Last Exam: `42.3%` (vs. `52.5%`); SciCode: `59.0%` (vs. `60.8%`); CritPt v2 (Hard Subset): `33.5%` (vs. `39.0%`); GDPval-AA v2.1: `1665` (vs. `1857`); AA-Briefcase v1.1: `1491` (vs. `1662`); AA-Omniscience v1.1 Accuracy: `32.33%` (Non-Hallucination: `61.13%`, vs. `48.93%` / `62.66%`); AA-LCR v1.1: `79.7%` (vs. `86.3%`).
  - **Official HF model card** (**`max` reasoning effort**, checked 2026-12-23): https://huggingface.co/zai-org/GLM-5.3 — Terminal-Bench 3.0: `28.3`; DeepSWE v1.1: `66.9`; CyberGym: `84.5`; HLE w/ tools: `62.5`; GDPval-AA v2: `1769`.
  - **Together AI recommended models** (checked 2026-12-23): https://docs.together.ai/docs/inference/recommended-models — recommended model for **Coding agents** and alternative for **Chat** and **Reasoning**.
  - **Rationale:** Under the consistency rule, `GLM-5.3` trails `Kimi-K3.1-Pro` (`mid`) on every single shared Artificial Analysis benchmark above (all evaluated at `Max` effort), so it cannot be placed above `Kimi-K3.1-Pro` on `code_generation` or `agentic_multi_step`. Placements for `chat`, `summarisation`, and `classification_extraction` are judgment calls.
- **`Qwen/Qwen3.5-9B`** (`small` across all tasks): Opened `recommended-models` page explicitly lists `Qwen/Qwen3.5-9B` as the recommended model for **Small and fast**. Source: https://docs.together.ai/docs/inference/recommended-models

---

## Routing Easy-Request Split Assumptions (`ROUTING_EASY_SHARE_BY_TASK`)

Used by the deterministic engine when comparing routing vs. downgrade (`judgment calls` — editable in `lib/tiers.ts`):

| Task Type | Easy Share Routed to Small | Allowed on `must_stay_frontier`? | Rationale |
| --- | ---: | --- | --- |
| `classification_extraction` | `70%` | Yes *(optional trade-off)* | Most inputs are unambiguous labels/fields; hard edge cases stay on current model. |
| `summarisation` | `50%` | Yes *(optional trade-off)* | Short/structured summaries are routine; dense multi-doc inputs stay on current model. |
| `rag_qa` | `40%` | Yes *(optional trade-off)* | Fact-lookup queries with clear retrieved chunks are easy; multi-hop synthesis stays on current model. |
| `chat` | `40%` | Yes *(optional trade-off)* | Greetings, FAQs, and simple follow-ups route cheaply; nuanced conversations stay on current model. |
| `code_generation` | `25%` | **No** (`0%`) | Small boilerplate edits are easy, but `must_stay_frontier` forbids routing code generation. |
| `agentic_multi_step` | `15%` | **No** (`0%`) | Most multi-step tool loops compound errors quickly; `must_stay_frontier` forbids routing. |
