# year-with-ai

A skill for AI coding agents that reviews how well **you** work with AI over a year, using the history already on your computer. It works across tools: use it from any agent that can run commands, and it reads the history of the tools you worked with.

It writes a plain-language report: a conclusion, the turning points of your year, what you and the AI delivered together, seven scored habits, accidents, and goals for next year.

It also tells you **how to improve**: one or two habits to change first with a sentence to copy, a few of your own messages rewritten, and setup changes such as a rule in `CLAUDE.md` or `AGENTS.md`. It only suggests changes; you decide.

## The seven habits

| Habit | Question |
| --- | --- |
| Clear requests | Do you give an expected result, a limit or a reason? |
| Asking for proof | Do you ask for a test, a check or a review? |
| Asking to understand | Do you ask why and how? |
| Planning first | Do you ask for options, a plan or a spec before building? |
| Speaking up | Do you say when something is wrong? |
| Staying in control | Do you step in while the AI works? |
| Focus | How many projects do you work on in one day? |

The cut-off lines are in [`references/metrics.md`](references/metrics.md), and the research behind them in [`references/references.md`](references/references.md). The advice for each habit is in [`references/improve.md`](references/improve.md). **The lines are our own choice.** No study we found gives a pass mark for one person, so use the score to compare yourself with yourself.

## Which tools it reads

| Tool | State |
| --- | --- |
| Claude Code, also inside apps such as [Orca](https://github.com/stablyai/orca) | Tested on a year of real use |
| Codex, Antigravity CLI, Goose | Tested on a few short real chats |
| Gemini CLI, Qwen Code, Cursor agent, Copilot CLI, Pi | Experimental: not tested on real chats yet |
| OpenCode, Cursor app, Windsurf, Cline, Roo, Kilo, Aider, others | Through a simple import format; your agent can convert the history |

It tells you when it finds history it can't read, so nothing goes missing silently. Details and how to add a tool: [`references/tools.md`](references/tools.md). Reports from users of the experimental tools are very welcome; please never post real chats.

## Install

Clone it into the skills folder of your tool. For Claude Code:

```bash
git clone https://github.com/qvanle/year-with-ai ~/.claude/skills/year-with-ai
```

Many other agents read `~/.agents/skills/`; check your tool's documentation. If your tool has no skills, clone it anywhere and tell the agent: *"Read SKILL.md in that folder and follow it."*

You need Python 3.9 or newer and git. There is nothing else to install. Built and tested on macOS only.

## Use

Ask your agent for `/year-with-ai 2027`, or "review my year with AI".

**Start saving now, not in December.** Some tools delete old chats; Claude Code does so after about 30 days by default. From the skill's folder, this saves a small summary of what is there today:

```bash
python3 -I scripts/capture.py
```

On macOS you can run it automatically three times a month (undo with `--remove`):

```bash
scripts/install_monthly.sh
```

On Linux, add a line to `crontab -e` (not tested):

```
30 12 1,11,21 * * /usr/bin/python3 -I /path/to/year-with-ai/scripts/capture.py >/dev/null
```

## Settings

Optional, in `~/.year-with-ai/config.json`. Write only what you want to change:

```json
{
  "author": "your git name or email",
  "code_roots": ["~/projects"],
  "exclude_path": "/tmp/|/my-test-chats/"
}
```

All settings are in `DEFAULT_CONFIG` in [`scripts/common.py`](scripts/common.py).

## Privacy

- The scripts make no network requests. They write only to `~/.year-with-ai/`, plus one LaunchAgent file if you switch on the automatic summary.
- Text that looks like a login key is removed before anything is saved. This is pattern matching, so it can miss unusual keys. Treat the folder as private.
- The review itself is done by the AI agent you run it with: samples of your messages from **all** your tools are read by that one model and its provider.

## Limits

- It scores habits, not the value of your work. It can't tell you how much time AI saved.
- Marks come from AI judges. Part of the sample is judged twice, and last year's messages are judged again, to show how far you can trust them.
- Web and phone chats are only included if you import them.
- Tools change their formats. The scripts then warn you instead of counting zero.
- Only some tools record when you stop the AI, so "Staying in control" covers only those.

## License

MIT
