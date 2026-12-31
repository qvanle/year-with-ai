"""Add up the judges' marks and the counted habits. Usage: python3 score.py --year 2027 [--dir JUDGING_FOLDER]"""
import argparse, collections, csv, datetime as dt, json, math, os, statistics as st, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, archive, read_csv

FLAGS = ["clear", "proof", "understand", "plan", "wrong"]
OLD = dict(clear="clear_request", proof="asks_proof", understand="asks_to_understand", plan="plans_first", wrong="says_wrong")
BANDS = dict(clear=(20, 40, 60), proof=(5, 15, 30), understand=(10, 20, 35), plan=(3, 8, 15), wrong=(5, 15, 999), control=(3, 6, 9))
short = lambda chat: chat if ":" in chat else chat[:8]
points = lambda skill, v: 1 + sum(v >= b for b in BANDS[skill])
focus_points = lambda v: 4 if v <= 2 else 3 if v <= 3 else 2 if v <= 4 else 1

def wilson(k, n):
    p = k / n; z = 1.96; d = 1 + z * z / n; m = p + z * z / (2 * n); w = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return [round(100 * (m - w) / d, 1), round(100 * (m + w) / d, 1)]

def pvalue(a, n, b, m):
    q = (a + b) / (n + m); s = math.sqrt(q * (1 - q) * (1 / n + 1 / m))
    return round(math.erfc(abs(a / n - b / m) / s / math.sqrt(2)), 3) if s else 1.0

def kappa(x, y):
    n = len(x); o = sum(a == b for a, b in zip(x, y)) / n; e = sum((x.count(v) / n) * (y.count(v) / n) for v in set(x) | set(y))
    return round((o - e) / (1 - e), 2) if e < 1 else None

def load(folder, name, n, ids, home, parse):
    """First judge = the batch an item belongs to; second judge = the batch that got it as an extra."""
    first, second = {}, {}
    for i in range(1, n + 1):
        path = f"{folder}/{name}_{i}" + (".csv" if parse is parse_messages else ".jsonl")
        if not os.path.exists(path):
            sys.exit(f"{path} is missing. Ask judge {i} to write it, then run score.py again.")
        for r in parse(f"{folder}/{name}_{i}"):
            if r["id"] not in ids:
                sys.exit(f"{name}_{i}: unknown id {r['id']}")
            (first if home[r["id"]] == i else second)[r["id"]] = r
    missing = [i for i in ids if i not in first]
    if missing:
        sys.exit(f"{name}: {len(missing)} items without a mark, e.g. {missing[:5]}. Ask that judge to finish.")
    return first, second

def parse_messages(path):
    for r in csv.reader(open(path + ".csv", encoding="utf-8")):
        if r and r[0] != "id":
            if len(r) != 7 or any(x not in "01" or not x for x in r[1:6]):
                sys.exit(f"{path}.csv: bad line {r}")
            yield dict(id=r[0], topic=r[6].strip(), **dict(zip(FLAGS, map(int, r[1:6]))))

def parse_chats(path):
    for line in open(path + ".jsonl", encoding="utf-8"):
        if line.strip():
            yield json.loads(line)

def habits(year, start, end):
    """Measured directly from the archive, without judges."""
    m = [x for x in archive(year, "messages") if start <= x["time"][:10] < end and not x["skip"]]
    if not m:
        return None
    m.sort(key=lambda x: x["time"]); days = collections.defaultdict(list)
    for x in m:
        days[x["time"][:10]].append(x)
    T = [dt.datetime.fromisoformat(x["time"]) for x in m]
    near = [(a["chat"] != b["chat"]) for a, b, s, t in zip(m, m[1:], T, T[1:]) if (t - s).total_seconds() < 1800]
    ap = [x for x in archive(year, "events") if start <= x["time"][:10] < end]
    ask = [x for x in ap if x["kind"] == "approval" and x["what"] in ("Bash", "Write", "Edit", "WebFetch")]
    app = [x for x in m if x.get("sees_stops")]   # only tools whose history shows stops
    stops = sum(x["kind"] == "stop" and x["source"] != "cli" for x in ap)
    return dict(messages=len(m), by_tool=dict(collections.Counter(x["tool"] for x in m).most_common()), active_days=len(days), projects_per_day=round(st.mean(len({x["project"] for x in v}) for v in days.values()), 2),
        chats_per_day=round(st.mean(len({x["chat"] for x in v}) for v in days.values()), 1),
        switch_chat_pct=round(100 * sum(near) / max(1, len(near)), 1), night_pct=round(100 * sum(t.hour < 6 for t in T) / len(T), 1),
        messages_with_keys=sum(x["had_key"] for x in m), stops_per_100=round(100 * stops / len(app), 1) if app else None,
        full_access_pct=round(100 * sum(x["mode"] == "full" for x in app) / len(app), 1) if app else None,
        approvals=len(ask), approvals_yes=sum(str(x["answer"]).startswith("allow") for x in ask),
        approval_median_seconds=st.median(x["seconds"] for x in ask) if ask else None,
        midwork_messages=sum(x["kind"] == "midwork_message" for x in ap))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); ap.add_argument("--dir"); o = ap.parse_args()
    d = o.dir or f"{DATA}/{o.year}/judging"; plan = json.load(open(f"{d}/plan.json")); nb = plan["batches"]
    key = {r["id"]: r for r in read_csv(f"{d}/key_messages.csv")}; ids = list(key); size = -(-len(ids) // nb)
    home = {x: 1 + i // size for i, x in enumerate(ids)}
    one, two = load(d, "lab_m", nb, key, home, parse_messages); res = dict(year=o.year, judges={}, messages={}, periods={})
    for f in FLAGS + ["topic"]:
        both = [i for i in two if i in one]; x = [one[i][f] for i in both]; y = [two[i][f] for i in both]
        res["judges"][f] = dict(n=len(both), same_pct=round(100 * sum(a == b for a, b in zip(x, y)) / len(both), 1), kappa=kappa(x, y))
    anchor = [i for i in ids if key[i]["period"].startswith("anchor:")]
    if anchor:
        old = {r["id"]: r for r in read_csv(f"{DATA}/{o.year-1}/marks-messages.csv")}
        res["anchors"] = {}
        for f in FLAGS:
            a = [int(old[key[i]["period"][7:]][OLD[f]]) for i in anchor]; b = [one[i][f] for i in anchor]
            res["anchors"][f] = dict(last_year=sum(a), this_year=sum(b), n=len(a), same_pct=round(100 * sum(p == q for p, q in zip(a, b)) / len(a), 1))
    edges = [f"{o.year}-01-01", *plan["cuts"], f"{o.year+1}-01-01"]; names = [f"P{i}" for i in range(1, len(edges))]
    for i, p in enumerate(names):
        g = [one[x] for x in ids if key[x]["period"] == p]
        if not g:
            continue
        r = {f: dict(pct=round(100 * sum(x[f] for x in g) / len(g), 1), range=wilson(sum(x[f] for x in g), len(g))) for f in FLAGS}
        h = habits(o.year, edges[i], edges[i + 1]); pts = {f: points(f, r[f]["pct"]) for f in FLAGS}
        if h:
            pts["focus"] = focus_points(h["projects_per_day"])
            if h["stops_per_100"] is not None:
                pts["control_stops_only"] = points("control", h["stops_per_100"])
        res["periods"][p] = dict(start=edges[i], end_before=edges[i + 1], n=len(g), marks=r, habits=h, points=pts,
            points_without_control=sum(v for k, v in pts.items() if k != "control_stops_only"),
            topics=collections.Counter(x["topic"] for x in g).most_common(5))
    have = [p for p in names if p in res["periods"]]
    res["changes_p_value"] = {f"{a}->{b}": {f: pvalue(*(v for p in (a, b) for v in (sum(one[x][f] for x in ids if key[x]["period"] == p), res["periods"][p]["n"]))) for f in FLAGS} for a, b in zip(have, have[1:])}
    ck = {r["id"]: r for r in read_csv(f"{d}/key_chats.csv")}; chats = {}
    if ck:
        # The digests were shuffled, so read each batch file to learn which chats are its own.
        home = {}
        size = -(-len(ck) // nb)
        for i in range(1, nb + 1):
            for x in [b.split(" | ")[0].strip() for b in open(f"{d}/chats_{i}.txt").read().split("\n=====\n")][:size]:
                home.setdefault(x, i)
        chats, again = load(d, "lab_c", nb, ck, home, parse_chats); C = list(chats.values()); both = [i for i in again if i in chats]
        t = lambda f: dict(collections.Counter(str(c[f]) for c in C).most_common())
        res["chats"] = dict(n=len(C), main=t("main"), next_step=t("next_step"), evidence=t("evidence"), rework=t("rework"),
            topics=t("topic"), possible_accidents=[c["id"] + " " + short(ck[c["id"]]["chat"]) + ": " + c["note"] for c in C if c["incident"]],
            judges={f: round(100 * sum(chats[i][f] == again[i][f] for i in both) / max(1, len(both))) for f in ("main", "next_step", "evidence", "rework")}, judged_twice=len(both))
    res["habits_whole_year"] = habits(o.year, edges[0], edges[-1])
    y = f"{DATA}/{o.year}"; out = o.dir or y
    with open(f"{out}/marks-messages.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["id", "period", "date", *[OLD[x] for x in FLAGS], "topic", "message"])
        w.writerows([i, key[i]["period"], key[i]["date"], *[one[i][x] for x in FLAGS], one[i]["topic"], key[i]["message"]] for i in ids if i not in anchor)
    if chats:
        cols = ["main", "next_step", "evidence", "rework", "topic", "incident", "note"]
        with open(f"{out}/marks-chats.csv", "w", newline="") as f:
            w = csv.writer(f); w.writerow(["id", "chat", "start", "project", *cols])
            w.writerows([i, short(ck[i]["chat"]), ck[i]["start"], ck[i]["project"], *[c.get(x, "") for x in cols]] for i, c in sorted(chats.items()))
    json.dump(res, open(f"{out}/scores.json", "w"), indent=1, ensure_ascii=False); print(json.dumps(res, indent=1, ensure_ascii=False))

if __name__ == "__main__":
    main()
