# Retro

## 1. The hardest bug I hit, and how I found it

The hardest bug was in the plain-English intake. The request to extract a workload failed with a 502 error, so the main AI feature did not work at all. The app could still be used through the manual form, but a visitor who typed a description got nothing back.

The 502 was only what my own server returned. The real problem was underneath it: Gemini was rejecting the request with HTTP 400 because the response schema I sent had too many states. I had described the output very strictly in the schema, expecting that this would make the answer more reliable. It did the opposite and the call never ran.

What worked was splitting the two jobs. The schema sent to Gemini was simplified to plain types, and the strict checks stayed in my own code with Zod, after the response comes back. Extraction started working.

I also lost some time locally because an old dev server was still running, so what I saw in the browser did not reflect my latest changes. Reading the VS Code terminal showed this. Now I restart the server before I judge whether a fix worked.

## 2. A decision I reversed during the week

My first model tiers placed some Mistral models based on a first pass of research. Some of the source links in MODEL_TIERS.md had been taken from search results without the pages being opened. That is a weak basis for a tool whose whole value is that its recommendations can be defended.

I ran an audit of the benchmarks behind the placements, and after it I moved the Mistral models to different tiers. What changed my mind was that a tier is not a label for the model's marketing position. It decides what the engine will recommend to someone, and a wrong placement produces a saving that the user cannot actually get without losing quality.

A related correction was DeepSeek pricing. I had followed advice from Claude to apply peak prices everywhere. That was wrong and I changed it. Peak pricing is now used for the recommended target, so savings are not overstated, and the results page says so.

The lesson for me is to open the source before I write a number or a tier into the project, not after.

## 3. How my intake prompt evolved

The input that broke an early version was: "We run a support bot on GPT-4-class models, 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets on Claude Opus."

The numbers looked right, but four things were wrong. The note about ticket tagging appeared under the support bot line. The support bot volume was marked as inferred although I had written "a month". The ticket note did not tell the user what to do if 200k was the monthly total. The ticket line was also set to "must stay frontier", which I had never said, and that would have hidden cheaper models.

Changing the prompt was not enough on its own. I added a volume note field for each line, so a note cannot move to another line, and added checks in code: an explicit monthly number is not marked inferred, a nightly job is converted to 30 days with a clear instruction, and an unstated quality requirement defaults to "good enough".

One limit remains. These checks split the sentence into clauses, so differently worded input may still slip through. The review step lets the user correct it.

## 4. How I used AI coding tools

I used Antigravity with Gemini to write the code, and Claude to plan the work, review it and help with drafts, including a first draft of this retro.

The clearest case where the AI output was wrong was the intake. Lint, type-check, build and the tests all passed, yet when I tried real sentences on the running app, the inferred flags and the notes were wrong. The tests were mocked: they checked the prompt text and the schema, not what the model actually returns. I caught it by typing inputs into the live intake and reading every field. After that I asked for rules enforced in code, and tested the same sentences again.

Claude was also wrong once, in the DeepSeek peak price advice described above.

What I did not trust the tools with: I did not give the tools my API keys in chat, and I did not treat their test results as proof until I had tried the feature myself.

My takeaway is that a passing test run tells me the code does what the test says, not that the feature behaves correctly for a user. For anything that depends on a model's answer, I now check it myself on the real app.

## 5. Self-rating

I rated myself on what is visible in this repository and in the week of work, not on what I intended to do.

- Discipline: 6/10, I committed on several days, but I had no commit on the first day and left documentation and user conversations to the end.
- Code quality: 7/10, the code is typed, the cost engine is deterministic and tested, but the intake rules that split sentences into clauses are fragile.
- Design sense: 7/10, the results page is clear and accessibility scored 100 on mobile Lighthouse, but the page is long and the visual style is simple.
- Problem-solving: 7/10, I traced failures to their cause and checked fixes on the running app, though I relied a lot on AI tools to get there.
- Product thinking: 6/10, I added honest states for low savings and a note about subscriptions, but none of the people I spoke to pays for LLM APIs.
