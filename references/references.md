# Research behind the metrics

Collected on 31 December 2026. **Read** means the source itself was opened (without its appendix). **Summary** means only search summaries were seen: open the source before quoting it. Check for newer versions each year.

## Which source supports which metric

| Metric | Main support | How it was used |
| --- | --- | --- |
| Clear requests | 1, 2 | Precise direction is one of three signs of expertise in 1. Clarifying the goal and showing examples are fluency behaviours in 2 |
| Asking for proof | 1, 2, 5 | What users ask the AI to verify is a sign of expertise in 1. Only 8.7% of chats in 2 check facts. People misjudge their own results in 5 |
| Asking to understand | 4 | People who asked for explanations kept more knowledge than people who only delegated |
| Planning first | 1, 2 | Users make about 70% of planning decisions in 1. "Consults AI on approach before execution" is a behaviour in 2 |
| Speaking up | 1, 2, 3 | Who corrects whom is a sign of expertise in 1; questioning the reasoning in 2; pushback in 3 |
| Staying in control | 6 | New users stop the AI in about 5% of turns, experienced users in about 9%. The 9+ line for "Strong" comes from here |
| Focus | none | Own addition. 9 is background only |
| Chat results | 1 | Idea of "verified success": a good result **and** hard proof |
| Judging with AI, twice | 1, 3 | Both use AI judges and warn that such labels are imperfect. The double judging and anchors here are our answer to that |
| Not trusting the feeling of speed | 5, 7 | Measured and felt results differ |

**No source gives a cut-off line for one person.** All bands in `metrics.md` are our own choice. The studies also count differently (per chat or per turn, other tools, other users), so their averages are background, not a pass mark.

## Sources

### 1. Agentic coding and persistent returns to expertise (Read)
Hitzig, Massenkoff, Lyubich, Zhang, Heller, McCrory. Anthropic, 16 June 2026. https://www.anthropic.com/research/claude-code-expertise
- About 400,000 Claude Code sessions from about 235,000 people, October 2025 to April 2026.
- Expertise is judged per task: how precise the direction is, what the user asks to verify, who corrects whom.
- Verified success: 15% for novice-rated sessions, 28–33% for intermediate and above.
- Users make about 70% of planning decisions; the AI makes about 80% of execution decisions.
- Limits: labels come from an AI; it can't see whether the code was used later.

### 2. AI Fluency Index (Read)
Anthropic, 23 February 2026, based on the 4D AI Fluency Framework by Rick Dakan and Joseph Feller. https://academy.claude.com/tutorials/the-ai-fluency-index
- 9,830 Claude.ai chats, 20–26 January 2026; 11 of 24 behaviours could be observed.
- Iterates 85.7%, clarifies the goal 51.1%, gives examples 41.1%, questions the reasoning 15.8%, consults on approach 10.1%, checks facts 8.7%.
- When the AI produces something polished, users direct more but check less.
- Limits: one week, Claude.ai only, links and not causes. Not made to score one person (our reading).

### 3. SWE-chat (Read)
arXiv 2604.20779, version 2, COLM 2026. https://arxiv.org/abs/2604.20779
- Almost 18,000 real coding-agent sessions and more than 229,000 prompts.
- About 46% of prompts push back: a correction, a rejection or a failure report. This is broader than our `wrong` flag.
- 4.5% of turns are interrupted. About 59% of agent-written code survives.
- Limits: public projects of early adopters; abandoned sessions are missing.

### 4. How AI assistance impacts the formation of coding skills (Summary)
Judy Hanwen Shen and Alex Tamkin, January 2026, arXiv 2601.20245. https://arxiv.org/html/2601.20245v1 (the title is from memory; check it)
- Trial with 52 mostly junior engineers: quiz score about 50% with AI, about 65% without.
- Asking for explanations after generating code: 86%. Pure delegation: 39%.
- Limits: small, short, one library; the patterns are links and not proven causes.

### 5. AI makes you smarter but none the wiser (Summary)
Fernandes et al., Computers in Human Behavior, 2026. https://arxiv.org/abs/2409.16708v2
- People using ChatGPT on logic questions scored 3 points higher, but overestimated their score by 4.

### 6. Measuring AI agent autonomy in practice (Read)
Anthropic, 18 February 2026. https://www.anthropic.com/research/measuring-agent-autonomy
- Full auto-approve: about 20% of sessions for new users, over 40% at 750 sessions.
- Interruptions: about 5% of turns for new users, about 9% for experienced users. Good oversight does not need approval of every step.
- Limits: experienced users may simply do harder tasks.

### 7. METR developer productivity studies (Summary)
https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ (2025) and https://metr.org/blog/2026-02-24-uplift-update/ (2026)
- 2025 trial, 16 experienced developers, 246 tasks: 19% slower with AI, while believing they were 20% faster.
- 2026 follow-up: METR calls the new data unreliable, so do not assume the slowdown still holds.

### 8. Background, not used for a metric (Summary)
- Anthropic Economic Index, "Learning curves", 24 March 2026: users with more experience have about 10% higher success. https://www.anthropic.com/research/economic-index-march-2026-report
- Riedl and Weidmann, "Quantifying Human-AI Synergy", 2025: working well with AI is a skill of its own, separate from solving problems alone. https://networkscienceinstitute.org/publications/quantifying-human-ai-synergy

### 9. Working with several agents at once (Summary, weak)
- DX, "Orchestrating agents has a limit". https://getdx.com/blog/orchestrating-agents-has-a-limit/ In a search summary, secondhand reports of Microsoft Research interviews say three agents at once is most common; which page says it was not checked.
