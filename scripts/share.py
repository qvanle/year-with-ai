"""Build YYYY/share/, the folder others will see. Everything is written from a list of allowed parts, field by
field; nothing is copied from the private files and then cleaned. Usage: python3 share.py --year 2027 --ask ask.json
ask.json: {"stumbles": true|false, "leave_out": [ids], "title": "...", "facts": [3 of FACTS]}"""
import argparse, datetime as dt, glob, json, math, os, re, shutil, subprocess, sys, tempfile, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import CONFIG, DATA, SECRETS, read_rows

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "report")
# What a file of the page loads: scripts, then style sheets. index.html may hold both, and `src` and <link href>.
JS_LOADS = [r"""(?:^|;)\s*(?:import|export)\b[^'"();]*?\bfrom\s*['"]([^'"]+)['"]""", r"""(?:^|;)\s*import\s*['"]([^'"]+)['"]""",
            r"""\bimport\s*\(\s*['"]([^'"]+)['"]"""]
CSS_LOADS = [r"""\burl\(\s*['"]?([^'")]+)""", r"""@import\s+['"]([^'"]+)['"]"""]
LOADS = {".js": JS_LOADS, ".css": CSS_LOADS,
         ".html": JS_LOADS + CSS_LOADS + [r"""\bsrc\s*=\s*["']([^"']+)["']""", r"""<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']"""]}
WORKER = "// A static page: the files in public/ are all of it.\n"
MAX_FILES, MAX_BYTES = 500, 5 * 1024 * 1024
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
    days_on = whole(road.get("days_on"), "road")
    one_day = days_on < 2                                  # then every total is the count of a single day
    months = []
    for m in rows(j.get("months"), "months", 12):
        m = obj(m, "months"); active = whole(m.get("active_days"), "months")
        row = {"month": pattern(m.get("month"), r"\d{4}-\d\d", "months")}
        for k in ("messages", "code", "removed", "tests", "features", "commits"):
            v = whole(m.get(k), "months"); row[k] = 0 if active < 2 else v
        months.append(dict(row, active_days=active))
    craft = None
    if j.get("craft") is not None:
        craft = [dict({"period": choice(obj(c, "craft").get("period"), ("Q1", "Q2", "Q3", "Q4"), "craft")},
                      **{k: number(c.get(k), "craft", none=True) for k in ("per_active_day", "with_tests_pct", "fix_pct", "undo_pct")})
                 for c in rows(j["craft"], "craft", 4)]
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
    out = dict(shared=True, year=whole(j.get("year"), "year", low=2000, high=2200),
        level=choice(j.get("level"), ("quick", "full"), "level"), has_code=flag(j.get("has_code"), "has_code"),
        covered=dict(first=date(covered.get("first"), "covered"), last=date(covered.get("last"), "covered"),
                     months=whole(covered.get("months"), "covered", high=12), tools=[]),
        days=[[d, n] for (d, _), n in zip(days, levels([v for _, v in days]))],
        road=dict(days_on=days_on, days_total=whole(road.get("days_total"), "road"),
                  longest_walk=stretch(road.get("longest_walk"), "road"), longest_rest=stretch(road.get("longest_rest"), "road"),
                  busiest=dict(date=date(obj(road.get("busiest"), "road").get("date"), "road"))),
        hours=[0 if one_day else whole(h, "hours") for h in rows(j.get("hours"), "hours", 24)],
        night_pct=number(j.get("night_pct"), "night_pct", high=100), messages=0 if one_day else whole(j.get("messages"), "messages"),
        chats=0 if one_day else whole(j.get("chats"), "chats"), talk_hours=0 if one_day else number(j.get("talk_hours"), "talk_hours"),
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
PARTS = dict(turns=(("title", "text"), 10), months=(("text",), 12), glimmers=(("title", "text"), 8),
             stumbles=(("title", "text", "lesson"), 8), lessons=(("text",), 8), goals=(("title", "from", "to"), 6))
CHARTED = ("glimmers", "stumbles", "lessons", "goals")
LIMITS = dict(headline=200, title=80, text=300, lesson=200, unit=40, questions=200, carry=200, findings=300,
              conclusion=300, **{"from": 60, "to": 60})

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
        story_need(type(v.get(k)) in (int, float) and math.isfinite(v[k]) and abs(v[k]) <= 10**9, item)
        out[k] = v[k]
    story_need(v["kind"] != "share" or v["of"] == 100, item)
    out["unit"] = word(v.get("unit", ""), item)
    return out

def about(v, item):
    story_need(isinstance(v, list) and len(v) <= 8 and all(isinstance(i, str) and ID.fullmatch(i) for i in v), item + " (about)")
    return list(v)

def allowed_story(s):
    """The story with only the allowed fields, each of the right type."""
    story_need(isinstance(s, dict), "the top")
    out = {"headline": word(s.get("headline", ""), "headline"), "conclusion": {}, "findings": {}, "private_warning": None}
    for part in ("conclusion", "findings"):
        v = s.get(part) or {}; story_need(isinstance(v, dict), part)
        for k in (("good", "gap", "next") if part == "conclusion" else ("glimmers", "stumbles", "wisdom")):
            x = v.get(k)
            if x is None:
                continue
            if part == "conclusion" and isinstance(x, dict):
                c = {f: word(x[f], f"{part}.{k}") for f in ("title", "text") if f in x}
                if x.get("chart") is not None:
                    c["chart"] = chart(x["chart"], f"{part}.{k}")
                if k != "good" and "about" in x:
                    c["about"] = about(x["about"], f"{part}.{k}")
                out[part][k] = c
            elif k == "wisdom" and isinstance(x, dict):
                out[part][k] = {"text": word(x.get("text"), f"{part}.{k}"), "about": about(x.get("about", []), f"{part}.{k}")}
            else:
                out[part][k] = word(x, f"{part}.{k}")
    seen = set()
    for name, (fields, most) in PARTS.items():
        v = s.get(name) or []; story_need(isinstance(v, list) and len(v) <= most, name)
        out[name] = []
        for x in v:
            story_need(isinstance(x, dict), name)
            row = {}
            if name == "months":
                story_need(isinstance(x.get("month"), str) and re.fullmatch(r"\d{4}-\d\d", x["month"]), name)
                row["month"] = x["month"]
            else:
                story_need(isinstance(x.get("id"), str) and ID.fullmatch(x["id"]) and x["id"] not in seen, name + " (id)")
                row["id"] = x["id"]; seen.add(x["id"])
            if name == "turns":
                for k in ("date", "week"):
                    story_need(isinstance(x.get(k), str) and re.fullmatch(r"\d{4}-\d\d-\d\d", x[k]), name)
                    row[k] = x[k]
            for f in fields:
                if f in x:
                    row[f] = word(x[f], name)
            if name in CHARTED and x.get("chart") is not None:
                row["chart"] = chart(x["chart"], name)
            if name in ("turns", "lessons", "goals") and "about" in x:
                row["about"] = about(x["about"], name)
            out[name].append(row)
    for name, most in (("questions", 3), ("carry", 2)):
        v = s.get(name) or []; story_need(isinstance(v, list) and len(v) <= most, name)
        out[name] = [word(x, name) for x in v]
    falls = {x["id"] for x in out["stumbles"]}
    story_need(all(i in falls for x in linked(out) for i in x["about"]), "about: it names no stumble of this story")
    return out

def linked(story):
    """Every part that says which stumbles it came from."""
    found = [x for part in ("conclusion", "findings") for x in story[part].values()] + [x for n in ("turns", "lessons", "goals") for x in story[n]]
    return [x for x in found if isinstance(x, dict) and "about" in x]

# ---- what stays at home ----

def fold(text):
    """Lower case without accents or look-alike forms."""
    return "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c)).casefold()

COMMON = set("a an and are as ask asked at be but by chat chats did do does each for from had has have how i if in into is it its "
             "message messages more my no not of on one or out request requests same so than that the their then this to "
             "traveller up was were what when which who why with you your".split())

def tokens(text):
    return re.findall(r"[^\W_]+", fold(text))

def runs(text):
    t = tokens(text)
    return {r for r in zip(t, t[1:], t[2:]) if sum(w not in COMMON and not w.isdigit() for w in r) >= 2}

def texts(x):
    """Every string of a part of the story, except ids, dates and the kind of a chart."""
    if isinstance(x, str):
        return [x]
    return [s for k, v in x.items() if k not in ("id", "month", "date", "week", "kind", "about") for s in texts(v)] if isinstance(x, dict) else []

def holds(a, b, either=True):
    """One says the other word for word. With either=False, only: all of `b` is inside `a`."""
    a, b = " ".join(tokens(a)), " ".join(tokens(b))
    short, long = sorted((a, b), key=len) if either else (b, a)
    return len(short.split()) >= 2 and f" {short} " in f" {long} "

def choose(story, show, leave_out):
    """Takes out what the person does not want to show, what came from it, and what repeats it.
    Returns what was dropped and why, and the lessons and goals for the person to compare."""
    known = {x["id"] for name in PARTS for x in story[name] if "id" in x}
    if any(i not in known for i in leave_out):
        raise Refused("leave_out names an id that is not in the story.")
    named = any(x["about"] for x in linked(story))          # the story says itself what came from a stumble
    unshown = {x["id"] for x in story["stumbles"] if not show or x["id"] in leave_out}
    dropped, hidden, falls, similar = [], [], {}, []
    for name in PARTS:
        keep = []
        for x in story[name]:
            off = name == "stumbles" and not show
            if off or x.get("id") in leave_out:
                dropped.append(dict(item=f"{name} {x['id']}", why="stumbles are off" if off else "you left it out"))
                hidden += texts(x)
                if name == "stumbles":
                    falls[x["id"]] = set().union(*map(runs, texts(x)))
            else:
                keep.append(x)
        story[name] = keep
    fallen = set().union(*falls.values())

    def gone(item, why="it repeats something you are not showing"):
        dropped.append(dict(item=item, why=why))

    def came_from(item, x):
        ids = [i for i in x.get("about", []) if i in unshown] if isinstance(x, dict) else []
        if ids:
            gone(item, f"it is about stumble {', '.join(ids)}, which you are not showing"); hidden.extend(texts(x))
        return bool(ids)

    for part in ("conclusion", "findings"):
        for k in list(story[part]):
            if came_from(f"{part} {k}", story[part][k]):
                del story[part][k]
    for name in ("turns", "lessons", "goals"):
        story[name] = [x for x in story[name] if not came_from(f"{name} {x['id']}", x)]

    def repeats(x, loose, either=True):
        return any(holds(s, h, either) for s in texts(x) for h in hidden) or (loose and any(runs(s) & fallen for s in texts(x)))

    if repeats(story["headline"], False):
        story["headline"] = ""; gone("headline")
    for part in ("conclusion", "findings"):
        for k in list(story[part]):
            always = not show and k in ("gap", "stumbles")
            if always or repeats(story[part][k], True):
                del story[part][k]; gone(f"{part} {k}", "stumbles are off" if always else "it came from something you are not showing")
    for name in PARTS:
        keep = []
        for x in story[name]:
            loose = name in ("lessons", "goals")
            item = f"{name} {x.get('id') or x.get('month')}"
            if repeats(x, loose and not named, not (loose and named)):
                gone(item, "it came from something you are not showing")
                continue
            keep.append(x)
            like = [i for i, r in falls.items() if loose and named and any(runs(s) & r for s in texts(x))]
            if like:
                similar.append(dict(item=item, like=", ".join(f"stumbles {i}" for i in like)))
        story[name] = keep
    for name in ("questions", "carry"):
        keep = []
        for i, x in enumerate(story[name], 1):
            if repeats(x, False):
                gone(f"{name} {i}")
            else:
                keep.append(x)
        story[name] = keep
    for x in linked(story):                                 # the links stay at home
        del x["about"]
    if "wisdom" in story["findings"] and isinstance(story["findings"]["wisdom"], dict):
        story["findings"]["wisdom"] = story["findings"]["wisdom"]["text"]
    return dropped, similar

# ---- the check ----

PATTERNS = [
    ("an e-mail address", r"[\w.+-]+@[\w-]+(\.[\w-]+)+"),
    ("a web address", r"(?i)\b[a-z][a-z0-9+.-]*://|\bwww\.|\blocalhost\b|\]\(|\b(mailto|javascript|data):\S|"
                      r"\b[a-z0-9-]+\.(com|net|org|io|dev|app|ai|vn|co|uk|de|fr|jp|info|biz|xyz|me|example|local|internal|test|invalid)\b"),
    ("a path or file name", r"(?<![\w<])(~|\.{1,2})?/[\w.~-]+|[\w.-]+/[\w.-]+/[\w.-]+|[\w-]+/[\w-]+\.\w{1,5}\b|\b[A-Za-z]:\\|\\[\w.-]+\\|"
                            r"(?<![\w.])\.[a-z][\w-]{2,}|\b[\w-]+\.(env|py|js|mjs|ts|tsx|jsx|json|yaml|yml|md|go|rs|rb|php|java|txt|csv|sql|sh|toml|ini|"
                            r"pem|key|log|pdf|docx?|xlsx?|html?|css|db)\b"),
    ("an IP address", r"(?<![\d.])(\d{1,3}\.){3}\d{1,3}(?![\d])|(?i:\b([0-9a-f]{1,4}:){3,}[0-9a-f]{0,4}|\b[0-9a-f]{1,4}::[0-9a-f]{0,4})"),
    ("HTML", r"<[A-Za-z!/?]|&#?\w+;"),
]
PATTERNS = [(what, re.compile(rx)) for what, rx in PATTERNS]
PHONE = re.compile(r"\+?\(?\d(?:[\s().-]{0,2}\d){7,}")
DATE = re.compile(r"\b\d{4}-\d\d-\d\d\b")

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
    # "home" is the name given to a chat with no project folder; RotexAI may be named.
    return sorted(n for n in found if isinstance(n, str) and fold(n) not in ("", "home", "rotexai"))

def git_setting(key):
    try:
        return subprocess.run(["git", "config", "--global", key], capture_output=True, text=True, timeout=10).stdout.strip()
    except (OSError, ValueError, subprocess.SubprocessError):
        return ""

def own_names():
    """The person's own name, from the home folder and git. Read for the check only, never written anywhere."""
    found = set()
    for n in (os.path.basename(os.path.expanduser("~")), git_setting("user.name"), git_setting("user.email").partition("@")[0]):
        found.update([n] + [p for p in tokens(n) if len(p) >= 4 and not p.isdigit()])
    return [n for n in found if len("".join(tokens(n))) >= 2 and fold(n) != "rotexai"]

def spelled(name):
    """The name as whole words, with any separators between its letters."""
    return re.compile(r"(?<![^\W_])" + r"[\W_]{0,3}".join(map(re.escape, "".join(tokens(name)))) + r"(?![^\W_])")

def name_patterns():
    """(patterns for project names of 4 letters or more, the shorter names)."""
    long, short = [], []
    for n in names():
        letters = "".join(tokens(n))
        if len(letters) >= 4:
            long.append(spelled(n))
        elif letters:
            short.append(n)
    return long, short

def faults(text, limit, projects, own):
    out = []
    if len(text) > limit:
        return ["words that are too long"]
    if any(unicodedata.category(c)[0] == "C" or unicodedata.category(c) in ("Zl", "Zp") for c in text):
        out.append("a control or hidden character")
    wide = unicodedata.normalize("NFKC", text)
    if any(rx.search(wide) for rx, _ in SECRETS):
        out.append("a login key")
    out += [what for what, rx in PATTERNS if rx.search(wide)]
    if PHONE.search(DATE.sub(" ", wide)):
        out.append("a phone or other long number")
    if any(rx.search(fold(text)) for rx in projects):
        out.append("a project name")
    if any(rx.search(fold(text)) for rx in own):
        out.append("your own name")
    return out

def every_word(x, item=()):
    """(item, field, string) for all that would be written."""
    if isinstance(x, str):
        yield item, x
    elif isinstance(x, list):
        for i, v in enumerate(x, 1):
            yield from every_word(v, item + ((v.get("id") or v.get("month")) if isinstance(v, dict) else str(i),))
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in ("kind", "month", "date", "week"):
                yield from every_word(v, item + (k,))

def check(words, raw):
    """`raw` is the text of story.json, to say which line to change."""
    projects, short = name_patterns()
    own = [spelled(n) for n in own_names()]
    lines, hits = raw.splitlines(), []
    for path, text in every_word(words):
        limit = 20 if path[-1] == "id" else LIMITS.get(path[-1]) or LIMITS.get(path[0]) or 300
        found = faults(text, limit, projects, own)
        if not found:
            continue
        forms = [json.dumps(text, ensure_ascii=a) for a in (False, True)]
        line = None if path[0] == "title" else next((i for i, l in enumerate(lines, 1) if any(f in l for f in forms)), None)
        # An id can itself be the problem, so it is not repeated back.
        item = " ".join("?" if faults(p, 300, projects, own) else p for p in path)
        hits += [dict(item=item, line=line, what=what) for what in found]
    if hits:
        raise Refused("Nothing was written. Change these words and try again.", hits)
    return short

# ---- the folder ----

def load(path):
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

def write(year_folder, facts, story):
    target = os.path.join(year_folder, "share")
    new = tempfile.mkdtemp(prefix=".share-new-", dir=year_folder); old = None
    try:
        for src, name in page_files():
            dst = os.path.join(new, "public", name)
            os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst)
        for name, value in (("data.json", facts), ("story.json", story)):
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

    facts = shared_facts(load(os.path.join(folder, "journey.json")))
    path = os.path.join(folder, "story.json")
    private = load(path)
    story = allowed_story(private)
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    dropped, similar = choose(story, ask["stumbles"], set(leave_out))
    if private.get("private_warning"):
        dropped.append(dict(item="private warning", why="it is never shared"))
    short = check(dict(story, title=title), raw)

    def value(k):
        if k in ("features", "commits"):
            return sum(m[k] for m in facts["months"])
        return facts["road"][k]["days"] if k.startswith("longest") else facts["road"][k] if k == "days_on" else facts[k]
    facts["stumbles_shown"] = ask["stumbles"]
    facts["cover"] = dict(title=title, facts=[dict(key=k, value=value(k)) for k in picked])
    target = write(folder, facts, story)
    return dict(ok=True, folder=target, see=dict(data=facts, story=story), left_out=dropped, similar=similar, hits=[], look=short)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); ap.add_argument("--ask", required=True)
    o = ap.parse_args()
    try:
        out = share(o.year, load(o.ask))
    except Refused as e:
        sys.exit("\n".join([str(e)] + [f"  {h['item']} (story.json line {h['line']}): {h['what']}" for h in e.hits]))
    print("Saved", out["folder"])
    for x in out["left_out"]:
        print("  left out:", x["item"], "-", x["why"])
    for x in out["similar"]:
        print("  compare:", x["item"], "with", x["like"])
    if out["look"]:
        print("  short names to look for yourself:", ", ".join(out["look"]))

if __name__ == "__main__":
    main()
