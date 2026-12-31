"""Build YYYY/share/, the folder others will see. Everything is written from a list of allowed parts, field by
field; nothing is copied from the private files and then cleaned. Usage: python3 share.py --year 2027 --ask ask.json
ask.json: {"stumbles": true|false, "leave_out": [ids], "title": "...", "facts": [3 of FACTS]}
       python3 -I share.py --check --year 2027    says what must change in the story; writes nothing
The story is story.json, in its `lang` ("en" or "vi"); story.<other>.json beside it gives the second language."""
import argparse, collections, copy, datetime as dt, functools, glob, json, math, os, re, shutil, subprocess, sys, tempfile, threading, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import CONFIG, DATA, KEY_VALUE, SECRETS, archive, read_csv, read_rows

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "report")
# What a file of the page loads: scripts, then style sheets. index.html may hold both, and `src` and <link href>.
JS_LOADS = [r"""(?:^|;)\s*(?:import|export)\b[^'"();]*?\bfrom\s*['"]([^'"]+)['"]""", r"""(?:^|;)\s*import\s*['"]([^'"]+)['"]""",
            r"""\bimport\s*\(\s*['"]([^'"]+)['"]"""]
CSS_LOADS = [r"""\burl\(\s*['"]?([^'")]+)""", r"""@import\s+['"]([^'"]+)['"]"""]
LOADS = {".js": JS_LOADS, ".css": CSS_LOADS,
         ".html": JS_LOADS + CSS_LOADS + [r"""\bsrc\s*=\s*["']([^"']+)["']""", r"""<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']"""]}
WORKER = "// A static page: the files in public/ are all of it.\n"
MAX_FILES, MAX_BYTES, MAX_CHART, PAUSE = 500, 5 * 1024 * 1024, 10**6, 15 * 60
LOCK = threading.Lock()                                    # one share at a time
FACTS = ("days_on", "longest_walk", "longest_rest", "chats", "messages", "talk_hours", "features", "commits")
SIDES = ("begin", "lead", "look", "move", "sky")
HABITS = ("clear", "proof", "understand", "plan", "wrong", "control", "focus")
LETTERS = ("M", "P", "C", "F", "W", "H", "R", "B", "sun", "moon")
ID = re.compile(r"[A-Za-z0-9_-]{1,20}")

class Refused(Exception):
    """Nothing was written. `hits` names the words to change, never the words themselves."""
    def __init__(self, message, hits=()):
        super().__init__(message); self.hits = list(hits)

# ---- the facts: numbers, dates and fixed choices only ----

def need(ok, what):
    if not ok:
        raise Refused(f"journey.json is not as expected ({what}). Run journey.py again.")

def number(v, what, low=0, high=10**9, none=False):
    if v is None and none:
        return None
    need(type(v) in (int, float) and math.isfinite(v) and low <= v <= high, what)
    return v

def whole(v, what, **k):
    v = number(v, what, **k); need(v is None or type(v) is int, what); return v

def flag(v, what):
    need(type(v) is bool, what); return v

def choice(v, options, what, none=False):
    if v is None and none:
        return None
    need(isinstance(v, str) and v in options, what); return v

def date(v, what, none=False):
    if v is None and none:
        return None
    need(isinstance(v, str) and re.fullmatch(r"\d{4}-\d\d-\d\d", v), what)
    try:
        dt.date.fromisoformat(v)
    except ValueError:
        need(False, what)
    return v

def rows(v, what, most):
    need(isinstance(v, list) and len(v) <= most, what); return v

def obj(v, what):
    need(isinstance(v, dict), what); return v

def pattern(v, rx, what, none=False):
    if v is None and none:
        return None
    need(isinstance(v, str) and re.fullmatch(rx, v), what); return v

def levels(values):
    """0 for nothing, else 1 to 5 by rank, so that no count can be worked out."""
    some = sorted(v for v in values if v)
    return [math.ceil(5 * sum(x <= v for x in some) / len(some)) if v else 0 for v in values]

def stretch(v, what):
    v = obj(v, what)
    return {"days": whole(v.get("days"), what), "from": date(v.get("from"), what, True), "to": date(v.get("to"), what, True)}

def shared_facts(j):
    j = obj(j, "file")
    covered, road, kind = obj(j.get("covered"), "covered"), obj(j.get("road"), "road"), obj(j.get("type"), "type")
    def fixed(v, n, what):
        need(isinstance(v, list) and len(v) == n, what); return v
    days = [(date(d[0], "days"), whole(d[1], "days") + whole(d[2], "days"))
            for d in (fixed(x, 3, "days") for x in rows(j.get("days"), "days", 400))]
    weeks = [(date(w[0], "weeks"), whole(w[1], "weeks")) for w in (fixed(x, 2, "weeks") for x in rows(j.get("weeks"), "weeks", 60))]
    days_on, year = whole(road.get("days_on"), "road"), whole(j.get("year"), "year", low=2000, high=2200)
    # A value of a month is shown only when two days or more carry it, or it would be the count of one day.
    talked = collections.Counter(d[0][:7] for d in j["days"] if d[1])
    saved = collections.Counter(d[0][:7] for d in j["days"] if d[2])
    months = []
    for m in rows(j.get("months"), "months", 12):
        m = obj(m, "months"); month = pattern(m.get("month"), r"\d{4}-\d\d", "months")
        row = {"month": month}
        for k in ("messages", "code", "removed", "tests", "features", "commits"):
            v = whole(m.get(k), "months"); row[k] = v if (talked if k == "messages" else saved)[month] >= 2 else 0
        months.append(dict(row, active_days=whole(m.get("active_days"), "months")))
    # Totals must not say more than the shown months, or the rest could be worked out by taking away.
    hours = [whole(h, "hours") for h in rows(j.get("hours"), "hours", 24)]
    totals = dict(messages=whole(j.get("messages"), "messages"), chats=whole(j.get("chats"), "chats"),
                  talk_hours=number(j.get("talk_hours"), "talk_hours"), night_pct=number(j.get("night_pct"), "night_pct", high=100))
    hidden_month, late = 1 in talked.values(), None
    if hidden_month:
        msgs = sorted((m for m in archive(year, "messages") if not m["skip"] and m["time"][:4] == str(year)
                       and talked[m["time"][:7]] >= 2), key=lambda m: m["time"])
        times = [dt.datetime.fromisoformat(m["time"]) for m in msgs]
        hours = [sum(t.hour == h for t in times) for h in range(24)]
        pauses = [(b - a).total_seconds() for a, b in zip(times, times[1:])]
        totals = dict(messages=len(msgs), chats=len({(m["tool"], m["chat"]) for m in msgs if m["chat"]}),
                      talk_hours=round(sum(x for x in pauses if x <= PAUSE) / 3600, 1),
                      night_pct=round(100 * sum(hours[:6]) / len(msgs), 1) if msgs else 0)
        late = round(100 * sum(hours[:6] + hours[18:]) / len(msgs), 2) if msgs else None
    craft = None
    if j.get("craft") is not None:
        craft = [dict({"period": choice(obj(c, "craft").get("period"), ("Q1", "Q2", "Q3", "Q4"), "craft")},
                      **{k: number(c.get(k), "craft", none=True) for k in ("per_active_day", "with_tests_pct", "fix_pct", "undo_pct")})
                 for c in rows(j["craft"], "craft", 4)]
        for c in craft:
            inside = [m for m in months if (int(m["month"][5:]) - 1) // 3 == int(c["period"][1]) - 1]
            if sum(saved[m["month"]] for m in inside) < 2:
                c.update(per_active_day=None, with_tests_pct=None, fix_pct=None, undo_pct=None)
            elif any(saved[m["month"]] == 1 for m in inside):
                shown = sum(saved[m["month"]] for m in inside if saved[m["month"]] >= 2)
                c["per_active_day"] = round(sum(m["commits"] for m in inside) / shown, 1) if shown else None
    habits = []
    for h in rows(j.get("habits"), "habits", 7):
        h = obj(h, "habits")
        habits.append(dict(id=choice(h.get("id"), HABITS, "habits"), lit=flag(h.get("lit"), "habits"),
            value=number(h.get("value"), "habits", none=True), first=number(h.get("first"), "habits", none=True),
            points=whole(h.get("points"), "habits", none=True), max=whole(h.get("max"), "habits"),
            edges=[number(e, "habits") for e in rows(h.get("edges"), "habits", 6)]))
        if h.get("estimated") is True:
            habits[-1]["estimated"] = True
    def counts(v, what, keys):
        return None if v is None else {k: whole(obj(v, what).get(k), what) for k in keys}
    code = r"[MP][CF][WH][RB]"
    sides = []
    for s in rows(kind.get("sides"), "type", 5):
        s = obj(s, "type")
        sides.append(dict(id=choice(s.get("id"), SIDES, "type"), value=number(s.get("value"), "type", none=True),
            line=number(s.get("line"), "type"), letter=choice(s.get("letter"), LETTERS, "type", True),
            close_call=flag(s.get("close_call"), "type"), asked=flag(s.get("asked"), "type")))
        if hidden_month and sides[-1]["id"] == "sky":
            sides[-1]["value"] = late
    out = dict(shared=True, year=year,
        level=choice(j.get("level"), ("quick", "full"), "level"), has_code=flag(j.get("has_code"), "has_code"),
        covered=dict(first=date(covered.get("first"), "covered"), last=date(covered.get("last"), "covered"),
                     months=whole(covered.get("months"), "covered", high=12), tools=[]),
        days=[[d, n] for (d, _), n in zip(days, levels([v for _, v in days]))],
        road=dict(days_on=days_on, days_total=whole(road.get("days_total"), "road"),
                  longest_walk=stretch(road.get("longest_walk"), "road"), longest_rest=stretch(road.get("longest_rest"), "road"),
                  busiest=dict(date=date(obj(road.get("busiest"), "road").get("date"), "road"))),
        hours=hours, **totals,
        months=months, weeks=[[w, n] for (w, _), n in zip(weeks, levels([v for _, v in weeks]))],
        craft=craft, habits=habits, score=counts(j.get("score"), "score", ("points", "max")),
        quests=counts(j.get("quests"), "quests", ("chats", "done", "mostly", "not_done", "talk", "waiting")),
        type=dict(code=pattern(kind.get("code"), code, "type", True), sky=choice(kind.get("sky"), ("sun", "moon"), "type", True),
                  first_guess=flag(kind.get("first_guess"), "type"), first_steps=flag(kind.get("first_steps"), "type"),
                  near=[pattern(c, code, "type") for c in rows(kind.get("near"), "type", 2)], sides=sides),
        missing=[choice(s, SIDES, "missing") for s in rows(j.get("missing"), "missing", 5)])
    if j.get("week_hours") is not None:                    # a cell can be one hour of one day: levels only
        grid = [[whole(h, "week_hours") for h in rows(d, "week_hours", 24)] for d in rows(j["week_hours"], "week_hours", 7)]
        flat = iter(levels([h for d in grid for h in d]))
        out["week_hours"] = [[next(flat) for _ in d] for d in grid]
    return out

# ---- the words ----

# name: (fields that are words, most items). Every item but a month has an id; `chart` is allowed where listed in CHARTED.
PARTS = dict(turns=(("title", "text", "reason", "advice"), 10), months=(("text",), 12),
             glimmers=(("title", "text", "scene", "did", "result", "why", "again"), 8),
             stumbles=(("title", "text", "lesson", "scene", "cost", "sign"), 8),
             lessons=(("title", "happened", "why", "weak", "better", "say", "check", "text"), 8))
CHARTED = ("glimmers", "stumbles", "lessons")
# A lesson says how to fix a problem. These parts of it may be shown without the stumble it came from.
LESSON_KEPT = ("id", "title", "steps", "weak", "better", "say")
LESSON_MEASURE = (("what", "unit"), ("today", "goal", "of"))          # its words, its numbers
TURN_WORDS = dict(title=6, text=25, reason=20, advice=20)
# A glimmer and a stumble each tell one real moment of the year. The parts that tell it are read again before sharing,
# and its day is shared only as its month.
MOMENT_WORDS = dict(glimmers=dict(title=8, scene=30, did=30, result=30, why=25, again=25),
                    stumbles=dict(title=8, scene=30, cost=30, sign=25, lesson=20))
MOMENT = ("scene", "did", "result", "cost")
QUESTION_WORDS = dict(ask=20, why=20)                                 # a question may also be a plain sentence
LESSON_WORDS = dict(title=8, happened=35, why=25, steps=20, weak=20, better=35, say=30, what=10)
LIMITS = dict(headline=200, title=80, text=300, lesson=200, unit=40, questions=200, findings=300, conclusion=300,
              explain=120, what=120, check=60, ask=200, reason=200, advice=200,
              scene=400, did=400, result=400, cost=400, again=300, sign=300)
MOST_WORDS = dict(explain=12)
# A conclusion about how the person works, one for a tab: a plain sentence (the text) or {title, text, advice}.
FINDINGS = ("habits", "journey", "achievements", "glimmers", "stumbles")
FINDING_WORDS = dict(title=12, text=60, advice=20)
FINDING_LIMITS = dict(title=160, text=700, advice=200)            # characters
# The written conclusion of each chart. A shared page takes the exact numbers out of four of them, so their words stay home.
READS = ("sun", "hours", "week", "months", "endings", "calendar", "weekhours", "walks", "turns", "made", "ends", "craft", "sides", "habitlines")
READS_HOME = ("sun", "hours", "walks", "calendar")
READ_WORDS, READ_LIMIT = 30, 400
PART_WORDS = 4                                              # each of the two names beside the dots of a share
LANGS = ("en", "vi")
SYLLABLES = 1.7                                            # Vietnamese takes more spaced syllables than English words
CHARACTER = ("strengths", "weaknesses", "advice")         # three of each

def story_need(ok, item):
    if not ok:
        raise Refused(f"story.json is not as expected at {item}. See references/story.md.")

def word(v, item):
    story_need(isinstance(v, str), item); return v

def chart(v, item):
    story_need(isinstance(v, dict) and v.get("kind") in ("change", "share", "count"), item)
    keys = dict(change=("from", "to"), share=("value", "of"), count=("value",))[v["kind"]]
    out = {"kind": v["kind"]}
    for k in keys:
        story_need(type(v.get(k)) in (int, float) and math.isfinite(v[k]) and abs(v[k]) <= MAX_CHART, item)
        out[k] = v[k]
    story_need(v["kind"] != "share" or v["of"] == 100, item)
    out["unit"] = word(v.get("unit", ""), item)
    if v["kind"] == "share" and "parts" in v:
        story_need(isinstance(v["parts"], list) and len(v["parts"]) == 2, item + " (parts)")
        out["parts"] = [word(x, item + " (parts)") for x in v["parts"]]
    return out

def measure(v):
    story_need(isinstance(v, dict), "lessons (measure)")
    words_, figures = LESSON_MEASURE
    out = {k: word(v[k], "lessons (measure)") for k in words_ if k in v}
    for k in figures:
        if k in v:
            story_need(type(v[k]) in (int, float) and math.isfinite(v[k]) and 0 <= v[k] <= MAX_CHART, "lessons (measure)")
            out[k] = v[k]
    return out

def question(x):
    """A plain sentence, or {ask, why, about}."""
    if not isinstance(x, dict):
        return word(x, "questions")
    out = {k: word(x[k], "questions") for k in QUESTION_WORDS if k in x}
    if "about" in x:
        out["about"] = about(x["about"], "questions")
    return out

def about(v, item):
    story_need(isinstance(v, list) and len(v) <= 8 and all(isinstance(i, str) and ID.fullmatch(i) for i in v), item + " (about)")
    return list(v)

def real_date(v, years):
    try:
        return bool(re.fullmatch(r"\d{4}-\d\d-\d\d", v)) and dt.date.fromisoformat(v).year in years
    except (TypeError, ValueError):
        return False

def allowed_story(s, year):
    """The story with only the allowed fields, each of the right type."""
    story_need(isinstance(s, dict), "the top")
    lang = s.get("lang", "en"); story_need(lang in LANGS, "lang")
    out = {"lang": lang, "headline": word(s.get("headline", ""), "headline"), "conclusion": {}, "findings": {}, "private_warning": None}
    for part in ("conclusion", "findings"):
        v = s.get(part) or {}; story_need(isinstance(v, dict), part)
        for k in (("good", "gap", "next") if part == "conclusion" else FINDINGS):      # an old `wisdom` is never copied
            x = v.get(k)
            if x is None:
                continue
            if part == "conclusion" and isinstance(x, dict):
                c = {f: word(x[f], f"{part}.{k}") for f in ("title", "text", "explain") if f in x}
                if x.get("chart") is not None:
                    c["chart"] = chart(x["chart"], f"{part}.{k}")
                if "about" in x:
                    c["about"] = about(x["about"], f"{part}.{k}")
                out[part][k] = c
            elif part == "findings" and isinstance(x, dict):
                c = {f: word(x[f], f"{part}.{k}") for f in FINDING_WORDS if f in x}
                if "about" in x:
                    c["about"] = about(x["about"], f"{part}.{k}")
                out[part][k] = c
            else:
                out[part][k] = word(x, f"{part}.{k}")
    v = s.get("reads") or {}; story_need(isinstance(v, dict), "reads")
    out["reads"] = {k: word(v[k], f"reads {k}") for k in READS if k in v}
    seen = set()
    for name, (fields, most) in PARTS.items():
        v = s.get(name) or []; story_need(isinstance(v, list) and len(v) <= most, name)
        out[name] = []
        for x in v:
            story_need(isinstance(x, dict), name)
            row = {}
            if name == "months":
                story_need(isinstance(x.get("month"), str) and re.fullmatch(rf"{year}-(0[1-9]|1[0-2])", x["month"]), name)
                row["month"] = x["month"]
            else:
                story_need(isinstance(x.get("id"), str) and ID.fullmatch(x["id"]) and x["id"] not in seen, name + " (id)")
                row["id"] = x["id"]; seen.add(x["id"])
            if name == "turns":
                for k in ("date", "week"):
                    story_need(real_date(x.get(k), (year,) if k == "date" else (year - 1, year)), name + " (date)")
                    row[k] = x[k]
            if name in MOMENT_WORDS and "date" in x:
                d = x["date"]                               # a day, or only its month
                story_need(real_date(f"{d}-01" if isinstance(d, str) and len(d) == 7 else d, (year,)), name + " (date)")
                row["date"] = d
            for f in fields:
                if f in x:
                    row[f] = word(x[f], name)
            if name in CHARTED and x.get("chart") is not None:
                row["chart"] = chart(x["chart"], name)
            if name == "lessons":
                if "steps" in x:
                    story_need(isinstance(x["steps"], list) and len(x["steps"]) <= 6, "lessons (steps)")
                    row["steps"] = [word(v, "lessons (steps)") for v in x["steps"]]
                if "measure" in x:
                    row["measure"] = measure(x["measure"])
            if name != "stumbles" and "about" in x:
                row["about"] = about(x["about"], name)
            out[name].append(row)
    v = s.get("questions") or []; story_need(isinstance(v, list) and len(v) <= 3, "questions")
    out["questions"] = [question(x) for x in v]                         # old `goals` and `carry` are never copied
    if s.get("character") is not None:
        out["character"] = allowed_character(s["character"], seen)
    v = s.get("about", {})                                  # for the parts that are a plain sentence, not {..., about}
    story_need(isinstance(v, dict), "about")
    out["about"] = {k: about(x, k) for k, x in v.items() if PLAIN_PART.fullmatch(k)}
    story_need(len(out["about"]) == len(v), "about (it names headline, reads <key>, findings <key>, conclusion <key> or questions <number>)")
    falls = {x["id"] for x in out["stumbles"]}
    story_need(all(i in falls for ids in [x["about"] for x in linked(out)] + list(out["about"].values()) for i in ids), "about: it names no stumble of this story")
    return out

def allowed_character(c, seen):
    story_need(isinstance(c, dict), "character")
    out = {}                                                # an old `summary` or `story` is never copied
    for name in CHARACTER:
        v = c.get(name) or []; story_need(isinstance(v, list) and len(v) <= 3, f"character {name}")
        out[name] = []
        for x in v:
            story_need(isinstance(x, dict) and isinstance(x.get("id"), str) and ID.fullmatch(x["id"]) and x["id"] not in seen, name + " (id)")
            seen.add(x["id"])
            row = dict({"id": x["id"]}, **{f: word(x[f], name) for f in ("title", "text") if f in x})
            if name != "advice" and x.get("chart") is not None:
                row["chart"] = chart(x["chart"], name)
            if "about" in x:
                row["about"] = about(x["about"], name)
            if name == "advice":
                story_need(x.get("for") in [w["id"] for w in out["weaknesses"]], "advice (for names no weakness)")
                row["for"] = x["for"]
            out[name].append(row)
    return out

PLAIN_PART = re.compile(rf"headline|reads ({'|'.join(READS)})|findings ({'|'.join(FINDINGS)})|conclusion (good|gap|next)|questions [1-3]")

def looked_at(story, name, x):
    """Has the person's AI said which stumbles this part tells? [] is an answer; nothing is not."""
    return "about" in x if isinstance(x, dict) else name in story.get("about", {})

def linked(story):
    """Every part that says which stumbles it came from."""
    found = [x for part in ("conclusion", "findings") for x in story[part].values()] + [x for n in PARTS if n != "stumbles" for x in story[n]]
    found += story["questions"]
    found += [x for n in CHARACTER for x in story.get("character", {}).get(n, [])]
    return [x for x in found if isinstance(x, dict) and "about" in x]

# ---- what stays at home ----

# Letters that look like a Latin one, and Latin letters that NFKD does not take apart.
LOOKALIKE = str.maketrans("đĐøØłŁħĦɡɑıſ" "аеорсухіјѕԁһԛԝкмтнвАВЕКМНОРСТХУІЈЅ" "αοναρικτυχΑΒΕΖΗΙΚΜΝΟΡΤΥΧ",
                          "dDoOlLhHgaif" "aeopcyxijsdhqwkmthbABEKMHOPCTXYIJS" "aovapiktuxABEZHIKMNOPTYX")
ALPHABETS = ("LATIN", "CYRILLIC", "GREEK", "ARMENIAN", "CHEROKEE", "COPTIC")

@functools.lru_cache(maxsize=None)
def unseen(c):
    """Marks and characters that take no room, which can sit inside a word without being seen."""
    o = ord(c)
    return (unicodedata.category(c) in ("Mn", "Me", "Cf") or o in (0x34F, 0x3164, 0xFFA0) or 0x115F <= o <= 0x1160
            or 0x17B4 <= o <= 0x17B5 or 0x180B <= o <= 0x180F or 0xFE00 <= o <= 0xFE0F or 0xE0000 <= o <= 0xE0FFF)

# The same words are folded once for every name that is looked for, so the answers are kept.
@functools.lru_cache(maxsize=20000)
def plain(text):
    """Without accents, unseen characters and look-alike letters; the case stays."""
    return "".join(c for c in unicodedata.normalize("NFKD", text) if not unseen(c)).translate(LOOKALIKE)

@functools.lru_cache(maxsize=20000)
def fold(text):
    return plain(text).casefold()

@functools.lru_cache(maxsize=20000)
def split_camel(text):
    return re.sub(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", " ", plain(text)).casefold()

def mixed(text):
    """A word written with letters of two alphabets."""
    for w in re.findall(r"[^\W\d_]+", unicodedata.normalize("NFC", text)):
        used = {unicodedata.name(c, "").split(" ")[0] for c in w if c not in "\u00b5\u03bc"}
        if len(used & set(ALPHABETS)) > 1:
            return True
    return False

COMMON = set("a an and are as ask asked at be but by chat chats did do does each for from had has have how i if in into is it its "
             "message messages more my no not of on one or out request requests same so than that the their then this to "
             "traveller up was were what when which who why with you your".split())

# Vietnamese syllables too usual to tell one tale from another, as written.
USUAL_VI = set(("và của là có không cho với trong một các những được người lữ hành khi đã sẽ đang thì mà này đó để từ ra vào lên "
                "về ở như cũng rất hơn lại nhất nhiều ít mỗi còn đến sau trước theo trên dưới gì nào sao thế vì nên nếu hay hoặc "
                "chỉ vẫn mới rồi phải cần muốn làm việc ngày tuần tháng năm lần cuộc trò chuyện tin nhắn yêu cầu bạn tôi họ nó "
                "cái con điều phần số đầu cuối cùng hỏi trả lời xong chưa bị do bằng qua giờ").split())
USUAL_VI_FOLDED = {"".join(c for c in unicodedata.normalize("NFKD", w.replace("đ", "d")) if not unicodedata.combining(c)) for w in USUAL_VI}

def tokens(text):
    return re.findall(r"[^\W_]+", fold(text))

def runs(text, lang="en"):
    """Runs of words that two sentences about the same thing would share. Vietnamese needs a longer run."""
    t = tokens(text)
    size, needed, usual = (4, 3, COMMON | USUAL_VI_FOLDED) if lang == "vi" else (3, 2, COMMON)
    return {r for r in zip(*(t[i:] for i in range(size))) if sum(w not in usual and not w.isdigit() for w in r) >= needed}

def texts(x):
    """Every string of a part of the story, except ids, dates and the kind of a chart."""
    if isinstance(x, str):
        return [x]
    if isinstance(x, list):
        return [s for v in x for s in texts(v)]
    return [s for k, v in x.items() if k not in ("id", "month", "date", "week", "kind", "about", "unit", "parts", "for") for s in texts(v)] if isinstance(x, dict) else []

def holds(a, b, either=True):
    """One says the other word for word. With either=False, only: all of `b` is inside `a`."""
    a, b = " ".join(tokens(a)), " ".join(tokens(b))
    short, long = sorted((a, b), key=len) if either else (b, a)
    return len(short.split()) >= 2 and f" {short} " in f" {long} "

# A hidden stumble is pointed at by a word. Words of NOTHING say nothing about a tale; PLAIN words only when two
# stand together, or several come at once; every other word (a name, a month, a rare word) counts by itself.
def stem(word):
    """One form for send, sends, sending and sent's likes: a plain cut of the common endings."""
    for end in ("ing", "ed", "es", "s", "ly"):
        if word.endswith(end) and len(word) - len(end) >= 3 and not word.endswith("ss"):
            word = word[:-len(end)]
            break
    if len(word) > 3 and word[-1] == word[-2] and word[-1] not in "lsz":
        word = word[:-1]
    return word[:-1] if len(word) > 3 and word.endswith("e") else word

def stems(words):
    return {stem(w) for w in words.split()}

NOTHING = stems(" ".join(COMMON) + " about after again all also always am another any anyone anything around away back because been "
    "before being best better between both bring came can cannot come could day did does done down each else enough even ever every "
    "few find first found get gets give given goes going gone good got had has have having her here him his how however its just "
    "keep kept kind knew know known last later least less let like little long look looked looking lot made make many may maybe mean "
    "means meant might month more most much must name need needed never new next nobody none nor not nothing now off often old once "
    "one only onto other others our own part parts put rather really right said same saw say says see seen set shall she should "
    "show shown since some someone something soon still such sure take taken tell than thank that the their them then there these "
    "they thing things think this those though three through time together told too took toward traveller two under until upon use "
    "used very want wanted was way week well went were what when where whether which while who whole whom whose why will with within "
    "without work would year yes yet you your sign second end point")

PLAIN = stems("able accept account across act add address admin age ago agree ahead aim allow almost alone along already answer "
    "appear apply ask asked aware bad base begin behind believe below big bit body book box break bring broke broken build built busy "
    "buy call called care carry case catch cause certain chance change check choose chose clean clear clearly click close closed code "
    "come compare complete confirm cost count cover create cut date deal decide deep delete describe design detail different direct "
    "do door draw drop due early easy edit effort empty enter error exact example except expect explain extra eye face fact fail fair "
    "fall far fast fault feel field figure file fill final fine finish fire fit five fix fixed follow foot force forget form forward "
    "free friend front full further game general glad grow guess guest half hand happen happy hard head hear heart heavy held help "
    "hide high hit hold home hope hour house huge human idea imagine important include indeed inside instead interest issue item job "
    "join jump land large late lead learn leave left level lie life light line link list listen live load local lock lose loss lost "
    "love low mail main mark match matter measure meet message mind minute miss mistake model money morning move much near nearly "
    "neat nice night note notice number offer office old open order outside over page paper pass past path pay people perhaps person "
    "pick picture piece place plan play please plenty possible post power prepare present press pretty price print problem produce "
    "program project promise proof prove pull push quick quiet quite raise range reach read ready real reason receive record redo "
    "refuse remain remember remove repair repeat replace reply report request require rest result return reveal ride ring rise risk "
    "road room round rule run safe save scene screen search seat second see seem sell send sent serve service session settle several "
    "shape share sharp shift ship short shot side sight sign signal simple single sit site size skip sleep slip slow small smart "
    "solve soon sort sound space speak spend spent split spot spread stage stand start state stay step stick stop store story "
    "straight street strong study stuff style subject succeed sudden suggest suit support suppose surface surprise switch system "
    "table talk target task taste team term test text thank thick thin third thought throw thus tidy tie tight tiny title today "
    "token tomorrow tonight tool top total touch town track trade train travel treat tree trial trick trip trouble true trust truth "
    "try turn twice type understand unit unless update upper usual value various version view visit voice wait wake walk wall want "
    "warm warn wash waste watch water wave wear weather weigh welcome whatever wheel whenever wide wild win wind window wish wonder "
    "wooden word worker world worry worse worst worth wrap write wrote wrong yesterday young button customer visitor user app "
    "website web online data page booking bug click agree send sent open answer number email phone password login shop product market money bill second minute attempt "
    "approve approval success failure spring summer autumn winter ago return returned stayed running working works")

# Vietnamese words of two syllables (and a few longer ones, by their pairs) that any tale may use.
PLAIN_VI = set("""bắt đầu|kết quả|kiểm tra|trò chuyện|cuộc trò|yêu cầu|nguyên nhân|đồng ý|trả lời|câu trả|câu hỏi|cho tôi|cho xem|
công việc|làm lại|làm việc|việc làm|sửa lại|quay lại|thay đổi|thông báo|xác nhận|đăng ký|đăng nhập|địa chỉ|trang web|người dùng|
khách hàng|chạy thử|làm thử|dùng thử|thử lại|mở ra|mở lên|viết ra|đọc lại|bấm thử|tự mở|tự bấm|phát hiện|hoàn thành|thế nào|vì sao|
tại sao|như vậy|như thế|có thể|không thể|bao giờ|chưa ai|không ai|chẳng ai|lần đầu|lần nữa|mỗi lần|một lần|lần sau|sau đó|trước đó|
khi nào|bây giờ|hôm nay|ngày mai|rồi mới|mới được|đã xong|việc đã|khi xong|làm xong|cách làm|hai cách|bước nhỏ|từng bước|danh sách|
kế hoạch|phần cũ|phần mới|bản mới|lần lưu|lưu bản|người lữ|lữ hành|đề nghị|so sánh|giải thích|chứng minh|chắc chắn|tin chắc|quên hỏi|
điều gì|chuyện gì|việc gì|cái gì|một chỗ|chỗ nào|ở chỗ|tiếp theo|đi tiếp|làm tiếp|giữ lại|bỏ đi|bỏ phần|lên mạng|xây lại|dọn dẹp|
ai sửa|ai báo|ai nói|ai biết|ai làm|báo lỗi|trang báo|thứ hai|sửa trang|sửa đi|sửa lỗi|thử một|trường hợp|dễ sai|mất công|tốn công|khó tìm|muốn thấy|nhìn thấy|nhận được|gửi đi|viết một|một câu|câu ngắn""".replace("\n", "").split("|"))

MOST_ASKED, RARE_UNDER = 8, 3

MONTH_NAMES = set("january february march april june july august september october november december".split())

def units(text, lang="en"):
    """{key: (as written, weight)} of what a sentence says. Weight 2 counts by itself (a name, a month, a word that is
    not everyday), 1 is two everyday words standing together, 0 is one everyday word, which never counts. A Vietnamese
    word is often two syllables, so there a pair of syllables is the word."""
    text = unicodedata.normalize("NFC", text)
    found = {}
    def put(key, seen, weight):
        if key not in found or found[key][1] < weight:
            found[key] = (seen, weight)
    for piece in re.split(r"[.!?;:\n]+", text):
        last = None                                          # the word before, when it can make a pair
        row = []                                             # Vietnamese: the syllables that stand in a row
        for i, m in enumerate(re.finditer(r"[^\W_]+", piece)):
            seen = m.group()
            low = seen.casefold()
            name = i > 0 and seen[:1].isupper() and not seen.isupper()
            key = low if lang == "vi" else stem(fold(seen))
            skip = low in USUAL_VI if lang == "vi" else key in NOTHING
            if low in MONTH_NAMES or low.isdigit() or len(low) < (2 if lang == "vi" else 3) or (skip and not name):
                last, row = None if lang == "vi" else last, []
                continue
            put(key, low, 2 if name or lang != "vi" and key not in PLAIN else 0)
            if last and (lang != "vi" or not piece[last[2]:m.start()].strip()):
                if lang == "vi":
                    both = f"{last[1]} {low}"
                    put(f"{last[0]} {key}", both, 0 if both in PLAIN_VI else 2)
                    row = (row or [last[1]])[-3:] + [low]
                    two = [" ".join(row[:2]), " ".join(row[2:])]
                    if len(row) == 4 and all(w in PLAIN_VI for w in two):
                        put(" ".join(row), " ".join(row), 1)
                else:
                    put(f"{last[0]} {key}", (last[1], low), 1)
            else:
                row = []
            last = (key, low, m.end())
    return found

def numbers(x):
    """The numbers in the words and the chart of a part that could point at a stumble: no small count, year or "of 100"."""
    found = [n.replace(",", "") for s in texts(x) for n in re.findall(r"\d+(?:,\d{3})*(?:\.\d+)?", MONTH_WORDS.sub(" ", DATE.sub(" ", s)))]
    if isinstance(x, dict):
        for v in [x.get("chart")] + [v.get("chart") for v in x.values() if isinstance(v, dict)]:
            found += [f"{v[k]:g}" for k in ("value", "from", "to") if v and k in v]
        if "today" in x.get("measure", {}):
            found.append(f"{x['measure']['today']:g}")
        for v in x.values():
            if isinstance(v, dict):
                found += numbers(v)
    return {n for n in found if float(n) >= 3 and n != "100" and not re.fullmatch(r"(19|20)\d\d", n)}

def parts(story, title):
    """(name, part) for everything that would be shared, one for each thing a person can leave out or change."""
    yield "title", title
    yield "headline", story["headline"]
    for top in ("conclusion", "findings"):
        for k, x in story[top].items():
            yield f"{top} {k}", x
    for k, x in story["reads"].items():
        yield f"reads {k}", x
    for name in PARTS:
        for x in story[name]:
            yield f"{name} {x.get('id') or x.get('month')}", x
    for i, x in enumerate(story["questions"], 1):
        yield f"questions {i}", x
    for k, v in story.get("character", {}).items():
        if k in CHARACTER:
            for x in v:
                yield f"character {k} {x['id']}", x
        else:
            yield f"character {k}", v

def sentences(x):
    return " ".join(s if s[-1:] in ".?!" else s + "." for s in texts(x) if s)

def tells(story, title, falls, unread=frozenset()):
    """(how alike, entry) for the parts that may still tell a hidden stumble: they share a number with one, a rare word
    that says something by itself, or two everyday words standing together. `falls` is {id: part}.
    A part of `unread` is listed even when no word marks it."""
    lang = story["lang"]
    def read(x):
        every = {}
        for s in texts(x):
            for k, v in units(s, lang).items():
                if k not in every or every[k][1] < v[1]:
                    every[k] = v
        return every
    theirs = {i: (numbers(x), read(x)) for i, x in falls.items()}
    every = [(name, x, read(x)) for name, x in parts(story, title) if x]
    stand = collections.Counter(w for _, _, mine in every for w in mine)
    found = []
    for name, x, mine in every:
        numbered = numbers(x)
        same = sorted({n for nums, _ in theirs.values() for n in numbered & nums}, key=float)
        rare = {k for k in mine if stand[k] - 1 < RARE_UNDER and any(k in w for _, w in theirs.values())}
        weight = {k: max([mine[k][1]] + [w[k][1] for _, w in theirs.values() if k in w]) for k in rare}
        strong = [k for k in rare if weight[k]]
        if not (same or strong or name in unread):
            continue
        why = []
        for k in sorted(strong):
            seen = mine[k][0]
            why += [seen] if isinstance(seen, str) else list(seen)
        why = [w for w in dict.fromkeys(why) if not any(w != o and f" {w} " in f" {o} " for o in why)]
        share = {i: len(numbered & nums) * 2 + sum(k in w for k in strong) for i, (nums, w) in theirs.items()}
        like = sorted((i for i in share if share[i]), key=lambda i: (-share[i], i))
        score = (-(len(same) * 2 + sum(weight[k] for k in strong)), -len(strong), len(found))
        found.append((score, dict(item=name, text=sentences(x), why=same + sorted(why), like=like, **({"unread": True} if name in unread else {}))))
    return found

def telling(name, x):
    """What of a part, once dropped, must not turn up elsewhere. A lesson's advice and its "one month" may."""
    told = dict(lessons=("title", "happened", "why", "text"), turns=("title", "text", "reason"),
                glimmers=("title", "text") + MOMENT).get(name)
    return texts({k: v for k, v in x.items() if k in told} if told else x)

def choose(story, show, leave_out, warning="", title="", also=frozenset()):
    """Takes out what the person does not want to show, what came from it, and what repeats it. `also` names the parts
    the other language takes out. Returns what was dropped and why, the parts to compare, and those to read again."""
    lang = story["lang"]
    character = story.get("character", {})
    known = {x["id"] for name in PARTS for x in story[name] if "id" in x}
    known |= {x["id"] for name in CHARACTER for x in character.get(name, [])}
    if any(i not in known for i in leave_out):
        raise Refused("leave_out names an id that is not in the story.")
    unshown = {x["id"] for x in story["stumbles"] if not show or x["id"] in leave_out}
    dropped, hidden, falls, similar = [], [], {}, []
    stones = story["stumbles"] + character.get("weaknesses", [])
    stones_told = [x for x in stones if not show or x["id"] in leave_out]
    for name in PARTS:
        keep = []
        for x in story[name]:
            off = name == "stumbles" and not show
            if off or x.get("id") in leave_out:
                dropped.append(dict(item=f"{name} {x['id']}", why="stumbles are off" if off else "you left it out"))
                hidden += telling(name, x)
                if name == "stumbles":
                    falls[x["id"]] = set().union(*(runs(s, lang) for s in texts(x)))
            else:
                keep.append(x)
        story[name] = keep
    fallen = set().union(*falls.values())

    def gone(item, why="it repeats something you are not showing"):
        dropped.append(dict(item=item, why=why))

    def came_from(item, x):
        ids = [i for i in (x.get("about", []) if isinstance(x, dict) else story.get("about", {}).get(item, [])) if i in unshown]
        if ids:
            gone(item, f"it is about stumble {', '.join(ids)}, which you are not showing"); hidden.extend(telling(item.split()[0], x))
        return bool(ids)

    for part in ("conclusion", "findings"):
        for k in list(story[part]):
            if came_from(f"{part} {k}", story[part][k]):
                del story[part][k]
    story["turns"] = [x for x in story["turns"] if not came_from(f"turns {x['id']}", x)]
    if show:
        story["lessons"] = [x for x in story["lessons"] if not came_from(f"lessons {x['id']}", x)]
    else:                                                   # a lesson still helps: only how to fix it is shown
        lessons = []
        for x in story["lessons"]:
            kept = {k: v for k, v in x.items() if k in LESSON_KEPT or k == "about"}      # the link goes at the end
            if "about" in x:
                hidden.extend(texts({k: x[k] for k in ("happened", "why", "text") if k in x}))
            if not any(texts(kept)):
                gone(f"lessons {x['id']}", "stumbles are off, and nothing else of it is left"); continue
            if set(x) - set(kept) - {"about"}:
                gone(f"lessons {x['id']} details", "stumbles are off: what happened, why and the numbers stay with you")
            lessons.append(kept)
        story["lessons"] = lessons

    # A question stays; why it is asked stays at home with its stumble.
    for i, x in enumerate(story["questions"], 1):
        if isinstance(x, dict) and unshown & set(x.get("about", [])):
            x["about"] = []
            if "why" in x:
                hidden.append(x.pop("why"))
                gone(f"questions {i} why", "it is about a stumble you are not showing")

    # Weaknesses are falls too: none are shown with stumbles off, and advice goes where its weakness goes.
    weak = {}
    for name in CHARACTER if character else ():
        keep = []
        for x in character[name]:
            item = f"{name} {x['id']}"
            if name == "weaknesses" and not show:
                gone(item, "stumbles are off"); hidden.extend(texts(x))
            elif x["id"] in leave_out:
                gone(item, "you left it out"); hidden.extend(texts(x))
            elif name == "advice" and x["for"] not in weak:
                gone(item, "its weakness is not shown"); hidden.extend(texts(x))
            elif not came_from(item, x):
                keep.append(x)
        character[name] = keep
        if name == "weaknesses":
            weak = {x["id"]: x for x in keep}

    secret = runs(warning, lang)                            # the private warning is never shared, in other fields too

    def warns(x):
        return any((warning and holds(s, warning)) or runs(s, lang) & secret for _, s in every_word(x))      # labels too

    def repeats(x, loose, either=True):
        return warns(x) or any(holds(s, h, either) for s in texts(x) for h in hidden) or (loose and any(runs(s, lang) & fallen for s in texts(x)))

    if repeats(title, True):
        raise Refused("Nothing was written. Change these words and try again.",
                      [dict(item="title", line=None, what="it repeats something you are not showing")])
    for name in ("months", "glimmers"):
        story[name] = [x for x in story[name] if not came_from(f"{name} {x.get('id') or x.get('month')}", x)]
    if came_from("headline", story["headline"]):
        story["headline"] = ""
    if story["headline"] and (repeats(story["headline"], False) or "headline" in also):
        story["headline"] = ""; gone("headline")

    def keeps(item, x, loose):
        """A part with its own `about` says itself where it came from; the others get the strict rule."""
        own = isinstance(x, dict) and "about" in x
        if item in also:
            gone(item, "it came from something you are not showing")
            return False
        if repeats(x, loose and not own, not (loose and own)):
            gone(item, "it came from something you are not showing")
            return False
        like = [i for i, r in falls.items() if own and any(runs(s, lang) & r for s in texts(x))]
        if like:
            similar.append(dict(item=item, like=", ".join(f"stumbles {i}" for i in like)))
        return True

    def loose(item, x):
        return keeps(item, x, True)

    # With stumbles off a lesson goes only when it tells the fall itself; its advice may be that of the stumble.
    # The conclusion about the habits stays by the same rule.
    told = [s for x in stones_told for k in ("title", "text", "scene", "cost", "sign") for s in texts(x.get(k, ""))]

    def fixes(item, x):
        if item in also or warns(x) or any(holds(s, h, False) for s in texts(x) for h in told):
            gone(item, "it came from something you are not showing")
            return False
        return True

    for part in ("conclusion", "findings"):
        for k in list(story[part]):
            if not show and k in ("gap", "stumbles"):
                del story[part][k]; gone(f"{part} {k}", "stumbles are off")
            elif not (fixes if k == "habits" and not show else loose)(f"{part} {k}", story[part][k]):
                del story[part][k]
    for k in list(story["reads"]):
        if k in READS_HOME:
            del story["reads"][k]; gone(f"reads {k}", "the shared page shows no exact numbers in that chart")
        elif came_from(f"reads {k}", story["reads"][k]) or not keeps(f"reads {k}", story["reads"][k], True):
            del story["reads"][k]
    for name in PARTS:
        story[name] = [x for x in story[name]
                       if (fixes(f"lessons {x['id']}", x) if name == "lessons" and not show
                           else keeps(f"{name} {x.get('id') or x.get('month')}", x, name == "lessons"))]
    story["questions"] = [x for i, x in enumerate(story["questions"], 1) if keeps(f"questions {i}", x, False)]
    if character:
        character["strengths"] = [x for x in character["strengths"] if keeps(f"strengths {x['id']}", x, False)]
        character["weaknesses"] = [x for x in character["weaknesses"] if keeps(f"weaknesses {x['id']}", x, True)]
        weak = {x["id"]: x for x in character["weaknesses"]}
        advice = []
        for x in character["advice"]:
            if x["for"] not in weak:
                gone(f"advice {x['id']}", "its weakness is not shown")
            elif keeps(f"advice {x['id']}", x, "about" not in weak[x["for"]]):
                advice.append(x)
        character["advice"] = advice
    # With a stumble hidden, a part nobody has read against the stumbles is asked about, whatever its words.
    unread = {name for name, x in parts(story, title)
              if x and name != "title" and not name.startswith("stumbles ") and not looked_at(story, name, x)} if stones_told else set()
    for x in linked(story):                                 # the links stay at home
        del x["about"]
    story.pop("about", None)

    for name in MOMENT_WORDS:                               # the day of a moment stays at home
        for x in story[name]:
            if "date" in x:
                x["date"] = x["date"][:7]

    ask = tells(story, title, {x["id"]: x for x in stones_told}, unread) if stones_told else []   # the person reads these again
    return dropped, similar, ask

# ---- the check ----

ENDINGS = ("com|net|org|io|dev|app|ai|vn|co|uk|de|fr|jp|info|biz|xyz|me|example|local|internal|test|invalid|shop|tech|cc|online|store|"
           "site|space|cloud|club|agency|digital|studio|solutions|pro|top|gg|tv|sh|ly|us|ca|au|sg|th|kr|cn|tw|hk|eu|nl|se|es|br|ru|ch")
FILES = ("env|py|js|mjs|ts|tsx|jsx|json|yaml|yml|md|go|rs|rb|php|java|txt|csv|sql|sh|toml|ini|pem|key|log|pdf|docx?|xlsx?|pptx?|html?|css|db|"
         "png|jpe?g|gif|svg|webp|zip|tar|gz|swift|kt|vue|cpp|hpp|xml|lock|dart|scala|tf|mp4|mov|apk|ipa|exe|bak")
PATTERNS = [
    ("an e-mail address", r"[\w.+-]+@[\w-]+(\.[\w-]+)+|(?i:\b[\w.+-]+\s*(\(at\)|\[at\]|\bat\b)\s*[\w-]+\s*(\(dot\)|\[dot\]|\bdot\b)\s*(" + ENDINGS + r")\b)"),
    ("a web address", r"(?i)\b[a-z][a-z0-9+.-]*://|\bwww\.|\blocalhost\b|\]\(|\b(mailto|javascript|data):\S|\b[a-z0-9-]+\.(" + ENDINGS + r")\b"),
    # Three words with slashes are a path only with a dot, a _ or a digit in them: "read/write/delete" is not one.
    ("a path or file name", r"(?<![\w<])(~|\.{1,2})?/[\w.~-]+|(?<![\w./-])(?=[\w./-]*[._\d])[\w.-]+/[\w.-]+/[\w.-]+|[\w-]+/[\w-]+\.[A-Za-z]\w{0,4}\b|"
                            r"(?i:\b(src|lib|apps?|docs|tests|scripts|config|assets|public|packages|cmd|pkg|internal|components|pages|home|users|etc|var)/[\w.-]{2,})|"
                            r"\b[A-Za-z]:\\|\w\\\w|\\[\w.-]+\\|(?<![\w.])\.[a-z][\w-]{2,}|(?i:\b[\w-]+\.(" + FILES + r")\b)"),
    ("an IP address", r"(?<![\d.])(\d{1,3}\.){3}\d{1,3}(?![\d])|(?i:\b([0-9a-f]{1,4}:){3,}[0-9a-f]{0,4}|\b[0-9a-f]{1,4}::[0-9a-f]{0,4})"),
    ("HTML", r"<[A-Za-z!/?]|&#?\w+;"),
]
PATTERNS = [(what, re.compile(rx)) for what, rx in PATTERNS]
# Names of well-known tools and sites that look like a web address or a file.
KNOWN = re.compile(r"(?i)(?<![\w./-])((node|next|nuxt|vue|react|express|three|d3|chart|nest|alpine|ember)\.js|socket\.io|booking\.com|"
                   r"(asp|ado|vb)\.net|\.net|\.env|readme\.md)(?![\w/-]|\.\w)")
PHONE = re.compile(r"\+?\(?\d(?:[\s().-]{0,2}\d){7,}")
# Numbers that are not phones: round ones, and large counts of things.
BIG = re.compile(r"(?<![\d+])[1-9]\d{0,2}(?:(?:[ ,.]000){2,}|0{6,})(?![\d ]*\d)|"
                 r"(?<![\d+])[1-9]\d{0,2}(?:[ ,.]\d{3}){2,}(?=\s+(?:rows|lines|steps|records|messages|requests|users|files|tokens|times|items|bytes|events|words|visits|"
                 r"dòng|bước|bản ghi|tin nhắn|yêu cầu|người|tệp|lượt|lần|từ|đồng)\b)")
YEARS = re.compile(r"(?<![\d+])(?:19|20)\d\d(?:\s*[-\u2013\u2014]\s*|\s+)(?:19|20)\d\d(?!\d)")
DATE = re.compile(r"(?<![\d/-])(?:(\d{4})-(\d\d)-(\d\d)|(\d\d?)([/.-])(\d\d?)\5((?:19|20)\d\d))(?![\d/-])")
# A key cut into pieces by spaces: looked for only where a word starts with what a key starts with.
PREFIX = re.compile(r"(?<![A-Za-z0-9])(sk|ghp|gho|github_pat|glpat|xox[abp]|npm|AKIA|ASIA|AIza|eyJ)")
PIECES = re.compile(r"(sk|ghp|gho|github_pat|glpat|xox[abp]|npm)[-_](?=[\w-]{0,30}\d)[\w-]{8,}|(AKIA|ASIA)(?=[A-Z0-9]{0,15}\d)[A-Z0-9]{16}|"
                    r"AIza(?=[\w-]{0,30}\d)[\w-]{20,}|eyJ(?=[\w.-]{0,30}\d)[\w.-]{16,}")
BASE64 = re.compile(r"(?<![\w+/])(?:[A-Za-z0-9+/]{12,}={1,2}|(?=[A-Za-z0-9+/]*\d)(?=[A-Za-z0-9+/]*[a-z])(?=[A-Za-z0-9+/]*[A-Z])[A-Za-z0-9+/]{24,})(?![\w+/=])")

def date_gone(m):
    """A real date is not a phone number or a path; anything else that looks like one stays."""
    y, mo, d, a, _, b, year = m.groups()
    for trial in ([(y, mo, d)] if y else [(year, b, a), (year, a, b)]):
        try:
            dt.date(*map(int, trial)); return " date "
        except ValueError:
            pass
    return m.group(0)

def has_key(text):
    text = plain(text)
    for rx, _ in SECRETS:
        # "The token: expired" is a sentence; a value of a key holds a digit.
        if any(rx is not KEY_VALUE or re.search(r"\d", m.group(2)) for m in rx.finditer(text)):
            return True
    return bool(BASE64.search(text)) or any(PIECES.match(re.sub(r"\s+", "", text[m.start():])) for m in PREFIX.finditer(text))

def names():
    """Every project and repo name the history and code.json know."""
    found = set(CONFIG["project_alias"]) | set(CONFIG["project_alias"].values())
    for kind in ("messages", "chats", "events"):
        for path in glob.glob(f"{glob.escape(DATA)}/archive/*/{kind}.jsonl.gz"):
            found.update(r.get("project") for r in read_rows(path))
    for path in glob.glob(f"{glob.escape(DATA)}/*/code.json"):
        code = load(path)
        found.update(r for m in code.get("months", {}).values() for r, _ in m.get("top_repos", []))
        found.update(c.get("repo") for c in code.get("biggest_changes", []))
        found.update(code.get("first_commit_of_repo", {}))
    # "home" is the name given to a chat with no project folder; RotexAI may be named, and so may this skill: whoever
    # worked in its folder has a project of its name, and the cover's own title is "My year with AI".
    return sorted(n for n in found if isinstance(n, str) and "".join(tokens(n)).casefold() not in ("", "home", "rotexai", "yearwithai"))

def git_setting(key):
    try:
        return subprocess.run(["git", "config", "--global", key], capture_output=True, text=True, timeout=10).stdout.strip()
    except (OSError, ValueError, subprocess.SubprocessError):
        return ""

def full_name():
    """The name the computer's account carries."""
    try:
        import pwd
        return pwd.getpwuid(os.getuid()).pw_gecos.split(",")[0]
    except (ImportError, KeyError, OSError):
        return ""

def own_names():
    """The person's own name, from the home folder, git, the account and the config. For the check only, never written."""
    found = set()
    for n in (os.path.basename(os.path.expanduser("~")), git_setting("user.name"), git_setting("user.email").partition("@")[0],
              full_name(), str(CONFIG.get("author") or "").partition("@")[0]):
        found.update([n] + [p for p in tokens(n) if len(p) >= 4 and not p.isdigit()])
    return [n for n in found if len("".join(tokens(n))) >= 2 and fold(n) != "rotexai"]

def spelled(name):
    """The name as a whole word, with any separators between its letters, also with a plural s."""
    return re.compile(r"(?<![^\W_])" + r"[\W_]*".join(map(re.escape, "".join(tokens(name)))) + r"s?(?![^\W_])")

# Words that many projects are named after and every tale uses. They are not refused, only pointed out.
EVERYDAY = COMMON | set((
    "about account admin agent api app apps assistant auth backend bank blog bot book booking books brand build chat check class client cloud "
    "code company config contact control core course dashboard data day demo deploy design dev doc docs documentation email engine feedback "
    "file files final first food frontend game games gateway goal health help home infra landing lesson library list live local login mail "
    "main manager manifest market metrics mobile money monitor month new news next note notes office old online order orders page pages "
    "payment payments personal photo plan platform portal private prod product products project projects proof proxy public report reports "
    "review road sales sample school script scripts search server service shop site staging stats store story student studio support system "
    "task tasks team template templates test tests time today tool tools track tracker user users utils video web webshop week work worker "
    "workspace year").split())
# The same in Vietnamese, without accents, syllables joined: a project so named is only pointed out.
EVERYDAY |= set((
    "banhang hang khachhang nhahang quanan quanly quan lich lichhen lichsu donhang sanpham thanhtoan giaohang cuahang kho khohang "
    "nhanvien khach trangchu trang web website ungdung dulieu baocao congviec duan hethong dichvu taikhoan dangnhap dangky thongbao "
    "tinnhan hoidap hoctap khoahoc truonghoc sach thuvien tintuc baiviet hinhanh video nhac game timkiem caidat hotro lienhe "
    "gioithieu congty doanhnghiep thuchi ketoan hoadon kiemtra thunghiem kehoach muctieu ghichu nhatky chiphi doanhthu nhadat "
    "xemay oto dulich khachsan phong datphong datban datmon thucdon monan suckhoe phongkham benhvien thuoc nhathuoc "
    "hang lich quan phong khach trang thong dich cong hinh sinh hoat chinh thanh toan truong khoan phieu thiet thuc tiep giao").split())
# Everyday words written with accents: they are not someone's name, however they look without them.
ACCENTED = set(("đang đúng dùng đừng đứng đông đồng động đơn đặt đạt để đến đều điểm định được đường đủ đổi đọc đợi bản bạn bán "
                "bàn bằng cũng công cùng cứ chữ chưa chỉ cho còn dài dần dịch dụng dữ hàng hạn hãy hơn họ hỏi học hết kết khác "
                "khi làm lại lần lên lỗi lời luôn mà mãi mẫu mỗi mới một muốn nào này nên nếu người nhà nhưng như nhiều phải "
                "phần quả quản rất rõ sẽ sau sửa tên thì thấy thêm theo thử tìm toàn trả trên trước từ từng vẫn vào về việc vì "
                "với vừa xem xong yêu minh mình lâu nhanh chậm sáng tối ngày tuần tháng năm giờ lịch lý thành thanh tình tính").split())

@functools.lru_cache(maxsize=20000)
def unnamed(text, name):
    """The text without everyday Vietnamese words, unless the name itself is written so."""
    own = set(re.findall(r"[^\W_]+", unicodedata.normalize("NFC", name).casefold()))
    return re.sub(r"[^\W_]+", lambda m: " . " if m[0].casefold() in ACCENTED - own else m[0], unicodedata.normalize("NFC", text))

def found_in(rx, name, text):
    """A name of one syllable is not the same as an accented Vietnamese word that only looks like it."""
    if len(tokens(name)) == 1:
        text = unnamed(text, name)
    return bool(rx.search(fold(text)) or rx.search(split_camel(text)))

# Common Vietnamese syllables, as they read without accents: as one part of a folder's name they only point out.
SYLLABLE = {"".join(c for c in unicodedata.normalize("NFKD", w.replace("đ", "d")) if not unicodedata.combining(c))
            for w in USUAL_VI | ACCENTED} | set(
    "nhan hang quan lich khach thanh toan trang phong nhat thong tinh viec chuyen nguoi duong truoc nghi ngay cuoc duoc nhung khong trong "
    "chung cung hoach kiem tiep bang nang xong sang dang dung cong hinh sinh hoat chinh truong khoan phieu thiet thuc giao dich thuong "
    "luong quyen chat nguyen tuyen quang giang huong phuong hoang xuan thu dong tran pham trinh nghia nhap xuat kiet xanh vang tiem "
    "thue muon mien tuoi thich nhanh cham sach tien bac hien nghiep doanh khoa hoc vien benh thuoc phim anh".split())

def part_of(word):
    """One part of a longer name counts only where the story writes it as the name does, accents and all."""
    rx = re.compile(r"(?<![^\W_])" + re.escape(word) + r"s?(?![^\W_])")
    def holds_it(text):
        text = unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFC", text) if unicodedata.category(c) != "Cf"))
        camel = re.sub(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", " ", text)
        return bool(rx.search(text.casefold()) or rx.search(camel.casefold()))
    return holds_it

def by_name(name):
    rx = spelled(name)
    return lambda text: found_in(rx, name, text)

def the_word(holds_it, text):
    """The fewest words of the text that hold the name: what to change. It stands in the person's own story."""
    words_ = text.split()
    for size in range(1, min(len(words_), 8) + 1):
        for i in range(len(words_) - size + 1):
            piece = " ".join(words_[i:i + size])
            if holds_it(piece):
                return piece.strip(".,;:!?()[]\"'")
    return None

def name_patterns():
    """([(name, test of a text)] that refuse, the same that only point out, names too short to look for)."""
    hit, look, short = [], [], []
    for n in names():
        letters = "".join(tokens(n))
        if len(letters) < 4:
            if letters:
                short.append(n)
            continue
        (look if letters in EVERYDAY else hit).append((n, by_name(n)))
        parts = re.findall(r"[^\W_]+", split_camel(n))
        written = re.findall(r"[^\W_]+", unicodedata.normalize("NFC", n).casefold())
        for i, part in enumerate(parts if len(parts) > 1 else []):
            if len(part) >= 4 and not part.isdigit() and part != "rotexai":
                word_ = written[i] if len(written) == len(parts) else part
                usual = part in EVERYDAY or (word_ == part and part in SYLLABLE)
                (look if usual else hit).append((word_, part_of(word_)))
    return hit, look, short

def faults(text, limit, projects, own):
    out = []
    if len(text) > limit:
        return ["words that are too long"]
    if any(unicodedata.category(c)[0] == "C" or unicodedata.category(c) in ("Zl", "Zp") for c in text):
        out.append("a control or hidden character")
    if mixed(text):
        out.append("a word with letters of two alphabets")
    wide = unicodedata.normalize("NFKC", text).replace("\u3002", ".")
    if has_key(wide):
        out.append("a login key")
    clear = DATE.sub(date_gone, KNOWN.sub(" tool ", "".join(c for c in wide if not unseen(c))))
    out += [what for what, rx in PATTERNS if rx.search(clear)]
    if PHONE.search(BIG.sub(" many ", YEARS.sub(" years ", clear))):
        out.append("a phone or other long number")
    if any(holds_it(text) for _, holds_it in projects):
        out.append("a project name")
    if any(holds_it(text) for _, holds_it in own):
        out.append("your own name")
    return out

def every_word(x, item=()):
    """(item, field, string) for all that would be written."""
    if isinstance(x, str):
        yield item, x
    elif isinstance(x, list):
        for i, v in enumerate(x, 1):
            yield from every_word(v, item + ((isinstance(v, dict) and (v.get("id") or v.get("month"))) or str(i),))
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in ("kind", "month", "date", "week", "lang") or item == ("reads",):     # there "week" is a chart
                yield from every_word(v, item + (k,))

def check(words, raw):
    """`raw` is the text of the story file of these words, to say which line to change. Returns (hits, names to look at)."""
    projects, look, short = name_patterns()
    own = [(n, by_name(n)) for n in own_names()]
    lines, hits = raw.splitlines(), []
    for path, text in every_word(words):
        limit = 20 if path[-1] == "id" else LIMITS.get(path[-1]) or LIMITS.get(path[0]) or 300
        if path[0] == "findings":
            limit = FINDING_LIMITS.get(path[-1], FINDING_LIMITS["text"])
        if path[0] == "reads":
            limit = READ_LIMIT
        found = faults(text, limit, projects, own)
        most = PART_WORDS if path[-2:-1] == ("parts",) else READ_WORDS if path[0] == "reads" else MOST_WORDS.get(path[-1], len(text))
        if len(text.split()) > (most * SYLLABLES if words["lang"] == "vi" else most):
            found.append("words that are too long")
        short += [n for n, holds_it in look if n not in short and holds_it(text)]
        if not found:
            continue
        forms = [json.dumps(text, ensure_ascii=a) for a in (False, True)]
        line = None if path[0] == "title" else next((i for i, l in enumerate(lines, 1) if any(f in l for f in forms)), None)
        # An id can itself be the problem, so it is not repeated back.
        item = " ".join("?" if faults(p, 300, projects, own) else p for p in path)
        where = {} if path[0] == "title" else {"lang": words["lang"]}         # the cover title is one for both
        for what in found:
            names_ = {"a project name": projects, "your own name": own}.get(what, [])
            word_ = next(filter(None, (the_word(h, text) for _, h in names_ if h(text))), None)
            hits.append(dict(item=item, line=line, what=what, **where, **({"word": word_} if word_ else {})))
    return hits, short

# ---- one story in two languages ----

def story_files(year_folder, year):
    """[(file name, private story, allowed story, text)], the main language first."""
    out = []
    def read(name):
        path = os.path.join(year_folder, name)
        private = load(path, True)
        try:
            story = allowed_story(private, year)
        except Refused as e:
            raise Refused(str(e).replace("story.json is", f"{name} is"))
        with open(path, encoding="utf-8") as f:
            out.append((name, private, story, f.read()))
        return story
    lang = read("story.json")["lang"]
    other = LANGS[1 - LANGS.index(lang)]; name = f"story.{other}.json"
    if os.path.lexists(os.path.join(year_folder, name)):
        read(name)
        if out[1][2]["lang"] != other:
            raise Refused(f'{name} must say "lang": "{other}".')
        differ = differences(out[0][2], out[1][2])
        if differ:
            raise Refused(f"story.json and {name} do not match in: {', '.join(differ)}. Give both the same ids, dates, charts and links.")
    return out

def bones(story):
    """What two languages must share: which parts there are, their ids, dates, charts and links."""
    def one(x):
        if not isinstance(x, dict):
            return None
        same = {k: x[k] for k in ("id", "month", "date", "week", "for") if k in x}
        if "about" in x:
            same["about"] = sorted(x["about"])
        if "chart" in x:
            same["chart"] = {k: v for k, v in x["chart"].items() if k not in ("unit", "parts")}
        if "steps" in x:
            same["steps"] = len(x["steps"])
        if "measure" in x:
            same["measure"] = {k: v for k, v in x["measure"].items() if k in LESSON_MEASURE[1]}
        return same
    out = {f"{top} {k}": one(x) for top in ("conclusion", "findings") for k, x in story[top].items()}
    for name in PARTS:
        out[name] = [one(x) for x in story[name]]
    for name in CHARACTER:
        out[name] = [one(x) for x in story.get("character", {}).get(name, [])]
    out["about"] = {k: sorted(v) for k, v in story.get("about", {}).items()}
    out["headline"], out["questions"] = bool(story["headline"]), [one(x) for x in story["questions"]]
    return out

def differences(a, b):
    a, b = bones(a), bones(b)
    return sorted(k for k in set(a) | set(b) if a.get(k, "missing") != b.get(k, "missing"))

def chosen(files, show, leave_out, title):
    """choose() on each language: what one takes out, the other takes out too. Returns the stories and one answer."""
    warnings = [w if isinstance(w, str) else "" for w in (p.get("private_warning") for _, p, _, _ in files)]
    def run(also):
        return [(s, choose(s, show, leave_out, w, title, also)) for s, w in zip((copy.deepcopy(f[2]) for f in files), warnings)]
    also = frozenset(d["item"] for _, (dropped, _, _) in run(frozenset()) for d in dropped)
    done = run(also)
    dropped, similar, ask = {}, {}, {}
    main = done[0][0]
    whole = {name: x for name, x in parts(main, title)}      # the sentence is shown in the main language
    for story, (gone, like, found) in done:
        for d in gone:
            dropped.setdefault(d["item"], d)
        for d in like:
            similar.setdefault(d["item"], d)
        for score, entry in found:
            name = entry["item"]
            if name not in ask:
                if story is not main:
                    entry = dict(entry, text=sentences(whole.get(name, "")) or entry["text"], why=[], lang=story["lang"],
                                 **({"other": dict(lang=story["lang"], text=entry["text"], why=entry["why"])} if whole.get(name) else {}))
                ask[name] = [score, entry]
                continue
            ask[name][0] = min(ask[name][0], score)
            first = ask[name][1]
            first["other"] = dict(lang=story["lang"], text=entry["text"], why=entry["why"])
            first["like"] = list(dict.fromkeys(first["like"] + entry["like"]))
    # Every question has the part in each language that has it, so a page can show its own.
    for story, _ in done[1:]:
        there = {name: x for name, x in parts(story, title)}
        for name, (_, entry) in ask.items():
            if there.get(name) and "other" not in entry and entry.get("lang") != story["lang"]:
                entry["other"] = dict(lang=story["lang"], text=sentences(there[name]), why=[])
    ordered = [entry for _, entry in sorted(ask.values(), key=lambda x: x[0])]
    # Each moment that would be shared tells a real chat: one entry for each, first, whether or not it reads like a fall.
    moments = {}
    for story, _ in done:
        for name in MOMENT_WORDS:
            for x in story[name]:
                told = sentences({k: x[k] for k in MOMENT if k in x})
                if not told:
                    continue
                item = f"{name} {x['id']}"
                alike = ask.get(item, [None, {}])[1]
                why = next((side.get("why", []) for side in (alike.get("other", {}), alike)
                            if side.get("lang", main["lang"]) == story["lang"]), [])
                if item not in moments:
                    moments[item] = dict(item=item, text=told, why=why, like=alike.get("like", []), moment=True,
                                         **({"unread": True} if alike.get("unread") else {}),
                                         **({} if story is main else {"lang": story["lang"]}))
                else:
                    moments[item]["other"] = dict(lang=story["lang"], text=told, why=why)
    ordered = list(moments.values()) + [e for e in ordered if e["item"] not in moments]
    return [s for s, _ in done], list(dropped.values()), list(similar.values()), ordered

# ---- the folder ----

def inside(path):
    """A link must not lead out of the data folder."""
    return os.path.realpath(path).startswith(os.path.realpath(DATA) + os.sep)

def load(path, private=False):
    if private and os.path.lexists(path) and not inside(path):
        raise Refused(f"{os.path.basename(path)} leads out of the data folder.")
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError, RecursionError):
        raise Refused(f"{os.path.basename(path)} is missing or cannot be read.")

def put(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)

def page_files():
    """index.html and every file it and its scripts and styles load, all inside SITE."""
    site = os.path.realpath(SITE); found, todo = [], [os.path.join(site, "index.html")]
    while todo:
        path = todo.pop()
        if path in found:
            continue
        name = os.path.relpath(path, site)
        if not os.path.isfile(path):
            raise Refused(f"A file of the page is missing: {name}")
        found.append(path)
        kind = os.path.splitext(path)[1]
        if kind == ".ttf":                                  # a font travels with its licence
            todo += glob.glob(os.path.join(glob.escape(os.path.dirname(path)), "OFL*.txt"))
        if kind not in LOADS:
            continue
        with open(path, encoding="utf-8") as f:
            text = f.read()
        for rx in LOADS[kind]:
            for ref in re.findall(rx, text, re.M):
                if ref.startswith(("#", "data:")):
                    continue
                to = os.path.realpath(os.path.join(os.path.dirname(path), ref.split("?")[0].split("#")[0]))
                if (re.match(r"[A-Za-z][A-Za-z0-9+.-]*:|/", ref) or not to.startswith(site + os.sep)
                        or any(p.startswith((".", "__")) for p in os.path.relpath(to, site).split(os.sep))):
                    raise Refused(f"The page loads a file from outside its own folder, in {name}")
                todo.append(to)
    return [(p, os.path.relpath(p, site)) for p in found]

def write(year_folder, facts, stories):
    """`stories` is [(file name, story)]."""
    target = os.path.join(year_folder, "share")
    new = tempfile.mkdtemp(prefix=".share-new-", dir=year_folder); old = None
    try:
        for src, name in page_files():
            dst = os.path.join(new, "public", name)
            os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst)
        for name, value in [("data.json", facts)] + stories:
            put(os.path.join(new, "public", name), json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False))
        put(os.path.join(new, "src", "index.js"), WORKER)
        files = [os.path.join(d, f) for d, _, fs in os.walk(new) for f in fs]
        sizes = [os.path.getsize(f) for f in files]
        if len(files) > MAX_FILES or sum(sizes) > MAX_BYTES or 0 in sizes:
            raise Refused("The page is too large, or holds an empty file.")
        if os.path.lexists(target):
            old = tempfile.mkdtemp(prefix=".share-old-", dir=year_folder)
            os.rename(target, os.path.join(old, "share"))
        try:
            os.rename(new, target)
        except OSError:
            if old:
                os.rename(os.path.join(old, "share"), target)
            raise
    finally:
        for folder in (new, old):
            if folder:
                shutil.rmtree(folder, ignore_errors=True)
    return target

def share(year, ask):
    with LOCK:
        return prepare(year, ask)

def prepare(year, ask):
    """Returns what others will see and what was left out, or raises Refused with nothing written."""
    year = int(year); folder = os.path.join(DATA, str(year))
    if not isinstance(ask, dict) or type(ask.get("stumbles")) is not bool:
        raise Refused('Answer first: show your stumbles to others? ("stumbles": true or false)')
    leave_out = ask.get("leave_out", [])
    if not isinstance(leave_out, list) or len(leave_out) > 60 or not all(isinstance(i, str) and ID.fullmatch(i) for i in leave_out):
        raise Refused("leave_out is a list of ids from the story.")
    title, picked = ask.get("title", ""), ask.get("facts")
    if not isinstance(title, str):
        raise Refused("title is text.")
    if not (isinstance(picked, list) and len(picked) == 3 and all(isinstance(k, str) and k in FACTS for k in picked) and len(set(picked)) == 3):
        raise Refused("Pick three different numbers for the cover: " + ", ".join(FACTS))

    facts = shared_facts(load(os.path.join(folder, "journey.json"), True))
    files = story_files(folder, facts["year"])
    stories, dropped, similar, again = chosen(files, ask["stumbles"], set(leave_out), title)
    if any(private.get("private_warning") for _, private, _, _ in files):
        dropped.append(dict(item="private warning", why="it is never shared"))
    hits, short = [], []
    for i, ((_, _, _, raw), story) in enumerate(zip(files, stories)):
        found, names_ = check(dict(story, title=title) if not i else story, raw)
        hits += [{k: v for k, v in h.items() if k != "word"} for h in found]; short += [n for n in names_ if n not in short]
    if hits:
        raise Refused("Nothing was written. Change these words and try again.", hits)

    def value(k):
        if k in ("features", "commits"):
            return sum(m[k] for m in facts["months"])
        return facts["road"][k]["days"] if k.startswith("longest") else facts["road"][k] if k == "days_on" else facts[k]
    must = [x for x in again if x.get("moment") or x.get("unread")]         # never cut off the list
    rest = [x for x in again if x not in must][:max(0, MOST_ASKED - len(must))]
    asked = [x for x in again if x in must or x in rest]
    facts["stumbles_shown"] = ask["stumbles"]
    facts["cover"] = dict(title=title, facts=[dict(key=k, value=value(k)) for k in picked])
    facts["langs"] = [s["lang"] for s in stories]
    target = write(folder, facts, [(f[0], s) for f, s in zip(files, stories)])
    see = dict(data=facts, story=stories[0], **({"other": stories[1]} if len(stories) > 1 else {}))
    return dict(ok=True, folder=target, see=see, left_out=dropped, similar=similar, ask=asked, more=len(again) - len(asked), hits=[], look=short)

# ---- the check for the person's AI ----

MONTH_WORDS = re.compile(r"(?i)\b(tháng|ngày|quý|thứ|month|day)\s+\d+|\bQ[1-4]\b|\b(January|February|March|April|May|June|July|August|September|"
                         r"October|November|December)\s+\d+")

def numbers_in(x, found):
    if type(x) in (int, float):
        found.update({float(x), float(round(x))})
    elif isinstance(x, str):
        found.update(float(n) for n in re.findall(r"\d+", x) if len(n) == 4)
    elif isinstance(x, (list, dict)):
        for v in (x.values() if isinstance(x, dict) else x):
            numbers_in(v, found)

CLOCK = re.compile(r"\b\d{1,2}:\d\d\b")                              # a time of day is not a count

def journey_numbers(journey):
    """The numbers of journey.json alone, as written and as the sums and rests a story may use."""
    found = set()
    numbers_in(journey, found)
    months, road = journey.get("months", []), journey.get("road", {})
    for k in {k for m in months for k, v in m.items() if type(v) in (int, float)}:
        numbers_in(sum(m.get(k) or 0 for m in months), found)
    numbers_in([road.get("days_total", 0) - road.get("days_on", 0), len(months)], found)
    return found | {100 - n for n in found if 0 <= n <= 100}

def year_numbers(folder):
    """Every number the files of the year give: as written, rounded, summed over the months, counted from the marks
    (also per 100, by month and period), and the rest to 100 of each."""
    found = set()
    for name in ("journey.json", "scores.json", "code.json"):
        path = os.path.join(folder, name)
        if name != "journey.json" and not os.path.exists(path):
            continue
        data = load(path, True); numbers_in(data, found)
        months = data.get("months", [])
        rows = list(months.values()) if isinstance(months, dict) else months
        for k in {k for m in rows for k, v in m.items() if type(v) in (int, float)}:
            numbers_in(sum(m.get(k) or 0 for m in rows), found)
        road = data.get("road", {})
        numbers_in([road.get("days_total", 0) - road.get("days_on", 0), len(rows)], found)
    for path in glob.glob(os.path.join(glob.escape(folder), "marks*.csv")):
        if not inside(path):
            continue
        groups = collections.defaultdict(list)
        for row in read_csv(path):
            for key in ("", row.get("period"), (row.get("date") or "")[:7]):
                if key is not None:
                    groups[key].append(row)
        for rows in groups.values():
            values = collections.Counter((k, v) for r in rows for k, v in r.items() if k not in ("id", "date", "message"))
            numbers_in([len(rows)] + [[n, 100 * n / len(rows)] for n in values.values()], found)
    return found | {100 - n for n in found if 0 <= n <= 100}

def unknown_numbers(story, known):
    """(part, number) for facts in the story that no file of the year gives. A goal is a wish, and the advice of a
    lesson holds invented requests: neither is a fact."""
    for name, x in parts(story, ""):
        if name == "conclusion next" or not x:
            continue
        figures = set()
        if name.startswith(("turns ", "findings ")) and isinstance(x, dict):
            x = {k: v for k, v in x.items() if k != "advice"}
        if name.startswith(("glimmers ", "stumbles ")):
            x = {k: v for k, v in x.items() if k not in ("again", "sign", "lesson")}
        if name.startswith("lessons "):
            figures = {f"{v:g}" for k, v in x.get("measure", {}).items() if k in ("today", "of")}
            x = {k: v for k, v in x.items() if k in ("title", "happened", "why", "text", "chart", "measure")}
        words = [MONTH_WORDS.sub(" ", CLOCK.sub(" ", DATE.sub(" ", s))) for s in texts(x)]
        found = {n for s in words for n in re.findall(r"\d+(?:[.,]\d+)*", s)} | figures
        if isinstance(x, dict):
            found |= {f"{v:g}" for k, v in x.get("chart", {}).items() if k in ("value", "from", "to")}
        for n in sorted(found):
            thousands = re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", n)
            value = float(re.sub(r"[.,]", "", n) if thousands else n.replace(",", ".")) if thousands or n.count(".") + n.count(",") < 2 else None
            if value is not None and value >= 3 and value != 100 and value not in known:
                yield name, n

COUNTS = dict(turns=(3, 7), glimmers=(2, 3), stumbles=(2, 4), lessons=(3, 3), questions=(3, 3))
NEEDS = dict(turns=("title", "text"), months=("text",), glimmers=("date", "title", "scene", "did", "result", "why", "again"),
             stumbles=("date", "title", "scene", "cost", "sign"),
             lessons=("title", "happened", "why", "steps", "weak", "better", "say", "measure", "check"), strengths=("title", "text", "chart"),
             weaknesses=("title", "text", "chart"), advice=("title", "text"))

def lesson_gaps(label, x, longer):
    if "steps" in x and len(x["steps"]) != 3:
        yield f"{label} has {len(x['steps'])} steps: exactly 3 wanted"
    if not all(s.strip() for s in x.get("steps", [])):
        yield f"{label} has an empty step"
    if "..." in x.get("say", "") or "\u2026" in x.get("say", ""):
        yield f'{label} say has "...": write a whole sentence that works as it is'
    if "measure" in x:
        lack = [k for keys in LESSON_MEASURE for k in keys if x["measure"].get(k) in (None, "")]
        if lack:
            yield f"{label} measure is missing: {', '.join(lack)}"
    for field, most in LESSON_WORDS.items():
        v = x.get("measure", {}).get(field) if field == "what" else x.get(field)
        for i, text in enumerate(v if field == "steps" and v else [v or ""], 1):
            if longer(text, most):
                where = f"step {i}" if field == "steps" else "measure.what" if field == "what" else field
                yield f"{label} {where} is too long: at most {most} words"

def gaps(story, journey):
    """What is missing or longer than references/story.md allows. A short history may hold fewer items."""
    vi = story["lang"] == "vi"
    short = len(journey.get("months", [])) < 3
    def longer(text, most):
        return len(text.split()) > (most * SYLLABLES if vi else most)
    if not story["headline"]:
        yield "headline is missing"
    elif longer(story["headline"], 14):
        yield "headline is too long: at most 14 words"
    for k in ("good", "gap", "next"):
        x = story["conclusion"].get(k)
        lack = [f for f in ("title", "text", "chart") if not (isinstance(x, dict) and x.get(f))]
        if lack:
            yield f"conclusion {k} is missing: {', '.join(lack)}"
        for field, most in (("title", 8), ("text", 20)):
            if isinstance(x, dict) and longer(x.get(field, ""), most):
                yield f"conclusion {k} {field} is too long: at most {most} words"
    for k, x in story["findings"].items():
        row = x if isinstance(x, dict) else {"text": x}
        for field, most in FINDING_WORDS.items():
            if longer(row.get(field, ""), most):
                yield f"findings {k} {field} is too long: at most {most} words"
    for k, x in story["reads"].items():
        if longer(x, READ_WORDS):
            yield f"reads {k} is too long: at most {READ_WORDS} words"
    character = story.get("character", {})
    every = dict({n: story[n] for n in list(PARTS) + ["questions"]}, **{n: character.get(n, []) for n in CHARACTER})
    for name, items in every.items():
        low, high = COUNTS.get(name, (3, 3) if name in CHARACTER else (0, 12))
        if len(items) > high or len(items) < (min(low, 1) if short else low):
            yield f"{name}: {len(items)} given, {low} to {high} wanted" if low != high else f"{name}: {len(items)} given, {high} wanted"
        for i, x in enumerate(items, 1):
            if name not in NEEDS:
                row = x if isinstance(x, dict) else {"ask": x}
                if not row.get("ask", "").strip():
                    yield f"{name} {i} is empty"
                for field, most in QUESTION_WORDS.items():
                    if longer(row.get(field, ""), most):
                        yield f"{name} {i} {field} is too long: at most {most} words"
                continue
            label = f"{name} {x.get('id') or x.get('month')}"
            lack = [f for f in NEEDS[name] if not x.get(f)]
            if lack:
                yield f"{label} is missing: {', '.join(lack)}"
            if name == "lessons":
                yield from lesson_gaps(label, x, longer)
            if name == "turns":
                for field, most in TURN_WORDS.items():
                    if longer(x.get(field, ""), most):
                        yield f"{label} {field} is too long: at most {most} words"
            for field, most in (("title", 6), ("text", 30)) if name in CHARACTER else MOMENT_WORDS.get(name, {}).items():
                if longer(x.get(field, ""), most):
                    yield f"{label} {field} is too long: at most {most} words"
    written = {m["month"] for m in story["months"]}
    for m in journey.get("months", []):
        if m["month"] not in written:
            yield f"months {m['month']} is missing"
    for x in character.get("weaknesses", []):
        if not any(a["for"] == x["id"] for a in character.get("advice", [])):
            yield f"weaknesses {x['id']} has no advice"

def review(year):
    """(what must change in the story, what to look at) before the page opens. Writes nothing."""
    folder = os.path.join(DATA, str(int(year)))
    journey = load(os.path.join(folder, "journey.json"), True)
    try:
        files = story_files(folder, int(year))
    except Refused as e:
        return [str(e)], []
    faults_, notes, known = [], [], year_numbers(folder)
    for name, _, story, raw in files:
        faults_ += [f"{name}: {x}" for x in gaps(story, journey)]
        faults_ += [f"{name} line {h['line']}: {h['item']} holds {h['what']}" + (f', in "{h["word"]}": change it' if "word" in h else "")
                    for h in check(story, raw)[0]]
        if os.path.getmtime(os.path.join(folder, name)) < os.path.getmtime(os.path.join(folder, "journey.json")):
            notes.append(f"{name} is older than journey.json: the facts were made again after the story was written")
            now = journey_numbers(journey)
            notes += [f"{name}: {part}: journey.json does not hold {n} now" for part, n in unknown_numbers(story, now)]
        notes += [f"{name}: {part}: say where {n} comes from, or take it out" for part, n in unknown_numbers(story, known)]
    if files[0][2]["stumbles"]:
        notes += about_note(files[0][2])
    return faults_, notes

def about_note(story):
    """Which parts do not yet say what stumble they tell, beside the stumbles, so that an AI can say it."""
    unread = [name for name, x in parts(story, "")
              if x and name != "title" and not name.startswith("stumbles ") and name not in [f"reads {k}" for k in READS_HOME]
              and not looked_at(story, name, x)]
    if not unread:
        return []
    names = [n.replace("character ", "") for n in unread]
    return ["about: " + str(len(names)) + " parts do not say which stumble they tell. Read each part below against each stumble. "
            "A part tells a stumble when it speaks of the same event, also in other words, or gives its date, number or place. "
            'Then add "about" to each, in every story file, with the ids it tells of, or [] when it tells none. '
            'A part that is a plain sentence (headline, reads) goes in the top "about", by its name below.',
            "  stumbles:"] + [f"    {x['id']} ({x.get('date', '')}): {x.get('title', '')}. {x.get('scene', '')}" for x in story["stumbles"]] + [
            "  parts: " + ", ".join(names)]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True)
    g = ap.add_mutually_exclusive_group(required=True); g.add_argument("--ask"); g.add_argument("--check", action="store_true")
    o = ap.parse_args()
    if o.check:
        try:
            found, notes = review(o.year)
        except Refused as e:
            found, notes = [str(e)], []
        print("\n".join(found) if found else "The story is ready.")
        if notes:
            print("\nNotes, which do not stop the page:\n" + "\n".join(notes))
        sys.exit(1 if found else 0)
    try:
        out = share(o.year, load(o.ask))
    except Refused as e:
        sys.exit("\n".join([str(e)] + [f"  {h['item']} ({h['lang'] if 'lang' in h else 'cover'}, line {h['line']}): {h['what']}" for h in e.hits]))
    print("Saved", out["folder"])
    for x in out["left_out"]:
        print("  left out:", x["item"], "-", x["why"])
    for x in out["similar"]:
        print("  compare:", x["item"], "with", x["like"])
    for x in out["ask"]:
        question_ = ("read this real moment again:" if x.get("moment") else
                     "not yet read against your stumbles:" if x.get("unread") else "does this still tell a stumble?")
        print("  " + question_, x["item"], f"({', '.join(x['why'])}) -" if x["why"] else "-", x["text"])
        if "other" in x:
            print("    ", x["other"]["lang"] + ":", f"({', '.join(x['other']['why'])})" if x["other"]["why"] else "-", x["other"]["text"])
    if out["more"]:
        print("  and", out["more"], "more")
    if out["look"]:
        print("  names to look for yourself:", ", ".join(out["look"]))

if __name__ == "__main__":
    main()
