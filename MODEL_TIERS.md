# Model Quality Tiers

Quality tier placements (`frontier`, `mid`, `small`) for every active model in TokenTrim's catalog across all six task types (`chat`, `classification_extraction`, `summarisation`, `code_generation`, `rag_qa`, `agentic_multi_step`).

> **Source retrieval note:** Every URL below was **directly fetched over HTTP (`200 OK`) and inspected on 2026-12-23** (following all redirects to the final canonical URL). Where a page only lists pricing/specs or lacks task-specific quality/benchmark evidence supporting a tier placement, the placement is explicitly marked **`judgment call, unverified`**.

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
| Mistral Large 4 (`mistral-large-4-0`) | Mistral AI | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://docs.mistral.ai/models/mistral-large-4-0 |
| Mistral Small 4 (`mistral-small-4-0-26-03`) | Mistral AI | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| Ministral 3 3B (`ministral-3b-2512`) | Mistral AI | `small` | `small` | `small` | `small` | `small` | `small` | https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| DeepSeek-V4-Pro (`deepseek-v4-pro`) | DeepSeek | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://api-docs.deepseek.com/quick_start/pricing/ |
| DeepSeek-V4.1-Flash (`deepseek-flash`) | DeepSeek | `mid` | `mid` | `mid` | `mid` | `mid` | `small` | https://api-docs.deepseek.com/quick_start/pricing/ |
| Kimi K3 (`moonshotai/Kimi-K3`) | Together AI | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://docs.together.ai/docs/serverless/models |
| GLM-5.3 (`zai-org/GLM-5.3`) | Together AI | `mid` | `mid` | `mid` | `frontier` | `mid` | `frontier` | https://docs.together.ai/docs/inference/recommended-models |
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
*Replaced `https://mistral.ai/pricing` (did not list `Mistral Small 4` or `Ministral 3`) with individual official model pages on `docs.mistral.ai` (all opened `200 OK`).*

- **`mistral-large-4-0`** (`frontier` across all tasks): Page describes a **1050B total / 52B active** hybrid instruct-and-reasoning MoE, *"unifies instruction, reasoning, and agentic capabilities in a single model, state-of-the-art among open weights on cybersecurity, finance, and manufacturing, natively fluent in 160+ languages."* *(judgment call: treated as `frontier` alongside closed-source flagships despite open-weight framing; evaluate on your own prompts before migrating high-stakes traffic.)* Source: https://docs.mistral.ai/models/mistral-large-4-0
- **`mistral-small-4-0-26-03`** (`mid` across all tasks): Page describes a **119B total / 6.5B active** hybrid MoE that *"unifies Instruct, Magistral, and Devstral into one model with multimodal input."* *(judgment call: priced at $0.15/$0.60, much cheaper than proprietary `mid` peers, so it frequently wins `mid` downgrade recommendations.)* Source: https://docs.mistral.ai/models/mistral-small-4-0-26-03
- **`ministral-3b-2512`** (`small` across all tasks; page also lists alias `ministral-3-3b-25-12`): Page describes a **3B** open model bringing *"Best-in-class frontier AI to the edge."* Source: https://docs.mistral.ai/models/ministral-3-3b-25-12

### DeepSeek
*Updated to final canonical URL `https://api-docs.deepseek.com/quick_start/pricing/` (opened `200 OK`). This page lists technical specs, feature checkboxes, and pricing only — it does **not** publish quality tiers or benchmark comparisons.*

- **`deepseek-v4-pro`** (`frontier` across all tasks): **`judgment call, unverified`** — opened page confirms `DeepSeek-V4-Pro-0813`, 1M context, 384K max output, thinking mode, tool calls, and higher price ($1.32/$3.96 peak vs. Flash), but provides no benchmark or quality-tier evidence comparing it against other frontier models. Also note: page explicitly states Vision is **Not supported**. Source: https://api-docs.deepseek.com/quick_start/pricing/
- **`deepseek-flash`** (`mid` on `chat`, `classification_extraction`, `summarisation`, `rag_qa`, `code_generation`; `small` on `agentic_multi_step`): **`judgment call, unverified`** — opened page confirms `DeepSeek-V4.1-Flash-1214`, 1M context, 384K max output, thinking mode, tool calls, Vision supported, and banner noting *"comprehensive enhancement of agent capabilities, focusing on long-horizon complex tasks."* No benchmark scores or tier comparison appear on the page; keeping `agentic_multi_step` at `small` is an unverified conservative judgment call. Source: https://api-docs.deepseek.com/quick_start/pricing/

### Together AI (Hosted Open-Weight)
*Replaced 308-redirecting `https://docs.together.ai/docs/serverless-models` with `https://docs.together.ai/docs/serverless/models` (catalog/pricing only) and `https://docs.together.ai/docs/inference/recommended-models` (use-case recommendations), both opened `200 OK`.*

- **`moonshotai/Kimi-K3`** (`frontier` across all tasks): **`judgment call, unverified`** — `https://docs.together.ai/docs/serverless/models` confirms the model exists (`1048576` context, `$3.00` input / `$0.30` cached / `$15.00` output), but provides no capability or benchmark evidence. The opened `recommended-models` page recommends `moonshotai/Kimi-K3.1-Pro` (not `Kimi-K3`) for Chat and Reasoning. Source: https://docs.together.ai/docs/serverless/models
- **`zai-org/GLM-5.3`** (`mid` on `chat`, `classification_extraction`, `summarisation`, `rag_qa`; `frontier` on `code_generation` and `agentic_multi_step`): Opened `recommended-models` page explicitly lists `zai-org/GLM-5.3` as the recommended model for **Coding agents** and as an alternative for **Chat** and **Reasoning**. *(judgment call: kept general non-coding tasks conservatively at `mid` since no cross-provider benchmark scores appear on that page.)* Source: https://docs.together.ai/docs/inference/recommended-models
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
