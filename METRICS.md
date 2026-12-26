# Metrics

TokenTrim is an occasional-use lead-generation tool — engineers typically run it once a quarter or when an API bill spikes. Tracking daily active users (DAU) would reward nagging people unnecessarily instead of measuring genuine usefulness and qualified pipeline.

## North Star Metric

**Qualified high-intent reports shared or submitted per week** — unique, server-recomputed reports with **valid non-example inputs** and **estimated lever savings `>= $500/month`** where the user either saves the report by email, books a Meterline call, or gets a second viewer opening the `/r/[id]` share link.

*Why:* This combines product usefulness (real API workloads, believable savings), distribution (sharing), and Meterline pipeline quality in one metric. Vanity pageviews or empty example loads do not count.

## 3 Input Metrics That Drive It

1. **Custom calculation completion rate:** `% of visitors who move past the example workload and produce a valid custom result` (measures intake clarity — both plain-English AI staging and manual form friction).
2. **Email / action conversion rate (segmented by savings band):** `% of valid custom reports saving >= $1,000/mo that request a call, vs. $50–$999/mo saving a report link, vs. < $50/mo opting into price-drop updates` (measures trust in the math and CTA relevance).
3. **Share-link multiplier:** `Unique external opens per saved /r/[id] URL within 14 days` (measures whether the anonymized layout and `1200×630` Open Graph card actually travel inside Slack and leadership docs).

## What to Instrument First

No analytics SDK is installed in `package.json` yet, so start minimal and privacy-respecting (no raw prompt text, emails, or custom labels in events):

1. Server-side structured events around existing API routes: `intake_succeeded` / `intake_failed` / `intake_capped`, `lead_saved` (with `intent` and `savings_band`), and `report_viewed` (deduplicated with a hashed IP/UA on `/r/[id]`).
2. One lightweight client funnel pair: `example_replaced` and `custom_result_rendered` (fired once per session, carrying only `provider_count` and `line_count`).
3. `og_image_fetched` on `/r/[id]/opengraph-image` as a rough proxy for link unfurls in Slack/X/Discord.

## What Number Would Make Us Change Direction

If, after **200+ custom non-example reports** from real pay-per-token API developers:

- **Fewer than 2% book a call** among users showing `>= $1,000/mo` in savings, **or**
- **More than 60% of visitors come from flat-rate subscription users** (ChatGPT Plus, Claude Pro, Codex) rather than API buyers,

we would pivot the positioning and intake—either doubling down on API-bill import (CSV upload from OpenAI/Anthropic billing consoles) and tighter distribution inside backend/infra communities, or reframing the top-of-funnel away from dollar-savings calculators toward quota/usage-efficiency guidance.
