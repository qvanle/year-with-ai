"""Write the facts of a year to journey.json: numbers only, no messages, names or paths. Usage: python3 journey.py --year 2027"""
import argparse, collections, csv, datetime as dt, json, os, statistics as st, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, archive, read_csv
from score import BANDS, FLAGS, focus_points, habits, points, wilson

PLAN_LINE, LEAD_LINE, LOOK_LINE, MOVE_LINE, SKY_LINE = 8, 8, 20, 2, 50   # Map %, Free steps, Wonder %, River projects, Moon %
LEAD_CHATS, SURE_MARKS, FIRST_DAYS, CLOSE, PAUSE = 10, 200, 14, 0.1, 15 * 60
SIDES = ("begin", "lead", "look", "move")                     # the order of the letters in a code
LETTERS = dict(begin="MP", lead="FC", look="WH", move="RB")   # first letter: from the line on (move: up to it)

def load_json(path):
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def day_range(first, last):
    return [(first + dt.timedelta(i)).isoformat() for i in range((last - first).days + 1)]

def longest(days, walked):
    best, run = dict(days=0, **{"from": None, "to": None}), []
    for d in days + [None]:
        if d is not None and d in walked:
            run.append(d); continue
        if len(run) > best["days"]:
            best = {"days": len(run), "from": run[0], "to": run[-1]}
        run = []
    return best

def craft(months):
    out = []
    for q in range(4):
        v = [r for m, r in sorted(months.items()) if (int(m[5:7]) - 1) // 3 == q]
        if not v:
            continue
        def mean(key, weight):
            have = [(r[key], r.get(weight) or 0) for r in v if r.get(key) is not None]
            n = sum(w for _, w in have)
            return round(sum(x * w for x, w in have) / n, 1) if n else None
        days = sum(r.get("active_days", 0) for r in v)
        out.append(dict(period=f"Q{q+1}", per_active_day=round(sum(r.get("commits", 0) for r in v) / days, 1) if days else None,
            with_tests_pct=mean("with_tests_pct", "code_commits"), fix_pct=mean("fix_pct", "commits"), undo_pct=mean("undo_pct", "commits")))
    return out

def habit_rows(year, scores):
    """Returns the seven habits. Those that need judges stay unlit without the full reading."""
    periods = [p for _, p in sorted(scores["periods"].items(), key=lambda x: x[1]["start"])] if scores else []
    spans = [(p["start"], p["end_before"]) for p in periods] or [(f"{year}-01-01", f"{year+1}-01-01")]
    counted = [h for h in (habits(year, *s) for s in spans) if h]
    extra = (load_json(f"{DATA}/{year}/answers.json") or {}).get("corrections_per_100")   # estimated by hand
    out = []
    for id in FLAGS + ["control", "focus"]:
        if id in FLAGS:
            values = [p["marks"][id]["pct"] for p in periods]
        else:
            key = "stops_per_100" if id == "control" else "projects_per_day"
            values = [h[key] for h in counted]
        value = values[-1] if values else None
        first = values[0] if len(values) > 1 else None
        edges = [2, 3, 4] if id == "focus" else [b for b in BANDS[id] if b < 999]
        lit = value is not None
        estimated = id == "control" and lit and type(extra) in (int, float) and 0 <= extra <= 100
        if estimated:
            value = round(value + extra, 1)
        pts = None if not lit else focus_points(value) if id == "focus" else points(id, value)
        out.append(dict(id=id, lit=lit, value=value, first=first, points=pts, max=1 + len(edges), edges=edges))
        if estimated:
            out[-1]["estimated"] = True
    return out

def marks(year, msgs, scores):
    """{flag: percent} for plan and understand, and the number of marks behind them."""
    y = f"{DATA}/{year}"
    if scores:
        periods = list(scores["periods"].values())
        sizes = [sum(p["start"] <= m["time"][:10] < p["end_before"] for m in msgs) for p in periods]
        if sum(sizes):
            pct = {f: sum(p["marks"][f]["pct"] * s for p, s in zip(periods, sizes)) / sum(sizes) for f in ("plan", "understand")}
            return pct, sum(p["n"] for p in periods)
    path = f"{y}/marks-quick.csv"
    rows = read_csv(path) if os.path.exists(path) else []
    if not rows:
        return {}, 0
    cols = dict(plan="plans_first", understand="asks_to_understand")
    return {f: 100 * sum(int(r[c]) for r in rows) / len(rows) for f, c in cols.items()}, len(rows)

def lead_value(year):
    """Steps the AI takes per message, in the middle chat. Only tools whose history records steps count."""
    chats = [c for c in archive(year, "chats") if not c["skip"]]
    records = {c["tool"] for c in chats if c["tools"]}
    ratios = [c["tools"] / c["human"] for c in chats if c["human"] >= 3 and c["tool"] in records]
    return st.median(ratios) if len(ratios) >= LEAD_CHATS else None

def character(year, msgs, scores, walked, per_day):
    pct, n = marks(year, msgs, scores)
    answers = load_json(f"{DATA}/{year}/answers.json") or {}
    night = 100 * sum(not 6 <= int(m["time"][11:13]) < 18 for m in msgs) / len(msgs) if msgs else None
    measured = dict(begin=(pct.get("plan"), PLAN_LINE), lead=(lead_value(year), LEAD_LINE),
                    look=(pct.get("understand"), LOOK_LINE), move=(per_day, MOVE_LINE), sky=(night, SKY_LINE))
    sides, letters, missing, close = [], {}, [], []
    for id, (v, line) in measured.items():
        letter, near_line, asked = None, False, False
        if v is not None:
            if id == "sky":
                letter = "moon" if v >= line else "sun"
            else:
                letter = LETTERS[id][0 if (v <= line if id == "move" else v >= line) else 1]
            if id in ("begin", "look"):
                low, high = wilson(v * n / 100, n); near_line = low <= line <= high
            else:
                near_line = abs(v - line) <= CLOSE * line
            if near_line and id != "sky":
                close.append((abs(v - line) / line, id))
        elif id in LETTERS and answers.get(id) in list(LETTERS[id]):
            letter, asked = answers[id], True
        else:
            missing.append(id)
        letters[id] = letter
        sides.append(dict(id=id, value=None if v is None else round(v, 2), line=line, letter=letter, close_call=near_line, asked=asked))
    first_steps = walked < FIRST_DAYS
    code = None if first_steps or any(letters.get(s) is None for s in SIDES) else "".join(letters[s] for s in SIDES)
    near = []
    for _, id in sorted(close) if code else []:
        i = SIDES.index(id); near.append(code[:i] + LETTERS[id].replace(code[i], "") + code[i+1:])
    return dict(code=code, sky=letters.get("sky"), first_guess=n < SURE_MARKS, first_steps=first_steps, near=near[:2], sides=sides), \
           [] if first_steps else [m for m in missing if m in SIDES]

def journey(year):
    msgs = sorted((m for m in archive(year, "messages") if not m["skip"] and m["time"][:4] == str(year)), key=lambda m: m["time"])
    code = load_json(f"{DATA}/{year}/code.json") or {}
    if code.get("months") and "days" not in code:
        print("code.json has no days: run code_stats.py again, or saved changes are not counted as days walked.", file=sys.stderr)
    changes = {d: n for d, n in code.get("days", {}).items() if d[:4] == str(year) and n}
    per = collections.Counter(m["time"][:10] for m in msgs)
    walked = set(per) | set(changes)
    if not walked:
        sys.exit(f"Nothing to tell: no messages and no saved changes for {year}. Run capture.py and code_stats.py first.")
    first, last = dt.date.fromisoformat(min(walked)), dt.date.fromisoformat(max(walked))
    days = day_range(first, last)
    months = sorted({d[:7] for d in days})
    saved = code.get("months", {})
    has_code = any(r.get("commits") for r in saved.values())
    weeks = code.get("weeks", {})
    monday = lambda d: d - dt.timedelta(d.weekday())
    mondays = [(monday(first) + dt.timedelta(7 * i)).isoformat() for i in range((monday(last) - monday(first)).days // 7 + 1)]
    busiest = max(days, key=lambda d: (per[d] + changes.get(d, 0), per[d]))
    times = [dt.datetime.fromisoformat(m["time"]) for m in msgs]
    hours, week_hours = [0] * 24, [[0] * 24 for _ in range(7)]   # week_hours: Monday first
    for t in times:
        hours[t.hour] += 1; week_hours[t.weekday()][t.hour] += 1
    pauses = [(b - a).total_seconds() for a, b in zip(times, times[1:])]
    scores = load_json(f"{DATA}/{year}/scores.json")
    if scores and not scores.get("periods"):
        scores = None
    seven = habit_rows(year, scores)
    lit = [h for h in seven if h["lit"]]
    quests = None
    if scores and scores.get("chats"):
        c = scores["chats"]; main = c.get("main", {})
        quests = dict(chats=c["n"], done=main.get("done", 0), mostly=main.get("mostly", 0), not_done=main.get("notdone", 0),
                      talk=main.get("talk", 0), waiting=c.get("next_step", {}).get("user", 0))
    whole = habits(year, f"{year}-01-01", f"{year+1}-01-01")
    type_, missing = character(year, msgs, scores, len(walked), whole["projects_per_day"] if whole else None)
    month_row = lambda m: dict(month=m, messages=sum(n for d, n in per.items() if d[:7] == m),
        chats=len({(x["tool"], x["chat"]) for x in msgs if x["chat"] and x["time"][:7] == m}),
        code=saved.get(m, {}).get("code_added", 0), removed=saved.get(m, {}).get("code_removed", 0), tests=saved.get(m, {}).get("tests_added", 0),
        features=saved.get(m, {}).get("features", 0), commits=saved.get(m, {}).get("commits", 0), active_days=sum(d[:7] == m for d in walked))
    return dict(year=year, level="full" if scores else "quick", has_code=has_code,
        covered=dict(first=days[0], last=days[-1], months=len(months), tools=sorted({m["tool"] for m in msgs})),
        days=[[d, per[d], changes.get(d, 0)] for d in days],
        road=dict(days_on=len(walked), days_total=len(days), longest_walk=longest(days, walked), longest_rest=longest(days, set(days) - walked),
                  busiest=dict(date=busiest, messages=per[busiest], changes=changes.get(busiest, 0))),
        hours=hours, week_hours=week_hours, night_pct=round(100 * sum(hours[:6]) / len(msgs), 1) if msgs else 0, messages=len(msgs),
        chats=len({(m["tool"], m["chat"]) for m in msgs if m["chat"]}), talk_hours=round(sum(p for p in pauses if p <= PAUSE) / 3600, 1),
        months=[month_row(m) for m in months], weeks=[[w, weeks.get(w, 0)] for w in mondays],
        craft=craft(saved) if has_code else None, habits=seven,
        score=dict(points=sum(h["points"] for h in lit), max=sum(h["max"] for h in lit)) if scores else None,
        quests=quests, type=type_, missing=missing)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); y = ap.parse_args().year
    out = journey(y); path = f"{DATA}/{y}/journey.json"
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    with open(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
        os.fchmod(f.fileno(), 0o600); json.dump(out, f, separators=(",", ":"))
    t = out["type"]
    print("Saved", path, "|", out["level"], "| days walked", out["road"]["days_on"], "| type", t["code"] or ("first steps" if t["first_steps"] else "unknown"),
          "| to ask:", ", ".join(out["missing"]) or "nothing")

if __name__ == "__main__":
    main()
