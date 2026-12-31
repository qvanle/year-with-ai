# Metrics and cut-off lines

Seven habits, 1 to 4 points each. "Speaking up" stops at 3, so the maximum is 27.
**The cut-off lines were chosen for this review in December 2026, before the first review.** Research shows which habits matter (see `references.md`), but no official pass mark for one person was found. Say this in every report.

| # | Habit (flag) | Question | Weak 1 | Developing 2 | Good 3 | Strong 4 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Clear requests (`clear`) | Is there an expected result, a limit or a reason? | <20% | 20–39% | 40–59% | 60%+ |
| 2 | Asking for proof (`proof`) | Does the user ask for a test, a check or a review? | <5% | 5–14% | 15–29% | 30%+ |
| 3 | Asking to understand (`understand`) | Does the user ask why and how? | <10% | 10–19% | 20–34% | 35%+ |
| 4 | Planning first (`plan`) | Options, plan or spec before building? | <3% | 3–7% | 8–14% | 15%+ |
| 5 | Speaking up (`wrong`) | Does the user say when it is wrong? | <5% | 5–14% | 15%+ | not used |
| 6 | Staying in control | Stops plus corrections during work, per 100 messages | <3 | 3–5 | 6–8 | 9+ |
| 7 | Focus | Different projects per active day | >4 | 3.1–4 | 2.1–3 | ≤2 |

Habits 1 to 5: share of sampled messages with at least 4 words. Between two whole numbers, the lower level applies until the next line is reached.

| Total | Meaning |
| --- | --- |
| 7–13 | Starting: the AI is mostly leading |
| 14–18 | Developing: good habits, clear gaps |
| 19–23 | Good: the user leads and catches most problems |
| 24–27 | Strong: clear, careful and in control |

If habit 6 has no data for a period, compare the other six (maximum 23) and say so.

**Read with care**
- *Speaking up* has no "more is better": many corrections can also mean unclear requests. That is why it stops at 3.
- *Staying in control* is only partly counted; the corrections are an estimate. Stops are known only for tools whose history shows them (`sees_stops`); the others are left out of this number.
- *Focus* has no study behind its lines.

## Shown but not scored
- **Chats:** main job done / mostly / not done; who holds the next step; hard proof; rework. One digest per chat, so medium trust.
- **Code per month:** code added and removed, tests added, changes that add or build something, share of code changes with tests, share that fix something, share marked as AI. Size, not value. "Feature changes" go by how each change was named, so they are a rough minimum.
- **Warnings:** messages between midnight and 6 am, login keys pasted into chats, share of messages sent with full access, approvals and how fast they were given.

## Can't be measured from the history
Time saved, business value, and the same work without AI. If the user asks, suggest a small test: 10 similar tasks, a coin flip for each (AI or by hand), and total time until it works, including later fixes.
