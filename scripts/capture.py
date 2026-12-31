"""Save a small, key-free summary of your AI chats before your tools delete them (Claude Code: about 30 days).
Safe to run any time: it adds to the archive and never removes from it.
Usage: python3 capture.py"""
import collections, glob, hashlib, json, os, re, sqlite3, sys, time
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, clean, config, local, project, read_rows, words, write_rows
from readers import READERS, find_files, read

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

def fewer(log, tools):
    """Why a count is below the one of the run before."""
    try:
        with open(log, encoding="utf-8") as f:
            before = json.loads(f.read().splitlines()[-1])["tools"]
    except (OSError, ValueError, IndexError, KeyError):
        return []
    return [f"{tool}: {tools.get(tool, {}).get(k, 0)} {k} now, {x[k]} last time. The tool no longer has the older ones, or a setting now "
            "leaves them out. The archive keeps all that was read before."
            for tool, x in before.items() for k in ("chats", "messages") if tools.get(tool, {}).get(k, 0) < x.get(k, 0)]

def main():
    began = time.time(); os.umask(0o077); os.makedirs(DATA, mode=0o700, exist_ok=True); cfg = config()
    jobs, not_read = find_files(); jobs.sort(key=lambda j: -os.path.getsize(j[1])); chats, problems = [], []
    tools = collections.defaultdict(lambda: dict(files=0, chats=0, messages=0))
    with Pool(4) as pool:
        for tool, path, found, error in pool.imap_unordered(read, jobs):
            tools[tool]["files"] += 1; problems += [error] if error else []
            for c in found:
                if c.human:
                    tools[tool]["chats"] += 1; tools[tool]["messages"] += len(c.human); chats.append(c)
    for tool, x in tools.items():
        x["status"] = "tested" if READERS[tool][1] else "EXPERIMENTAL: compare a few chats with the originals"
        if x["files"] and not x["messages"]:
            problems.append(f"{tool}: {x['files']} files found, but no user messages recognised. The format may have changed.")
    chats.sort(key=lambda c: -len(c.human))
    seen, msgs, rows, events = set(), *(collections.defaultdict(list) for _ in range(3))
    for r in chats:
        first = r.human[0][1]; own = 0
        why = ("test" if (cfg["exclude_path"] and re.search(cfg["exclude_path"], r.cwd))
               or (cfg["exclude_first_text"] and re.match(cfg["exclude_first_text"], first, re.I))
               else "manual" if any(r.id.startswith(x) for x in cfg["exclude_chats"]) else "agent" if r.by_agent else "")
        fresh = []
        for t, tx, mode in r.human:
            k = key(t, tx)
            if k not in seen:
                seen.add(k); own += 1; fresh.append((k, t, tx, mode))
        if not why and own < 0.3 * len(r.human):
            why = "copy"
        # A stop is an event of its own: a copied chat repeats it with the same time, so the key removes doubles.
        for t in sorted(set(r.stops)) if why in ("", "copy") else []:
            events[t.strftime("%Y-%m")].append(dict(key="x:" + t.isoformat(), time=t.isoformat(), kind="stop", source=r.source, tool=r.tool))
        # Claude Code's terminal messages come from history.jsonl instead, which goes back further than its chats.
        for k, t, tx, mode in fresh if r.source != "cli" else []:
            full = clean(tx, 20000)
            msgs[t.strftime("%Y-%m")].append(dict(key=k, time=t.isoformat(timespec="seconds"), tool=r.tool, source=r.source,
                chat=r.key, project=project(r.cwd), text=clean(tx, 400), words=words(full), mode=mode, sees_stops=r.sees_stops,
                had_key="<R>" in full, skip=why if why != "copy" else ""))
        texts = [clean(x[1], 130) for x in r.human]
        if len(texts) > 14:
            rest = texts[5:-3]; step = max(1, len(rest) // 6)
            texts = texts[:5] + rest[::step][:6] + texts[-3:]
        active = sum(g for g in ((b - a).total_seconds() for a, b in zip(r.stamps, r.stamps[1:])) if 0 < g < 600)
        start, end = min(r.stamps), max(r.stamps)
        rows[start.strftime("%Y-%m")].append(dict(key=r.key, start=start.isoformat(timespec="minutes"), end=end.isoformat(timespec="minutes"),
            tool=r.tool, source=r.source, project=project(r.cwd), human=len(r.human), stops=len(set(r.stops)),
            **{k: r.n.get(k, 0) for k in ("tools", "edits", "tests", "commits", "pushes", "errors", "subagents")},
            active_minutes=round(active / 60, 1), output_tokens=sum(r.models.values()), model=(r.models.most_common(1) or [("", 0)])[0][0],
            messages=texts, last=clean(r.last[-6000:], 6000)[-450:], skip=why))
    other = {r.id for r in chats if r.source != "cli"}; h = os.path.expanduser(cfg["history"])
    for line in open(h, encoding="utf-8", errors="ignore") if os.path.exists(h) else []:
        try:
            d = json.loads(line); tx = (d.get("display") or "").strip(); t = local(d["timestamp"])
        except (ValueError, KeyError):
            continue
        if not tx or tx[0] in "/!" or tx == "exit" or d.get("sessionId") in other:
            continue
        full = clean(tx, 20000); tools["claude-code"]["messages from terminal log"] = tools["claude-code"].get("messages from terminal log", 0) + 1
        msgs[t.strftime("%Y-%m")].append(dict(key=key(t, tx), time=t.isoformat(timespec="seconds"), tool="claude-code", source="cli",
            chat=d.get("sessionId") or "", project=project(d.get("project")), text=clean(tx, 400), words=words(full), mode=None,
            sees_stops=False, had_key="<R>" in full, skip=""))
    merge("messages", msgs, lambda a, b: False)
    merge("chats", rows, lambda a, b: a["end"] >= b["end"])
    merge("events", events, lambda a, b: False)
    try:
        if os.path.exists(os.path.expanduser(cfg["orca_db"])):
            merge("events", orca_numbers(os.path.expanduser(cfg["orca_db"])), lambda a, b: False)
    except (sqlite3.Error, KeyError, ValueError, TypeError) as e:
        problems.append(f"Orca numbers not read: {e}")
    skipped = collections.Counter(r["skip"] or "kept" for v in rows.values() for r in v)
    summary = dict(ran=time.strftime("%Y-%m-%d %H:%M"), seconds=round(time.time() - began), tools=dict(tools), chats=dict(skipped),
                   messages={m: len(v) for m, v in sorted(msgs.items())}, found_but_not_read=not_read, problems=problems)
    keys = sorted({(m["time"][:10], m["tool"], m["key"]) for path in glob.glob(f"{glob.escape(DATA)}/archive/*/messages.jsonl.gz")
                   for m in read_rows(path) if m.get("had_key")})
    summary["login_keys"] = dict(messages=len(keys), found=[f"{day} {tool}" for day, tool, _ in keys[-20:]])
    if keys:
        summary["login_keys"]["do"] = "Tell the person first, ask whether these keys were replaced, and write private_warning."
    smaller = fewer(f"{DATA}/capture.log", summary["tools"])
    if smaller:
        summary["smaller_than_last_time"] = smaller
    with open(f"{DATA}/capture.log", "a") as f:
        f.write(json.dumps(summary) + "\n")
    print(json.dumps(summary, indent=1))
    return 1 if problems and not chats else 0

if __name__ == "__main__":
    sys.exit(main())
