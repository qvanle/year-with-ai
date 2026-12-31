"""Checks journey.py on invented data. Run: python3 tests/test_journey.py"""
import csv, datetime as dt, glob, itertools, json, os, stat, subprocess, sys, tempfile

TESTS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TESTS)
sys.path.insert(0, TESTS)
from make_sample import MARKERS, YEAR, make
from common import write_rows

def script(folder, name, *args):
    return subprocess.run([sys.executable, "-I", f"{ROOT}/scripts/{name}", "--year", str(YEAR), *args], env={**os.environ, "YEAR_WITH_AI_DATA": folder},
                          capture_output=True, text=True, check=True).stdout

def run(folder):
    out = script(folder, "journey.py"); path = f"{folder}/{YEAR}/journey.json"; text = open(path).read()
    assert not any(m in text + out.replace(folder, "") for m in MARKERS + ["garden", "lantern", "please look"]), "private text in the output"
    assert stat.S_IMODE(os.stat(path).st_mode) == 0o600
    return json.loads(text)

def sample(tmp, name, kind="full", *args):
    folder = f"{tmp}/{name}"; make(folder, kind, *args)
    return folder

def types(tmp):
    for i, (letters, sky) in enumerate(itertools.product(itertools.product("MP", "CF", "WH", "RB"), ("sun", "moon"))):
        code = "".join(letters)
        kind = "full" if i < 2 else "short"
        t = run(sample(tmp, code + sky, kind, code, sky))["type"]
        assert (t["code"], t["sky"], t["first_steps"], t["first_guess"]) == (code, sky, False, kind != "full"), (code, sky, t)

def close_calls(tmp):
    folder = sample(tmp, "close", "short", "MCHR")
    path = f"{folder}/{YEAR}/marks-quick.csv"; rows = list(csv.reader(open(path)))
    for i, r in enumerate(rows[1:]):
        r[5], r[6] = str(int(i < 11)), str(int(i < 5))      # understand 18%, plan 8%: both near their lines
    csv.writer(open(path, "w", newline="")).writerows(rows)
    t = run(folder)["type"]; sides = {s["id"]: s for s in t["sides"]}
    assert t["code"] == "MCHR" and sides["begin"]["close_call"] and sides["look"]["close_call"], t
    assert not sides["lead"]["close_call"] and not sides["move"]["close_call"]
    assert t["near"] == ["PCHR", "MCWR"], t["near"]      # nearest to its line first

def cannot_read(tmp):
    folder = sample(tmp, "nosteps", "short")
    for p in glob.glob(f"{folder}/archive/*/chats.jsonl.gz"):
        write_rows(p, [])
    j = run(folder); assert j["type"]["code"] is None and j["missing"] == ["lead"], j["type"]
    json.dump({"lead": "F"}, open(f"{folder}/{YEAR}/answers.json", "w"))
    j = run(folder); lead = j["type"]["sides"][1]
    assert j["type"]["code"] == "MFHR" and j["missing"] == [] and lead["asked"] and lead["value"] is None, j["type"]

def corrections(tmp):
    folder = sample(tmp, "corrected"); control = lambda: run(folder)["habits"][5]
    before = control(); json.dump({"corrections_per_100": 4.25}, open(f"{folder}/{YEAR}/answers.json", "w")); after = control()
    assert after["estimated"] and after["value"] == round(before["value"] + 4.25, 1) and after["first"] == before["first"], (before, after)
    assert after["points"] == 1 + sum(after["value"] >= e for e in after["edges"])
    for bad in ("4", -1, 101, True):
        json.dump({"corrections_per_100": bad}, open(f"{folder}/{YEAR}/answers.json", "w"))
        assert control() == before, bad

def walked(tmp):
    """A streak needs messages and code together; a pause with code in it is not a rest."""
    folder = f"{tmp}/road"
    write_rows(f"{folder}/archive/{YEAR}-01/messages.jsonl.gz", [dict(key=str(d), time=f"{YEAR}-01-{d:02d}T{h}", tool="codex", source="app", chat=str(d),
        project="garden", text="x", words=4, mode=None, sees_stops=False, had_key=False, skip="") for d, h in ((1, "10:00:00"), (1, "10:10:00"), (3, "02:00:00"), (10, "19:00:00"))])
    os.makedirs(f"{folder}/{YEAR}")
    json.dump(dict(months={f"{YEAR}-01": dict(commits=3)}, weeks={}, days={f"{YEAR}-01-02": 1, f"{YEAR}-01-06": 2}), open(f"{folder}/{YEAR}/code.json", "w"))
    j = run(folder); r = j["road"]
    assert r["longest_walk"] == {"days": 3, "from": f"{YEAR}-01-01", "to": f"{YEAR}-01-03"}, r
    assert r["longest_rest"] == {"days": 3, "from": f"{YEAR}-01-07", "to": f"{YEAR}-01-09"}, r
    assert j["months"][0]["chats"] == 3, j["months"]
    assert sum(map(sum, j["week_hours"])) == 4 and j["week_hours"][dt.date(YEAR, 1, 1).weekday()][10] == 2, j["week_hours"]
    assert (r["days_on"], r["days_total"], len(j["days"]), j["talk_hours"], j["night_pct"], j["chats"]) == (5, 10, 10, 0.2, 25.0, 3), j
    assert j["type"]["first_steps"] and j["type"]["code"] is None and j["missing"] == []

def kinds(tmp):
    full = run(sample(tmp, "full", "full")); short = run(sample(tmp, "shortk", "short")); folder = sample(tmp, "nocode", "nocode"); nocode = run(folder)
    for j in (full, short, nocode):
        assert len(j["days"]) == j["road"]["days_total"] and len(j["hours"]) == 24 and sum(j["hours"]) == j["messages"]
        assert [len(d) for d in j["week_hours"]] == [24] * 7 and [sum(h) for h in zip(*j["week_hours"])] == j["hours"]
        assert [h["id"] for h in j["habits"]] == "clear proof understand plan wrong control focus".split()
        assert [s["id"] for s in j["type"]["sides"]] == "begin lead look move sky".split() and j["type"]["code"] == "MCHR"
    assert full["level"] == "full" and all(h["lit"] for h in full["habits"]) and full["score"]["max"] == 27 and full["covered"]["months"] == 12
    assert (full["habits"][0]["first"], full["habits"][0]["value"], full["quests"]["waiting"]) == (30.0, 55.0, 12) and len(full["craft"]) == 4
    for j in (short, nocode):
        assert j["level"] == "quick" and j["score"] is None and j["quests"] is None
        assert [h["id"] for h in j["habits"] if h["lit"]] == ["control", "focus"]
    assert short["has_code"] and short["craft"] and short["covered"]["months"] == 1
    assert not nocode["has_code"] and nocode["craft"] is None and nocode["covered"]["months"] == 4 and not any(d[2] for d in nocode["days"])
    os.remove(f"{folder}/{YEAR}/marks-quick.csv")
    assert run(folder)["missing"] == ["begin", "look"]
    script(folder, "sample.py", "--quick"); tsv = open(f"{folder}/{YEAR}/quick.tsv").read().splitlines()
    key = list(csv.DictReader(open(f"{folder}/{YEAR}/quick-key.csv")))
    assert len(tsv) == len(key) == 60 and [x.split("\t")[0] for x in tsv] == [r["id"] for r in key]

def main():
    with tempfile.TemporaryDirectory() as tmp:
        for check in (kinds, types, close_calls, cannot_read, corrections, walked):
            check(tmp)
    print("All journey checks passed.")

if __name__ == "__main__":
    main()
