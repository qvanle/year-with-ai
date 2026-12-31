"""Publishing, against a pretend RotexAI on loopback, on invented data. Usage: python3 test_publish.py"""
import base64, contextlib, glob, http.client, io, json, os, shutil, signal, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ["YEAR_WITH_AI_DATA"] = tempfile.mkdtemp()
os.environ["HOME"] = os.path.join(DATA + "-home", "quillby")
os.environ["GIT_CONFIG_GLOBAL"] = os.path.join(os.environ["HOME"], ".gitconfig")
os.makedirs(os.environ["HOME"])
sys.path[:0] = [HERE, os.path.join(os.path.dirname(HERE), "scripts")]
sys.dont_write_bytecode = True
from make_sample import make
from pretend_rotexai import Pretend
import journey, publish, serve, share
share.full_name = lambda: "Orla Penhallow"     # never the real account's name

Y = f"{DATA}/2026"
KEPT = f"{Y}/published.json"
DRAWN = dict(sky="day", lang="en", type=dict(code="MCHR"))
PNG = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 64).decode()
START = dict(name="My road", facts=["120 days on the road", "9 days longest walk", "40 chats"], image=PNG, drawn=DRAWN, lang="en")
SAID = []                                   # every answer the page or the browser got
rotexai = Pretend()
opened = []

def browse(url):
    """The person's browser: signs in and comes back, unless a test says nobody does."""
    opened.append(url)
    if not rotexai.mode.get("nobody"):
        def go():
            with contextlib.suppress(urllib.error.URLError):
                SAID.append(urllib.request.urlopen(url, timeout=10).read().decode())
        threading.Thread(target=go, daemon=True).start()
publish.open_browser = browse

def call(method, path, body=None, headers={}, host=None):
    c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=20)
    c.putrequest(method, path, skip_host=True, skip_accept_encoding=True)
    h = dict({"Host": host or HOST}, **headers)
    if body is not None:
        h["Content-Length"] = str(len(body))
    for k, v in h.items():
        if v is not None:
            c.putheader(k, v)
    c.endheaders(body)
    r = c.getresponse(); data = r.read().decode(); c.close()
    SAID.append(data)
    return r.status, data

RUN = [""]                                  # what the page keeps from its press

def post(path, value=None):
    if path == "start" and value and "mark" not in value:           # as the page sends what it got from "Prepare"
        value = dict(value, mark=serve.mark_of(serve.one_file(f"{Y}/share/public"))) if os.path.isdir(f"{Y}/share") else value
    status, data = call("POST", "/publish/" + path, json.dumps(dict({"run": RUN[0]}, **(value or {}))).encode(), GOOD)
    answer = json.loads(data)
    if answer.get("run"):
        RUN[0] = answer["run"]
    return status, answer

def until(test, what="", seconds=20):
    end = time.time() + seconds
    while time.time() < end:
        view = post("status")[1]
        if test(view):
            return view
        time.sleep(0.02)
    raise AssertionError(f"timed out: {what}: {view}")

def run(yes=("account", "project", "shared", "access", "publish", "cover"), project=None, start=START):
    """Press the button, answer the questions, and give the last view with the questions asked."""
    status, view = post("start", start)
    assert status == 200 and view["ok"], view
    asked = []
    while True:
        view = until(lambda v: v["state"] != "running" or "question" in v, "a question or the end")
        if view["state"] != "running":
            worker.thread.join(10)
            return view, asked
        q = view["question"]; asked += [q] if q["kind"] != "account" else []
        yes_ = q["kind"] in yes or q["kind"] == "account"
        post("answer", dict(id=q["id"], yes=yes_, project=project))

def asked_of(kind=None):
    """The next question after the account one, which is answered yes."""
    while True:
        q = until(lambda v: "question" in v, kind or "a question")["question"]
        if q["kind"] != "account":
            assert kind in (None, q["kind"]), q
            return q
        post("answer", dict(id=q["id"], yes=True))
        until(lambda v: v.get("question", {}).get("id") != q["id"])

def fresh(**mode):
    rotexai.reset(mode)
    with contextlib.suppress(FileNotFoundError):
        os.remove(KEPT)

def kept():
    with open(KEPT) as f:
        return json.load(f)

def failed(code, **how):
    view, asked = run(**how)
    assert view["state"] == "failed" and view["code"] == code, view
    return view

def done(**how):
    view, asked = run(**how)
    assert view["state"] == "done", view
    return view, [q["kind"] for q in asked]

def first_and_second():
    fresh(expires=30)                       # under a minute left: renewed before every call
    view, asked = done()
    assert asked == ["access", "publish"]
    app = rotexai.objects[0]
    assert view["url"] == f"{rotexai.base}/site/{app['id']}/" and view["cover"] is True and view["unchanged"] is False
    assert view["open"] == f"{rotexai.base}/#/project/{rotexai.projects[0]['project_id']}/apps/{app['id']}/publish"
    assert app["page"] == serve.one_file(f"{Y}/share/public").decode() and app["name"] == "My road"
    assert app["description"] == " · ".join(START["facts"]) and app["live"] == "v1.0.0"
    assert rotexai.cover == dict(object_id=app["id"], title="My road", description=app["description"], facts=START["facts"],
                                 kind="year-with-ai", image_base64=PNG, image_type="image/png")
    assert rotexai.calls == ["catalog_list_projects", "catalog_create_project", "catalog_create_object", "runtime_workspace_open",
        "runtime_workspace_write", "runtime_git_commit", "runtime_git_tag", "catalog_set_access", "catalog_publish_app",
        "catalog_set_app_cover", "catalog_list_members"], rotexai.calls
    assert [a["action"] for a in rotexai.answers] == ["accept", "accept"] and len(rotexai.revoked) == 1
    assert kept() == dict(rotexai=rotexai.address, client_id=kept()["client_id"], project_id=rotexai.projects[0]["project_id"],
                          object_id=app["id"], url=view["url"], tag="v1.0.0", approved=True, name="My road", account=kept()["account"],
                          cover=publish.cover_mark(START))
    assert post("status")[1]["published"] == view["url"]

    # again with nothing new: no question, the same number
    del rotexai.calls[:]
    again, asked = done()
    assert asked == [] and again["unchanged"] is True and again["url"] == view["url"] and kept()["tag"] == "v1.0.0"
    assert "catalog_create_object" not in rotexai.calls and "catalog_set_access" not in rotexai.calls
    # the page changed: one question, the next number, the same app and address, and no new app registration
    changed = dict(START)
    with open(f"{Y}/share/public/style.css", "a") as f:
        f.write("/* changed */")
    new, asked = done(start=changed)
    assert asked == ["publish"] and kept()["tag"] == "v1.0.1" and new["url"] == view["url"] and new["unchanged"] is False
    assert len(rotexai.objects) == 1 and len(rotexai.projects) == 1 and rotexai.registered == 1
    # next year: the same sign-in app and project, a new app
    before = kept()
    os.makedirs(f"{DATA}/2025", exist_ok=True)
    os.rename(KEPT, f"{DATA}/2025/published.json")
    done(start=dict(START, name="Another year"))
    assert kept()["client_id"] == before["client_id"] and kept()["project_id"] == before["project_id"] and kept()["object_id"] != before["object_id"]
    shutil.rmtree(f"{DATA}/2025")
    # an app removed on RotexAI is made again
    rotexai.objects.clear()
    done()
    assert len(rotexai.objects) == 1

    fresh(no_cover=True)
    view, _ = done()
    assert "cover" not in view and rotexai.cover is None
    fresh(cover_fails=True)
    assert done()[0]["cover"] is False
    # others read the app already: RotexAI asks about the cover, and a no keeps the old one while the publish counts
    fresh(open=True)
    view, asked = done()
    assert asked == ["access", "publish", "cover"] and view["cover"] is True and rotexai.cover
    fresh(open=True)
    view, asked = done(yes=("access", "publish"))
    assert asked == ["access", "publish", "cover"] and view["cover"] == "kept" and rotexai.cover is None, view
    assert rotexai.objects[0]["live"] == "v1.0.0" and kept()["url"] == view["url"]
    assert rotexai.answers[-1] == {"action": "decline"}
    fresh(open=True)                                        # stopped at that question: the page is up all the same
    post("start", START)
    for kind in ("access", "publish"):
        q = asked_of(kind)
        post("answer", dict(id=q["id"], yes=True))
        until(lambda v: v.get("question", {}).get("id") != q["id"])
    q = asked_of("cover")
    assert q["message"].startswith("Change the cover of My road?")
    post("cancel"); worker.thread.join(10)
    view = post("status")[1]
    assert view["state"] == "done" and view["cover"] == "kept" and rotexai.cover is None, view
    # the same cover again sends nothing and asks nothing, whatever the bytes of the picture; a no is not remembered
    fresh(open=True)
    done()
    del rotexai.calls[:]
    view, asked = done(start=dict(START, image=base64.b64encode(b"\x89PNG\r\n\x1a\nother bytes").decode()))
    assert asked == [] and "cover" not in view and "catalog_set_app_cover" not in rotexai.calls, (view, asked)
    night = dict(START, drawn=dict(DRAWN, sky="night"))
    for _ in range(2):
        view, asked = done(yes=(), start=night)
        assert asked == ["cover"] and view["cover"] == "kept" and kept()["cover"] == publish.cover_mark(START)
    view, asked = done(start=night)
    assert asked == ["cover"] and view["cover"] is True and kept()["cover"] == publish.cover_mark(night)
    rotexai.mode["cover_fails"] = True
    assert done()[0]["cover"] is False and "cover" not in kept()
    rotexai.mode.pop("cover_fails")
    assert done()[0]["cover"] is True and kept()["cover"] == publish.cover_mark(START)
    # an app with our title that is not ours is left alone
    fresh()
    rotexai.objects.append(dict(name="My road", id="theirs", page="", approved=False))
    done()
    assert rotexai.objects[0]["page"] == "" and rotexai.objects[1]["name"] == "My road 2"

def refusals():
    for said, code in ((("publish",), "declined"), (("access",), "declined")):
        fresh()
        failed(code, yes=said)
        assert rotexai.objects[0]["live"] is None and len(rotexai.revoked) == 1
        assert rotexai.answers[-1] == {"action": "decline"}
        post("start", dict(again=True))                     # goes on where it stopped
        view = until(lambda v: "question" in v or v["state"] == "done", "going on")
        while view["state"] == "running":
            post("answer", dict(id=view["question"]["id"], yes=True))
            view = until(lambda v: "question" in v or v["state"] == "done", "going on")
        assert len(rotexai.objects) == 1 and len(rotexai.projects) == 1 and kept()["tag"] == "v1.0.0"

    theirs = [dict(project_id="mine1", name="Shop", coding_agents_may_write=True), dict(project_id="mine2", name="<b>x</b>", coding_agents_may_write=True)]
    fresh(full=True, theirs=theirs)
    view, asked = run(project="mine2")
    assert view["state"] == "done" and asked[0]["kind"] == "project" and kept()["project_id"] == "mine2", (view, asked, rotexai.calls)
    assert asked[0]["choices"] == [dict(id="mine1", name="Shop"), dict(id="mine2", name="<b>x</b>")]
    fresh(full=True, theirs=theirs)
    failed("no_place", yes=())
    assert rotexai.objects == []
    fresh(full=True, theirs=theirs)                         # a project that was not offered is not taken
    post("start", START)
    q = asked_of("project")
    post("answer", dict(id=q["id"], yes=True, project="other"))
    assert post("status")[1]["question"]["id"] == q["id"]
    post("answer", dict(id=q["id"] + 7, yes=True, project="mine1"))     # nor an answer to another question
    assert post("status")[1]["question"]["id"] == q["id"]
    post("cancel"); worker.thread.join(10)

    fresh(hours="runtime_workspace_open")
    view = failed("build_hours")
    assert "1 February" in view["message"]
    fresh(); done()                                         # in a project that was there before
    rotexai.mode["writes_off"] = True
    del rotexai.calls[:]
    failed("writes_off")
    assert rotexai.calls.count("runtime_workspace_open") == 1
    fresh(build_ends="failed")
    assert failed("build_failed")["message"] == "esbuild stopped"
    fresh(build_ends="live")
    done()
    fresh(slow=True)
    failed("slow")
    rotexai.mode.pop("slow")
    assert done()[0]["state"] == "done"

    fresh(signout="runtime_workspace_write")
    failed("signed_out")
    assert "client_id" not in kept() and kept()["object_id"]
    rotexai.mode.clear()
    done()
    assert rotexai.registered == 2 and len(rotexai.objects) == 1

    # a lost answer is fetched with the same id; two lost ones stop, and the next press goes on
    for tool in ("catalog_create_project", "catalog_create_object", "runtime_git_commit"):
        fresh(drop=dict(tool=tool, times=1))
        done()
        assert len(rotexai.objects) == 1 and len(rotexai.projects) == 1
    for tool in ("catalog_create_project", "catalog_create_object", "runtime_git_commit", "runtime_git_tag"):
        fresh(drop=dict(tool=tool, times=2))
        failed("offline")
        done()
        assert len(rotexai.objects) == 1 and len(rotexai.projects) == 1, tool
    fresh(status=503); failed("offline")
    fresh(status=429); failed("offline")

    worker.answer_wait = 0.5                                # we give up first, a little before RotexAI does
    fresh(patience=1)                                       # nobody answers: nothing is said for them
    post("start", START)
    q = until(lambda v: "question" in v)["question"]
    post("answer", dict(id=q["id"], yes=True))              # the account
    view = until(lambda v: v["state"] == "failed")
    assert view["code"] == "no_answer" and rotexai.answers == [], view
    worker.thread.join(10)
    worker.answer_wait = 3
    fresh(patience=4)
    post("start", START)
    q = asked_of("access")
    post("answer", dict(id=q["id"], yes=True))
    view = until(lambda v: v["state"] == "failed")
    assert view["code"] == "pending" and view["link"] == rotexai.base + "/portal/publish/1", view
    assert [a["action"] for a in rotexai.answers] == ["accept"]
    worker.answer_wait = 20
    worker.thread.join(10)

def signing_in():
    fresh(deny=True)
    failed("denied")
    assert not os.path.exists(KEPT) and rotexai.calls == []

    fresh(nobody=True)
    worker.signin_wait = 0.3
    failed("signin_timeout")
    worker.signin_wait = 20

    fresh(nobody=True)
    del opened[:]
    post("start", START)
    view = until(lambda v: v.get("signin"))
    assert view["signin"] == opened[0] and view["step"] == "signin"
    state = urllib.parse.parse_qs(urllib.parse.urlsplit(opened[0]).query)["state"][0]
    iss = rotexai.base + "/realms/workflows"
    back = lambda **q: call("GET", "/callback?" + urllib.parse.urlencode(q), host=f"127.0.0.1:{server.server_port}")
    for q in (dict(state="x" * 43, iss=iss, code="c"), dict(iss=iss, code="c"), dict(state=state, iss="https://evil.example", code="c"),
              dict(state=state, code="c"), dict(state=state, iss=iss), dict(state="é", iss=iss, code="c")):
        assert back(**q)[0] == 400, q
    assert call("GET", "/callback?" + urllib.parse.urlencode(dict(state=state, iss=iss, code="c")), host="evil.example")[0] == 403
    assert until(lambda v: True)["step"] == "signin"
    assert post("start", START)[1]["signin"] == opened[0]                  # pressing again starts no second one
    assert len(opened) == 1
    status, page = back(state=state, iss=iss, code="CODE-unknown")
    assert status == 200 and "You can go back" in page
    assert back(state=state, iss=iss, code="CODE-unknown")[0] == 400       # once only
    worker.thread.join(10)
    assert post("status")[1]["code"] == "signed_out"

    fresh(nobody=True)
    post("start", START); until(lambda v: v.get("signin"))
    post("cancel"); worker.thread.join(10)
    assert post("status")[1]["code"] == "cancelled" and rotexai.calls == []

    fresh()
    post("start", START)
    asked_of("access")
    post("cancel"); worker.thread.join(10)
    assert post("status")[1]["code"] == "cancelled" and rotexai.objects[0]["live"] is None
    assert rotexai.answers == [{"action": "decline"}] and len(rotexai.revoked) == 1

def other_websites():
    fresh(nobody=True)
    body = json.dumps(START).encode()
    for path in ("start", "status", "answer", "cancel"):
        for change in (dict(Origin="http://evil.example"), dict(Origin=None), dict(Host="evil.example"), {"X-Share-Token": None},
                       {"X-Share-Token": "x" * 43}, {"Content-Type": "text/plain"}):
            status, _ = call("POST", "/publish/" + path, body, dict(GOOD, **change), host=change.get("Host"))
            assert status in (403, 415), (path, change, status)
        assert call("GET", "/publish/" + path)[0] == 404
    assert rotexai.registered == 0 and not (worker.thread and worker.thread.is_alive())
    for path in ("/share.zip", "/share.html", "/published.json"):
        assert call("GET", path)[0] == 404, path
    for bad in (dict(START, image="not base64!"), dict(START, image=base64.b64encode(b"GIF89a").decode()), dict(START, facts="x"),
                dict(START, name=" "), dict(START, drawn=None), dict(START, drawn=dict(x="y" * 3000)), {}):
        assert post("start", bad)[0] == 422, bad
    os.rename(f"{Y}/share", f"{Y}/away")
    assert post("start", START)[0] == 409
    os.rename(f"{Y}/away", f"{Y}/share")

def hostile():
    words = '<img src=x onerror=alert(1)><script>alert(2)</script> TOKEN-ACCESS-%s'
    fresh()
    real = rotexai.token
    def token(form):                                        # an answer that echoes the token back
        status, value = real(form)
        rotexai.mode["message"] = words.split(" TOKEN")[0] + " " + value.get("access_token", "")
        return status, value
    rotexai.token = token
    post("start", START)
    q = asked_of("access")
    assert q["message"] == words.split(" TOKEN")[0] + " ...", q     # as text for the page, without the token
    post("cancel"); worker.thread.join(10)
    rotexai.token = real

    for mode in (dict(url="javascript:alert(1)"), dict(url="https://evil.example/x"), dict(url="http://127.0.0.1@evil.example/"),
                 dict(authorize="https://evil.example/authorize"), dict(redirect=True)):
        fresh(**mode)
        del opened[:]
        view = failed("bad_address")
        assert "url" not in view and (not opened or "evil" not in opened[0])
    web = publish.Web("https://mcp.rotexai.com/mcp")
    assert web.allowed("https://auth.rotexai.com/x") and web.allowed("https://a-b.cdn.rotexai.com/")
    for url in ("http://auth.rotexai.com/", "https://rotexai.com.evil.example/", "https://evilrotexai.com/", "http://127.0.0.1/",
                "https://u@rotexai.com/", "https://evil.example\\@rotexai.com/", "file:///etc/passwd", None, "https://rotexai.com:x/"):
        assert not web.allowed(url), url
    assert publish.portal_of("https://mcp.rotexai.com/mcp") == "https://portal.rotexai.com"
    assert publish.portal_of("https://try-mcp.rotexai.com/mcp") == "https://try-portal.rotexai.com"
    away = publish.Publisher(2026, 1, "https://evil.example/mcp")
    away.start("page", START, "r"); away.thread.join(10)
    assert away.status()["code"] == "bad_address"

def who_reads():
    """1: what the page says of who can read comes from RotexAI's answer, or it says nothing."""
    for mode, want in ((dict(), dict(who="me")), (dict(team=2), dict(who="members", count=3)), (dict(open=True), dict(who="signed_in")),
                       (dict(visibility="public"), dict(who="public")), (dict(visibility=None), None), (dict(build_ends="live"), None),
                       (dict(visibility=None, open=True), dict(who="outside"))):
        fresh(**mode)
        assert done()[0].get("readers") == want, (mode, worker.status())
    words = open(os.path.join(HERE, "..", "assets", "report", "words.js"), encoding="utf-8").read()
    assert "Only you will be able" not in words and "So far it is not open" not in words

def whose_project():
    """2: a project called Year with AI is used without asking only when it is this account's alone."""
    for theirs in (dict(others=1), dict(kind="member"), dict(invites=1)):
        fresh(theirs=[dict(project_id="boss", name="Year with AI", coding_agents_may_write=True, **theirs)])
        view, asked = run(project="")
        assert view["state"] == "done" and asked[0]["kind"] == "shared", (view, asked)
        assert [c["id"] for c in asked[0]["choices"]] == ["boss", ""] and kept()["project_id"] != "boss"
        fresh(theirs=rotexai.mode["theirs"])
        failed("declined", yes=())
        assert rotexai.objects == []
        fresh(theirs=rotexai.mode["theirs"])
        view, asked = run(project="boss")
        assert kept()["project_id"] == "boss"
        assert "shared" not in [q["kind"] for q in run()[1]]              # chosen once, for this account
        rotexai.mode["account"] = "other@example.test"
        assert run(yes=())[1][0]["kind"] == "shared"                      # not for another one
    fresh(theirs=[dict(project_id="own", name="Year with AI", coding_agents_may_write=True)])
    assert done()[1] == ["access", "publish"] and kept()["project_id"] == "own"

def what_was_seen():
    """3: what is sent is what was previewed."""
    seen = serve.mark_of(serve.one_file(f"{Y}/share/public"))
    ask = dict(stumbles=True, leave_out=[], title="My road", facts=["days_on", "longest_walk", "chats"])
    share.share(2026, dict(ask, stumbles=False))            # prepared again in another tab
    fresh()
    assert post("start", dict(START, mark=seen))[1]["error"] == "changed"
    assert post("start", dict(START, mark=""))[1]["error"] == "changed" and rotexai.registered == 0
    fresh(status=503); failed("offline")
    share.share(2026, ask)                                  # and after a failure, "try again" looks too
    rotexai.mode.clear()
    status, view = post("start", dict(again=True))
    assert status == 409 and view["error"] == "changed" and rotexai.calls == [], view
    sent = call("POST", "/share", json.dumps(ask).encode(), GOOD)[1]
    assert json.loads(sent)["mark"] == serve.mark_of(serve.one_file(f"{Y}/share/public"))

def ending():
    """4: the sign-in ends with the program, and Stop ends an answer that never ends."""
    for name in ("SIGTERM", "SIGHUP", "SIGINT"):
        if not hasattr(signal, name):
            continue
        fresh(nobody=False)
        env = dict(os.environ, BROWSER="/usr/bin/true %s", PYTHONDONTWRITEBYTECODE="1")
        p = subprocess.Popen([sys.executable, "-u", os.path.join(HERE, "..", "scripts", "serve.py"), "--year", "2026", "--port", "0"],
                             env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        try:
            at = p.stdout.readline().strip().replace("localhost", "127.0.0.1")
            host = at.split("//")[1]
            def ask(path, value):
                token = json.load(urllib.request.urlopen(at + "/token.json", timeout=10))["token"]
                return json.load(urllib.request.urlopen(urllib.request.Request(at + path, json.dumps(value).encode(),
                    {"Origin": at, "Content-Type": "application/json", "X-Share-Token": token}), timeout=10))
            pressed = ask("/publish/start", dict(START, mark=serve.mark_of(serve.one_file(f"{Y}/share/public"))))
            end = time.time() + 20
            while "signin" not in ask("/publish/status", {"run": pressed["run"]}) and time.time() < end:
                time.sleep(0.05)
            urllib.request.urlopen(ask("/publish/status", {"run": pressed["run"]})["signin"], timeout=10).read()
            while "question" not in ask("/publish/status", {"run": pressed["run"]}) and time.time() < end:
                time.sleep(0.05)
            p.send_signal(getattr(signal, name))
            out = p.communicate(timeout=20)[0]
        finally:
            p.kill()
        assert len(rotexai.revoked) == 1 and "TOKEN-" not in out, (name, rotexai.revoked, out)
    for how in ("silent", "chatter"):
        fresh(endless=how)
        post("start", START)
        q = until(lambda v: "question" in v)["question"]
        post("answer", dict(id=q["id"], yes=True))
        time.sleep(0.5)
        began = time.time()
        post("cancel"); worker.thread.join(8)
        assert not worker.thread.is_alive() and time.time() - began < 6 and len(rotexai.revoked) == 1, (how, worker.status())
    # a limit of size, and one of time, for every answer
    fresh(endless="flood")
    failed("failed")
    web = publish.Web(rotexai.address)
    rotexai.mode = dict(endless="chatter")
    began = time.time()
    with contextlib.suppress(publish.Stop):
        list(publish.messages(web.send(rotexai.base + "/_endless", timeout=1)))
    assert 0.8 < time.time() - began < 5

def unreadable():
    """5: no yes to a question the page cannot show in full."""
    for mode in (dict(message=""), dict(message=" "), dict(message="\u200b"), dict(message=[1]), dict(message=5), dict(message=None),
                 dict(message="A" * 4000 + " AND MAKE IT PUBLIC"), dict(schema=dict(type="object", properties=dict(all={})))):
        fresh(**mode)
        view, asked = run()
        assert view["state"] == "failed" and view["code"] == "unreadable" and asked == [], (mode, view, asked)
        assert rotexai.answers == [{"action": "decline"}], (mode, rotexai.answers)

def another_app():
    """6: an app this program did not make is never written over."""
    fresh()
    done()
    made = kept()
    for change in (dict(name="Payroll"), dict(tenant="elsewhere")):
        work = dict(rotexai.objects[0], id="work-app", page="PAYROLL", tags={}, live="v3.0.0", **change)
        rotexai.objects.append(work)
        with open(KEPT, "w") as f:
            json.dump(dict(made, object_id="work-app"), f)
        done()
        assert work["page"] == "PAYROLL" and kept()["object_id"] != "work-app", change
        rotexai.objects.remove(work)

def who_is_signed_in():
    """7: the account is named before anything is sent; the link and the questions are for who pressed."""
    fresh(nobody=True)
    post("start", START)
    until(lambda v: v.get("signin"))
    for run_ in ("", "x" * 32):
        other = json.loads(call("POST", "/publish/status", json.dumps({"run": run_}).encode(), GOOD)[1])
        assert other["mine"] is False and "signin" not in other and "question" not in other, other
    again = json.loads(call("POST", "/publish/start", json.dumps(dict(START, mark=serve.mark_of(serve.one_file(f"{Y}/share/public")))).encode(), GOOD)[1])
    assert "run" not in again and "signin" not in again
    post("cancel"); worker.thread.join(10)
    fresh()
    post("start", START)
    q = until(lambda v: "question" in v)["question"]
    assert q["kind"] == "account" and q["account"] == "pp@example.test" and rotexai.calls == []
    call("POST", "/publish/answer", json.dumps(dict(id=q["id"], yes=True)).encode(), GOOD)       # a stranger's yes
    assert post("status")[1]["question"]["id"] == q["id"] and rotexai.calls == []
    post("answer", dict(id=q["id"], yes=False))
    view = until(lambda v: v["state"] == "failed")
    worker.thread.join(10)
    assert view["code"] == "declined" and rotexai.calls == [] and rotexai.objects == []
    assert "pp@example.test" not in open(KEPT).read()

def new_project():
    """A project made a moment ago refuses its owner for a while: wait for it, and never make a second one."""
    now, waits = [1000.0], []
    def pause(seconds):
        waits.append(seconds); now[0] += seconds
        time.sleep(0.005)
    worker.clock, worker.pause = lambda: now[0], pause
    try:
        for seconds in (0, 20):
            fresh(not_ready=seconds, clock=worker.clock); del waits[:]
            view, asked = done()
            assert asked == ["access", "publish"] and len(rotexai.projects) == 1 and len(rotexai.objects) == 1
            assert sum(waits) == (21 if seconds else 0) and set(waits) <= {3} and "preparing" not in view, waits

        fresh(not_ready=10 ** 9, clock=worker.clock); del waits[:]
        view = failed("not_ready")
        assert sum(waits) == 120 and len(rotexai.projects) == 1 and rotexai.objects == [] and "preparing" not in view
        assert kept()["project_id"] == rotexai.projects[0]["project_id"]
        rotexai.mode.pop("not_ready")                       # the second press, a minute later
        del rotexai.calls[:]
        done()
        assert "catalog_create_project" not in rotexai.calls and len(rotexai.projects) == 1

        fresh(clock=worker.clock); done()                   # a project that was there: no second try
        rotexai.mode["not_ready"] = 10 ** 9
        rotexai.made_at = now[0]
        del rotexai.calls[:], waits[:]
        failed("failed")
        assert waits == [] and rotexai.calls.count("catalog_get_object") == 1, rotexai.calls

        fresh(full=True, clock=worker.clock); failed("plan_limit")
        assert waits == [] and rotexai.calls.count("catalog_create_project") == 1
        fresh(not_ready=0.1, clock=worker.clock); failed("declined", yes=("access",))
        assert rotexai.calls.count("catalog_publish_app") == 1      # a no is not asked again
        assert len(rotexai.answers) == 2

        fresh(not_ready=10 ** 9, clock=worker.clock); del waits[:]
        worker.pause = lambda seconds: worker.wake.wait(seconds)    # a real wait, which Stop ends
        post("start", START)
        q = until(lambda v: "question" in v)["question"]
        post("answer", dict(id=q["id"], yes=True))          # the account
        until(lambda v: v.get("preparing"))
        began = time.time()
        post("cancel"); worker.thread.join(10)
        view = post("status")[1]
        assert view["code"] == "cancelled" and "preparing" not in view and time.time() - began < 2, view
    finally:
        del worker.clock, worker.pause

def main():
    global server, worker, HOST, GOOD
    make(DATA, "full")
    os.makedirs(Y, exist_ok=True)
    with open(f"{Y}/journey.json", "w") as f:
        json.dump(journey.journey(2026), f)
    shutil.copy(f"{HERE}/sample_story.json", f"{Y}/story.json")
    share.share(2026, dict(stumbles=True, leave_out=[], title="My road", facts=["days_on", "longest_walk", "chats"]))
    os.environ["YEAR_WITH_AI_ROTEXAI"] = rotexai.address
    server = serve.make_server(2026, 0); threading.Thread(target=server.serve_forever, daemon=True).start()
    worker = server.publisher
    worker.build_every, worker.busy_wait, worker.build_wait, worker.signin_wait, worker.answer_wait = 0.02, 0.02, 1, 20, 20
    HOST = f"127.0.0.1:{server.server_port}"
    token = json.loads(call("GET", "/token.json")[1])["token"]
    GOOD = {"Origin": f"http://{HOST}", "Content-Type": "application/json", "X-Share-Token": token}

    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            for part in (first_and_second, refusals, signing_in, other_websites, hostile, who_reads, whose_project, what_was_seen,
                         ending, unreadable, another_app, who_is_signed_in, new_project):
                part()
    finally:
        sys.stdout.write(out.getvalue())
    # the sign-in is nowhere: not in a file, an output, or anything the page or the browser got
    files = [p for p in glob.glob(f"{DATA}/**/*", recursive=True) if os.path.isfile(p)]
    everything = "".join(open(p, "rb").read().decode("utf-8", "ignore") for p in files)
    assert files and len(SAID) > 100
    for text in (everything, out.getvalue(), "".join(SAID)):
        for secret in ("TOKEN-ACCESS", "TOKEN-REFRESH"):
            assert secret not in text, secret
    server.shutdown(); server.server_close()
    print("publish: all checks passed")

if __name__ == "__main__":
    try:
        main()
    finally:
        for folder in (DATA, DATA + "-home"):
            shutil.rmtree(folder, ignore_errors=True)
