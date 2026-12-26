# Go-To-Market Plan

## Target User

**Head of Engineering or Technical Co-founder at a 10–60 person B2B SaaS company** (post-Seed to Series A) spending **$2,000–$30,000/month** on pay-per-token LLM APIs. They already shipped AI features into production on one flagship model and now own the cloud/API budget alongside shipping roadmap work.

*(Our three interviews in `CUSTOMER_CONVERSATIONS.md` showed a key filter: developers on flat-rate ChatGPT Plus, Claude Pro, or bundled Google AI Pro subscriptions feel cost as rate limits, not API bills. GTM must explicitly target teams paying per token.)*

## The Trigger Moment

They need TokenTrim right after one of three moments: a monthly OpenAI/Anthropic invoice jumps past last quarter's budget, a finance lead or investor asks why gross margin dipped on AI features, or a new batch/agent feature scales traffic 5×. They search terms like *"cut OpenAI API bill"*, *"Claude vs GPT API cost calculator"*, *"prompt caching savings estimator"*, and *"when to use batch API vs standard"*.

## Where They Spend Time Online

- **Communities:** Hacker News (`Show HN`), `r/LocalLLaMA`, `r/LLMDevs`, and engineering-lead threads on X.
- **Newsletters:** *The Pragmatic Engineer*, *Latent Space*, *TLDR AI*, and *ByteByteGo*.
- **Discord servers:** Latent Space, OpenAI Developers, Anthropic Developers, and Together AI.
- **X lists:** Applied-AI engineers sharing latency/cost benchmarks, LLM router maintainers, and Seed-stage CTOs posting monthly infrastructure bills.

## First 100 Users in 30 Days ($0 Paid Budget)

1. **Days 1–5 (Seed & feedback):** Share the live link with 15 founders/CTOs running real API workloads via warm DMs and Slack/alumni groups. Ask them to run one workload and share a friction point—target 15 users.
2. **Days 6–12 (Show HN + X breakdown thread):** Publish a `Show HN` post titled *"TokenTrim – Deterministic LLM API cost breakdown (no login, no AI in the math)"* paired with an X thread showing one real, anonymized breakdown (clearly labeled as an example) demonstrating why lever order prevents double-counting. Target 45 users.
3. **Days 13–22 (Targeted community replies & newsletter pitches):** Answer "why is our LLM bill so high?" threads on Reddit/Discord with honest, model-specific math and a link to TokenTrim; pitch a short blurb to *TLDR AI* and *Latent Space*. Target 25 users.
4. **Days 23–30 (Share-link loop & follow-up):** Every saved report generates an anonymized `/r/[id]` URL with a `1200×630` Open Graph card so engineers can drop it straight into `#eng-infra` Slack channels or leadership docs. Follow up manually with early users for a second share. Target 15 users.

## Meterline-Only Distribution Channel

**Quarterly "Committed-Capacity Readiness Audit" inside Meterline's outbound and existing customer renewals.** When a prospect tells Meterline's sales team *"we're spending $10k/mo on frontier models,"* the rep sends a pre-configured TokenTrim link before the pricing call. TokenTrim strips the guesswork *and* shows how much savings exist before Meterline's 20% discount—turning a defensive sales claim into an auditable, self-serve worksheet competitors without a routing gateway and committed-capacity offer cannot credibly match.

## Good Week-1 Targets (Hypotheses — Not Actual Results)

- **150+** unique visitors
- **40+** valid custom workloads calculated (excluding the default example)
- **8–12** emails captured (`20–30%` of custom runs)
- **5+** public `/r/[id]` links opened by a second viewer (early Slack-sharing signal)
- **1–2** high-savings (`>$1,000/mo`) call requests
