"""Sharing (T-9 to T-12), on invented data. Usage: python3 test_share.py"""
import base64, collections, copy, glob, http.client, io, json, os, re, shutil, subprocess, sys, tempfile, threading, zipfile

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
                  wisdom="Say what done means: only 29 of 100 requests did."),
    turns=[dict(id="t1", date="2026-03-04", week="2026-03-02", title="The long rebuild", text="Old code was removed.")],
    months=[], glimmers=[dict(id="g1", title="Asked for proof", text="In 48 chats the traveller asked for a test before moving on.")],
    stumbles=[dict(id="s1", title="The same bridge", text="7 chats came back to one payment problem.", lesson="Find the cause first."),
              dict(id="s2", title="Short orders", text="71 of 100 requests did not say what done means.",
                   lesson="End each request with the result you expect.")],
    lessons=[dict(id="l1", text="Say what done means."), dict(id="l2", text="Keep rest days.")],
    goals=[dict(id="o1", title="Say what done means", to="40 of 100", **{"from": "29 of 100"}),
           dict(id="o2", title="Plan first", to="15 of 100", **{"from": "12 of 100"})],
    questions=[], carry=[])

def links():
    """`about` names the stumble a part came from."""
    plain = json.loads(json.dumps(FALLS))
    out = made(plain, dict(ASK, stumbles=False)); s = json.loads(shared("story.json"))
    assert [x["id"] for x in s["goals"]] == ["o2"] and [x["id"] for x in s["lessons"]] == ["l2"] and out["similar"] == []
    assert not {"gap", "next"} & set(s["conclusion"]) and "wisdom" not in s["findings"]

    tied = json.loads(json.dumps(FALLS))
    tied["lessons"][0]["about"] = tied["goals"][0]["about"] = ["s1"]    # says s1, reads like s2
    tied["turns"][0]["about"] = ["s1"]
    tied["lessons"][1]["about"] = ["s2"]
    tied["goals"][1]["about"] = ["s1", "s2"]
    tied["conclusion"]["next"] = dict(title="Name results", text="Name the result.", about=["s2"])
    tied["findings"]["wisdom"] = dict(text="Rest is kept.", about=["s2"])
    out = made(tied, dict(ASK, leave_out=["s2"])); text = shared("story.json"); s = json.loads(text)
    why = {x["item"]: x["why"] for x in out["left_out"]}
    for item in ("lessons l2", "goals o2", "conclusion next", "findings wisdom"):
        assert "about stumble s2" in why[item], (item, why)
    assert "turns t1" not in why and '"about"' not in text + json.dumps(out["see"])
    assert [x["id"] for x in s["lessons"]] == ["l1"] and [x["id"] for x in s["goals"]] == ["o1"]   # like s2, but kept
    assert out["similar"] == [dict(item="lessons l1", like="stumbles s2"), dict(item="goals o1", like="stumbles s2")], out["similar"]
    out = made(tied); s = json.loads(shared("story.json"))
    assert s["findings"]["wisdom"] == "Rest is kept." and s["conclusion"]["next"] == dict(title="Name results", text="Name the result.")
    assert '"about"' not in shared("story.json") and out["similar"] == []
    out = made(tied, dict(ASK, stumbles=False))
    assert {"turns t1", "lessons l2", "goals o2", "conclusion next", "findings wisdom"} <= {x["item"] for x in out["left_out"]}
    shutil.rmtree(f"{Y}/share")
    for bad in (["s9"], ["g1"], "s1", [1], ["../s1"]):
        refused(dict(FALLS, lessons=[dict(id="l1", text="Rest.", about=bad)]))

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
    out = made(dict(FALLS, private_warning=w, headline=w, carry=[w], lessons=[dict(id="l9", text="Remember the zebra payment key.")]))
    assert not re.search("payment key", shared("story.json")) and out["see"]["story"]["carry"] == []

    # M1: with stumbles off the person reads what is left; the title is compared too
    st = dict(FALLS, headline="Payment broke again in 7 chats.", months=[dict(month="2026-05", text="The payment problem returned.")])
    out = made(st, dict(ASK, stumbles=False))
    asked = {x["item"]: x for x in out["ask"]}
    assert asked["headline"]["why"] == ["7", "payment"] and asked["months 2026-05"]["why"] == ["payment", "problem"], asked
    assert "conclusion good" not in asked and "lessons l2" not in asked and out["more"] == 0, asked
    assert made(st)["ask"] == []
    reworded = dict(FALLS, headline="Payment broke again in 7 chats.",            # the review's case M1
        turns=[dict(FALLS["turns"][0], title="Payment trouble", text="One payment bug came back 7 times.")],
        months=[dict(month="2026-05", text="The payment problem returned in 7 chats.")],
        conclusion=dict(next=dict(title="Find cause", text="Find why payment breaks.", chart=dict(kind="count", value=7, unit="chats"))),
        findings={})
    out = made(reworded, dict(ASK, stumbles=False))
    assert {x["item"] for x in out["ask"]} == {"headline", "turns t1", "months 2026-05", "conclusion next"}, out["ask"]
    # a small count, a year, "of 100" and one shared word are not enough; at most 8, most alike first
    quiet = dict(FALLS, headline="In 2026 the traveller saved 2 of 100 payment files.", conclusion={}, findings={}, turns=[],
                 glimmers=[], lessons=[], goals=[])
    assert made(quiet, dict(ASK, stumbles=False))["ask"] == []
    many = dict(quiet, months=[dict(month=f"2026-{m:02}", text="There were 71 files.") for m in range(1, 11)],
                headline="The payment problem came back in 71 of 7 chats.")
    out = made(many, dict(ASK, stumbles=False))
    assert len(out["ask"]) == 8 and out["more"] == 3 and out["ask"][0]["item"] == "headline", out
    shutil.rmtree(f"{Y}/share")
    for title in (FALLS["stumbles"][1]["text"], "Short orders"):
        e = refused(st, dict(ASK, stumbles=False, title=title)); assert e.hits[0]["item"] == "title"

    # L2: a unit of a chart alone removes nothing
    share_of = dict(kind="share", value=5, of=100, unit="of 100 requests")
    made(dict(FALLS, stumbles=[dict(id="s1", title="Short", text="Orders were short.", chart=share_of)],
              lessons=[dict(id="l2", text="Keep rest days.", chart=share_of)]), dict(ASK, stumbles=False))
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
        strengths=[part("g9", "Asks proof", "Proof was asked in 48 chats.", chart=dict(kind="count", value=48, unit="chats"))],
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
                  wisdom="Nói rõ thế nào là xong: chỉ 29 trên 100 yêu cầu làm vậy."),
    turns=[dict(id="t1", date="2026-03-04", week="2026-03-02", title="Cuộc xây lại", text="Mã cũ đã được bỏ đi.")],
    months=[], glimmers=[dict(id="g1", title="Xin bằng chứng", text="Trong 48 cuộc, người lữ hành xin kiểm thử trước.")],
    stumbles=[dict(id="s1", title="Cây cầu cũ", text="7 cuộc quay lại cùng một lỗi thanh toán.", lesson="Tìm nguyên nhân trước."),
              dict(id="s2", title="Lời dặn ngắn", text="71 trên 100 yêu cầu không nói thế nào là xong.",
                   lesson="Kết thúc mỗi yêu cầu bằng kết quả bạn mong.")],
    lessons=[dict(id="l1", text="Nói rõ thế nào là xong."), dict(id="l2", text="Giữ ngày nghỉ.")],
    goals=[dict(id="o1", title="Nói thế nào là xong", to="40 trên 100", **{"from": "29 trên 100"}),
           dict(id="o2", title="Lập kế hoạch trước", to="15 trên 100", **{"from": "12 trên 100"})],
    questions=[], carry=[])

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
    assert len(items) == len(set(items)) and {"stumbles s1", "conclusion gap", "goals o1", "lessons l1"} <= set(items), items
    assert "thế nào là xong" not in shared("story.vi.json")
    shutil.rmtree(f"{Y}/share")
    out = made(en, dict(ASK, leave_out=["s1", "g1"]))
    b = json.loads(shared("story.vi.json")); assert [x["id"] for x in b["stumbles"]] == ["s2"] and b["glimmers"] == []
    shutil.rmtree(f"{Y}/share")

    # a part that only the Vietnamese words give away: it is shown in the main language, and says so
    save("story.vi.json", dict(FALLS_VI, turns=[dict(FALLS_VI["turns"][0], text="Lỗi thanh toán cứ quay lại.")]))
    out = made(en, dict(ASK, stumbles=False))
    asked = {x["item"]: x for x in out["ask"]}
    assert asked["turns t1"]["lang"] == "vi" and asked["turns t1"]["text"] == "The long rebuild. Old code was removed.", asked
    shutil.rmtree(f"{Y}/share")

    # the checks run on both
    for text, what in (("Quillby đã làm.", "your own name"), (KEY, "a login key")):
        save("story.vi.json", dict(FALLS_VI, headline=text))
        e = refused(en); assert [(h["what"], h["lang"]) for h in e.hits] == [(what, "vi")], e.hits

    # both must have the same ids, dates, charts and links
    chart = dict(kind="count", value=7, unit="lần")
    for change in (dict(lessons=FALLS_VI["lessons"][:1]), dict(turns=[dict(FALLS_VI["turns"][0], date="2026-03-05")]),
                   dict(glimmers=[dict(FALLS_VI["glimmers"][0], chart=chart)]),
                   dict(lessons=[dict(FALLS_VI["lessons"][0], about=["s2"]), FALLS_VI["lessons"][1]])):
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
    return dict(headline="The traveller learned to plan first.",
        conclusion={k: dict(words, chart=chart) for k in ("good", "gap", "next")}, private_warning=None,
        turns=[item(f"t{i}", date="2026-03-04", week="2026-03-02", **words) for i in range(3)],
        months=[dict(month=m["month"], text="A quiet month.") for m in journey_facts["months"]],
        glimmers=[item(f"g{i}", **words) for i in range(3)], stumbles=[item(f"s{i}", lesson="Look first.", **words) for i in range(2)],
        lessons=[item(f"l{i}", text="Rest is kept.") for i in range(3)], questions=["What was checked?"] * 3,
        goals=[item(f"o{i}", title="Plan", to="88 of 100", **{"from": "none yet"}) for i in range(2)], carry=["Show the result."] * 2,
        character=dict(strengths=[item(f"k{i}", chart=chart, **words) for i in range(3)],
                       weaknesses=[item(f"w{i}", chart=chart, **words) for i in range(3)],
                       advice=[item(f"a{i}", **{"for": f"w{i}"}, **words) for i in range(3)]))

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
    bad = copy.deepcopy(good)
    bad["headline"] = "word " * 11; del bad["conclusion"]["gap"]; bad["months"].pop(); bad["character"]["advice"].pop()
    bad["lessons"][0]["text"] = "The garden grew in 4321 steps."
    code, said = run(bad)
    for line in ("headline is too long", "conclusion gap is missing", f"months {facts['months'][-1]['month']} is missing", "weaknesses w2 has no advice",
                 "advice: 2 given, 3 wanted", "lessons l0: say where 4321 comes from, or take it out", "lessons l0 text holds a project name"):
        assert line in said, (line, said)
    assert code == 1 and "story.json" in said
    # a number no file gives is a note, apart from the faults, and does not stop the page
    noted = copy.deepcopy(good); noted["lessons"][0]["text"] = "Rest came 4321 times."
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
    noted["lessons"][0]["text"] = "Seen 29 and 71 times; 14.5 and 85.5 of 100; 171 talked."      # marks
    noted["lessons"][1]["text"] = "Seen 5151 times, 28.6 and 29 and 71; 3000 made."             # scores, code
    assert run(noted) == (0, "The story is ready.\n"), run(noted)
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
    # the check says which word to change
    save("story.json", dict(FALLS, lang="vi", headline="Trang blog cá nhân đã mở."))
    found = share.review(2026)[0]
    assert any('headline holds a project name, in "' in x and x.endswith('": change it') and "cá nhân" in x for x in found), found

def stale():
    """A story written before the facts were made again is noted, with the numbers that no longer match."""
    shutil.rmtree(DATA); make(DATA, "full", "MCHB"); facts = journey.journey(2026); save("journey.json", facts)
    good = ready(facts); good["lessons"][0]["text"] = "Rest came 4321 times."
    save("story.json", good)
    assert not any("older" in x for x in share.review(2026)[1])
    os.utime(f"{Y}/story.json", (1, 1))
    faults, notes = share.review(2026)
    assert not faults and "story.json is older than journey.json: the facts were made again after the story was written" in notes, notes
    assert "story.json: lessons l0: journey.json does not hold 4321 now" in notes, notes

def one_file():
    """The page as one file, made from the finished folder."""
    shutil.rmtree(DATA); make(DATA, "full"); save("journey.json", journey.journey(2026)); save("story.vi.json", FALLS_VI)
    server = serve.make_server(2026, 0); threading.Thread(target=server.serve_forever, daemon=True).start()
    def get(path, host=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=20)
        c.request("GET", path, headers={"Host": host} if host else {}); r = c.getresponse(); data = r.read(); c.close()
        return r.status, data, dict(r.getheaders())
    save("story.json", FALLS)
    assert get("/share.html")[0] == 404
    share.share(2026, ASK)
    assert get("/share.html", "evil.example")[0] == 403
    status, data, head = get("/share.html"); text = data.decode()
    assert status == 200 and head["Content-Disposition"] == 'attachment; filename="my-year-with-ai.html"' and len(data) < 3 * 1024 * 1024
    assert FALLS["headline"] in text and FALLS_VI["headline"] in text and "data:font/ttf;base64," in text and "default-src 'none'" in text
    assert not re.search(r"""<(script|link|img)[^>]*\b(src|href)=["'](?!data:)""", text.split("const HELD")[0])
    for code in re.findall(r"data:text/javascript;base64,([A-Za-z0-9+/=]+)", text):
        assert not re.search(r"""(\bfrom\s*|\bimport\s*\(?\s*)['"]\./[\w.-]+\.js""", "\n".join(
            l for l in base64.b64decode(code).decode().splitlines() if not l.lstrip().startswith("//")))
    server.shutdown(); server.server_close()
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

def main():
    make(DATA, "full", "MCHB")      # four projects: client-zebra, garden, kite, lantern
    facts = journey.journey(2026); save("journey.json", dict(facts, secret_extra=MARKERS[0]))
    with open(os.path.join(HERE, "sample_story.json"), encoding="utf-8") as f:
        sample = json.load(f)
    for answer in (True, False):                          # the story of the repo passes as it is
        made(sample, dict(ASK, stumbles=answer)); shutil.rmtree(f"{Y}/share")
    links(); character(); own_name(); page(sample)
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
        (["goals", 0, "title"], KEY, "a login key"),
        (["goals", 0, "title"], "password = hunter2hunter2", "a login key"),
        (["turns", 1, "text"], "The client-zebra site went live.", "a project name"),
        (["turns", 1, "text"], "The C-l-i-e-n-t Z-E-B-R-A site went live.", "a project name"),
        (["glimmers", 0, "text"], "Work on ClientZebra went well.", "a project name"),
        (["glimmers", 0, "text"], "Work on the Lan tern went well.", "a project name"),
        (["glimmers", 0, "title"], "G\u00e4rden", "a project name"),
        (["headline"], "<script>alert(1)</script>", "HTML"),
        (["headline"], "Write to " + MARKERS[1], "an e-mail address"),
        (["lessons", 0, "text"], "See https://zebra.example/x", "a web address"),
        (["lessons", 0, "text"], "See zebra.com today.", "a web address"),
        (["questions", 0], "Why is /Users/zoe/work open?", "a path or file name"),
        (["carry", 0], "Read secrets.env first.", "a path or file name"),
        (["carry", 0], "The box is 10.0.12.7 now.", "an IP address"),
        (["months", 0, "text"], "Call +84 912 345 678.", "a phone or other long number"),
        (["headline"], "A\u200bB", "a control or hidden character"),
        (["headline"], "A\nB", "a control or hidden character"),
        (["headline"], "word " * 60, "words that are too long"),
        (["stumbles", 0, "lesson"], KEY, "a login key"),
        (["conclusion", "good"], dict(title="Proof", text="Good.", chart=dict(kind="count", value=3, unit="client zebra")), "a project name"),
        (["goals", 0, "id"], "client-zebra", "a project name"),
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
    refused(change(["goals", 0, "chart"], dict(kind="count", value="9", unit="x")))

    # T-9, R-33: only allowed parts; markers in the private files are not in the page
    story = change(["private_warning"], "Replace the key " + KEY)
    story["extra"] = MARKERS[0]; story["goals"][0]["note"] = MARKERS[1]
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
    for path in ("/share/", "/share/data.json", "/share.zip"):
        assert call("GET", path, headers={"Host": "evil.example"})[0] == 403, path
    for path in ("/share/../journey.json", "/share/%2e%2e/%2e%2e/journey.json", "/share/..%2f..%2fjourney.json", "/share/src/index.js"):
        assert call("GET", path)[0] in (301, 404), path
    os.symlink(f"{os.environ['GIT_CONFIG_GLOBAL']}", f"{Y}/share/public/out.txt")
    assert call("GET", "/share/out.txt")[0] == 404
    status, data = call("GET", "/share.zip")
    z = zipfile.ZipFile(io.BytesIO(data))
    real = [n for n in files() if not os.path.islink(f"{Y}/share/{n}")]
    assert status == 200 and sorted(z.namelist()) == real and "public/index.html" in real
    assert all(i.date_time == (1980, 1, 1, 0, 0, 0) and not i.filename.startswith(("/", ".")) and ".." not in i.filename for i in z.infolist())
    assert all(z.read(n) == open(f"{Y}/share/{n}", "rb").read() for n in real) and DATA.encode() not in data
    assert call("GET", "/share.zip")[1] == data                 # the same folder gives the same file
    shutil.rmtree(f"{Y}/share")
    assert call("GET", "/share.zip")[0] == 404 and call("GET", "/share/data.json")[0] == 404
    server.shutdown(); server.server_close()

    # other kinds of history; hours of the week are shared as levels
    for kind in ("short", "nocode"):
        shutil.rmtree(DATA); make(DATA, kind); save("journey.json", journey.journey(2026)); made(sample)
    one = journey.journey(2026)
    one["week_hours"] = [[7] * 24] * 7
    assert share.shared_facts(one)["week_hours"] == [[5] * 24] * 7
    one_day_counts(); review(); vietnamese(); two_languages(); before_the_page(); folder_names(); stale(); one_file()
    print("share: all checks passed")

if __name__ == "__main__":
    try:
        main()
    finally:
        for folder in (DATA, DATA + "-home"):
            shutil.rmtree(folder, ignore_errors=True)
