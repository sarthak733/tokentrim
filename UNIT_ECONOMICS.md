# Unit Economics

> **Important:** TokenTrim is a pre-launch assignment project with zero live customers, revenue, or conversion data. **Every number below is an explicit assumption** used to sanity-check the business model.

## Customer Value to Meterline

- **Average Meterline contract size `[assumption]`:** **$4,000/month** = **$48,000 ARR** per converted customer (e.g., a team with $5,000/month in post-optimisation API spend signing up for Meterline's flat 20% committed-capacity discount).
- **Gross margin `[assumption]`:** **25%** on committed-capacity resale (`$4,000 × 25% = $1,000/month`, or `$12,000/year` gross profit per customer).
- **Average customer lifetime `[assumption]`:** **18 months** before churn or renegotiation.
- **LTV (gross profit) `[derived]`:** `$1,000/month × 18 months =` **`$18,000`**.

## Per-Report Tool Cost

- **AI intake `[assumption, capped by code]`:** `$0.01` max reservation per Gemini call (`gemini-3.5-flash-lite`); actual confirmed cost **`~$0.003`/call** (assuming ~50% of runs use AI intake → `~$0.0015`/report).
- **Hosting, database & email `[assumption]`:** **`~$0.0185`/report** amortized on Vercel, Supabase, and Resend free/low tiers.
- **Total variable infra cost `[assumption]`:** **`~$0.02`/report** (conservative).

## Estimated CAC by GTM Channel

Cash ad spend is `$0`, so labor is valued at **`$50/hr` `[assumption]`** for founder/intern time and **`$200/call` `[assumption]`** for Meterline sales/solutions-engineering follow-up (2 hrs @ `$100/hr`).

| Channel | Effort & Infra `[assumption]` | Reports Generated `[assumption]` | Cost / Report | Sales Cost / Close (at 20% close) `[assumption]` | Illustrative CAC `[derived]` |
| --- | --- | --- | --- | --- | --- |
| Warm founder/CTO DMs | 4 hrs (`$200`) + `$0.30` | 15 | `$13.35` | `$1,000` (5 calls) | Depends on close rate; at 2% overall (`50` reports), **`$1,668`** |
| Show HN / X thread / Reddit | 6 hrs (`$300`) + `$2.00` | 100 | `$3.02` | `$1,000` (5 calls) | At 0.5% overall (`200` reports), **`$1,604`** |
| Community replies & newsletter pitch | 10 hrs (`$500`) + `$0.80` | 40 | `$12.52` | `$1,000` (5 calls) | At 2% overall (`50` reports), **`$1,626`** |
| Shared `/r/[id]` OG link loop | Infra only (`$0.02`/report) | Incremental | `$0.02` | `$1,000` (5 calls) | At 0.5% overall (`200` reports), **`$1,004`** |
| Meterline outbound/renewal audit | Ops already staffed (`$0` extra) | Pre-qualified | `~$0.02` | `$1,000` (5 calls) | **`~$1,000`** |

## Conversion Rates Needed for Profitability

Using the organic benchmark (**`$3.02`/report** blended marketing + infra, **`$200`/call** sales cost, **`20%` call → customer** = `5 calls` = `$1,000` sales cost per customer):

`CAC = (reports_per_customer × $3.02) + $1,000`

- **Break-even (`CAC = $18,000 LTV`):** `($18,000 − $1,000) / $3.02 ≈ 5,629` reports/customer → **`0.018%`** report → customer (`0.09%` report → call × `20%` close).
- **Target 3:1 LTV:CAC (`CAC ≤ $6,000`):** `($6,000 − $1,000) / $3.02 ≈ 1,656` reports/customer → **`0.06%`** report → customer (`0.30%` report → call × `20%` close).
- **Base-case funnel `[assumption]`:** `5%` report → email × `20%` email → call × `20%` call → customer = **`0.20%`** report → customer (`500` reports/customer).
  - `CAC = (500 × $3.02) + $1,000 = $2,510` → **LTV:CAC = `$18,000 / $2,510 ≈ 7.2:1`**.

## Path to $1M ARR in 18 Months

- **Active customers needed `[derived]`:** `$1,000,000 / $48,000 ARR = 20.8` → **21 active customers**.
- **Total customers to win (assuming 15% 18-month churn `[assumption]`):** `21 / 0.85 ≈` **25 won customers**.
- **Funnel volume required at 0.20% report → customer `[derived]`:**
  - `25 / 0.002 =` **12,500 qualified reports** over 18 months (`~694/month`, `~23/day`)
  - `× 5%` email capture = **625 leads**
  - `× 20%` booked call = **125 calls** (`~7/month`)
  - `× 20%` close = **25 won** → **21 active × `$48k` = `$1.008M` ARR**

**What must be true:** (1) users come from *pay-per-token API* teams spending `$5k+/month`, not flat-rate subscribers; (2) Meterline's 20% committed discount delivers real margin *and* reliability; (3) organic + Meterline-assisted channels sustain ~700 real reports/month; and (4) if average ACV is only `$24k/yr` instead of `$48k/yr`, required report volume doubles to **25,000 reports** (~46/day).
