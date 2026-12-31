# year-with-ai

A [Claude Code](https://claude.com/claude-code) skill that reviews how well **you** work with AI over a year, using the history already on your computer.

It writes a plain-language report: a conclusion, the turning points of your year, what you and the AI delivered together, seven scored habits, accidents, and goals for next year.

It also tells you **how to improve**: one or two habits to change first with a sentence to copy, a few of your own messages rewritten, and setup changes such as a `CLAUDE.md` rule. It only suggests changes; you decide.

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

## Install

```bash
git clone https://github.com/qvanle/year-with-ai ~/.claude/skills/year-with-ai
```

You need Python 3.9 or newer and git. There is nothing else to install. Built and tested on macOS only.

## Use

In Claude Code:

```
/year-with-ai 2027
```

**Start saving now, not in December.** Claude Code deletes old chats after about 30 days by default. This saves a small summary of what is there today:

```bash
python3 -I ~/.claude/skills/year-with-ai/scripts/capture.py
```

On macOS you can run it automatically three times a month (undo with `--remove`):

```bash
~/.claude/skills/year-with-ai/scripts/install_monthly.sh
```

## Settings

Optional, in `~/.claude/year-with-ai/config.json`. Write only what you want to change:

```json
{
  "author": "your git name or email",
  "code_roots": ["~/projects"],
  "exclude_path": "/tmp/|/my-test-chats/"
}
```

All settings are in `DEFAULT_CONFIG` in [`scripts/common.py`](scripts/common.py).

## Privacy

- The scripts make no network requests. They write only to `~/.claude/year-with-ai/`, plus one LaunchAgent file if you switch on the automatic summary.
- Text that looks like a login key is removed before anything is saved. This is pattern matching, so it can miss unusual keys. Treat the folder as private.
- The review itself is done by Claude: samples of your messages and short chat summaries are read by the model, like any other Claude Code chat.

## Limits

- It scores habits, not the value of your work. It can't tell you how much time AI saved.
- Marks come from AI judges. Part of the sample is judged twice, and last year's messages are judged again, to show how far you can trust them.
- It covers Claude Code in the terminal and in [Orca](https://github.com/stablyai/orca). Claude on the web or phone is not included.
- Orca's internal data format can change; those numbers are then skipped with a warning.

## License

MIT
