# Landing Copy

## Hero

- **Headline (9 words):** Stop overpaying for every LLM API request you ship.
- **Subheadline (23 words):** Enter your workload or describe it in plain English. Get deterministic savings math across six providers — no login, no double-counted levers.

## Primary CTA

- **Primary button:** Calculate my savings
- **Secondary link:** Describe my workload in plain English ↓

*(Note: After results appear, high-savings users `> $1,000/mo` see **"Request a call with Meterline"**; low/zero-savings users `< $50/mo` see **"Tell me when prices drop"**.)*

## Social Proof *(MOCKED — placeholder copy only, not real customers or metrics)*

> **Label: MOCKED.** Do not publish on production without replacing with verified customer quotes and logos.

- *"[Mocked logo row]: Acme Support · Northwind Docs · Kestrel AI · Ledgerly"*
- *"[Mocked quote] 'We didn't realize our nightly ticket tagger was paying flagship prices for classification work. Seeing caching and batch math without double-counting made it easy to share with our CTO.'"* — **Placeholder Name, VP Engineering at MockCo (mocked)**
- *"[Mocked stat] Teams running TokenTrim typically spot 20–55% in avoidable API spend (mocked placeholder — no live benchmark data yet)."*

## FAQ

### 1. Is my data stored?

Form inputs are saved in your browser (`localStorage`) so reloads keep your draft. If you use the optional plain-English AI intake, that description is sent to **Google Gemini** (`gemini-3.5-flash-lite`) via our server to extract structured fields — it is not used to compute prices. Only when you submit the save/email form are your workload and results stored on our Supabase server: the public report link (`/r/[id]`) strips your email, company name, role, spend band, custom workload labels, and AI intake notes (showing `Workload 1`, `Workload 2`, etc.), while your email and optional details stay in a separate private table.

### 2. How accurate is this?

Every dollar figure comes from deterministic code using official per-1M-token rates checked on **2026-12-23** across six providers ([`PRICING_SOURCES.md`](PRICING_SOURCES.md)). Any caching or batch discount we could not verify on an official page is marked `TODO` and counted as **$0** so savings are never inflated. Treat the output as a planning estimate: real bills vary with prompt-cache hit rates (we default to 90%), traffic distribution (especially DeepSeek peak vs. off-peak hours), long-context spikes, and regional surcharges.

### 3. Does this work for ChatGPT Plus, Claude Pro, or Codex subscriptions?

No. TokenTrim estimates **pay-per-token API usage** only. Flat-rate consumer or seat-based subscriptions limit usage through message/window quotas rather than per-token invoices, so these dollar estimates do not apply to them.

### 4. Do you use AI to calculate my costs or recommendations?

No. AI is used in **exactly one optional place**: turning plain-English text into editable workload fields. You review every field (with `Inferred` badges on estimated values) and click **Confirm & calculate** before any cost appears. All pricing, tier matching, routing splits, caching, and batch math are pure TypeScript in [`lib/engine.ts`](lib/engine.ts), and the app works fully with AI turned off.

### 5. What if my setup is already cheap or optimised?

TokenTrim won't invent savings. If estimated lever savings are **$0** or under **$50/month**, it says so honestly instead of pushing a sales call. You can still save your anonymized stack snapshot via email (note: automated price-drop alerts are not live yet).
