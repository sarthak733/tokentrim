## Day 1 — 2026-12-22
**Hours worked:** 1
**Shipped today:** No code. Read the brief and made a day-wise plan with Claude's help.
**Learned:** Cost math has to be deterministic code, with the LLM used only for plain-English intake. The submission needs exact file names, real customer conversations and commits on at least 5 days.
**Stuck on:** Figuring out how the pricing levers interact without counting the same saving twice.
**Tomorrow:** Project setup, CI, pricing research and the cost engine.

## Day 2 — 2026-12-23
**Hours worked:** 2
**Shipped today:** Project setup with CI, pricing sources for 6 providers, model tiers and a deterministic cost engine (13 tests passing). Used Antigravity for code and research, and Claude for planning and review.
**Learned:** A "flagship" model is not always frontier tier; benchmark data made me move several models to mid. Caching must be calculated on the recommended model, not the replaced one, or savings get overstated.
**Stuck on:** npm install failed on a network reset, and the latest TypeScript conflicted with the Next.js ESLint config. Some batch and caching prices could not be verified, so the engine counts them as zero.
**Tomorrow:** Workload form that survives reload, and the results page.

## Day 3 — 2026-12-24
**Hours worked:** 1.25
**Shipped today:** A multi-line workload form that survives page reloads, and a results page with a savings chart, per-workload breakdown and top 3 model options. Improved the wording for small savings and model trade-offs. Used Antigravity (Gemini) for code and Claude for review.
**Learned:** A model's name does not tell its quality tier. After checking benchmarks, both Mistral Large 4 and Mistral Small 4 moved to the small tier. UI wording matters too: saving $45 on a $65 bill should not be called "already efficient".
**Stuck on:** Mistral Small 4 has no current Intelligence Index score, so its tier is a judgment call. I have not logged any customer conversation yet.
**Tomorrow:** Plain-English AI intake, database, email capture, rate limiting and a daily spend cap.

## Day 4 — 2026-12-25
**Hours worked:** 2.35
**Shipped today:** Plain-English AI intake with a review step, lead capture with Supabase and Resend, a basic public report page, rate limits and a daily LLM spend cap. Added a price-drop signup and a Meterline call request. Used Antigravity (Gemini) for code and Claude for planning and review.
**Learned:** A complex Gemini responseSchema can fail with HTTP 400 ("too many states"), so I simplified it and kept the strict checks in Zod. Mocked tests passed while live testing still found wrong inferred flags and a note on the wrong workload line.
**Stuck on:** The intake's clause-splitting rules may fail on differently worded input. I have not logged any customer conversation yet.
**Tomorrow:** Deploy check, Open Graph image, Lighthouse, documentation and customer conversations.

## Day 5 — 2026-12-26
**Hours worked:** 3.5
**Shipped today:** Added a note that estimates apply to pay-per-token API usage, wrote up customer conversations, and added a dynamic Open Graph image and social metadata for public reports.
**Learned:** The people I spoke to use subscriptions or bundled plans, not pay-per-token APIs, so they feel cost as usage limits.
**Stuck on:** Documentation was still pending at the end of the day. This entry was written on 27 December.
**Tomorrow:** Documentation, performance, demo video and submission.

## Day 6 — 2026-12-27
**Hours worked:** 1.6
**Shipped today:** Added the required documentation and retrospective, lazy-loaded the savings chart (mobile Lighthouse Performance 82 to 85, Accessibility 100, Best Practices 96), hid the edit link on public reports, and recorded the demo video.
**Learned:** A chart below the fold was about a third of the initial JavaScript.
**Stuck on:** Performance only just meets the target and can vary between runs.
**Tomorrow:** Submit and collect feedback from people who pay for LLM APIs.