"""Readers: turn each tool's own history into the same simple Chat. Everything here is read only.

To add a tool, write a function path -> list[Chat] and add it to READERS, or convert its history to the
import format (see references/tools.md)."""
import collections, glob, json, os, re, sqlite3
from common import DATA, config, local

TEST = re.compile(r"\b(test|check\.sh|vitest|jest|pytest|playwright|lint|tsc|clippy|prepush)\b")
SHELL = re.compile(r"^(bash|shell|exec|exec_command|local_shell|run_command|run_shell_command|run_terminal_cmd|terminal|developer__shell)$", re.I)
EDIT = re.compile(r"^(edit|write|multiedit|notebookedit|apply_patch|patch|replace|replace_file_content|multi_replace_file_content|"
                  r"write_file|write_to_file|edit_file|search_replace|create_file|str_replace.*|developer__text_editor)$", re.I)
AGENT = re.compile(r"^(agent|task|spawn_agent|delegate|subagent|invoke_subagent)$", re.I)

class Chat:
    def __init__(self, tool, id, source=None, cwd="", sees_stops=False):
        self.tool, self.id, self.source, self.cwd = tool, id, source or tool, cwd
        self.sees_stops = sees_stops      # can this tool's history show that the user stopped the AI?
        self.by_agent = False             # started by another AI, not by the user
        self.human, self.stops, self.stamps = [], [], []
        self.n, self.models, self.last = collections.Counter(), collections.Counter(), ""

    @property
    def key(self):
        """Ids are only unique within one tool, so the tool's name is part of the key."""
        return self.id if self.tool == "claude-code" else f"{self.tool}:{self.id}"

    def seen(self, t):
        self.stamps.append(t)

    def user(self, t, text, mode=None):
        self.human.append((t, text, mode))

    def tool_call(self, name, command=""):
        name = str(name or ""); command = command if isinstance(command, str) else json.dumps(command)
        self.n["tools"] += 1; self.n["edits"] += bool(EDIT.match(name)); self.n["subagents"] += bool(AGENT.match(name))
        if SHELL.match(name):
            self.n["tests"] += bool(TEST.search(command))
            self.n["commits"] += "git" in command and " commit" in command
            self.n["pushes"] += "git" in command and " push" in command

def lines(path):
    with open(path, encoding="utf-8", errors="ignore") as f:
        for x in f:
            try:
                d = json.loads(x)
            except ValueError:
                continue
            if isinstance(d, dict):
                yield d

def text_of(c):
    if isinstance(c, str):
        return c
    if isinstance(c, dict):
        c = [c]
    return " ".join(x if isinstance(x, str) else x.get("text") or "" for x in c or []
                    if isinstance(x, str) or (isinstance(x, dict) and x.get("type", "text") in ("text", "input_text", "output_text") and isinstance(x.get("text") or "", str)))

def claude(path):
    """Claude Code, and every app that runs it (Orca and others): the app name is in `entrypoint`."""
    c = Chat("claude-code", os.path.basename(path)[:-6], sees_stops=True); src = cwd = None; usage = {}
    with open(path, encoding="utf-8", errors="ignore") as f:
        for line in f:
            if '"user"' not in line and '"assistant"' not in line:   # quick skip; some files are very large
                continue
            try:
                d = json.loads(line)
            except ValueError:
                continue
            kind = d.get("type")
            if kind not in ("user", "assistant") or d.get("isSidechain") or not d.get("timestamp"):
                continue
            t = local(d["timestamp"]); c.seen(t); msg = d.get("message") or {}; body = msg.get("content")
            blocks = [x for x in body if isinstance(x, dict)] if isinstance(body, list) else []
            if kind == "assistant":
                if msg.get("id"):
                    usage[msg["id"]] = (msg.get("model"), (msg.get("usage") or {}).get("output_tokens", 0))
                c.last = text_of(body).strip() or c.last
                for x in blocks:
                    if x.get("type") == "tool_use":
                        c.tool_call(x.get("name"), (x.get("input") or {}).get("command", ""))
                continue
            c.n["errors"] += sum(x.get("type") == "tool_result" and bool(x.get("is_error")) for x in blocks)
            if d.get("isMeta") or d.get("isCompactSummary"):
                continue
            tx = text_of(body).strip()
            if "[Request interrupted by user" in tx:
                c.stops.append(t); continue
            if (not tx or tx.startswith(("<", "This session is being continued", "Continue where you left off. Retry"))
                    or (d.get("origin") or {}).get("kind") not in (None, "human")):
                continue
            src = src or d.get("entrypoint") or "unknown"; cwd = cwd or d.get("cwd")
            c.user(t, tx, "full" if d.get("permissionMode") == "bypassPermissions" else d.get("permissionMode"))
    for m, o in usage.values():
        c.models[m] += o or 0
    c.source, c.cwd = src or "unknown", cwd or ""
    c.by_agent = c.source.startswith("sdk")
    return [c]

# Text that Codex itself adds as a "user" message.
CODEX_CONTEXT = re.compile(r"<(environment_context|user_instructions|skills?_instructions|turn_aborted|subagent_notification|skill|INSTRUCTIONS)\b|# AGENTS\.md instructions")

def codex(path):
    c = Chat("codex", os.path.basename(path)[:-6], sees_stops=True); mode = None; model = ""; total = 0
    for d in lines(path):
        p = d.get("payload") or {}; kind = d.get("type"); sub = p.get("type")
        if not d.get("timestamp"):
            continue
        t = local(d["timestamp"]); c.seen(t)
        if kind == "session_meta":
            c.id = p.get("id") or c.id; c.cwd = p.get("cwd") or c.cwd
            c.by_agent = isinstance(p.get("source"), dict) or p.get("source") == "exec" or "claude" in str(p.get("originator", "")).lower()
        elif kind == "turn_context":
            model = p.get("model") or model; box = p.get("sandbox_policy"); box = box.get("type") if isinstance(box, dict) else box
            mode = "full" if p.get("approval_policy") == "never" and box == "danger-full-access" else p.get("approval_policy")
        elif sub == "message" and p.get("role") == "user":
            tx = text_of(p.get("content")).strip()
            if tx and not CODEX_CONTEXT.match(tx):
                c.user(t, tx, mode)
        elif sub == "message" and p.get("role") == "assistant":
            c.last = text_of(p.get("content")).strip() or c.last
        elif sub in ("function_call", "custom_tool_call", "local_shell_call"):
            c.tool_call("shell" if sub == "local_shell_call" else p.get("name"), p.get("arguments") or p.get("input") or p.get("action") or "")
        elif sub == "turn_aborted":
            c.stops.append(t)
        elif sub == "token_count":
            total = max(total, (((p.get("info") or {}).get("total_token_usage")) or {}).get("output_tokens") or 0)
    c.models[model] += total
    return [c]

def antigravity(path):
    folder = path.split(os.sep + "brain" + os.sep)[0]; id = path.split(os.sep + "brain" + os.sep)[1].split(os.sep)[0]
    c = Chat("antigravity", id); db = os.path.join(folder, "conversation_summaries.db")
    if os.path.exists(db):
        try:
            with_db = sqlite3.connect("file:" + db.replace(" ", "%20") + "?mode=ro", uri=True, timeout=5)
            row = with_db.execute("select workspace_uris, parent_conversation_id from conversation_summaries where conversation_id=?", (id,)).fetchone()
            with_db.close()
            if row:
                m = re.search(r"file://([^\"',\]\s]+)", row[0] or ""); c.cwd = m.group(1) if m else ""; c.by_agent = bool(row[1])
        except sqlite3.Error:
            pass
    for d in lines(path):
        if not d.get("created_at"):
            continue
        t = local(d["created_at"]); c.seen(t); kind = d.get("type")
        if kind == "USER_INPUT" and d.get("source") == "USER_EXPLICIT":
            tx = d.get("content") or ""; m = re.search(r"<USER_REQUEST>\s*(.*?)\s*(</USER_REQUEST>|$)", tx, re.S); tx = m.group(1) if m else tx
            if tx.strip():
                c.user(t, tx.strip())
        elif kind == "PLANNER_RESPONSE":
            c.last = (d.get("content") or "").strip() or c.last; c.models[d.get("model") or ""] += d.get("output_tokens") or 0
            for x in d.get("tool_calls") or []:
                c.tool_call(x.get("name"), (x.get("args") or {}).get("CommandLine", ""))
        c.n["errors"] += kind == "ERROR_MESSAGE" or bool(d.get("exit_code"))
    return [c]

def goose(path):
    db = sqlite3.connect("file:" + path.replace(" ", "%20") + "?mode=ro", uri=True, timeout=5); out = []
    for id, cwd, kind, tokens in db.execute("select id, working_dir, session_type, coalesce(accumulated_output_tokens, output_tokens, 0) from sessions").fetchall():
        c = Chat("goose", id, cwd=cwd or ""); c.by_agent = kind not in ("user", "", None); c.models[""] += tokens or 0
        for role, body, ts in db.execute("select role, content_json, created_timestamp from messages where session_id=? order by id", (id,)):
            t = local(ts * 1000 if ts < 1e11 else ts); c.seen(t); body = json.loads(body); tx = text_of(body).strip()
            if role == "user" and tx:
                c.user(t, tx)
            elif role == "assistant":
                c.last = tx or c.last
                for x in body if isinstance(body, list) else []:
                    if isinstance(x, dict) and x.get("type") == "toolRequest":
                        call = (x.get("toolCall") or {}).get("value") or {}
                        c.tool_call(call.get("name"), (call.get("arguments") or {}).get("command", ""))
        out.append(c)
    db.close()
    return out

def simple_log(path, tool):
    """Experimental: logs with one record per message and a recognisable role. Built from descriptions, not real files."""
    c = Chat(tool, os.path.basename(path).rsplit(".", 1)[0]); when = os.path.getmtime(path) * 1000
    if c.id == "events":
        c.id = os.path.basename(os.path.dirname(path))
    if path.endswith(".json"):
        whole = json.load(open(path, encoding="utf-8", errors="ignore")); rows = whole if isinstance(whole, list) else whole.get("messages") or []
    else:
        rows = lines(path)
    done = set()
    for d in rows:
        if not isinstance(d, dict):
            continue
        inner = next((d[k] for k in ("message", "payload", "data") if isinstance(d.get(k), dict)), {}); both = {**d, **inner}
        c.cwd = c.cwd or both.get("cwd") or both.get("workingDirectory") or ""
        if d.get("id") and d["id"] in done:   # some tools write a message again when it grows
            continue
        done.add(d.get("id"))
        ts = d.get("timestamp") or inner.get("timestamp") or d.get("created_at") or d.get("time")
        try:
            t = local(ts * 1000 if isinstance(ts, (int, float)) and ts < 1e11 else ts or when)
        except (ValueError, AttributeError):
            t = local(when)
        role = str(inner.get("role") or d.get("role") or d.get("type") or "").lower().split(".")[0]
        body = both.get("content") if both.get("content") is not None else both.get("text") or both.get("parts") or ""
        tx = text_of(body).strip()
        if role in ("user", "human") and tx and not tx.startswith("<"):
            c.seen(t); c.user(t, tx)
        elif role in ("assistant", "gemini", "model", "agent"):
            c.seen(t); c.last = tx or c.last
            calls = both.get("toolCalls") or both.get("tool_calls") or [x for x in body if isinstance(x, dict) and "tool" in str(x.get("type", "")).lower()] if isinstance(body, (list, str)) else []
            for x in calls or []:
                a = x.get("args") or x.get("input") or x.get("arguments") or {}
                c.tool_call(x.get("name"), a.get("command", "") if isinstance(a, dict) else a)
            c.models[both.get("model") or ""] += (both.get("tokens") or {}).get("output", 0) if isinstance(both.get("tokens"), dict) else 0
    return [c]

def imported(path):
    """The import format. One JSON object per line; see references/tools.md."""
    chats = {}
    for d in lines(path):
        c = chats.setdefault(str(d["chat"]), Chat(d["tool"], str(d["chat"]), cwd=d.get("cwd") or "", sees_stops=bool(d.get("sees_stops"))))
        c.sees_stops = c.sees_stops or d["role"] == "stop"; t = local(d["time"]); c.seen(t); tx = (d.get("text") or "").strip()
        if d["role"] == "user" and tx:
            c.user(t, tx, d.get("mode"))
        elif d["role"] == "assistant":
            c.last = tx or c.last; c.models[d.get("model") or ""] += d.get("output_tokens") or 0
        elif d["role"] == "tool":
            c.tool_call(d.get("name"), d.get("command") or ""); c.n["errors"] += bool(d.get("error"))
        elif d["role"] == "stop":
            c.stops.append(t)
    return list(chats.values())

E = lambda name, fallback: os.environ.get(name) or fallback
ORCA = "~/Library/Application Support/orca"
# tool -> (reader, tested on real data?, places to look)
READERS = {
    "claude-code": (claude, True, None),   # places come from transcript_roots in the settings
    "codex": (codex, True, [E("CODEX_HOME", "~/.codex") + "/sessions/**/*.jsonl", E("CODEX_HOME", "~/.codex") + "/archived_sessions/**/*.jsonl"]),
    "antigravity": (antigravity, True, ["~/.gemini/antigravity*/brain/*/.system_generated/logs/transcript_full.jsonl",
                                        ORCA + "/agy-sessions/*/brain/*/.system_generated/logs/transcript_full.jsonl"]),
    "goose": (goose, True, ["~/.local/share/goose/sessions/sessions.db"]),
    "gemini-cli": (simple_log, False, ["~/.gemini/tmp/*/chats/session-*.json*"]),
    "qwen-code": (simple_log, False, [E("QWEN_HOME", "~/.qwen") + "/projects/*/chats/*.jsonl"]),
    "cursor": (simple_log, False, ["~/.cursor/projects/*/agent-transcripts/**/*.jsonl"]),
    "copilot-cli": (simple_log, False, [E("COPILOT_HOME", "~/.copilot") + "/session-state/*/events.jsonl", E("COPILOT_HOME", "~/.copilot") + "/session-state/*.jsonl"]),
    "pi": (simple_log, False, [E("PI_CODING_AGENT_DIR", "~/.pi/agent") + "/sessions/**/*.jsonl"]),
    "import": (imported, True, [DATA + "/import/*.jsonl"]),
}
# Tools whose history is recognised but not read. The agent converts these to the import format.
NOT_READ = {
    "opencode": ["~/.local/share/opencode/opencode*.db", "~/.local/share/opencode/storage/session"],
    "cursor (app chats)": ["~/.cursor/chats/*/*/store.db", "~/Library/Application Support/Cursor/User/workspaceStorage/*/state.vscdb", "~/.config/Cursor/User/workspaceStorage/*/state.vscdb"],
    "windsurf": ["~/.codeium/windsurf/cascade/*"],
    "cline / roo / kilo": ["~/Library/Application Support/Code/User/globalStorage/*/tasks/*", "~/.config/Code/User/globalStorage/*/tasks/*"],
    "aider": ["~/.aider.chat.history.md", "~/projects/*/.aider.chat.history.md"],
}

def look(patterns):
    out = {}
    for p in patterns:
        for x in glob.glob(os.path.expanduser(p), recursive=True):
            out[os.path.realpath(x)] = 1
    return list(out)

def find_files():
    cfg = config(); jobs = []; best = {}
    for root in look(cfg["transcript_roots"]):
        for x in glob.glob(glob.escape(root) + "/projects/*/*.jsonl"):
            x = os.path.realpath(x); f = os.path.basename(x)
            if f not in best or os.path.getsize(x) > os.path.getsize(best[f]):
                best[f] = x
    jobs += [("claude-code", x) for x in best.values()]
    for tool, (_, _, places) in READERS.items():
        if places and tool not in cfg["skip_tools"]:
            jobs += [(tool, x) for x in look(places + cfg["more_places"].get(tool, []))]
    return jobs, {t: len(f) for t, p in NOT_READ.items() if (f := look(p))}

def read(job):
    tool, path = job
    try:
        fn = READERS[tool][0]
        return tool, path, (fn(path, tool) if fn is simple_log else fn(path)), None
    except Exception as e:   # one unreadable file must not stop the others
        return tool, path, [], f"{tool}: {os.path.basename(path)}: {type(e).__name__}: {e}"
