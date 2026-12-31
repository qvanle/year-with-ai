"""Save a small, key-free summary of chats before Claude Code deletes them (30 days by default).
Safe to run any time: it adds to the archive and never removes from it.
Usage: python3 capture.py"""
import collections, hashlib, json, os, re, sqlite3, sys, time
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, clean, config, expand, local, project, read_rows, words, write_rows

TEST = re.compile(r"\b(test|check\.sh|vitest|jest|pytest|playwright|lint|tsc|clippy|prepush)\b")

def text_of(c):
    if isinstance(c, str):
        return c
    return " ".join(x.get("text", "") for x in c or [] if isinstance(x, dict) and x.get("type") == "text")

def read_chat(path):
    n = collections.Counter(); human = []; stops = []; stamps = []; last = ""; src = cwd = None
    models = collections.Counter(); usage = {}
    try:
        for line in open(path, errors="ignore"):
            if '"type":"user"' not in line and '"type":"assistant"' not in line:
                continue
            try:
                d = json.loads(line)
            except ValueError:
                continue
            kind = d.get("type")
            if kind not in ("user", "assistant") or d.get("isSidechain") or not d.get("timestamp"):
                continue
            t = local(d["timestamp"]); stamps.append(t)
            msg = d.get("message") or {}; c = msg.get("content")
            if kind == "assistant":
                if msg.get("id"):
                    usage[msg["id"]] = (msg.get("model"), (msg.get("usage") or {}).get("output_tokens", 0))
                last = text_of(c).strip() or last
                for x in c if isinstance(c, list) else []:
                    if not isinstance(x, dict) or x.get("type") != "tool_use":
                        continue
                    n["tools"] += 1; name = x.get("name")
                    cmd = str((x.get("input") or {}).get("command", "")) if name == "Bash" else ""
                    n["edits"] += name in ("Edit", "Write", "NotebookEdit")
                    n["subagents"] += name in ("Agent", "Task")
                    n["tests"] += bool(TEST.search(cmd))
                    n["commits"] += "git" in cmd and " commit" in cmd
                    n["pushes"] += "git" in cmd and " push" in cmd
                continue
            for x in c if isinstance(c, list) else []:
                n["errors"] += isinstance(x, dict) and x.get("type") == "tool_result" and bool(x.get("is_error"))
            if d.get("isMeta") or d.get("isCompactSummary"):
                continue
            tx = text_of(c).strip()
            if "[Request interrupted by user" in tx:
                stops.append(t); continue
            if (not tx or tx.startswith(("<", "This session is being continued", "Continue where you left off. Retry"))
                    or (d.get("origin") or {}).get("kind") not in (None, "human")):
                continue
            src = src or d.get("entrypoint") or "unknown"; cwd = cwd or d.get("cwd")
            human.append((t, tx, d.get("permissionMode")))
    except OSError as e:
        return {"error": f"{path}: {e}"}
    if not human:
        return None
    for m, o in usage.values():
        models[m] += o or 0
    active = sum(g for g in ((b - a).total_seconds() for a, b in zip(stamps, stamps[1:])) if 0 < g < 600)
    return dict(id=os.path.basename(path)[:-6], source=src, cwd=cwd or "", human=human, stops=sorted(set(stops)),
                n=dict(n), last=clean(last[-6000:], 6000)[-450:], active_minutes=round(active / 60, 1),
                output_tokens=sum(models.values()), model=(models.most_common(1) or [("", 0)])[0][0],
                start=stamps[0], end=stamps[-1])

def key(t, text):
    return t.strftime("%Y%m%d%H%M%S") + hashlib.sha1(text[:400].encode()).hexdigest()[:10]

def merge(kind, by_month, better):
    for month, rows in by_month.items():
        p = f"{DATA}/archive/{month}/{kind}.jsonl.gz"
        old = {r["key"]: r for r in read_rows(p)}
        for r in rows:
            if r["key"] not in old or better(r, old[r["key"]]):
                old[r["key"]] = r
        write_rows(p, sorted(old.values(), key=lambda r: (r.get("time") or r.get("start"), r["key"])))

def orca_numbers(path):
    """Approvals and corrections that only Orca records. Its format may change, so failure is not fatal."""
    out = collections.defaultdict(list)
    db = sqlite3.connect("file:" + path.replace(" ", "%20") + "?mode=ro", uri=True, timeout=5)
    for (p,) in db.execute("select payload_json from journal_items where kind='approval'"):
        r = json.loads(p); b = r["body"]; s = b.get("resolution") or {}
        if r.get("observedAt") and s.get("resolvedAt"):
            t = local(r["observedAt"])
            out[t.strftime("%Y-%m")].append(dict(key="a:" + r["itemId"], time=t.isoformat(), kind="approval",
                what=b.get("toolName") or b.get("title"), answer=s.get("selectedOptionId"),
                seconds=round((s["resolvedAt"] - r["observedAt"]) / 1000, 1)))
    q = ("select i.item_id, i.payload_json from journal_submission_attempts a join journal_items i "
         "on i.session_id=a.session_id and i.item_id=a.item_id where a.steer_turn_item_id is not null")
    for i, p in db.execute(q):
        r = json.loads(p)
        if r.get("observedAt"):
            t = local(r["observedAt"])
            tx = " ".join(x.get("text", "") for x in r["body"].get("blocks", []) if x.get("type") == "text")
            out[t.strftime("%Y-%m")].append(dict(key="s:" + i, time=t.isoformat(), kind="midwork_message", text=clean(tx, 200)))
    db.close()
    return out

def main():
    began = time.time(); os.umask(0o077); os.makedirs(DATA, mode=0o700, exist_ok=True); cfg = config()
    files = {}
    for root in expand(cfg["transcript_roots"]):
        base = os.path.join(root, "projects")
        for d in os.listdir(base) if os.path.isdir(base) else []:
            folder = os.path.join(base, d)
            for f in os.listdir(folder) if os.path.isdir(folder) else []:
                p = os.path.realpath(os.path.join(folder, f))
                if f.endswith(".jsonl") and (f not in files or os.path.getsize(p) > os.path.getsize(files[f])):
                    files[f] = p
    order = sorted(files.values(), key=os.path.getsize, reverse=True)
    with Pool(4) as pool:
        got = [r for r in pool.imap_unordered(read_chat, order) if r]
    problems = [r["error"] for r in got if "error" in r]
    chats = sorted((r for r in got if "error" not in r), key=lambda r: -len(r["human"]))
    seen, msgs, rows = set(), collections.defaultdict(list), collections.defaultdict(list)
    events = collections.defaultdict(list)
    for r in chats:
        first = r["human"][0][1]; own = 0
        why = ("test" if (cfg["exclude_path"] and re.search(cfg["exclude_path"], r["cwd"]))
               or (cfg["exclude_first_text"] and re.match(cfg["exclude_first_text"], first, re.I))
               else "manual" if any(r["id"].startswith(x) for x in cfg["exclude_chats"]) else "")
        fresh = []
        for t, tx, mode in r["human"]:
            k = key(t, tx)
            if k not in seen:
                seen.add(k); own += 1; fresh.append((k, t, tx, mode))
        if not why and own < 0.3 * len(r["human"]):
            why = "copy"
        # A stop is an event of its own: a copied chat repeats it with the same time, so the key removes doubles.
        for t in r["stops"] if why in ("", "copy") else []:
            events[t.strftime("%Y-%m")].append(dict(key="x:" + t.isoformat(), time=t.isoformat(), kind="stop", source=r["source"]))
        # Terminal messages come from history.jsonl, which covers the whole year.
        for k, t, tx, mode in fresh if r["source"] != "cli" else []:
            c = clean(tx, 400)
            msgs[t.strftime("%Y-%m")].append(dict(key=k, time=t.isoformat(timespec="seconds"), source=r["source"],
                chat=r["id"], project=project(r["cwd"]), text=c, words=words(clean(tx, 20000)), mode=mode,
                had_key="<R>" in clean(tx, 20000), skip="test" if why in ("test", "manual") else ""))
        texts = [clean(x[1], 130) for x in r["human"]]
        if len(texts) > 14:
            rest = texts[5:-3]; step = max(1, len(rest) // 6)
            texts = texts[:5] + rest[::step][:6] + texts[-3:]
        rows[r["start"].strftime("%Y-%m")].append(dict(key=r["id"], start=r["start"].isoformat(timespec="minutes"),
            end=r["end"].isoformat(timespec="minutes"), source=r["source"], project=project(r["cwd"]), human=len(r["human"]),
            stops=len(r["stops"]), **{k: r["n"].get(k, 0) for k in ("tools", "edits", "tests", "commits", "pushes", "errors", "subagents")},
            active_minutes=r["active_minutes"], output_tokens=r["output_tokens"], model=r["model"],
            messages=texts, last=r["last"], skip=why))
    other = {r["id"] for r in chats if r["source"] != "cli"}
    h = os.path.expanduser(cfg["history"]); count = 0
    if os.path.exists(h):
        for line in open(h, errors="ignore"):
            try:
                d = json.loads(line); tx = (d.get("display") or "").strip(); t = local(d["timestamp"])
            except (ValueError, KeyError):
                continue
            if not tx or tx[0] in "/!" or tx == "exit" or d.get("sessionId") in other:
                continue
            count += 1
            msgs[t.strftime("%Y-%m")].append(dict(key=key(t, tx), time=t.isoformat(timespec="seconds"), source="cli",
                chat=d.get("sessionId") or "", project=project(d.get("project")), text=clean(tx, 400),
                words=words(clean(tx, 20000)), mode=None, had_key="<R>" in clean(tx, 20000), skip=""))
    merge("messages", msgs, lambda a, b: False)
    merge("chats", rows, lambda a, b: a["end"] >= b["end"])
    merge("orca", events, lambda a, b: False)
    try:
        if os.path.exists(os.path.expanduser(cfg["orca_db"])):
            merge("orca", orca_numbers(os.path.expanduser(cfg["orca_db"])), lambda a, b: False)
    except (sqlite3.Error, KeyError, ValueError, TypeError) as e:
        problems.append(f"Orca numbers not read: {e}")
    skipped = collections.Counter(r["skip"] or "kept" for v in rows.values() for r in v)
    summary = dict(ran=time.strftime("%Y-%m-%d %H:%M"), seconds=round(time.time() - began), transcripts=len(files),
                   chats=dict(skipped), messages={m: len(v) for m, v in sorted(msgs.items())}, problems=problems)
    with open(f"{DATA}/capture.log", "a") as f:
        f.write(json.dumps(summary) + "\n")
    print(json.dumps(summary, indent=1))
    return 1 if problems and not chats else 0

if __name__ == "__main__":
    sys.exit(main())
