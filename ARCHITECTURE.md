# Architecture

TokenTrim separates an optional, tightly bounded AI intake path from a deterministic TypeScript cost engine and a locked-down Supabase Postgres backend.

## System Diagram

```mermaid
flowchart LR
    U["Visitor Browser (React Client)"]
    LS["localStorage (tokentrim:workload:v1)"]
    HP["Home Page (app/page.tsx)"]
    INTAKE["POST /api/intake"]
    LEADS["POST /api/leads"]
    PUB["GET /r/[id] (page.tsx)"]
    OG["GET /r/[id]/opengraph-image"]
    ENG["Deterministic Engine (lib/engine.ts)"]
    GEM["Google Gemini (gemini-3.5-flash-lite)"]
    SB["Supabase Postgres (RLS + service_role RPCs)"]
    RS["Resend Email API"]

    U <--> LS
    HP --> U
    U -->|"Runs locally on confirm/edit"| ENG
    U -->|"Optional plain English (<=2000 chars)"| INTAKE
    INTAKE -->|"1. Rate limit + $0.01 reserve"| SB
    INTAKE -->|"2. Structured JSON (12s timeout)"| GEM
    INTAKE -->|"3. Reconcile if usageMetadata present"| SB
    U -->|"Submit email + workload"| LEADS
    LEADS -->|"1. IP & email rate limits"| SB
    LEADS -->|"2. Recompute deterministically"| ENG
    LEADS -->|"3. Insert anonymized reports + private leads"| SB
    LEADS -->|"4. Send link (non-blocking on failure)"| RS
    PUB -->|"Read reports table only"| SB
    OG -->|"Read reports table only"| SB
```

## Data Flow: Plain-English Input to Final Report

1. **Arrival & draft hydration:** `app/page.tsx` (`force-dynamic`) checks `isAiIntakeConfigured()` and renders `OptimizerApp`. Client drafts hydrate safely via `useSyncExternalStore` from `localStorage` (`tokentrim:workload:v1`), defaulting to the labeled 2-line example workload.
2. **Optional AI intake (`POST /api/intake`):**
   - Validates `{ description }` with `intakeRequestSchema` (`1..2,000` chars).
   - Verifies env configuration; if off, returns `503` with `manualFallback: true`.
   - Extracts client IP from `x-vercel-forwarded-for` (falls back to `x-real-ip`, and `x-forwarded-for` only off Vercel), hashes it with domain-separated HMAC-SHA256 (`RATE_LIMIT_SALT`), and calls `check_and_increment_rate_limit` (`10` req / `3600s` per IP).
   - Calls `reserve_llm_budget` to hold `$0.01` atomically against the UTC daily cap (`[0, 5]`).
   - Calls Gemini REST `generateContent` with `temperature: 0`, `maxOutputTokens: 2048`, `thinkingLevel: "minimal"`, `responseMimeType: "application/json"`, a compact `responseSchema`, and a `12s` `AbortSignal.timeout`.
   - Reconciles actual cost via `reconcile_llm_budget` *only* when `usageMetadata` includes both `promptTokenCount` and `candidatesTokenCount`.
   - Parses strictly with `JSON.parse` (no fence stripping) and validates via `intakeResponseSchema` (`.strict()` + catalog match check).
   - Applies deterministic post-validation rules (`enforceInferredModelFlags` and `enforceQualityAndVolumeRules`) to flag unmentioned models, handle ambiguous nightly/daily cadences, clear explicit monthly flags, and default unstated quality requirements to `good_enough_is_fine`.
3. **Human staging review:** `IntakePanel` renders extracted lines with `Inferred` badges and per-line `volumeNote` hints. Zero cost math runs until the user clicks **Confirm & calculate**, which validates with `catalogWorkloadSchema` and commits lines to `localStorage`.
4. **Deterministic calculation (`lib/engine.ts`):** Runs purely in memory with zero network/LLM calls. Per line: baseline cost → choose *either* model downgrade or routing (never both) → prompt caching on the selected target model(s) (`cacheHitRate = 0.90` default) → batch pricing (stacked only where officially documented) → separate 20% Meterline commitment estimate.
5. **Save & share (`POST /api/leads`):** Enforces `5/hr/IP` and `3/24h/email` rate limits, **ignores client totals** by recomputing `analyzeWorkload()` on the server, strips PII/labels/AI notes via `anonymizeForPublicReport()` (renaming lines to `Workload 1`, `Workload 2`, ...), writes `public.reports` *then* `public.leads`, attempts Resend delivery, updates `email_status`, and returns `/r/<id>`.
6. **Public report & OG image:** `lib/server/public-report-loader.ts` (React `cache`d) validates the id (`/^[A-Za-z0-9_-]{8,32}$/`), queries **only** `public.reports`, re-anonymizes on read, and feeds both `app/r/[id]/page.tsx` and `app/r/[id]/opengraph-image.tsx` (`1200×630` `ImageResponse`, with safe `404` card fallback for unknown IDs).

## Stack Choices

- **Next.js 16 (App Router) + React 19 + TypeScript 6:** Keeps UI, server API routes (`/api/intake`, `/api/leads`, `/api/health`), dynamic SSR pages (`/r/[id]`), and `ImageResponse` OG cards in one deployable repo with strict type safety and no separate backend service.
- **Tailwind CSS 4 + headless primitives (`@radix-ui/react-slot`, `lucide-react`):** Fast, accessible custom UI without prebuilt dashboard templates.
- **Zod 4:** Single validation layer shared across client drafts, AI output verification, API request guards, and public report reads.
- **Recharts 3:** Renders the savings-by-lever chart cleanly from deterministic engine numbers.
- **Supabase Postgres:** Holds `reports`, `leads`, `rate_limits`, and `llm_daily_spend` with RLS enabled, zero anon/authenticated policies, and privileges restricted solely to `service_role`.
- **Resend:** Lightweight transactional email SDK with graceful fallback when unconfigured or restricted.
- **Vitest 3:** Fast unit tests for engine math, schema/intake safeguards, anonymization, security helpers, and OG metadata.

## Bounding LLM Cost & Latency

- **Hard cap:** `LLM_DAILY_BUDGET_USD` is clamped to `[0, 5]` in both `lib/server/env.ts` and the `reserve_llm_budget` Postgres RPC (`least(greatest(..., 0), 5.000000)`). Negative, `NaN`, or missing-DB states fail closed.
- **Worst-case reservation math (`gemini-3.5-flash-lite`):** `$0.30/1M` input (`4,000` worst-case tokens = `$0.00120`) + `$2.50/1M` output (`2,048` max tokens = `$0.00512`) = `$0.00632`, rounded up and reserved atomically at **`$0.01/call`** before calling Gemini.
- **No refunds on ambiguity:** Timeouts, upstream errors, or omitted `usageMetadata` leave the full `$0.01` reservation permanently held.
- **Bounded input & latency:** `2,000`-char description cap, `thinkingLevel: "minimal"`, `temperature: 0`, `12,000 ms` HTTP timeout, and `10` requests/hour per IP.

## Scaling to 10,000 Reports / Day

At 10k saved reports/day (~7 reports/min avg, ~100/min bursts), core engine math stays negligible in CPU, so bottlenecks shift to storage, rate limiting, and outbound email:

1. **Move hot rate-limit counters to Redis/Upstash:** `public.rate_limits` currently creates a row per subject/endpoint/window with no scheduled cleanup cron. Add TTL-based Redis rate limiting and a periodic cleanup job for historical rows.
2. **Cache public reports and OG images at the CDN:** Saved reports are immutable; once created, serve `/r/[id]` and `/r/[id]/opengraph-image` with aggressive `s-maxage` / `immutable` caching (currently `opengraph-image.tsx` caches valid images 24h at edge, while `page.tsx` is `force-dynamic`).
3. **Decouple email delivery into a queue:** Replace synchronous `sendReportLinkEmail()` inside `POST /api/leads` with a background queue (retries, dead-letter tracking, verified sending domain, and bounce suppression).
4. **Version pricing snapshots in Postgres:** Store `pricing_checked_date` alongside a snapshot ID so historical reports reproduce exact prices after future catalog updates instead of hardcoding `"2026-12-23"`.
5. **Observability & connection pooling:** Use Supabase Supavisor transaction pooling for serverless bursts, add structured error/latency logging, and index `reports.created_at` for operational dashboards and abuse detection.
6. **Budget tuning:** At 10k reports/day, if 50% use AI intake (`5,000` calls × `~$0.003` actual = `~$15/day`), the `$5/day` assignment cap would throttle roughly two-thirds of intake calls; raising it intentionally would require automated anomaly alerts and bot verification (e.g., Turnstile).
