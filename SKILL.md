---
name: year-with-ai
description: Review how well the user works with AI over a year, from the local history of their AI coding tools (Claude Code, Codex, Antigravity, Goose, Gemini CLI, Cursor, Copilot CLI and others, also inside apps such as Orca). Gives a plain-language report with a conclusion, turning points, what they delivered together with AI (code and features per month), seven scored habits, accidents, goals, and concrete suggestions to improve (including the user's own messages rewritten), compared with last year. Also saves the small monthly summary that keeps the history before tools delete old chats. Use for "year with AI", "review my AI usage", "how effective am I with AI", "AI recap", "score my prompts/habits", "how can I use AI better", "compare me with last year", or "run the monthly AI summary", even if the skill is not named. Not for usage limits, token cost or billing.
---

# Year with AI

A yearly review of how one person works with AI, comparable from year to year. It works with any AI coding tool: the scripts need only Python 3.9+ and git, and the steps need only an agent that can run commands and read files. Run the commands from this skill's folder. The person is not reading as an engineer: write in plain words, conclusion first.

Private data lives in `~/.year-with-ai/` (or `$YEAR_WITH_AI_DATA`), not in this skill:
- `archive/YYYY-MM/`: monthly summaries (messages, chat digests, stops and approvals), login keys removed
- `YYYY/`: `code.json`, `judging/`, `scores.json`, `marks-*.csv`, `report.html`, `baseline.md` (results in short, for next year)
- `config.json`: overrides for `DEFAULT_CONFIG` in `scripts/common.py` (folders, author name, test chats to leave out)

Never send any of it to an outside service, and never copy it into this skill: the skill may be public.

**First run:** ask which AI tools the user worked with this year. If `config.json` is missing, look at the project folders and ask which chats are tests (for example, chats that play a customer to test a product). Write `config.json` with only the keys that differ. Without last year's marks there are no anchors, so present the first year as a starting point, not as a change.

## What to run

| The user wants | Do |
| --- | --- |
| Monthly summary | Step 1 only, then report months, chats and problems in two or three lines |
| A quick check during the year | Steps 1 and 2, then the habits that need no judges (`habits()` in `score.py`). Say it is not the full score |
| The yearly review | All steps |

### 1. Capture
`python3 -I scripts/capture.py` (about 10 seconds). It only adds to the archive, so run it first every time. Then read its output:
- **`tools`**: is every tool the user named there, with a believable number of messages? For a tool marked EXPERIMENTAL, compare two or three chats with the originals before you use its numbers.
- **`found_but_not_read` and `problems`**: history that is there but not counted. Convert it with `references/tools.md`, or tell the user it is missing. Never let a tool drop out silently, because the scores would describe only part of the year.
- **Gaps**: some tools delete chats (Claude Code after about 30 days by default). Look for months with messages but no chats, and say so.

### 2. Code
`python3 -I scripts/code_stats.py --year YYYY`. Read `biggest_changes` before you interpret anything: borrowed code coming in or going out can be larger than all the user's own work (in the first review, one removal was 500,000 lines).

### 3. Sample
`python3 -I scripts/sample.py --year YYYY`. Add `--split YYYY-MM-DD` when the way of working changed during the year (new tool, new process). It creates blind files and mixes in 60 messages that were marked last year, called anchors.

### 4. Judge
Use the smallest and cheapest model your tool offers for helper agents (for example Haiku, with low effort for messages and medium for chats). They read, you manage. Use the same model for all files, and write its name in `baseline.md`: a different model next year can judge differently. One agent per file, all started together:

> Read `<skill>/references/judging.md` (section A) and `<judging>/msgs_N.tsv`. Judge every message by reading it, never with a script or keywords. They can be in any language. Write `<judging>/lab_m_N.csv`, then check that it has the same ids as the input. Open no other files. Final report: one line.

For chats use section B, `chats_N.txt` and `lab_c_N.jsonl`, and ask for every `incident` with its evidence. If your tool has no helper agents, or the user does not want them, judge the files yourself, one at a time and in the same format.

### 5. Score
`python3 -I scripts/score.py --year YYYY`. Read the output in this order:
1. **`judges`**: two judges saw the same items. If a flag has kappa under 0.6, do not score it; report it as uncertain.
2. **`anchors`**: the same messages, last year's mark against this year's. Ignore flags with fewer than 10 marks. If the counts differ by more than about 15%, this year's judges are stricter or softer. Say so, and do not claim a change of that size.
3. **`changes_p_value`**: above 0.05 means the change may be chance. Say "could be chance".

"Staying in control" also needs corrections made without stopping the AI. Read the `midwork_message` rows in `archive/*/events.jsonl.gz` (only Orca records them), estimate the share that are real corrections, and add that to `stops_per_100`. Call it an estimate. Without such rows, report the stops only.

### 6. Check before you believe
Have one medium agent check against the original chats (as far as they still exist): every possible accident, and about 8 "done" chats. Give it a small search script, a limit of 20 tool calls, and the instruction to write "not checked" instead of guessing. Ask who caused each accident, what was harmed, and whether it was fixed. An exposed login key that may still work goes at the top of the report.

### 7. Turning points
Look for 4 to 7 moments when direction or way of working changed: jumps in `weeks`, first and last months of projects, `biggest_changes`, new words in the user's messages (for example "spec" or "interview me"), a new tool. For each: date, what changed, why it matters. The data shows what changed, not why, so mark the reasons as your reading and invite corrections.

### 8. Suggestions
Read `references/improve.md`, then prepare three things:
1. **What to change first:** at most two habits, each with the user's number, one action, one sentence to copy and one target.
2. **Your messages, rewritten:** three to five of the user's own messages next to a better version.
3. **Make it automatic:** one to three setup changes, such as a rule in the tool's instruction file (`CLAUDE.md`, `AGENTS.md` and so on). Suggest only; change nothing without a clear yes.

If the user only asks how to use AI better and a scored review already exists, do just this step from last year's or this year's marks.

### 9. Report
Copy `assets/template.html`, keep its order and style, and fill it in. Compare with `~/.year-with-ai/<last year>/baseline.md`. Save it as `YYYY/report.html`. If the app you run in can show a page in the chat, show it there too. Look at a picture of the page in a wide and a narrow window before you hand it over. Then write `YYYY/baseline.md`: values and points per habit and period, chat results, code table, how well the judges agreed, goals for next year, and gaps in the data.

## References
- `references/metrics.md`: the seven skills, cut-off lines, and the code and chat measures. Read before steps 5 and 9. Keep the cut-offs unchanged, or years stop being comparable.
- `references/judging.md`: the rules the judges follow. Same reason to keep it stable.
- `references/tools.md`: which tools are read, how far that is tested, and how to add one. Read when a tool is missing or experimental.
- `references/improve.md`: advice per habit and level, how to rewrite messages, and setup changes to offer. Read before step 8.
- `references/references.md`: the research behind each metric, with what was really read. Read before citing a study.

## Mistakes made in the first review, so you don't repeat them
- **Counting folders as projects.** This happened twice: subfolders, then Orca's temporary chat folders. Both made focus look worse than it was. Use `projects_per_day`, which takes the folder a chat started in.
- **Looking in only one place.** Chats made through an app were not in the terminal log, and thousands of messages were missed.
- **Counting test chats and copied chats.** People who build AI products often play the customer in test chats. `capture.py` marks these; check that new test folders are covered by `config.json`.
- **Treating "is it done?" as checking.** It asks for a status, not for proof.
- **Judging by eye without saving marks.** The numbers could not be checked and were off by up to 13 points.
- **Measuring "code still in use" or "fixed again soon".** The first was ruled by borrowed code, the second was right in 1 of 10 samples. Both were dropped.
- **Asking judges only "success or partial".** They answered "partial" for almost everything. Ask for the main job and who holds the next step.
- **Calling output value.** Lines and changes show size. Nothing in the history shows time saved or business value; say that plainly.
