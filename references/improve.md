# How to suggest improvements

Read this before writing "What to change first", "Your messages, rewritten", "Make it automatic" and the goals.

**What the evidence can carry.** The studies in `references.md` show that these habits go together with better results or learning. None of them tested the sentences and rules below, so present them as things to try, not as proven fixes. Numbers in brackets are source numbers in `references.md`.

## Choosing what to suggest
1. Pick **at most two habits**. More than that is a list nobody follows.
2. Put risk first: if accidents were found, or live systems are changed with full access, start with *Staying in control* or *Asking for proof*, even if another habit scores lower.
3. Otherwise take the habit with the fewest points. On a tie, take the one that costs the least effort to change.
4. Skip a habit whose marks were unreliable (kappa under 0.6).
5. For each: the user's own number, one thing to do, one sentence to copy, one target. The target is the start of the next level, not "Strong" at once.
6. If the habit was already a goal last year and did not move, don't repeat the advice. Suggest a setup change instead, because willpower did not work.

## Advice per habit

### Clear requests (1, 2)
- **Weak:** end every request that builds or changes something with what "done" means.
- **Developing:** add one limit too: what must not change, a size, a time or a cost.
- **Good or Strong:** keep it. For large jobs, let the AI repeat the goal in its own words first.
- **Copy:** "It is done when … . Don't change … ."

### Asking for proof (1, 2)
- **Weak:** replace "is it done?" with a request for evidence.
- **Developing:** ask for the proof at the start, so the AI plans for it.
- **Good or Strong:** check a few results yourself, because the AI is still marking its own work.
- **Copy:** "Show me how you know it works: what you ran and what came out."

### Asking to understand (4)
- **Weak:** after each important result, ask one "why" question.
- **Developing:** ask for the explanation right after the AI builds something. In source 4, people who did this kept the most.
- **Good or Strong:** explain it back in your own words and let the AI correct you.
- **Copy:** "Why this way and not another? What would break it?"

### Planning first (1, 2)
- **Weak:** for anything over about an hour, ask for two or three options before building.
- **Developing:** let the AI interview you about what is unclear, then write a short spec.
- **Good or Strong:** keep plans small. A plan that is never checked against the result is only paperwork.
- **Copy:** "Interview me about what is unclear. Don't build yet."

### Speaking up (1, 2, 3)
- **Weak:** treat the first answer as a draft and name one thing to improve.
- **Developing:** say what is wrong **and** what you expected.
- **Good:** nothing to add. If corrections are above about 40%, work on *Clear requests* instead, because the requests may be causing them.
- **Copy:** "This is not what I meant. I expected … , I got … ."

### Staying in control (6)
- **Weak:** no full access in chats that touch live systems or delete things. Read a request before approving it.
- **Developing:** stop the AI as soon as it drifts, instead of waiting for the end.
- **Good or Strong:** keep it. Source 6 found that good oversight means watching and stepping in, not approving every step.
- **Copy:** "Stop. Tell me what you are about to change, and how to undo it."

### Focus (no study behind it)
- **Weak:** choose the projects for the day before opening the first chat.
- **Developing:** finish or close one before starting another.
- **Good or Strong:** look at the number of open chats too. One project with ten chats is not focus.
- **Copy:** "Summarise where we are and what is left, so I can close this chat."

### Not scored, but often the real problem (no study behind it)
- **Many chats waiting for the user:** start the day with those before opening new ones.
- **Late nights:** do approvals and releases in the daytime.
- **Login keys in chats:** keep keys in a private file and give the AI its location. Replace keys that were pasted.

## Your messages, rewritten
Three to five of the user's **own** messages next to a better version. This makes the advice concrete.

- **Find them** in `YYYY/marks-messages.csv`: requests with `clear_request` 0, or progress questions with `asks_proof` 0. Skip pure questions, very short replies, pasted text (`[P]`) and anything about people or private matters.
- **Choose typical ones, not the worst ones,** from different topics and mostly from the latest period. The aim is to help, not to embarrass.
- **Be fair:** the message is shown without the chat around it. Say that the AI may have known more at the time.
- **Don't invent facts.** Use a blank such as "[which page]" where the user would have to fill something in.
- Keep the user's language and tone. The better version should be one to three short sentences, or nobody will write it.
- Say in a few words what was added: a goal, a limit, a reason or proof.
- These lines are private. They belong in the user's report, never in this skill or in public.

| You wrote | Better | Added |
| --- | --- | --- |
| fix it | Fix the login error on mobile. It is done when I can sign in and stay signed in. Show me the test. | goal, proof |
| make the page faster | Make [which page] load in under 2 seconds. Don't change the design. Show the time before and after. | goal, limit, proof |

(These two are invented examples.)

## Make it automatic
Offer one to three setup changes that fit the chosen habits. **Only suggest them. Show the exact text and wait for a clear yes before changing any file.** First check what is already there, so you don't add a rule twice, and check the current documentation of the tool the user works with, because settings change.

"Instruction file" means the file the tool reads in every chat: `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursor/rules` or similar. If the user works with several tools, suggest one shared file where the tools allow it.

| Habit | Suggestion |
| --- | --- |
| Asking for proof | A rule in the instruction file: "Before you say something is done, show what you ran and what came out. If you did not check it, say so." |
| Clear requests | A rule in the instruction file: "If a request has no clear end result, say in one line what you will treat as done, then start." |
| Planning first | Start larger jobs in the tool's plan mode if it has one, or a rule: "For changes across several files, show a short plan first." |
| Asking to understand | A rule: "After a larger change, explain the main decision in three plain sentences." |
| Staying in control | A short list of commands that always need a yes: deleting and live systems. In Claude Code these are `permissions.ask` rules in `settings.json`; according to its documentation (December 2026) they still ask in full-access mode. For other tools, look up the matching setting. Such rules match the command as written, so also cover any wrapper the user's setup puts in front, and say that they are not a full safety wall |
| Focus, waiting chats | A rule: "End with one line: what is waiting for me, or that nothing is." |
| Login keys | A rule: "Never print keys or tokens. If I paste one, tell me to replace it." |

Keep the instruction file short. Every rule is read in every chat, so remove one that does not help.
