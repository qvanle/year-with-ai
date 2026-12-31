# Tools and how to add one

An app or ADE that runs another tool usually needs nothing extra: the chats are stored by the tool inside it. Orca running Claude Code, for example, is read by the Claude Code reader, and the app's name is kept in `source`. If the app gives the tool its own home folder, add that folder in the settings (`transcript_roots` for Claude Code, `more_places` for others).

## What is read

| Tool | State | Notes |
| --- | --- | --- |
| Claude Code, also inside apps | Tested on 173 real chat files | Sees stops, permission mode, tests, commits. `history.jsonl` adds terminal messages from the whole year |
| Codex | Tested on 5 short real chats, all started by another AI | Interactive chats, stops and tool calls follow the format but were not seen in real files |
| Antigravity CLI | Tested on 4 real chats | Its history does not show stops |
| Goose | Tested on 3 very short real chats | Tool calls not seen in real files. Does not show stops |
| Gemini CLI, Qwen Code, Cursor agent transcripts, Copilot CLI, Pi | **Experimental** | Written from descriptions and invented files only. Working folder and time can be missing |
| OpenCode, Cursor app chats, Windsurf, Cline, Roo, Kilo, Aider | Recognised, **not read** | Listed under `found_but_not_read`; use the import format |
| Anything else, and web or phone chats | Import format | For example from an account's data export |

Chats that one AI started in another tool are marked `agent` and do not count as the user's messages.

## The import format
Put `.jsonl` files in `~/.year-with-ai/import/`, one JSON object per line, in order of time:

```json
{"tool":"mytool","chat":"abc","time":"2027-01-08T10:00:00Z","role":"user","text":"show me the test result","cwd":"/home/me/projects/demo"}
{"tool":"mytool","chat":"abc","time":"2027-01-08T10:00:03Z","role":"tool","name":"bash","command":"pytest"}
{"tool":"mytool","chat":"abc","time":"2027-01-08T10:00:09Z","role":"assistant","text":"All 12 tests pass.","model":"x","output_tokens":40}
{"tool":"mytool","chat":"abc","time":"2027-01-08T10:00:20Z","role":"stop"}
```

- Needed: `tool`, `chat`, `time` (with a time zone, or in milliseconds), `role` (`user`, `assistant`, `tool`, `stop`).
- Add `"sees_stops": true` to a chat if the tool records stops. Without it, zero stops would look like bad control when it only means "not known".
- `mode`: `"full"` when the AI could act without asking.

## Converting a new tool
1. Find its history: the tool's documentation, or recently changed files in its settings folder. An official export command is better than reading its database.
2. Open the history **read only**. Copy a database before looking at it, and never write into another tool's folder.
3. Look at the shape first (keys and types), not at whole chats, because they can hold login keys and private text.
4. Leave out text the tool adds itself (instructions, environment, summaries of earlier chats) and chats started by another AI.
5. Write the import file, run `capture.py`, and compare: number of chats, first and last date, and three chats read next to the originals.
6. Tell the user what the tool's history does not show.

To support a tool for everyone, add a function to `scripts/readers.py` and invented examples to `tests/test_readers.py`. Never add real chats.
