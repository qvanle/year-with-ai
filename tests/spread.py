"""How the 16 types spread over 200 invented people, through the real type rules of journey.py (no rule changed).
Usage: python3 tests/spread.py [--people 200] [--seed 7]
Only the measures are invented: each habit is drawn around its own line, so both letters can occur. The real
marks, chats and archive are never read: the data folder is a new temporary folder, removed at the end."""
import argparse, collections, math, os, random, shutil, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = tempfile.mkdtemp(prefix="ywa-spread-")
os.environ["YEAR_WITH_AI_DATA"] = TMP                         # set before common.py reads it
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import journey                                                 # noqa: E402

YEAR, MARKS = 2026, 100                                        # 100 marks: the middle of a quick and a full reading
LINES = dict(begin=journey.PLAN_LINE, lead=journey.LEAD_LINE, look=journey.LOOK_LINE, move=journey.MOVE_LINE)
CODES = [a + b + c + d for a in "MP" for b in "CF" for c in "WH" for d in "RB"]

def person(rnd):
    """Habits: a spread around each line, from the usual shape of a year of chats."""
    plan = min(100, rnd.lognormvariate(math.log(journey.PLAN_LINE), 0.9))
    understand = min(100, rnd.lognormvariate(math.log(journey.LOOK_LINE), 0.7))
    lead = rnd.lognormvariate(math.log(journey.LEAD_LINE), 0.6)
    per_day = rnd.lognormvariate(math.log(journey.MOVE_LINE), 0.5)
    night = min(98, max(2, rnd.gauss(journey.SKY_LINE, 15)))
    walked = rnd.randint(30, 340)                             # past the First Steps days
    hours = [22] * round(night) + [10] * (100 - round(night))  # 100 messages: the night share is exact
    msgs = [{"time": f"{YEAR}-06-01T{h:02d}:00:00"} for h in hours]
    return dict(plan=plan, understand=understand, lead=lead, per_day=per_day, night=night, walked=walked, msgs=msgs)

def run(p):
    journey.marks = lambda year, msgs, scores: ({"plan": p["plan"], "understand": p["understand"]}, MARKS)
    journey.lead_value = lambda year: p["lead"]
    out, _ = journey.character(YEAR, p["msgs"], None, p["walked"], p["per_day"])
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--people", type=int, default=200); ap.add_argument("--seed", type=int, default=7)
    o = ap.parse_args(); rnd = random.Random(o.seed)
    try:
        results = [run(person(rnd)) for _ in range(o.people)]
    finally:
        shutil.rmtree(TMP, ignore_errors=True)
    codes = collections.Counter(r["code"] for r in results)
    skies = collections.Counter(r["sky"] for r in results)
    print(f"{o.people} invented people, seed {o.seed}, {MARKS} marks each")
    print("types: " + "  ".join(f"{c} {codes.get(c, 0)}" for c in CODES))
    print(f"share: max {max(codes.get(c, 0) for c in CODES) * 100 / o.people:.1f}%, min {min(codes.get(c, 0) for c in CODES) * 100 / o.people:.1f}%")
    print(f"skies: sun {skies.get('sun', 0)}, moon {skies.get('moon', 0)}")
    close = collections.Counter(s["id"] for r in results for s in r["sides"] if s["close_call"])
    print("close calls: " + ", ".join(f"{i} {close.get(i, 0)}" for i in journey.SIDES) + f", sky {sum(s['close_call'] for r in results for s in r['sides'] if s['id'] == 'sky')}")
    lopsided = []
    for side in journey.SIDES:
        first = journey.LETTERS[side][0]
        share = sum(1 for r in results for s in r["sides"] if s["id"] == side and s["letter"] == first) * 100 / o.people
        values = sorted(s["value"] for r in results for s in r["sides"] if s["id"] == side)
        even = values[len(values) // 2]
        print(f"{side}: {first} {share:.1f}% (line {LINES[side]}, even at {even})")
        if not 40 <= share <= 60:
            lopsided.append(side)
    ok = all(0 < codes.get(c, 0) and codes.get(c, 0) * 100 / o.people <= 20 for c in CODES)
    print("PASS" if ok else "FAIL: lopsided sides " + (", ".join(lopsided) or "none, a type is empty or above 20%"))
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main())
