# TokenTrim

TokenTrim is a free LLM cost optimizer built for Meterline (a fictional company created for this assignment). It is for software engineers, tech leads, and technical founders spending on pay-per-token LLM APIs who want to see how model downgrades, routing, prompt caching, and batch pricing could lower their monthly bill — without double-counting savings or creating an account.

**Live URL:** https://tokentrim-rust-beta.vercel.app

> **Note:** Estimates are for pay-per-token API usage, not flat-rate ChatGPT, Claude, or Codex subscriptions.

## Screenshots & Demo Video

Demo video: https://youtu.be/22n74JwgMuA

### Home page with example summary and plain-English AI intake
![Home page with example summary and plain-English AI intake](docs/screenshots/home.png)

### Staged AI extraction review showing `Inferred` badges and per-line volume notes
![Staged AI extraction review showing Inferred badges and per-line volume notes](docs/screenshots/intake-review.png)

### Results breakdown, savings-by-lever chart, and top-3 model options
![Results breakdown, savings-by-lever chart, and top-3 model options](docs/screenshots/results.png)

### Shared public report (`/r/[id]`) and Open Graph preview image
![Shared public report (/r/[id]) and Open Graph preview image](docs/screenshots/public-report.png)

## What's Implemented

- **6 providers, 18 active models** verified in [`PRICING_SOURCES.md`](PRICING_SOURCES.md) and tiered in [`MODEL_TIERS.md`](MODEL_TIERS.md): OpenAI, Anthropic, Google (Gemini API), Mistral AI, DeepSeek (2 active public models; no third invented), and Together AI (hosted open-weight).
- **Plain-English AI intake (`POST /api/intake`):** Optional Gemini extraction (`gemini-3.5-flash-lite`) with strict JSON schema + Zod validation, deterministic post-validation checks, staged human review with `Inferred` badges, and manual-form fallback if AI is off, fails, times out, or hits its daily budget.
- **Deterministic cost engine ([`lib/engine.ts`](lib/engine.ts)):** Applies model downgrade *or* routing (never both on one line), then prompt caching on the target model(s), then batch pricing (stacked only where officially confirmed), and shows Meterline's flat 20% committed-capacity estimate separately.
- **Persistence & lead capture (`POST /api/leads`):** Form drafts persist in `localStorage`. Saved reports are recomputed server-side, anonymized (`Workload 1`, `Workload 2`, ...), stored in Supabase `public.reports`, and linked to private `public.leads` rows with optional Resend email delivery.
- **Shareable public reports (`/r/[id]`):** Strips email, company name, role, spend band, custom workload labels, and AI intake notes, and serves a dynamic `1200×630` Open Graph image at `/r/[id]/opengraph-image`.

## Quick Start

### 1. Install and run locally

Requires Node.js 22 (matches `.github/workflows/ci.yml`).

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The manual calculator works with zero backend env vars set; AI intake, report saving, and email delivery remain safely disabled until configured.

### 2. Environment variables

Copy from [`.env.example`](.env.example). Never commit `.env.local` or prefix server secrets with `NEXT_PUBLIC_`.

| Variable | Required for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Absolute links, OG/Twitter URLs | e.g. `https://tokentrim-rust-beta.vercel.app` (defaults to `http://localhost:3000`) |
| `GEMINI_API_KEY` | Optional AI intake | Server-only Google Gemini API key |
| `LLM_MODEL` | Optional AI intake | Defaults to `gemini-3.5-flash-lite` |
| `LLM_DAILY_BUDGET_USD` | Optional AI intake | Hard-clamped to `[0, 5]` in app code and SQL |
| `NEXT_PUBLIC_SUPABASE_URL` | AI budget/rate limits & saved reports | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | AI budget/rate limits & saved reports | Server-only secret key (RLS enabled, no anon policies) |
| `RATE_LIMIT_SALT` | AI intake & lead capture | Random secret for HMAC-SHA256 hashing of IPs/emails |
| `RESEND_API_KEY` | Optional report emails | Server-only Resend key |
| `RESEND_FROM_EMAIL` | Optional report emails | Sender address (see trade-offs below) |

### 3. Database setup & deploy

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor (creates `reports`, `leads`, `rate_limits`, `llm_daily_spend`, RLS lockdown, and atomic RPCs).
2. Deploy to Vercel with the environment variables above.
3. Run checks locally:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Decisions (5 Trade-offs & Known Limits)

1. **Unverified batch and caching prices count as `$0`.** Several official pages omit per-model cache or batch-discount rows (`gemini-4-carbon` and `gemini-3.5-flash-lite` batch rows, `mistral-small-4-0-26-03` and `ministral-3b-2512` caching, Mistral batch+cache stacking, and Together AI batch discounts / `Qwen3.5-9B` caching). Counting every `TODO` as `$0` avoids inventing savings and displays a notice on affected lines, at the cost of potentially understating true savings on those models.
2. **Resend can only send to my own account email without a verified domain.** No custom domain is verified for `RESEND_FROM_EMAIL`, so live email delivery to arbitrary visitor addresses is blocked by Resend's sandbox restriction. Reports are always persisted to Supabase *before* sending email, so users still receive their working `/r/[id]` link even when email sending fails or is skipped.
3. **LLM restricted strictly to intake extraction, with staged human review.** `POST /api/intake` only parses plain English into JSON; users must edit and click **Confirm & calculate** before any dollar figure updates, and `lib/engine.ts` runs zero LLM calls. That adds one extra click compared to instant calculation, but prevents guessed token counts from looking authoritative and guarantees the tool works with AI turned off.
4. **Postgres RPCs instead of Redis for rate limits and the `$5/day` spend cap.** Using Supabase `check_and_increment_rate_limit` and `reserve_llm_budget` avoids adding a second stateful service (Upstash/Redis) and fails closed if Supabase is unavailable. Each Gemini call reserves `$0.01` up front and is never refunded on timeout or missing `usageMetadata`, which protects the cap cleanly at the cost of extra Postgres writes and slightly conservative budget exhaustion.
5. **Conservative static pricing rules instead of live pricing scrapers or time-of-day inputs.** All rates are pinned to `2026-12-23` in [`lib/pricing.ts`](lib/pricing.ts). DeepSeek uses off-peak when leaving, peak when switching in, and off-peak for both when staying on the same DeepSeek model (meaning peak-hour spend can be understated if a user stays put). Uniform quality tiers across tasks and judgment-based routing splits ([`lib/tiers.ts`](lib/tiers.ts)) trade task-level nuance for transparency and maintainability.
