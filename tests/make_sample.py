"""Write an invented data folder. Usage: python3 make_sample.py DIR full|short|nocode [--type CODE] [--sky sun|moon]
Then use it with YEAR_WITH_AI_DATA=DIR."""
import argparse, collections, csv, datetime as dt, json, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
from common import write_rows

YEAR = 2026
KEY = "ghp_" + "a1B2" * 9     # invented
MARKERS = ["client-zebra", "zoe@zebra.example", KEY]
# first day, number of days, and whether there is code
KINDS = dict(full=(dt.date(YEAR, 1, 1), 365, True), short=(dt.date(YEAR, 3, 2), 21, True), nocode=(dt.date(YEAR, 5, 1), 122, False))

def make(folder, kind, code="MCHR", sky="sun"):
    rnd = random.Random(7); start, length, has_code = KINDS[kind]
    begin, lead, look, move = code
    plan, understand = 25 if begin == "M" else 2, 40 if look == "W" else 8
    steps, projects = 14 if lead == "F" else 3, 1 if move == "R" else 4
    days = [start + dt.timedelta(i) for i in range(length) if i % 9 not in (5, 6)]
    msgs, chats, events = (collections.defaultdict(list) for _ in range(3))
    names = ["client-zebra", "garden", "kite", "lantern"]
    for d in days:
        month = d.isoformat()[:7]
        for p in range(projects):
            chat = f"chat-{d.isoformat()}-{p}"
            hour = 20 if sky == "moon" else 9
            for i in range(4):
                t = dt.datetime.combine(d, dt.time((hour + p % 3) % 24, i * 7 + rnd.randrange(5)))
                text = f"please look at item {rnd.randrange(999)} for {MARKERS[i % 3]}"
                msgs[month].append(dict(key=f"{chat}-{i}", time=t.isoformat(timespec="seconds"), tool="claude-code" if p % 2 == 0 else "codex",
                    source="app", chat=chat, project=names[p], text=text, words=6, mode=None, sees_stops=True, had_key=KEY in text, skip=""))
            at = dt.datetime.combine(d, dt.time(hour, 30)).isoformat(timespec="minutes")
            chats[month].append(dict(key=chat, start=at, end=at, tool="claude-code" if p % 2 == 0 else "codex", source="app", project=names[p],
                human=4, tools=4 * steps, messages=[MARKERS[1]], last="", skip=""))
        if d.day % 3 == 0:
            t = dt.datetime.combine(d, dt.time(12)).isoformat()
            events[month].append(dict(key="x:" + t, time=t, kind="stop", source="app", tool="claude-code"))
    for name, by_month in (("messages", msgs), ("chats", chats), ("events", events)):
        for month, rows in by_month.items():
            write_rows(f"{folder}/archive/{month}/{name}.jsonl.gz", rows)
    y = f"{folder}/{YEAR}"; os.makedirs(y, mode=0o700, exist_ok=True)
    if has_code:
        saved = {d.isoformat(): 1 + rnd.randrange(6) for d in days if rnd.random() < 0.8}
        months, weeks = {}, collections.Counter()
        for d, n in saved.items():
            m = months.setdefault(d[:7], dict(commits=0, active_days=0, code_added=0, code_removed=0, tests_added=0, features=0,
                                              fix_pct=20.0, undo_pct=2.0, with_tests_pct=40.0, code_commits=0, top_repos=[["client-zebra", 1]]))
            m["commits"] += n; m["code_commits"] += n; m["active_days"] += 1; m["code_added"] += 40 * n; m["code_removed"] += 9 * n
            m["tests_added"] += 8 * n; m["features"] += 0 if kind == "short" else 1
            day = dt.date.fromisoformat(d); weeks[(day - dt.timedelta(day.weekday())).isoformat()] += n
        json.dump(dict(year=YEAR, months=months, weeks=weeks, days=saved, biggest_changes=[dict(repo="client-zebra", subject=MARKERS[1])]),
                  open(f"{y}/code.json", "w"))
    def marks(name, n):
        with open(f"{y}/{name}", "w", newline="") as f:
            w = csv.writer(f); w.writerow(["id", "period", "date", "clear_request", "asks_proof", "asks_to_understand", "plans_first", "says_wrong", "topic", "message"])
            for i in range(n):
                w.writerow([f"q{i:03d}", "P1", days[0], 1, 0, int(i % 100 < understand), int(i % 100 < plan), 0, "other", MARKERS[i % 3]])
    # 100 marks give the exact percentages; 60 rows of a quick journey keep them near enough.
    marks("marks-quick.csv", 60 if kind != "full" else 100)
    if kind == "full":
        marks("marks-messages.csv", 400)
        def period(a, b, clear):
            pct = dict(clear=clear, proof=12.0, understand=float(understand), plan=float(plan), wrong=8.0)
            return dict(start=a, end_before=b, n=200, marks={f: dict(pct=v, range=[v, v]) for f, v in pct.items()})
        json.dump(dict(year=YEAR, periods=dict(P1=period(f"{YEAR}-01-01", f"{YEAR}-07-01", 30.0), P2=period(f"{YEAR}-07-01", f"{YEAR+1}-01-01", 55.0)),
                       chats=dict(n=90, main=dict(done=60, mostly=15, notdone=5, talk=10), next_step=dict(none=70, user=12, later=8))),
                  open(f"{y}/scores.json", "w"))

def main():
    ap = argparse.ArgumentParser(); a = ap.add_argument
    a("folder"); a("kind", choices=list(KINDS)); a("--type", default="MCHR"); a("--sky", choices=["sun", "moon"], default="sun"); o = ap.parse_args()
    if len(o.type) != 4 or any(c not in pair for c, pair in zip(o.type, ("MP", "CF", "WH", "RB"))):
        ap.error("--type is four letters, for example MCHR")
    make(o.folder, o.kind, o.type, o.sky); print(o.folder)

if __name__ == "__main__":
    main()
