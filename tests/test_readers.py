"""Checks the readers on invented chats. Run: python3 tests/test_readers.py"""
import glob, gzip, json, os, sqlite3, subprocess, sys, tempfile, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = "ghp_" + "a1B2" * 9     # invented; must never reach the archive

def build(home):
    def put(path, rows):
        p = os.path.join(home, path); os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write("\n".join(json.dumps(r) for r in rows) + "\n")
    t = lambda s: f"2027-01-05T10:00:{s:02d}Z"
    say = lambda role, text: {"role": role, "content": [{"type": "text", "text": text}]}
    put(".claude/projects/p/c1.jsonl", [
        {"type": "user", "timestamp": t(1), "entrypoint": "someapp", "cwd": "/x/projects/demo", "permissionMode": "bypassPermissions", "message": say("user", "please fix the login " + KEY)},
        {"type": "assistant", "timestamp": t(5), "message": {"id": "a", "model": "m", "usage": {"output_tokens": 7}, "content": [{"type": "tool_use", "name": "Bash", "input": {"command": "pytest"}}]}},
        {"type": "user", "timestamp": t(9), "message": say("user", "[Request interrupted by user]")}])
    talk = lambda id, by: [{"timestamp": t(1), "type": "session_meta", "payload": {"id": id, "cwd": "/x/projects/demo", "originator": by, "source": "cli"}},
        {"timestamp": t(1), "type": "response_item", "payload": {"type": "message", "role": "user", "content": [{"type": "input_text", "text": "<environment_context>x"}]}},
        {"timestamp": t(2), "type": "response_item", "payload": {"type": "message", "role": "user", "content": [{"type": "input_text", "text": "explain this error to me " + id}]}},
        {"timestamp": t(4), "type": "response_item", "payload": {"type": "function_call", "name": "exec_command", "arguments": "{\"cmd\": \"git commit -m x\"}"}},
        {"timestamp": t(6), "type": "event_msg", "payload": {"type": "turn_aborted"}}]
    put(".codex/sessions/2027/01/05/rollout-1.jsonl", talk("cx1", "codex_cli"))
    put(".codex/sessions/2027/01/05/rollout-2.jsonl", talk("cx2", "Claude Code"))
    put(".gemini/antigravity-cli/brain/ag1/.system_generated/logs/transcript_full.jsonl", [
        {"type": "USER_INPUT", "source": "USER_EXPLICIT", "created_at": t(1), "content": "<USER_REQUEST>\nmake a short plan first\n</USER_REQUEST>"},
        {"type": "PLANNER_RESPONSE", "created_at": t(3), "model": "g", "output_tokens": 5, "tool_calls": [{"name": "run_command", "args": {"CommandLine": "npm test"}}]}])
    os.makedirs(home + "/.local/share/goose/sessions"); db = sqlite3.connect(home + "/.local/share/goose/sessions/sessions.db")
    db.execute("create table sessions (id, working_dir, session_type, accumulated_output_tokens, output_tokens)")
    db.execute("create table messages (id integer primary key, session_id, role, content_json, created_timestamp)")
    db.execute("insert into sessions values ('g1', '/x/projects/demo', 'user', 3, 3)")
    db.execute("insert into messages (session_id, role, content_json, created_timestamp) values ('g1', 'user', ?, 1799143200)", (json.dumps([{"type": "text", "text": "what does this do"}]),))
    db.commit(); db.close()
    put(".gemini/tmp/p/chats/session-1.jsonl", [{"id": "1", "timestamp": t(1), "type": "user", "content": "please add a login test"},
        {"id": "2", "timestamp": t(3), "type": "gemini", "content": "ok", "toolCalls": [{"name": "run_shell_command", "args": {"command": "git push"}}]}])
    put(".cursor/projects/p/agent-transcripts/a/a.jsonl", [{"role": "user", "message": say("user", "why is this page slow")}])
    put(".copilot/session-state/s1/events.jsonl", [{"type": "user.message", "timestamp": t(1), "data": {"content": "write a plan first please"}}])
    put(".pi/agent/sessions/w/1.jsonl", [{"type": "message", "id": "1", "timestamp": t(1), "message": say("user", "fix the broken build now")}])
    put(".qwen/projects/q/chats/z.jsonl", [{"strange": "format"}])
    put(".year-with-ai/import/m.jsonl", [{"tool": "mytool", "chat": "1", "time": t(1), "role": "user", "text": "show me the test result"}, {"tool": "mytool", "chat": "1", "time": t(2), "role": "stop"}])
    os.makedirs(home + "/.local/share/opencode"); open(home + "/.local/share/opencode/opencode.db", "w").close()

def main():
    with tempfile.TemporaryDirectory() as home:
        build(home); env = {k: v for k, v in os.environ.items() if k not in ("YEAR_WITH_AI_DATA", "CODEX_HOME", "QWEN_HOME", "COPILOT_HOME", "PI_CODING_AGENT_DIR")}
        env["HOME"] = home; run = lambda: json.loads(subprocess.run([sys.executable, "-I", ROOT + "/scripts/capture.py"], env=env, capture_output=True, text=True, check=True).stdout)
        out = run(); load = lambda kind: [json.loads(x) for p in glob.glob(f"{home}/.year-with-ai/archive/*/{kind}.jsonl.gz") for x in gzip.open(p, "rt")]
        chats = {(c["tool"], c["key"].split(":")[-1]): c for c in load("chats")}; msgs = load("messages")
        for tool in ("claude-code", "codex", "antigravity", "goose", "gemini-cli", "cursor", "copilot-cli", "pi"):
            assert out["tools"][tool]["messages"] >= 1, tool
        c = chats["claude-code", "c1"]; assert (c["stops"], c["tests"], c["output_tokens"], c["source"], c["project"]) == (1, 1, 7, "someapp", "demo"), c
        assert [m["mode"] for m in msgs if m["tool"] == "claude-code"] == ["full"]
        c = chats["codex", "cx1"]; assert (c["human"], c["stops"], c["commits"], c["skip"]) == (1, 1, 1, ""), c
        assert chats["codex", "cx2"]["skip"] == "agent"
        assert chats["antigravity", "ag1"]["tests"] == 1 and any(m["text"] == "make a short plan first" for m in msgs)
        assert chats["goose", "g1"]["project"] == "demo" and chats["mytool", "1"]["stops"] == 1
        assert out["found_but_not_read"] == {"opencode": 1} and any(p.startswith("qwen-code") for p in out["problems"])
        assert KEY not in json.dumps([msgs, list(chats.values())]) and any(m["had_key"] for m in msgs)
        assert chats["pi", "1"] and chats["mytool", "1"], "same id in two tools must stay two chats"
        keys = out["login_keys"]
        assert keys["messages"] == sum(m["had_key"] for m in msgs) > 0 and re.fullmatch(r"\d{4}-\d\d-\d\d [\w-]+", keys["found"][0]) and KEY not in json.dumps(out), keys
        n = len(msgs); assert "smaller_than_last_time" not in run() and len(load("messages")) == n, "a second run must not add anything"
        shutil.rmtree(home + "/.codex"); out = run()                  # the tool deletes its old chats
        assert any(x.startswith("codex: 0 ") and "last time" in x for x in out["smaller_than_last_time"]), out
        assert len(load("messages")) == n
        said = subprocess.run([sys.executable, "-I", ROOT + "/scripts/sample.py", "--year", msgs[0]["time"][:4], "--quick"], env=env, capture_output=True, text=True, check=True).stdout
        assert "messages can be marked" in said and "shorter than 4 words" in said, said
        judging = home + "/judging"; os.makedirs(judging)
        with open(judging + "/plan.json", "w") as f:
            json.dump(dict(batches=1, cuts=[]), f)
        for name in ("key_messages.csv", "key_chats.csv"):
            with open(f"{judging}/{name}", "w") as f:
                f.write("id,period\nm1,P1\n")
        r = subprocess.run([sys.executable, "-I", ROOT + "/scripts/score.py", "--year", "2026", "--dir", judging], env=env, capture_output=True, text=True)
        assert r.returncode == 1 and r.stderr.strip().endswith("lab_m_1.csv is missing. Ask judge 1 to write it, then run score.py again.") and "Traceback" not in r.stderr, r.stderr
    print("All reader checks passed.")

if __name__ == "__main__":
    main()
