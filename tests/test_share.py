"""Sharing (T-9 to T-12), on invented data. Usage: python3 test_share.py"""
import base64, collections, copy, glob, http.client, json, os, re, shutil, subprocess, sys, tempfile, threading

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ["YEAR_WITH_AI_DATA"] = tempfile.mkdtemp()
# An invented person, so that no real name is read.
REAL_HOME = os.environ.get("HOME", "")                    # only for the browser, which lives there
os.environ["HOME"] = os.path.join(DATA + "-home", "quillby")
os.environ["GIT_CONFIG_GLOBAL"] = os.path.join(os.environ["HOME"], ".gitconfig")
os.makedirs(os.environ["HOME"])
with open(os.environ["GIT_CONFIG_GLOBAL"], "w") as f:
    f.write("[user]\n\tname = Ada Vexworth\n\temail = avex99@zebra.example\n")
sys.path[:0] = [HERE, os.path.join(os.path.dirname(HERE), "scripts")]
sys.dont_write_bytecode = True
from common import write_rows
from make_sample import KEY, MARKERS, make
import journey, serve, share
share.full_name = lambda: "Orla Penhallow"     # never the real account's name

Y = f"{DATA}/2026"
ASK = dict(stumbles=True, leave_out=[], title="My road", facts=["days_on", "longest_walk", "chats"])

def save(name, value):
    with open(f"{Y}/{name}", "w", encoding="utf-8") as f:
        json.dump(value, f, indent=1)

def files():
    return sorted(os.path.relpath(os.path.join(d, f), f"{Y}/share") for d, _, fs in os.walk(f"{Y}/share") for f in fs)

def shared(name=None):
    paths = [f"{Y}/share/public/{name}"] if name else [f"{Y}/share/public/{n}" for n in ("data.json", "story.json")]
    return "".join(open(p, encoding="utf-8").read() for p in paths)

def refused(story, ask=ASK):
    save("story.json", story)
    try:
        share.share(2026, ask)
    except share.Refused as e:
        assert not os.path.exists(f"{Y}/share"), "something was written"
        assert not glob.glob(f"{Y}/.share-*")
        return e
    raise AssertionError("accepted: " + json.dumps(story)[:200] + json.dumps(ask))

def made(story, ask=ASK):
    save("story.json", story)
    out = share.share(2026, ask); assert not glob.glob(f"{Y}/.share-*")
    return out

# A small story whose parts lean on each other, for stumbles that stay at home.
FALLS = dict(headline="The traveller learned to ask for proof.",
    conclusion=dict(good="Proof was asked in 17 of 100 messages.", gap="71 of 100 requests did not say what done means.",
                    next="End each request with the result you expect."),
    findings=dict(glimmers="In 48 chats the traveller asked for a test before moving on.", stumbles="Short orders came first.",
                  habits="Proof is asked more often now."),
    turns=[dict(id="t1", date="2026-03-04", week="2026-03-02", title="The long rebuild", text="Old code was removed.")],
    months=[], glimmers=[dict(id="g1", title="Asked for proof", text="In 48 chats the traveller asked for a test before moving on.")],
    stumbles=[dict(id="s1", title="The same bridge", text="7 chats came back to one payment problem.", lesson="Find the cause first."),
              dict(id="s2", title="Short orders", text="71 of 100 requests did not say what done means.",
                   lesson="End each request with the result you expect.")],
    lessons=[], questions=[])

def lesson(i, title, **more):
    """A whole lesson, as step 4h shapes it."""
    return dict(dict(id=i, title=title, happened=f"Chat {i} stopped late, one of 17.", why=f"A second try came after {i}.",
        steps=["Open the chat with the result.", "Ask for a check before you close.", "Read the answer."],
        weak="Make the page better.", better="Make the page load fast, and time it.",
        say="Before you finish, show me how you know it works.",
        measure=dict(what="chats that end with a check", today=29, goal=40, of=100, unit="chats"), check="one month"), **more)

FALLS["lessons"] = [lesson("l1", "Say the result first", about=["s2"]), lesson("l2", "Keep the days of rest")]

def links():
    """`about` names the stumble a part came from."""
    plain = json.loads(json.dumps(FALLS))
    plain["goals"] = [dict(id="o1", title="Old goal", to="40", **{"from": "29"})]; plain["carry"] = ["Old sentence to carry."]
    out = made(plain, dict(ASK, stumbles=False)); s = json.loads(shared("story.json"))
    assert not {"goals", "carry"} & set(s) and not re.search("Old goal|Old sentence", shared("story.json") + json.dumps(out))     # old parts are dropped
    assert not {"gap", "next"} & set(s["conclusion"]) and s["findings"]["habits"]
    assert [sorted(x) for x in s["lessons"]] == [sorted(share.LESSON_KEPT)] * 2, s["lessons"]
    assert "second try" not in shared("story.json") and "one month" not in shared("story.json")
    assert {"lessons l1 details", "lessons l2 details"} <= {x["item"] for x in out["left_out"]}

    tied = json.loads(json.dumps(FALLS))
    tied["lessons"][0]["about"] = ["s1"]
    tied["turns"][0]["about"] = ["s1"]
    tied["lessons"][1]["about"] = ["s2"]
    tied["conclusion"]["next"] = dict(title="Name results", text="Name the result.", about=["s2"])
    tied["findings"]["habits"] = dict(text="Rest is kept.", about=["s2"])
    out = made(tied, dict(ASK, leave_out=["s2"])); text = shared("story.json"); s = json.loads(text)
    why = {x["item"]: x["why"] for x in out["left_out"]}
    for item in ("lessons l2", "conclusion next", "findings habits"):
        assert "about stumble s2" in why[item], (item, why)
    assert "turns t1" not in why and '"about"' not in text + json.dumps(out["see"])
    assert [x["id"] for x in s["lessons"]] == ["l1"] and s["lessons"][0]["happened"]    # one stumble out: the others are whole
    out = made(tied); s = json.loads(shared("story.json"))
    assert s["findings"]["habits"] == dict(text="Rest is kept.") and s["conclusion"]["next"] == dict(title="Name results", text="Name the result.")
    assert '"about"' not in shared("story.json") and [x["measure"]["today"] for x in s["lessons"]] == [29, 29]
    out = made(tied, dict(ASK, stumbles=False))
    assert {"turns t1", "conclusion next", "findings habits"} <= {x["item"] for x in out["left_out"]}
    assert len(json.loads(shared("story.json"))["lessons"]) == 2
    shutil.rmtree(f"{Y}/share")
    for bad in (["s9"], ["g1"], "s1", [1], ["../s1"]):
        refused(dict(FALLS, lessons=[lesson("l1", "Rest", about=bad)]))

def lessons():
    """Attacks on the new parts of a lesson."""
    one = lambda **more: dict(FALLS, lessons=[dict(lesson("l1", "Say the result first"), **more)])
    measure = lesson("x", "x")["measure"]
    fields = dict(title=lambda t: dict(title=t), happened=lambda t: dict(happened=t), why=lambda t: dict(why=t),
        steps=lambda t: dict(steps=["Ask first.", t, "Read it."]), weak=lambda t: dict(weak=t), better=lambda t: dict(better=t),
        say=lambda t: dict(say=t), check=lambda t: dict(check=t), what=lambda t: dict(measure=dict(measure, what=t)),
        unit=lambda t: dict(measure=dict(measure, unit=t)))
    for name, put in fields.items():
        for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("The garden app.", "a project name")):
            e = refused(one(**put(text)))
            assert what in [h["what"] for h in e.hits], (name, text, e.hits)
            assert not any(m.lower() in (str(e) + json.dumps(e.hits)).lower() for m in MARKERS), e.hits
    # unknown keys are never copied; a step that is not words is refused
    made(one(secret=KEY, measure=dict(measure, note=MARKERS[0], extra=dict(key=KEY))))
    s = json.loads(shared("story.json")); assert set(s["lessons"][0]["measure"]) == set(measure) and "secret" not in s["lessons"][0]
    assert not any(m in shared("story.json") for m in MARKERS)
    shutil.rmtree(f"{Y}/share")
    for bad in (dict(steps=[dict(text="Ask.", note=KEY)]), dict(steps="Ask."), dict(steps=["a"] * 7), dict(measure=[KEY]),
                dict(measure=dict(measure, today="29")), dict(measure=dict(measure, goal=912345678)), dict(happened=[KEY])):
        refused(one(**bad))
    # a lesson about a stumble, with stumbles off: how to fix it stays, what happened stays at home
    off = dict(ASK, stumbles=False)
    out = made(one(about=["s2"], happened="Twelve payment pages broke at night.", why="The shop lost a whole evening.",
                   measure=dict(measure, what="nights with a broken page"), check="after the next sale"), off)
    text = shared("story.json") + json.dumps(out["see"])
    assert not re.search("payment pages|whole evening|broken page|next sale|measure|about", text), text
    assert json.loads(shared("story.json"))["lessons"][0]["say"]
    shutil.rmtree(f"{Y}/share")
    # advice may be that of the stumble; a lesson that tells the fall itself goes, and so does the private warning
    stumble = FALLS["stumbles"][1]
    made(one(about=["s2"], say=stumble["lesson"]), off); assert len(json.loads(shared("story.json"))["lessons"]) == 1
    for bad in (dict(better=stumble["text"]), dict(steps=["Ask.", "Note: " + stumble["text"], "Read."])):
        made(one(about=["s2"], **bad), off); assert json.loads(shared("story.json"))["lessons"] == [], bad
    w = "Replace the zebra payment key today."
    for more in (dict(say=w), dict(steps=["Ask.", w, "Read."])):
        made(dict(one(**more), private_warning=w)); assert json.loads(shared("story.json"))["lessons"] == [], more
    shutil.rmtree(f"{Y}/share")

def turns_and_questions():
    """A turning point's reason and advice, and a question with why it is asked."""
    turn = dict(FALLS["turns"][0], reason="Guessing cost a week.", advice="Ask for a plan first.")
    asked = dict(ask="What did you not check?", why="9 chats closed before a check.", about=["s2"])
    story = dict(FALLS, turns=[turn], questions=[asked, dict(ask="What would you keep?", why="Rest days helped."), "What comes next?"])
    made(story); s = json.loads(shared("story.json"))
    assert s["turns"][0]["reason"] and s["turns"][0]["advice"] and s["questions"][0] == dict(ask=asked["ask"], why=asked["why"])
    assert s["questions"][2] == "What comes next?" and '"about"' not in shared("story.json")
    for off in (dict(ASK, stumbles=False), dict(ASK, leave_out=["s2"])):
        out = made(story, off); s = json.loads(shared("story.json"))
        assert s["questions"] == [dict(ask=asked["ask"]), story["questions"][1], "What comes next?"], s["questions"]
        assert "before a check" not in shared("story.json") + json.dumps(out["see"]) and '"about"' not in shared("story.json")
        assert "questions 1 why" in {x["item"] for x in out["left_out"]}
    made(dict(story, turns=[dict(turn, about=["s2"])]), dict(ASK, stumbles=False))
    assert json.loads(shared("story.json"))["turns"] == []
    shutil.rmtree(f"{Y}/share")
    # the same attacks on the new fields
    for put in (lambda t: dict(turns=[dict(turn, reason=t)]), lambda t: dict(turns=[dict(turn, advice=t)]),
                lambda t: dict(questions=[dict(ask=t)]), lambda t: dict(questions=[dict(ask="Why?", why=t)])):
        for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("The garden app.", "a project name"),
                           ("See zebra.com today.", "a web address")):
            e = refused(dict(FALLS, **put(text)))
            assert what in [h["what"] for h in e.hits], (put(text), e.hits)
    made(dict(FALLS, turns=[dict(turn, note=KEY)], questions=[dict(ask="Why?", secret=MARKERS[0], chart=dict(unit=KEY))]))
    assert not any(m in shared("story.json") for m in MARKERS) and json.loads(shared("story.json"))["questions"] == [dict(ask="Why?")]
    shutil.rmtree(f"{Y}/share")
    for bad in (dict(questions=[dict(ask=[KEY])]), dict(questions=[dict(ask="Why?", why=7)]), dict(questions=[[KEY]]),
                dict(questions=[dict(ask="Why?", about=["s9"])]), dict(turns=[dict(turn, reason=[KEY])])):
        refused(dict(FALLS, **bad))
    w = "Replace the zebra payment key today."
    made(dict(FALLS, private_warning=w, turns=[dict(turn, advice=w)], questions=[dict(ask="Why?", why=w)]))
    assert "payment key" not in shared("story.json")
    shutil.rmtree(f"{Y}/share")

def share_parts():
    """The two names beside the dots of a share, and the longer conclusions."""
    dots = dict(kind="share", value=71, of=100, unit="requests", parts=["did not say", "did say it"])
    plain = dict(FALLS, stumbles=[dict(FALLS["stumbles"][0]), dict(FALLS["stumbles"][1])])
    story = dict(plain, conclusion=dict(good=dict(title="Proof", text="Good.", chart=dots)),
                 glimmers=[dict(FALLS["glimmers"][0], chart=dots)], lessons=[lesson("l1", "Keep the days of rest", chart=dots)])
    for ask in (ASK, dict(ASK, stumbles=False)):
        made(story, ask); s = json.loads(shared("story.json"))
        assert s["conclusion"]["good"]["chart"]["parts"] == dots["parts"] and s["glimmers"][0]["chart"]["parts"] == dots["parts"], s
    shutil.rmtree(f"{Y}/share")
    for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("the garden app", "a project name"),
                       ("see zebra.com", "a web address"), ("one two three four five", "words that are too long")):
        e = refused(dict(story, conclusion=dict(good=dict(title="Proof", text="Good.", chart=dict(dots, parts=["ok", text])))))
        assert what in [h["what"] for h in e.hits], (text, e.hits)
    for bad in (["one"], ["a", "b", "c"], "ab", [KEY, 7], [dict(text=KEY), "b"]):
        refused(dict(FALLS, glimmers=[dict(FALLS["glimmers"][0], chart=dict(dots, parts=bad))]))
    other = dict(kind="count", value=7, unit="chats", parts=[KEY, KEY])          # only a share has them
    made(dict(FALLS, glimmers=[dict(FALLS["glimmers"][0], chart=other)])); assert KEY not in shared("story.json")
    w = "Replace the zebra payment key today."
    made(dict(FALLS, private_warning=w, glimmers=[dict(FALLS["glimmers"][0], chart=dict(dots, parts=["zebra payment key", "rest"]))]))
    assert "payment key" not in shared("story.json")
    shutil.rmtree(f"{Y}/share")

def conclusions():
    """What a tab says about the person."""
    about_me = dict(title="Focused, and knows what to ask for", text="Proof is asked often. It grew from 6 to 17.",
                    advice="Ask why before the next fix.")
    story = dict(FALLS, findings=dict(habits=about_me, journey=dict(title="Steady", text="Rest was kept."), achievements="Much was made.",
                                      glimmers="Proof came early.", stumbles=dict(title="Short orders", text="Orders were short."),
                                      wisdom="Old words of wisdom."))
    made(story); s = json.loads(shared("story.json"))["findings"]
    assert set(s) == set(share.FINDINGS) and s["habits"] == about_me and s["achievements"] == "Much was made." and "wisdom" not in shared("story.json")
    made(story, dict(ASK, stumbles=False)); s = json.loads(shared("story.json"))["findings"]
    assert set(s) == set(share.FINDINGS) - {"stumbles"} and s["habits"] == about_me, s
    # its advice may be that of a stumble and it still stays; one that tells the fall itself goes
    lesson_ = FALLS["stumbles"][1]
    made(dict(story, findings=dict(habits=dict(about_me, advice=lesson_["lesson"]))), dict(ASK, stumbles=False))
    assert json.loads(shared("story.json"))["findings"]["habits"]["advice"] == lesson_["lesson"]
    made(dict(story, findings=dict(habits=dict(about_me, text=lesson_["text"]))), dict(ASK, stumbles=False))
    assert json.loads(shared("story.json"))["findings"] == {}
    made(dict(story, findings=dict(habits=dict(about_me, note=KEY, chart=dict(unit=KEY)))))
    assert KEY not in shared("story.json")
    shutil.rmtree(f"{Y}/share")
    for tab in share.FINDINGS:
        for field in ("title", "text", "advice", None):
            for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("The garden app.", "a project name"),
                               ("See zebra.com today.", "a web address")):
                e = refused(dict(FALLS, findings={tab: {field: text} if field else text}))
                assert what in [h["what"] for h in e.hits], (tab, field, text, e.hits)
    for bad in (dict(habits=[KEY]), dict(habits=dict(text=7)), dict(journey=dict(title=[KEY])), dict(habits=dict(about=["s9"]))):
        refused(dict(FALLS, findings=bad))
    w = "Replace the zebra payment key today."
    made(dict(FALLS, private_warning=w, findings=dict(habits=dict(about_me, advice=w))))
    assert "payment key" not in shared("story.json")
    made(dict(FALLS, findings=dict(habits=dict(title="word " * 12, text="The road was walked well. " * 12))))     # 60 words fit
    shutil.rmtree(f"{Y}/share")

def chart_reads():
    """The written conclusion of each chart; four of them never leave."""
    reads = {k: f"Evening work shows in {k}, marked {'z' + k}." for k in share.READS}
    vi = {k: f"Buổi tối làm việc nhiều, ở phần {k}, dấu {'q' + k}." for k in share.READS}
    assert len(share.READS) == 14 and set(share.READS_HOME) == {"sun", "hours", "walks", "calendar"}
    save("story.vi.json", dict(FALLS_VI, lessons=[], findings={}, turns=[], reads=dict(vi, secret=KEY)))
    story = dict(FALLS, lessons=[], findings={}, turns=[], reads=dict(reads, extra=KEY, date=KEY))
    kept = [k for k in share.READS if k not in share.READS_HOME]
    for ask in (ASK, dict(ASK, stumbles=False)):
        out = made(story, ask)
        assert list(json.loads(shared("story.json"))["reads"]) == kept == list(json.loads(shared("story.vi.json"))["reads"])
        public = f"{Y}/share/public"
        everything = "".join(open(os.path.join(d, f), "rb").read().decode("utf-8", "ignore") for d, _, fs in os.walk(f"{Y}/share") for f in fs)
        alone = serve.one_file(public).decode() + json.dumps(out["see"], ensure_ascii=False)
        for k in share.READS_HOME:
            for marker in ("z" + k, "q" + k):
                assert not re.search(marker + r"\b", everything + alone), marker
        assert "zweek." in alone and "qweek." in alone and KEY not in everything + alone
        assert {f"reads {k}" for k in share.READS_HOME} <= {x["item"] for x in out["left_out"]}
    shutil.rmtree(f"{Y}/share"); os.remove(f"{Y}/story.vi.json")
    for k in share.READS:
        if k in share.READS_HOME:
            continue
        for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("The garden app.", "a project name"),
                           ("See zebra.com today.", "a web address")):
            e = refused(dict(FALLS, reads={k: text}))
            assert what in [h["what"] for h in e.hits], (k, text, e.hits)
    for bad in (dict(sun=[KEY]), dict(week=7), [KEY]):
        refused(dict(FALLS, reads=bad))
    w = "Replace the zebra payment key today."
    made(dict(FALLS, private_warning=w, reads=dict(week=w))); assert "payment key" not in shared("story.json")
    stumble = FALLS["stumbles"][1]["text"]
    made(dict(FALLS, reads=dict(week=stumble)), dict(ASK, stumbles=False)); assert json.loads(shared("story.json"))["reads"] == {}
    shutil.rmtree(f"{Y}/share")

def moment(i, kind, mark):
    """A real moment; `mark` is in each of its parts, so a leak can be seen."""
    told = dict(glimmers=("scene", "did", "result", "why", "again"), stumbles=("scene", "cost", "sign", "lesson"))[kind]
    return dict({k: f"The {k} holds {mark}{k}." for k in told}, id=i, date="2026-05-18", title=f"About {mark}title")

def moments():
    """Glimmers and stumbles tell real chats: the day stays home, each is read again, and stumbles off takes all of a fall."""
    en = dict(FALLS, lessons=[], findings={}, turns=[], conclusion={},
              glimmers=[moment(f"g{i}", "glimmers", f"zg{i}") for i in range(3)],
              stumbles=[dict(moment(f"s{i}", "stumbles", f"zs{i}"), chart=dict(kind="count", value=7, unit=f"zs{i}unit")) for i in range(6)])
    vi = dict(copy.deepcopy(en), lang="vi", headline=FALLS_VI["headline"])
    for name in ("glimmers", "stumbles"):
        for x in vi[name]:
            for k, v in x.items():
                if k not in ("id", "date", "chart"):
                    x[k] = v.replace("The ", "Phần ").replace(" holds z", " giữ v").replace("About z", "Về v")
            if "chart" in x:
                x["chart"]["unit"] = "v" + x["chart"]["unit"][1:]
    save("story.vi.json", vi)
    def everything(out):
        files_ = "".join(open(os.path.join(d, f), "rb").read().decode("utf-8", "ignore") for d, _, fs in os.walk(f"{Y}/share") for f in fs)
        return files_ + re.sub(r"base64,[A-Za-z0-9+/=]+", "", serve.one_file(f"{Y}/share/public").decode()) + json.dumps(out["see"], ensure_ascii=False) + json.dumps(out["ask"], ensure_ascii=False)
    out = made(en)
    asked = [x for x in out["ask"] if x.get("moment")]
    assert [x["item"] for x in asked] == [f"glimmers g{i}" for i in range(3)] + [f"stumbles s{i}" for i in range(6)] and len(out["ask"]) == 9, out["ask"]
    assert all(m in asked[0]["text"] for m in ("zg0scene", "zg0did", "zg0result")) and "zg0why" not in asked[0]["text"]
    assert "zs0cost" in asked[3]["text"] and "vs0cost" in asked[3]["other"]["text"]
    for name in ("story.json", "story.vi.json"):
        s = json.loads(shared(name))
        assert {x["date"] for x in s["glimmers"] + s["stumbles"]} == {"2026-05"}, s
    assert "2026-05-18" not in shared("story.json") + shared("story.vi.json")
    out = made(en, dict(ASK, stumbles=False))
    text = everything(out)
    assert not re.search(r"[zv]s\d(scene|cost|sign|lesson|title|unit)", text), re.findall(r".{20}[zv]s\d\w+", text)[:3]
    assert "zg0scene" in text and "vg0scene" in text and [x["item"] for x in out["ask"]][:3] == ["glimmers g0", "glimmers g1", "glimmers g2"]
    for name in ("story.json", "story.vi.json"):
        assert json.loads(shared(name))["stumbles"] == []
    # another part that tells a fall again does not carry it out either
    again = dict(en, glimmers=[dict(en["glimmers"][0], scene=en["stumbles"][0]["scene"])], lessons=[lesson("l1", "Keep rest", say=en["stumbles"][1]["cost"])])
    os.remove(f"{Y}/story.vi.json")
    out = made(again, dict(ASK, stumbles=False))
    assert not re.search(r"zs\d", everything(out)), re.findall(r".{20}zs\d\w+", everything(out))[:3]
    shutil.rmtree(f"{Y}/share")
    # the checks, and dates
    for kind, fields in share.MOMENT_WORDS.items():
        for field in fields:
            for text, what in ((KEY, "a login key"), ("Ask Quillby.", "your own name"), ("The garden app.", "a project name"),
                               ("See zebra.com today.", "a web address")):
                e = refused(dict(en, **{kind: [dict(moment("x1", kind, "m"), **{field: text})]}))
                assert what in [h["what"] for h in e.hits], (kind, field, text, e.hits)
    for bad in (dict(date="2025-05-18"), dict(date="18/05/2026"), dict(date="2026-13"), dict(date=202605), dict(scene=[KEY])):
        refused(dict(en, glimmers=[dict(moment("g1", "glimmers", "m"), **bad)]))
    made(dict(en, glimmers=[dict(moment("g1", "glimmers", "m"), date="2026-05", note=KEY)])); assert KEY not in shared("story.json")
    shutil.rmtree(f"{Y}/share")

def own_name():
    for text in ("Quillby did it.", "Ask Ada Vexworth.", "ada-vexworth", "A note by VEX WORTH.", "See avex99 for it."):
        e = refused(dict(FALLS, headline=text))
        assert [h["what"] for h in e.hits] == ["your own name"], (text, e.hits)
        assert not re.search("quillby|vexworth|avex99", str(e) + json.dumps(e.hits), re.I)
    made(dict(FALLS, headline="Ada was a programmer."))            # a part under 4 letters is not a name alone
    assert not re.search("quillby|vexworth|avex99", shared(), re.I)
    path = os.environ["PATH"]; os.environ["PATH"] = ""             # no git: the home folder is still searched
    try:
        made(dict(FALLS, headline="Ask Vexworth."))
        shutil.rmtree(f"{Y}/share"); refused(dict(FALLS, headline="Quillby did it."))
    finally:
        os.environ["PATH"] = path

def build(days, commits={}):
    """A year with exactly these messages and saved changes on these days."""
    shutil.rmtree(DATA); os.makedirs(Y)
    by = collections.defaultdict(list)
    for d, n in days.items():
        by[d[:7]] += [dict(key=f"{d}-{i}", time=f"{d}T23:{i % 60:02}:00", tool="codex", source="app", chat=d, project="pp", text="x",
                           words=1, mode=None, sees_stops=True, had_key=False, skip="") for i in range(n)]
    for m, r in by.items():
        write_rows(f"{DATA}/archive/{m}/messages.jsonl.gz", r)
    months = {}
    for d, n in commits.items():
        m = months.setdefault(d[:7], dict(commits=0, active_days=0, code_added=0, code_removed=0, tests_added=0, features=0,
                                          fix_pct=0.0, undo_pct=0.0, with_tests_pct=0.0, code_commits=0, top_repos=[]))
        m["commits"] += n; m["code_commits"] += n; m["active_days"] += 1; m["code_added"] += 40 * n
    if commits:
        save("code.json", dict(year=2026, months=months, weeks={}, days=commits))
    return share.shared_facts(journey.journey(2026))

def one_day_counts():
    """H1: no count of one day can be read or worked out."""
    d = build({"2026-01-05": 3, "2026-01-06": 4, "2026-02-10": 37})
    assert d["messages"] == 7 == sum(m["messages"] for m in d["months"]) == sum(d["hours"]) and d["chats"] == 2, d
    assert [s["value"] for s in d["type"]["sides"] if s["id"] == "sky"] == [100.0]
    d = build({"2026-03-02": 23}, {"2026-03-03": 11})
    row = d["months"][0]; assert not any(row[k] for k in ("messages", "code", "commits", "features")) and not d["messages"], row
    assert d["craft"] == [dict(period="Q1", per_active_day=None, with_tests_pct=None, fix_pct=None, undo_pct=None)]
    d = build({"2026-01-05": 3}, {"2026-01-05": 3, "2026-01-06": 5, "2026-02-10": 9})
    assert d["craft"][0]["per_active_day"] == 4.0, d["craft"]          # February's one day of 9 is not in it
    d = build({"2026-01-05": 3}, {"2026-01-05": 9})
    assert d["craft"][0]["per_active_day"] is None

def marked(out):
    """The questions the word check raises, without those asked only because nobody has read the part."""
    return [x for x in out["ask"] if x["why"]]

def review():
    """What an independent review got through (H2 to M5, L2, L3)."""
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); save("journey.json", journey.journey(2026))
    projects = ["acme-webshop", "\u0111\u1eb7t-l\u1ecbch", "shop2go", "test", "docs", "main", "site", "plan", "work", "notes", "today"]
    write_rows(f"{DATA}/archive/2026-01/events.jsonl.gz", [dict(project=p) for p in projects])
    share.CONFIG["author"] = "zorblatt"
    body = "a1B2" * 9
    leaks = {"a login key": ["ghp_ a1B2a1B2 a1B2a1B2 a1B2a1B2 a1B2a1B2 a1B2", "ghp_a1B2\u034fa1B2\u034fa1B2", "ghp_\ufe0fa1B2a1B2a1",
                 "ghp_\u3164" + body[:30], "\u0261hp_" + body[:20], "AKIAIOSFODNN7EXAMPLE", "The password is hunter2hunter2.",
                 "Value: cGFzc3dvcmQ6aHVudGVyMg==", "AIza" + body, "npm_" + body, "token: abc123def"],
        "a project name": ["The acme shop went live.", "Both client-zebras went live.", "The client -- zebra site.", "GardenApp went live.",
                 "The g\u0430rden site.", "The dat lich app went live.", "The shop 2 go app."],
        "a word with letters of two alphabets": ["The g\u0430rden grew."],
        "an e-mail address": ["Write to zoe at zebra dot com."],
        "a web address": ["See acme-shop.shop today.", "zebrafirm.tech is live.", "zebra\u3002com", "acme.booking.com is up."],
        "a path or file name": ["Look at invoice_acme.png now.", "PaymentView.swift was long.", "The src/payments folder.",
                 "Open clients\\zebra today.", "Call 0912/345/678."],
        "a phone or other long number": ["Call 8491-23-45 6789-01-02.", "Call 912 345 678."],
        "your own name": ["Zorblatt did it.", "Penhallow did it."]}
    for what, lines in leaks.items():
        for text in lines:
            e = refused(dict(FALLS, headline=text))
            assert what in [h["what"] for h in e.hits], (text, e.hits)
    fine = ["Ask for proof and/or a test.", "Support was 24/7 that week.", "The release was on 18/05/2026.", "The site uses Node.js now.",
            "Next.js and Vue.js were new.", "A .NET service was added.", "It went from 6/17 to done.", "About 1,200,000 lines were removed.",
            "There were 12 345 678 rows.", "Sales ran 2025-2026.", "The years 2025 2026 were busy.", "Work ran 09:00-17:00 most days.",
            "Read the e.g. and i.e. notes.", "Socket.io was tried.", "Booking.com was the model.", "The box ran ASP.NET Core.",
            "The token: expired after a day.", "The secret = patience and review.", "Plan A/B/C were compared.",
            "Read/write/delete rights were split.", "The .env file stayed private.", "Use README.md for notes.",
            "Sign-up/sign-in/sign-out were built.", "The work took 100 000 000 steps.", "The traveller ran a test first.",
            "The docs were updated.", "The main page is fast.", "Claude Code, Codex and Cursor helped."]
    for text in fine:
        try:
            out = made(dict(FALLS, headline=text))
        except share.Refused as e:
            raise AssertionError((text, e.hits))
    assert "docs" in made(dict(FALLS, headline="The docs were updated."))["look"]

    # M3: numbers and dates
    for bad in (dict(glimmers=[dict(id="g1", title="Ok", chart=dict(kind="count", value=912345678, unit="x"))]),
                dict(turns=[dict(FALLS["turns"][0], date="8491-23-45")]), dict(turns=[dict(FALLS["turns"][0], week="6789-01-02")]),
                dict(months=[dict(month="0912-34", text="A.")]), dict(months=[dict(month="2025-01", text="A.")])):
        shutil.rmtree(f"{Y}/share", ignore_errors=True); refused(dict(FALLS, **bad))

    # H3: the private warning, word for word or partly
    w = "Replace the zebra payment key that starts with ghp today."
    out = made(dict(FALLS, private_warning=w, headline=w, carry=[w], lessons=[lesson("l9", "Remember the zebra payment key.")]))
    assert not re.search("payment key", shared("story.json")) and out["see"]["story"]["lessons"] == []

    # M1: with stumbles off the person reads what is left; the title is compared too
    st = dict(FALLS, headline="Payment broke again in 7 chats.", months=[dict(month="2026-05", text="The payment problem returned.")])
    out = made(st, dict(ASK, stumbles=False))
    asked = {x["item"]: x for x in marked(out)}
    assert asked["headline"]["why"] == ["7", "payment"] and asked["months 2026-05"]["why"] == ["payment", "problem"], asked
    assert "conclusion good" not in asked and "lessons l2" not in asked and out["more"] == 0, asked
    assert made(st)["ask"] == []
    reworded = dict(FALLS, lessons=[], headline="Payment broke again in 7 chats.",            # the review's case M1
        turns=[dict(FALLS["turns"][0], title="Payment trouble", text="One payment bug came back 7 times.")],
        months=[dict(month="2026-05", text="The payment problem returned in 7 chats.")],
        conclusion=dict(next=dict(title="Find cause", text="Find why payment breaks.", chart=dict(kind="count", value=7, unit="chats"))),
        findings={})
    out = made(reworded, dict(ASK, stumbles=False))
    assert {x["item"] for x in marked(out)} == {"headline", "turns t1", "months 2026-05", "conclusion next"}, out["ask"]
    # a small count, a year, "of 100" and everyday words are not enough; at most 8, most alike first
    quiet = dict(FALLS, headline="In 2026 the traveller saved 2 of 100 short files.", conclusion={}, findings={}, turns=[],
                 glimmers=[], lessons=[])
    assert marked(made(quiet, dict(ASK, stumbles=False))) == []
    # a rare word counts by itself, and the question names the stumbles it points to
    asked = marked(made(dict(quiet, headline="The payment files were kept."), dict(ASK, stumbles=False)))
    assert [(x["item"], x["why"]) for x in asked] == [("headline", ["payment"])] and asked[0]["like"], asked
    many = dict(quiet, months=[dict(month=f"2026-{m:02}", text="There were 71 files.", about=[]) for m in range(1, 11)],
                headline="The payment problem came back in 71 of 7 chats.", about=dict(headline=[]))
    out = made(many, dict(ASK, stumbles=False))
    assert len(out["ask"]) == 8 and out["more"] == 3 and out["ask"][0]["item"] == "headline", out
    shutil.rmtree(f"{Y}/share")
    for title in (FALLS["stumbles"][1]["text"], "Short orders"):
        e = refused(st, dict(ASK, stumbles=False, title=title)); assert e.hits[0]["item"] == "title"

    # L2: a unit of a chart alone removes nothing
    share_of = dict(kind="share", value=5, of=100, unit="of 100 requests")
    made(dict(FALLS, stumbles=[dict(id="s1", title="Short", text="Orders were short.", chart=share_of)],
              lessons=[lesson("l2", "Keep rest days", chart=share_of)]), dict(ASK, stumbles=False))
    assert [x["id"] for x in json.loads(shared("story.json"))["lessons"]] == ["l2"]

    # the explanation of a conclusion
    out = made(dict(FALLS, conclusion=dict(good=dict(title="Proof", text="Good.", explain="Asking for proof finds faults early."))))
    assert out["see"]["story"]["conclusion"]["good"]["explain"]
    shutil.rmtree(f"{Y}/share")
    for explain, what in (("one " * 13, "words that are too long"), ("Ask Zorblatt.", "your own name")):
        e = refused(dict(FALLS, conclusion=dict(good=dict(text="Good.", explain=explain))))
        assert what in [h["what"] for h in e.hits], e.hits

    # L3: a link out of the data folder is not read
    out_side = DATA + "-out.json"
    with open(out_side, "w") as f:
        json.dump(FALLS, f)
    os.remove(f"{Y}/story.json"); os.symlink(out_side, f"{Y}/story.json")
    try:
        share.share(2026, ASK); raise AssertionError("accepted")
    except share.Refused as e:
        assert "out of the data folder" in str(e)
    server = serve.make_server(2026, 0); threading.Thread(target=server.serve_forever, daemon=True).start()
    c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10); c.request("GET", "/story.json")
    assert c.getresponse().status == 404
    c.close(); server.shutdown(); server.server_close(); os.remove(out_side); os.remove(f"{Y}/story.json")

    # L1: shares at the same time all succeed
    save("story.json", FALLS); errors = []
    def go():
        try:
            share.share(2026, ASK)
        except Exception as e:
            errors.append(e)
    for _ in range(10):
        threads = [threading.Thread(target=go) for _ in range(4)]
        [t.start() for t in threads]; [t.join() for t in threads]
    assert not errors, errors[:2]
    share.CONFIG["author"] = ""

def character():
    """R-22a, R-22b: the end of the tale."""
    def part(i, title, text, **more):
        return dict(id=i, title=title, text=text, **more)
    who = dict(summary="A traveller who plans first.", story="The traveller drew a map and walked it to the end.",
        strengths=[part("g9", "Asks proof", "Proof was asked in 48 chats.", about=[], chart=dict(kind="count", value=48, unit="chats"))],
        weaknesses=[part("w1", "Vague orders", "The goal was often left unsaid.", about=["s2"]), part("w2", "Late nights", "Checks were rushed at night.")],
        advice=[part("a1", "Name it", "Write the result first.", **{"for": "w1"}), part("a2", "Sleep", "Check in the morning.", **{"for": "w2"})])
    base = dict(FALLS, character=who)
    def got(ask, story=base):
        out = made(story, ask); c = json.loads(shared("story.json"))["character"]; shutil.rmtree(f"{Y}/share")
        return out, c, [[x["id"] for x in c[n]] for n in ("strengths", "weaknesses", "advice")]
    out, c, ids = got(ASK)
    assert ids == [["g9"], ["w1", "w2"], ["a1", "a2"]] and c["advice"][0]["for"] == "w1" and '"about"' not in json.dumps(c)
    assert not {"summary", "story"} & set(c) and "drew a map" not in json.dumps(out["see"])      # the legend is ours now
    out, c, ids = got(dict(ASK, stumbles=False))
    assert ids == [["g9"], [], []] and "unsaid" not in json.dumps(out["see"])
    assert {"weaknesses w1", "weaknesses w2", "advice a1", "advice a2"} <= {x["item"] for x in out["left_out"]}
    assert not any("g9" in x["item"] for x in out["ask"]), out["ask"]
    assert got(dict(ASK, leave_out=["w2"]))[2] == [["g9"], ["w1"], ["a1"]]          # the advice goes with it
    assert got(dict(ASK, leave_out=["a1", "g9"]))[2] == [[], ["w1", "w2"], ["a2"]]
    assert got(dict(ASK, leave_out=["s2"]))[2] == [["g9"], ["w2"], ["a2"]]          # w1 is about s2
    for bad, what in ((dict(who, strengths=[part("g9", "Key", "Ask Quillby.")]), "your own name"),
                      (dict(who, strengths=[part("g9", "Key", KEY)]), "a login key")):
        e = refused(dict(FALLS, character=bad)); assert what in [h["what"] for h in e.hits], e.hits
    for bad in (dict(who, advice=[part("a1", "x", "y", **{"for": "w9"})]), dict(who, strengths=who["strengths"] * 2),
                dict(who, weaknesses=[part("s1", "x", "y")], advice=[]), dict(who, weaknesses=[part("w1", "x", "y", about=["s9"])], advice=[])):
        refused(dict(FALLS, character=bad))

def project(names):
    write_rows(f"{DATA}/archive/2026-01/events.jsonl.gz", [dict(project=p) for p in names])

VI_FINE = [
    "Người lữ hành đã đi 278 ngày trên đường.", "Mỗi yêu cầu đều có kết quả mong đợi.", "Đừng vội nói xong khi chưa xem.",
    "Bạn hàng cũ vẫn hỏi về cách làm.", "Nhà hàng xóm cũng dùng máy.", "Lịch làm việc đã đều hơn.", "Quản lý thời gian tốt hơn trước.",
    "Trang bán hàng đã chạy ổn.", "Đặt câu hỏi trước khi sửa lỗi.", "Đúng là kế hoạch giúp đi xa hơn.", "Người lữ hành đang học cách nghỉ.",
    "Có 48 cuộc trò chuyện đòi bằng chứng.", "Trong 100 tin nhắn, 17 tin xin kiểm tra.", "Ngày 18/05/2026 là một ngày đẹp.",
    "Ngày 18-05-2026 cổng đầu tiên mở.", "Năm 2025 - 2026 có nhiều thay đổi.", "Hơn 1.200.000 dòng đã được xem lại.",
    "Có 12.345.678 bản ghi được kiểm tra.", "Làm việc từ 09:00 đến 17:00.", "Hỗ trợ suốt 24/7 trong tuần đó.",
    "Đăng nhập và đăng ký đã xong.", "Đọc và/hoặc viết đều được.", "Trang web dùng Node.js và Next.js.", "Mật khẩu cần được đổi thường xuyên.",
    "Khóa đăng nhập: thay ngay khi bị lộ.", "Lỗi cũ quay lại ba lần.", "Một cây cầu gãy ở giữa đường.", "Hỏi vì sao trước, sửa sau.",
    "Nghỉ ngơi cũng là một phần của đường đi.", "Bản đồ rõ hơn vào tháng 12.", "Người lữ hành không tin mù quáng nữa.",
    "Kết thúc mỗi yêu cầu bằng điều bạn muốn thấy.", "Chỉ làm một việc, rồi kiểm tra.", "Cho tôi xem bạn đã chạy gì.",
    "Đơn hàng và thanh toán đã có bài kiểm thử.", "Khách hàng xem lịch hẹn trên điện thoại.", "Tỷ lệ 16:9 được chọn cho ảnh bìa.",
    "Điểm tăng từ 3,5/5 lên 4,5/5.", "Đi chậm mà chắc, việc gì cũng xong.", "Sáng sớm là lúc đầu óc tỉnh táo nhất."]

VI_REFUSED = {
    "a project name": ["Đặt Lịch đã lên sóng.", "Dự án datlich chạy tốt.", "Trang dat-lich đã xong.", "Ứng dụng đặt-lịch mới.",
                       "DatLich có thêm tính năng.", "Trang sen vàng đã mở.", "Làm cho SenVang cả tuần."],
    "your own name": ["Quillby đã sửa lỗi.", "Hỏi Vexworth trước."],
    "a login key": ["Mật khẩu là hunter2hunter2.", "mat khau: abc12345"],
    "an e-mail address": ["Gửi thư cho zoe@zebra.example nhé."],
    "a web address": ["Xem tại banhang.vn hôm nay."],
    "a path or file name": ["Mở tệp src/thanhtoan.py để xem."],
    "a phone or other long number": ["Gọi số 0912 345 678 ngay."]}

def vietnamese():
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); save("journey.json", journey.journey(2026))
    project(["ban-hang", "nha-hang", "lich", "quan-ly", "\u0111\u1eb7t-l\u1ecbch", "Sen V\u00e0ng"])
    wrong = []
    for text in VI_FINE:
        try:
            out = made(dict(FALLS, lang="vi", headline=text))
        except share.Refused as e:
            wrong.append((text, e.hits))
    assert len(VI_FINE) == 40 and len(wrong) <= 2, wrong
    assert {"ban-hang", "nha-hang", "quan-ly", "lich"} & set(made(dict(FALLS, lang="vi", headline="Bán hàng và quản lý theo lịch."))["look"])
    shutil.rmtree(f"{Y}/share")
    assert sum(map(len, VI_REFUSED.values())) == 15
    for what, lines in VI_REFUSED.items():
        for text in lines:
            e = refused(dict(FALLS, lang="vi", headline=text))
            assert what in [h["what"] for h in e.hits], (text, e.hits)

# The small story again, in Vietnamese, with the same ids.
FALLS_VI = dict(lang="vi", headline="Người lữ hành đã học cách xin bằng chứng.",
    conclusion=dict(good="Xin bằng chứng trong 17 trên 100 tin nhắn.", gap="71 trên 100 yêu cầu không nói thế nào là xong.",
                    next="Kết thúc mỗi yêu cầu bằng kết quả mong đợi."),
    findings=dict(glimmers="Trong 48 cuộc, người lữ hành xin kiểm thử trước.", stumbles="Lời dặn ngắn đến trước.",
                  habits="Bằng chứng được xin thường hơn."),
    turns=[dict(id="t1", date="2026-03-04", week="2026-03-02", title="Cuộc xây lại", text="Mã cũ đã được bỏ đi.")],
    months=[], glimmers=[dict(id="g1", title="Xin bằng chứng", text="Trong 48 cuộc, người lữ hành xin kiểm thử trước.")],
    stumbles=[dict(id="s1", title="Cây cầu cũ", text="7 cuộc quay lại cùng một lỗi thanh toán.", lesson="Tìm nguyên nhân trước."),
              dict(id="s2", title="Lời dặn ngắn", text="71 trên 100 yêu cầu không nói thế nào là xong.",
                   lesson="Kết thúc mỗi yêu cầu bằng kết quả bạn mong.")],
    lessons=[], questions=[])

def lesson_vi(i, title, **more):
    return dict(dict(id=i, title=title, happened="Có 17 cuộc dừng muộn.", why="Mỗi lần phải làm lại một lượt.",
        steps=["Mở đầu bằng kết quả.", "Đòi kiểm tra trước khi đóng.", "Đọc những gì nhận về."],
        weak="Làm trang tốt hơn.", better="Làm trang tải nhanh, rồi cho tôi xem số đo.",
        say="Trước khi xong, cho tôi thấy làm sao bạn biết nó chạy.",
        measure=dict(what="cuộc kết thúc bằng kiểm tra", today=29, goal=40, of=100, unit="cuộc"), check="một tháng"), **more)

FALLS_VI["lessons"] = [lesson_vi("l1", "Nói rõ kết quả trước", about=["s2"]), lesson_vi("l2", "Giữ ngày nghỉ")]

def two_languages():
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); save("journey.json", journey.journey(2026))
    en = dict(FALLS, lang="en")
    save("story.vi.json", FALLS_VI)
    out = made(en); d = json.loads(shared("data.json"))
    assert d["langs"] == ["en", "vi"] and {"public/story.json", "public/story.vi.json"} <= set(files())
    assert json.loads(shared("story.vi.json"))["lang"] == "vi" and out["see"]["other"]["lang"] == "vi"
    shutil.rmtree(f"{Y}/share")

    # one choice works on both: a part dropped in one language is dropped in the other, named once
    out = made(en, dict(ASK, stumbles=False))
    a, b = json.loads(shared("story.json")), json.loads(shared("story.vi.json"))
    assert share.bones(a) == share.bones(b), share.differences(a, b)
    items = [x["item"] for x in out["left_out"]]
    assert len(items) == len(set(items)) and {"stumbles s1", "conclusion gap", "lessons l1 details"} <= set(items), items
    assert "thế nào là xong" not in shared("story.vi.json")
    shutil.rmtree(f"{Y}/share")
    out = made(en, dict(ASK, leave_out=["s1", "g1"]))
    b = json.loads(shared("story.vi.json")); assert [x["id"] for x in b["stumbles"]] == ["s2"] and b["glimmers"] == []
    shutil.rmtree(f"{Y}/share")

    # a part that only the Vietnamese words give away: it is shown in the main language, and says so
    save("story.vi.json", dict(FALLS_VI, turns=[dict(FALLS_VI["turns"][0], text="Lỗi thanh toán cứ quay lại.")]))
    out = made(en, dict(ASK, stumbles=False))
    asked = {x["item"]: x for x in out["ask"]}
    t1 = asked["turns t1"]
    assert t1["text"] == "The long rebuild. Old code was removed." and not t1["why"] and t1["other"]["lang"] == "vi" and t1["other"]["why"], t1
    shutil.rmtree(f"{Y}/share")

    # the checks run on both
    for text, what in (("Quillby đã làm.", "your own name"), (KEY, "a login key")):
        save("story.vi.json", dict(FALLS_VI, headline=text))
        e = refused(en); assert [(h["what"], h["lang"]) for h in e.hits] == [(what, "vi")], e.hits

    # both must have the same ids, dates, charts and links
    chart = dict(kind="count", value=7, unit="lần")
    for change in (dict(lessons=FALLS_VI["lessons"][:1]), dict(turns=[dict(FALLS_VI["turns"][0], date="2026-03-05")]),
                   dict(glimmers=[dict(FALLS_VI["glimmers"][0], chart=chart)]),
                   dict(lessons=[dict(FALLS_VI["lessons"][0], about=["s1"]), FALLS_VI["lessons"][1]])):
        save("story.vi.json", dict(FALLS_VI, **change))
        e = refused(en); assert "do not match in: " + next(iter(change)) in str(e), e
    save("story.vi.json", {k: v for k, v in FALLS_VI.items() if k != "lang"}); assert 'must say "lang": "vi"' in str(refused(en))

    # Vietnamese first; and both files are served, with the same protection
    save("story.en.json", en); save("story.json", FALLS_VI); os.remove(f"{Y}/story.vi.json")
    share.share(2026, ASK); assert json.loads(shared("data.json"))["langs"] == ["vi", "en"] and "public/story.en.json" in files()
    server = serve.make_server(2026, 0); threading.Thread(target=server.serve_forever, daemon=True).start()
    def get(path, host=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
        c.request("GET", path, headers={"Host": host} if host else {}); r = c.getresponse(); r.read(); c.close()
        return r.status
    assert get("/story.en.json") == 200 and get("/story.en.json", "evil.example") == 403 and get("/story.vi.json") == 404
    os.remove(f"{Y}/story.en.json"); out_side = DATA + "-out.json"
    with open(out_side, "w") as f:
        json.dump(en, f)
    os.symlink(out_side, f"{Y}/story.en.json")
    assert get("/story.en.json") == 404
    server.shutdown(); server.server_close(); os.remove(out_side); shutil.rmtree(f"{Y}/share")

def ready(journey_facts):
    """A story with every part, and no number that journey.json does not hold."""
    def item(i, **k):
        return dict(id=i, **k)
    chart = dict(kind="share", value=100, of=100, unit="of 100")
    words = dict(title="A step", text="The road was walked.")
    story = dict(headline="The traveller learned to plan first.",
        conclusion={k: dict(words, chart=chart) for k in ("good", "gap", "next")}, private_warning=None,
        turns=[item(f"t{i}", date="2026-03-04", week="2026-03-02", **words) for i in range(3)],
        months=[dict(month=m["month"], text="A quiet month.") for m in journey_facts["months"]],
        glimmers=[item(f"g{i}", date="2026-03-04", title="A step", scene="A page was slow.", did="They asked for proof.", result="The cause was found.",
                       why="It saves a day.", again="Ask before closing.") for i in range(3)],
        stumbles=[item(f"s{i}", date="2026-05-06", title="A fall", scene="A payment failed.", cost="A day was lost.", sign="The same error twice.",
                       lesson="Look first.") for i in range(2)],
        lessons=[lesson(f"l{i}", "Rest is kept", happened="Rest was kept.", why="It helps.", weak="Do it.",
                        measure=dict(what="days with rest", today=100, goal=88, of=100, unit="days")) for i in range(3)],
        questions=["What was checked?"] * 3,
        character=dict(strengths=[item(f"k{i}", chart=chart, **words) for i in range(3)],
                       weaknesses=[item(f"w{i}", chart=chart, **words) for i in range(3)],
                       advice=[item(f"a{i}", **{"for": f"w{i}"}, **words) for i in range(3)]))
    c = story["character"]                                   # every part has been read against the stumbles
    for x in list(story["conclusion"].values()) + story["turns"] + story["months"] + story["glimmers"] + story["lessons"] + \
            c["strengths"] + c["weaknesses"] + c["advice"]:
        x["about"] = []
    story["about"] = {k: [] for k in ["headline"] + [f"questions {i}" for i in (1, 2, 3)]}
    return story

def about_links():
    """What the person's AI says of each part decides: it stays home, it is asked, or the words are left to decide."""
    story = dict(FALLS, about={"headline": ["s1"], "reads months": ["s1"], "reads made": []}, headline="It happened once more.",
                 reads=dict(months="One month held it.", made="Small steps.", ends="Most jobs end well."),
                 months=[dict(month="2026-04", text="That night came back.", about=["s1"]), dict(month="2026-05", text="The site opened.", about=[]),
                         dict(month="2026-06", text="A calm time.")])
    for ask in (dict(ASK, stumbles=False), dict(ASK, leave_out=["s1"])):
        out = made(story, ask); d = json.loads(shared("story.json"))
        assert not d["headline"] and list(d["reads"]) == ["made", "ends"] and [m["month"] for m in d["months"]] == ["2026-05", "2026-06"], d
        assert "about" not in shared("story.json")
        asked = {x["item"]: x for x in out["ask"]}
        assert asked["months 2026-06"]["unread"] and asked["reads ends"]["unread"], asked
        assert "months 2026-05" not in asked and "reads made" not in asked, asked
        shutil.rmtree(f"{Y}/share")
    assert not [x for x in made(story)["ask"] if x.get("unread")]                    # all is shown: nothing to hide
    shutil.rmtree(f"{Y}/share")
    many = dict(FALLS, months=[dict(month=f"2026-{m:02}", text="A calm time.") for m in range(1, 13)])
    out = made(many, dict(ASK, stumbles=False)); shutil.rmtree(f"{Y}/share")
    assert sum(x["item"].startswith("months ") for x in out["ask"]) == 12 and not out["more"], out       # none is ever cut
    refused(dict(FALLS, about={"headline": ["s9"]})); refused(dict(FALLS, about={"title": []}))
    for name in ("sample_story.json", "sample_story.vi.json"):                       # the samples show the whole field
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name), encoding="utf-8") as f:
            assert share.about_note(share.allowed_story(json.load(f), 2026)) == [], name

def before_the_page():
    """--check says what must change, and writes nothing."""
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); facts = journey.journey(2026); save("journey.json", facts)
    def run(story, other=None):
        save("story.json", story)
        if other:
            save("story.vi.json", other)
        before = sorted(os.listdir(Y))
        r = subprocess.run([sys.executable, "-I", "-B", share.__file__, "--check", "--year", "2026"], capture_output=True, text=True, encoding="utf-8")
        assert sorted(os.listdir(Y)) == before and not r.stderr, r.stderr
        return r.returncode, r.stdout
    good = ready(facts)
    assert run(good) == (0, "The story is ready.\n")
    # a part that says nothing of the stumbles is a note with the stumbles beside it, and does not stop the page
    old = copy.deepcopy(good); del old["about"]["headline"]; del old["turns"][1]["about"]; del old["character"]["strengths"][0]["about"]
    code, said = run(old)
    assert code == 0 and "3 parts do not say" in said and "parts: headline, turns t1, strengths k0" in said and "s0 (2026-05-06): A fall." in said, said
    bad = copy.deepcopy(good)
    bad["headline"] = "word " * 15; del bad["conclusion"]["gap"]; bad["months"].pop(); bad["character"]["advice"].pop()
    bad["lessons"][0]["happened"] = "The garden grew in 4321 steps."
    code, said = run(bad)
    for line in ("headline is too long", "conclusion gap is missing", f"months {facts['months'][-1]['month']} is missing", "weaknesses w2 has no advice",
                 "advice: 2 given, 3 wanted", "lessons l0: say where 4321 comes from, or take it out", "lessons l0 happened holds a project name"):
        assert line in said, (line, said)
    assert code == 1 and "story.json" in said
    # a number no file gives is a note, apart from the faults, and does not stop the page
    noted = copy.deepcopy(good); noted["lessons"][0]["happened"] = "Rest came 4321 times."
    code, said = run(noted)
    assert code == 0 and said == ("The story is ready.\n\nNotes, which do not stop the page:\n"
                                  "story.json: lessons l0: say where 4321 comes from, or take it out\n"), said
    # numbers from scores.json, code.json (summed) and the marks (counted, per 100, the rest to 100) are known
    with open(f"{Y}/scores.json") as f:
        scores = json.load(f)
    save("scores.json", dict(scores, extra=dict(share=28.6, n=5151)))
    with open(f"{Y}/code.json") as f:
        code_ = json.load(f)
    for i, m in enumerate(code_["months"].values()):
        m["made"] = 1000 if i < 3 else 0
    save("code.json", code_)
    with open(f"{Y}/marks-chats.csv", "w") as f:
        f.write("id,period,date,outcome\n" + "".join(f"c{i},P1,2026-01-05,{'done' if i < 29 else 'talk'}\n" for i in range(200)))
    noted["lessons"][0]["happened"] = "Seen 29 and 71 times; 14.5 and 85.5 of 100; 171 talked."      # marks
    noted["lessons"][1]["why"] = "Seen 5151 times, 28.6 and 29 and 71; 3000 made."             # scores, code
    assert run(noted) == (0, "The story is ready.\n"), run(noted)
    # a lesson: exactly 3 steps, a whole sentence to copy, every part, short enough in both languages
    bad = copy.deepcopy(good); l0, l1, l2 = bad["lessons"]
    l0["steps"] = l0["steps"][:2]; l0["say"] = "Show me ... first."; del l0["why"]; del l0["measure"]["goal"]
    l1["title"] = "word " * 9; l1["steps"] = ["Ask.", "word " * 21, "Read."]; l1["say"] = "Say it\u2026"
    for k, n in (("happened", 36), ("weak", 21), ("better", 36)):
        l2[k] = "word " * n
    l2["measure"]["what"] = "word " * 11; del l2["check"]
    code, said = run(bad)
    for line in ("l0 has 2 steps: exactly 3 wanted", 'l0 say has "..."', "l0 is missing: why", "l0 measure is missing: goal",
                 "l1 title is too long: at most 8", "l1 step 2 is too long: at most 20", 'l1 say has "..."', "l2 happened is too long: at most 35",
                 "l2 weak is too long: at most 20", "l2 better is too long: at most 35", "l2 measure.what is too long: at most 10", "l2 is missing: check"):
        assert line in said, (line, said)
    assert code == 1
    long_vi = dict(copy.deepcopy(good), lang="vi"); long_vi["lessons"][0]["title"] = "chữ " * 13
    assert run(long_vi)[0] == 0, run(long_vi)
    long_vi["lessons"][0]["title"] = "chữ " * 14; assert "l0 title is too long" in run(long_vi)[1]
    bad = copy.deepcopy(good); bad["conclusion"]["good"].update(title="word " * 9, text="word " * 21)
    said = run(bad)[1]; assert "conclusion good title is too long: at most 8" in said and "conclusion good text is too long: at most 20" in said, said
    bad["conclusion"]["good"].update(title="word " * 8, text="word " * 20); assert run(bad)[0] == 0, run(bad)
    bad = copy.deepcopy(good); bad["findings"] = dict(habits=dict(title="word " * 13, text="word " * 61, advice="word " * 21), journey="word " * 61)
    said = run(bad)[1]
    for line in ("habits title is too long: at most 12", "habits text is too long: at most 60", "habits advice is too long: at most 20",
                 "journey text is too long: at most 60"):
        assert "findings " + line in said, (line, said)
    noted = copy.deepcopy(good); noted["findings"] = dict(habits=dict(title="A step", text="It happened 4321 times.", advice="Try 8765."))
    said = run(noted)[1]; assert "findings habits: say where 4321" in said and "8765" not in said, said
    bad = copy.deepcopy(good); bad["reads"] = dict(week="word " * 31, sun="word " * 31)
    said = run(bad)[1]; assert "reads week is too long: at most 30" in said and "reads sun is too long" in said, said
    noted = copy.deepcopy(good); noted["reads"] = dict(week="Busy at 21:00, with 4321 messages.")
    said = run(noted)[1]; assert "reads week: say where 4321" in said and "where 21" not in said, said
    bad = copy.deepcopy(good)
    bad["glimmers"][0].update(title="word " * 9, scene="word " * 31, did="word " * 31, result="word " * 31, why="word " * 26, again="word " * 26)
    bad["stumbles"][0].update(cost="word " * 31, sign="word " * 26, lesson="word " * 21); del bad["stumbles"][1]["sign"]; del bad["glimmers"][1]["date"]
    bad["character"]["strengths"][0].update(title="word " * 7, text="word " * 31); bad["turns"][1]["title"] = "word " * 7
    said = run(bad)[1]
    for line in ("g0 title is too long: at most 8", "g0 scene is too long: at most 30", "g0 did is too long", "g0 result is too long",
                 "g0 why is too long: at most 25", "g0 again is too long", "s0 cost is too long", "s0 sign is too long: at most 25",
                 "s0 lesson is too long: at most 20", "s1 is missing: sign", "g1 is missing: date", "k0 title is too long: at most 6",
                 "k0 text is too long: at most 30", "t1 title is too long: at most 6"):
        assert line in said, (line, said)
    bad = copy.deepcopy(good); bad["character"]["strengths"][0]["text"] = "word " * 30; assert run(bad)[0] == 0, run(bad)
    # turning points and questions: their lengths, both shapes, and which numbers are facts
    bad = copy.deepcopy(good)
    bad["turns"][0].update(text="word " * 26, reason="word " * 21, advice="word " * 21)
    bad["questions"] = [dict(ask="word " * 21, why="word " * 21), dict(why="No ask."), "What was checked?"]
    code, said = run(bad)
    for line in ("turns t0 text is too long: at most 25", "turns t0 reason is too long: at most 20", "turns t0 advice is too long: at most 20",
                 "questions 1 ask is too long: at most 20", "questions 1 why is too long: at most 20", "questions 2 is empty"):
        assert line in said, (line, said)
    noted = copy.deepcopy(good); noted["turns"][0]["advice"] = "Ask for 4321 options."
    assert run(noted) == (0, "The story is ready.\n"), run(noted)
    noted["turns"][0]["reason"] = "It took 4321 tries."; noted["questions"][0] = dict(ask="Why?", why="8765 chats stopped.")
    said = run(noted)[1]; assert "turns t0: say where 4321" in said and "questions 1: say where 8765" in said, said
    # a goal and the numbers inside the advice are wishes, not facts; today's number must come from a file
    noted = copy.deepcopy(good); noted["lessons"][0].update(better="Add 4321 rows.", steps=["Ask 4321 times.", "Look.", "Read."])
    noted["lessons"][0]["measure"]["goal"] = 4321
    assert run(noted) == (0, "The story is ready.\n"), run(noted)
    noted["lessons"][0]["measure"]["today"] = 4321; assert "lessons l0: say where 4321 comes from" in run(noted)[1]
    bad = copy.deepcopy(good); bad["character"]["advice"][0]["for"] = "w9"
    assert run(bad)[0] == 1 and "for names no weakness" in run(bad)[1]
    vi = dict(copy.deepcopy(good), lang="vi"); vi["glimmers"][0]["title"] = ""
    code, said = run(good, vi); assert code == 1 and "story.vi.json: glimmers g0 is missing: title" in said and "story.json:" not in said, said
    vi["glimmers"].pop()
    code, said = run(good, vi); assert code == 1 and "do not match in: glimmers" in said, said
    os.remove(f"{Y}/story.vi.json")

FOLDERS = ("blog-ca-nhan quan-ly-kho dat-ban cong-ty khach-hang nha-hang ban-hang dat-phong lich-hen quan-an cua-hang san-pham "
           "don-hang thanh-toan hoc-tap tin-tuc ghi-chu chi-tieu suc-khoe du-an-moi").split()
ORDINARY = ["Người lữ hành xem lại tin nhắn trước khi gửi.", "Tìm nguyên nhân trước, sửa sau.", "Đây là trang cá nhân của một người.",
            "Nhận xét rõ ràng giúp đi nhanh hơn.", "Công việc đều hơn từ tháng ba.", "Khách quen hỏi về cách đặt câu hỏi.",
            "Mỗi phần được kiểm tra hai lần.", "Kết quả quan trọng hơn tốc độ.", "Học từ lỗi cũ để không lặp lại.", "Sức mạnh đến từ việc nghỉ đúng lúc."]

def folder_names():
    """One part of a folder's name is not the name; the whole name still is."""
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); save("journey.json", journey.journey(2026))
    assert len(FOLDERS) == 20
    project(FOLDERS)
    for text in ORDINARY:
        try:
            made(dict(FALLS, lang="vi", headline=text))
        except share.Refused as e:
            raise AssertionError((text, share.check(dict(share.allowed_story(dict(FALLS, lang="vi", headline=text), 2026)), "")[0]))
    for name in FOLDERS:
        shutil.rmtree(f"{Y}/share", ignore_errors=True)
        for text in (f"Dự án {name} đã xong.", f"Dự án {name.replace('-', '')} đã xong."):
            save("story.json", dict(FALLS, lang="vi", headline=text))
            try:
                out = share.share(2026, ASK)
                assert set(out["look"]) & {name}, (name, text, out["look"])      # an everyday name is pointed out
                shutil.rmtree(f"{Y}/share")
            except share.Refused as e:
                assert "a project name" in [h["what"] for h in e.hits] and "word" not in json.dumps(e.hits), e.hits
    # Whoever worked in this skill's own folder has a project of its name: the titles the page proposes still pass.
    project(["year-with-ai", "Year With AI", "yearwithai"])
    assert not any("year" in n.casefold() for n in share.names()), share.names()
    proposed = [t for f in ("words.js", "words.vi.js") for t in re.findall(r"my(?:Year|Road): '([^']+)'", open(os.path.join(HERE, "..", "assets", "report", f), encoding="utf-8").read())]
    assert len(proposed) == 4
    for title in proposed:
        shutil.rmtree(f"{Y}/share", ignore_errors=True); save("story.json", FALLS)
        share.share(2026, dict(ASK, title=title))
    project(FOLDERS)
    # the check says which word to change
    save("story.json", dict(FALLS, lang="vi", headline="Trang blog cá nhân đã mở."))
    found = share.review(2026)[0]
    assert any('headline holds a project name, in "' in x and x.endswith('": change it') and "cá nhân" in x for x in found), found

def stale():
    """A story written before the facts were made again is noted, with the numbers that no longer match."""
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); facts = journey.journey(2026); save("journey.json", facts)
    good = ready(facts); good["lessons"][0]["why"] = "Rest came 4321 times."
    save("story.json", good)
    assert not any("older" in x for x in share.review(2026)[1])
    os.utime(f"{Y}/story.json", (1, 1))
    faults, notes = share.review(2026)
    assert not faults and "story.json is older than journey.json: the facts were made again after the story was written" in notes, notes
    assert "story.json: lessons l0: journey.json does not hold 4321 now" in notes, notes

def one_file():
    """The page as one file, made from the finished folder."""
    shutil.rmtree(DATA); make(DATA, "full"); save("journey.json", journey.journey(2026))
    # the page's lessons are still being rebuilt, so these also carry the old `text`
    en, vi = (dict(s, lessons=[dict(x, text=x["title"]) for x in s["lessons"]]) for s in (FALLS, FALLS_VI))
    save("story.vi.json", vi)
    save("story.json", en)
    share.share(2026, ASK)
    data = serve.one_file(f"{Y}/share/public"); text = data.decode()
    assert len(data) < 3 * 1024 * 1024
    assert FALLS["headline"] in text and FALLS_VI["headline"] in text and "data:font/ttf;base64," in text and "default-src 'none'" in text
    assert not re.search(r"""<(script|link|img)[^>]*\b(src|href)=["'](?!data:)""", text.split("const HELD")[0])
    for code in re.findall(r"data:text/javascript;base64,([A-Za-z0-9+/=]+)", text):
        assert not re.search(r"""(\bfrom\s*|\bimport\s*\(?\s*)['"]\./[\w.-]+\.js""", "\n".join(
            l for l in base64.b64decode(code).decode().splitlines() if not l.lstrip().startswith("//")))
    out = os.environ.get("ONE_FILE")
    if out:
        with open(out, "wb") as f:
            f.write(data)
    open_from_disk(data)

def open_from_disk(data):
    """In a browser, from file://, when node and a Chrome are there."""
    if not shutil.which("node"):
        return print("one file: no node, not opened in a browser")
    path = f"{DATA}/my-year-with-ai.html"
    with open(path, "wb") as f:
        f.write(data)
    r = subprocess.run(["node", os.path.join(HERE, "test_one_file.mjs"), path], capture_output=True, text=True, timeout=120,
                       env=dict(os.environ, HOME=REAL_HOME))
    assert r.returncode == 0, r.stdout + r.stderr
    print(r.stdout.strip())

def page(sample):
    """The files of the page are those its own files load."""
    site, real = DATA + "-site", share.SITE
    shutil.copytree(real, site)
    def add(name, text):
        with open(f"{site}/{name}", "a", encoding="utf-8") as f:
            f.write("\n" + text + "\n")
    try:
        share.SITE = site
        add("app.js", "import { road } from './road.js'")
        add("road.js", "export const road = 1\nimport './deep/a.js'")
        os.mkdir(f"{site}/deep"); add("deep/a.js", "const b = () => import('../deep/b.js')"); add("deep/b.js", "export const b = 2")
        add("unused.js", "export const u = 1")
        made(sample)
        names = files()
        assert {"public/road.js", "public/deep/a.js", "public/deep/b.js", "public/fonts/OFL.txt", "public/favicon.svg"} <= set(names), names
        assert "public/unused.js" not in names
        shutil.rmtree(f"{Y}/share")
        with open(f"{DATA}-site.js", "w") as f:
            f.write("export const x = 1\n")
        os.symlink(f"{DATA}-site.js", f"{site}/link.js")
        clean = open(f"{site}/road.js", encoding="utf-8").read()
        for ref in (f"../{os.path.basename(DATA)}-site.js", "/etc/hosts", "https://zebra.example/x.js", "./link.js", "./nothing.js", "bare"):
            add("road.js", f"import '{ref}'")
            refused(sample)
            with open(f"{site}/road.js", "w", encoding="utf-8") as f:
                f.write(clean)
    finally:
        share.SITE = real
        shutil.rmtree(site)
        if os.path.exists(f"{DATA}-site.js"):
            os.remove(f"{DATA}-site.js")

def words(sample):
    def change(path, value):
        s = copy.deepcopy(sample); at = s
        for k in path[:-1]:
            at = at[k]
        at[path[-1]] = value
        return s
    return change

def everyday_words():
    """A common word never counts by itself; in Vietnamese a word of two syllables is one word."""
    for text, lang in (("The guest was told what it costs.", "en"), ("Kết quả.", "vi")):
        assert all(w == 0 for k, (_, w) in share.units(text, lang).items() if " " not in k or lang == "vi"), (text, share.units(text, lang))
    assert share.units("Zebra in November.")["zebra"][1] == 2 and "november" not in share.units("Zebra in November.")
    assert share.numbers("Từ tháng 7, ngày 12.") == share.numbers("From March 14.") == set() and share.numbers("Đã 7 lần.") == {"7"}
    assert share.units("Bấm thanh toán.", "vi")["thanh toán"][1] == 2

def main():
    make(DATA, "full", "MCHB")      # four projects: client-zebra, garden, kite, lantern
    facts = journey.journey(2026); save("journey.json", dict(facts, secret_extra=MARKERS[0]))
    with open(os.path.join(HERE, "sample_story.json"), encoding="utf-8") as f:
        sample = json.load(f)
    sample["lessons"] = [lesson("l1", "Say the result first"), lesson("l2", "Ask for a check"), lesson("l3", "Keep the days of rest")]

    for answer in (True, False):                          # the story of the repo passes as it is
        made(sample, dict(ASK, stumbles=answer)); shutil.rmtree(f"{Y}/share")
    links(); lessons(); turns_and_questions(); share_parts(); conclusions(); chart_reads(); moments(); character(); own_name(); page(sample)
    change = words(sample)

    # R-32: no answer about stumbles, nothing is made
    for answer in (None, "yes", 1, 0):
        refused(sample, dict(ASK, stumbles=answer))
    refused(sample, {k: v for k, v in ASK.items() if k != "stumbles"})
    for bad in (["../s1"], ["s1/.."], ["nope"], "s1", [1]):
        refused(sample, dict(ASK, leave_out=bad))
    for bad in (None, ["days_on"], ["days_on"] * 3, ["days_on", "chats", "tools"], [[1], 2, 3]):
        refused(sample, dict(ASK, facts=bad))

    # attacks in the words: nothing is written, the item and line are named, the secret is not repeated
    attacks = [
        (["lessons", 0, "title"], KEY, "a login key"),
        (["lessons", 0, "say"], "password = hunter2hunter2", "a login key"),
        (["turns", 1, "text"], "The client-zebra site went live.", "a project name"),
        (["turns", 1, "text"], "The C-l-i-e-n-t Z-E-B-R-A site went live.", "a project name"),
        (["glimmers", 0, "text"], "Work on ClientZebra went well.", "a project name"),
        (["glimmers", 0, "text"], "Work on the Lan tern went well.", "a project name"),
        (["glimmers", 0, "title"], "G\u00e4rden", "a project name"),
        (["headline"], "<script>alert(1)</script>", "HTML"),
        (["headline"], "Write to " + MARKERS[1], "an e-mail address"),
        (["lessons", 0, "better"], "See https://zebra.example/x", "a web address"),
        (["lessons", 0, "weak"], "See zebra.com today.", "a web address"),
        (["questions", 0], "Why is /Users/zoe/work open?", "a path or file name"),
        (["questions", 0], "Read secrets.env first.", "a path or file name"),
        (["lessons", 0, "happened"], "The box is 10.0.12.7 now.", "an IP address"),
        (["months", 0, "text"], "Call +84 912 345 678.", "a phone or other long number"),
        (["headline"], "A\u200bB", "a control or hidden character"),
        (["headline"], "A\nB", "a control or hidden character"),
        (["headline"], "word " * 60, "words that are too long"),
        (["stumbles", 0, "lesson"], KEY, "a login key"),
        (["conclusion", "good"], dict(title="Proof", text="Good.", chart=dict(kind="count", value=3, unit="client zebra")), "a project name"),
        (["lessons", 0, "id"], "client-zebra", "a project name"),
    ]
    for path, value, what in attacks:
        try:
            e = refused(change(path, value))
        except AssertionError:
            raise AssertionError((path, value))
        assert what in [h["what"] for h in e.hits], (path, value, e.hits)
        said = str(e) + json.dumps(e.hits)
        assert not any(m.lower() in said.lower() for m in MARKERS + ([value] if isinstance(value, str) else [])), said
        if path[-1] != "id" and isinstance(value, str):
            line = e.hits[0]["line"]
            assert line and json.dumps(value) in open(f"{Y}/story.json").read().splitlines()[line - 1], (path, line)
    e = refused(sample, dict(ASK, title="client zebra"))
    assert e.hits == [dict(item="title", line=None, what="a project name")], e.hits
    refused(change(["lessons", 0, "chart"], dict(kind="count", value="9", unit="x")))

    # T-9, R-33: only allowed parts; markers in the private files are not in the page
    story = change(["private_warning"], "Replace the key " + KEY)
    story["extra"] = MARKERS[0]; story["lessons"][0]["note"] = MARKERS[1]
    story["glimmers"][0]["chart"] = dict(kind="share", value=17, of=100, unit="messages", file=MARKERS[0])
    out = made(story)
    for m in MARKERS + ["claude-code", "codex", "secret_extra"]:
        assert m not in shared(), m
    d = json.loads(shared("data.json"))
    assert d["shared"] is True and d["covered"]["tools"] == [] and set(d["road"]["busiest"]) == {"date"}
    for part in ("days", "weeks"):
        assert all(len(x) == 2 and type(x[1]) is int and 0 <= x[1] <= 5 for x in d[part]) and len(d[part]) == len(facts[part])
    assert d["cover"] == dict(title="My road", facts=[dict(key="days_on", value=facts["road"]["days_on"]),
        dict(key="longest_walk", value=facts["road"]["longest_walk"]["days"]), dict(key="chats", value=facts["chats"])])
    assert out["see"]["story"]["private_warning"] is None and any(x["item"] == "private warning" for x in out["left_out"])
    assert len(out["see"]["story"]["stumbles"]) == len(sample["stumbles"]) and out["hits"] == []

    # the folder is one that can be built
    names = files()
    assert "public/index.html" in names and "src/index.js" in names and "src/look.json" not in names
    assert len(names) <= 500 and sum(os.path.getsize(f"{Y}/share/{n}") for n in names) <= 5 * 1024 * 1024
    assert all(os.path.getsize(f"{Y}/share/{n}") for n in names)
    assert not any("__pycache__" in n or any(p.startswith(".") for p in n.split("/")) for n in names)
    for n in names:
        if n.endswith((".html", ".js", ".css")):
            text = open(f"{Y}/share/{n}", encoding="utf-8").read()
            assert not re.search(r"""(src|href)=["'](/|https?:)|url\(\s*["']?(/|https?:)|(from|import|fetch\()\s*\(?["'](/|https?:)""", text), n
            for target in re.findall(r"""^import .*?from\s+["']\./([^"']+)["']""", text, re.M):
                assert "public/" + target in names, target

    # a failed run leaves the page that was there
    before = shared()
    save("story.json", change(["headline"], KEY))
    try:
        share.share(2026, ASK); raise AssertionError("accepted")
    except share.Refused:
        assert shared() == before
    shutil.rmtree(f"{Y}/share")

    # T-11: stumbles off, or one left out, are missing from the files
    out = made(FALLS, dict(ASK, stumbles=False))
    text = shared("story.json"); s = json.loads(text)
    for x in FALLS["stumbles"]:
        for k in ("title", "text", "lesson"):
            assert x[k].rstrip(".").lower() not in text.lower(), x[k]
    assert s["stumbles"] == [] and "stumbles" not in s["findings"] and "gap" not in s["conclusion"]
    assert "what done means" not in text.lower() and {"stumbles s1", "stumbles s2", "conclusion gap"} <= {x["item"] for x in out["left_out"]}
    made(FALLS, dict(ASK, leave_out=["s2", "g1"]))
    text = shared("story.json"); s = json.loads(text)
    assert [x["id"] for x in s["stumbles"]] == ["s1"] and "what done means" not in text
    assert "asked for a test before moving on" not in text and "glimmers" not in s["findings"]
    made(FALLS, dict(ASK, leave_out=["t1"]))
    assert "The long rebuild" not in shared() and len(json.loads(shared("story.json"))["stumbles"]) == 2

    # T-12: who may start a share
    shutil.rmtree(f"{Y}/share"); save("story.json", sample)
    server = serve.make_server(2026, 0); threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port; host = f"127.0.0.1:{port}"

    def call(method, path, body=None, headers={}, length=None):
        c = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
        c.putrequest(method, path, skip_host=True, skip_accept_encoding=True)
        h = dict({"Host": host}, **headers)
        if body is not None:
            h.setdefault("Content-Length", str(len(body) if length is None else length))
        for k, v in h.items():
            if v is not None:
                c.putheader(k, v)
        c.endheaders(body)
        r = c.getresponse(); data = r.read(); c.close()
        return r.status, data

    token = json.loads(call("GET", "/token.json")[1])["token"]
    assert call("GET", "/token.json", headers={"Host": "evil.example"})[0] == 403
    assert call("GET", "/data.json", headers={"Host": "evil.example"})[0] == 403
    good = {"Origin": f"http://{host}", "Content-Type": "application/json", "X-Share-Token": token}
    body = json.dumps(ASK).encode()
    for change_, status in ((dict(Host="evil.example"), 403), (dict(Host=None), 403), (dict(Origin="http://evil.example"), 403),
                            (dict(Origin="null"), 403), (dict(Origin=None), 403), (dict(Origin=f"http://localhost:{port}"), 403),
                            ({"X-Share-Token": None}, 403), ({"X-Share-Token": "x" * 43}, 403), ({"Content-Type": "text/plain"}, 415),
                            ({"Content-Length": "-1"}, 411)):
        got = call("POST", "/share", body, dict(good, **change_))[0]
        assert got == status, (change_, got)
    assert call("POST", "/share", b"", good, length=5 * 1024 * 1024 + 1)[0] == 413
    assert call("POST", "/share", b"[" * 100000, good)[0] in (400, 422)
    assert call("POST", "/share", b"not json", good)[0] == 400
    assert call("POST", "/other", body, good)[0] == 404
    assert call("POST", "/share", json.dumps(dict(ASK, stumbles=None)).encode(), good)[0] == 422
    assert not os.path.exists(f"{Y}/share")
    status, data = call("POST", "/share", json.dumps(dict(ASK, folder="/tmp/elsewhere", path="../x")).encode(), good)
    answer = json.loads(data)
    assert status == 200 and answer["ok"] and answer["folder"] == f"{Y}/share" and set(answer["see"]) == {"data", "story"}, data[:300]
    # the preview of the shared page, and the page as one file: same names allowed, only the folder's files
    status, data = call("GET", "/share/?world=night")
    assert status == 200 and data == open(f"{Y}/share/public/index.html", "rb").read()
    assert json.loads(call("GET", "/share/data.json")[1])["shared"] is True
    assert call("GET", "/share/token.json")[0] == 404
    for path in ("/share/", "/share/data.json", "/callback"):
        assert call("GET", path, headers={"Host": "evil.example"})[0] == 403, path
    for path in ("/share/../journey.json", "/share/%2e%2e/%2e%2e/journey.json", "/share/..%2f..%2fjourney.json", "/share/src/index.js"):
        assert call("GET", path)[0] in (301, 404), path
    os.symlink(f"{os.environ['GIT_CONFIG_GLOBAL']}", f"{Y}/share/public/out.txt")
    assert call("GET", "/share/out.txt")[0] == 404
    for path in ("/share.zip", "/share.html", "/published.json"):      # nothing is downloaded any more
        assert call("GET", path)[0] == 404, path
    shutil.rmtree(f"{Y}/share")
    assert call("GET", "/share/data.json")[0] == 404
    server.shutdown(); server.server_close()

    # other kinds of history; hours of the week are shared as levels
    for kind in ("short", "nocode"):
        shutil.rmtree(DATA); make(DATA, kind); save("journey.json", journey.journey(2026)); made(sample)
    one = journey.journey(2026)
    one["week_hours"] = [[7] * 24] * 7
    assert share.shared_facts(one)["week_hours"] == [[5] * 24] * 7
    everyday_words(); one_day_counts(); review(); vietnamese(); two_languages(); before_the_page(); about_links(); folder_names(); stale(); one_file()
    print("share: all checks passed")

if __name__ == "__main__":
    try:
        main()
    finally:
        for folder in (DATA, DATA + "-home"):
            shutil.rmtree(folder, ignore_errors=True)
