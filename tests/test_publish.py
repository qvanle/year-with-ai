"""Publishing, against a pretend RotexAI on loopback, on invented data. Usage: python3 test_publish.py"""
import base64, contextlib, glob, http.client, io, json, os, shutil, sys, tempfile, threading, time, urllib.error, urllib.request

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

def post(path, value=None):
    status, data = call("POST", "/publish/" + path, json.dumps(value or {}).encode(), GOOD)
    return status, json.loads(data)

def until(test, what="", seconds=20):
    end = time.time() + seconds
    while time.time() < end:
        view = post("status")[1]
        if test(view):
            return view
        time.sleep(0.02)
    raise AssertionError(f"timed out: {what}: {view}")

def run(yes=("project", "access", "publish", "cover"), project=None, start=START):
    """Press the button, answer the questions, and give the last view with the questions asked."""
    status, view = post("start", start)
    assert status == 200 and view["ok"], view
    asked = []
    while True:
        view = until(lambda v: v["state"] != "running" or "question" in v, "a question or the end")
        if view["state"] != "running":
            worker.thread.join(10)
            return view, asked
        q = view["question"]; asked.append(q)
        yes_ = q["kind"] in yes
        post("answer", dict(id=q["id"], yes=yes_, project=project))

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
        "catalog_set_app_cover"], rotexai.calls
    assert [a["action"] for a in rotexai.answers] == ["accept", "accept"] and len(rotexai.revoked) == 1
    assert kept() == dict(rotexai=rotexai.address, client_id=kept()["client_id"], project_id=rotexai.projects[0]["project_id"],
                          object_id=app["id"], url=view["url"], tag="v1.0.0", approved=True,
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
        q = until(lambda v: v.get("question", {}).get("kind") == kind)["question"]
        post("answer", dict(id=q["id"], yes=True))
    q = until(lambda v: v.get("question", {}).get("kind") == "cover")["question"]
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
    q = until(lambda v: "question" in v)["question"]
    post("answer", dict(id=q["id"], yes=True, project="other"))
    assert post("status")[1]["question"]["id"] == q["id"]
    post("answer", dict(id=q["id"] + 7, yes=True, project="mine1"))     # nor an answer to another question
    assert post("status")[1]["question"]["id"] == q["id"]
    post("cancel"); worker.thread.join(10)

    fresh(hours="runtime_workspace_open")
    view = failed("build_hours")
    assert "1 February" in view["message"]
    fresh(writes_off=True); failed("writes_off")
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
    view = until(lambda v: v["state"] == "failed")
    assert view["code"] == "no_answer" and rotexai.answers == [], view
    worker.thread.join(10)
    worker.answer_wait = 3
    fresh(patience=4)
    post("start", START)
    q = until(lambda v: "question" in v)["question"]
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
    until(lambda v: "question" in v)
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
    q = until(lambda v: "question" in v)["question"]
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
    away.start("page", START); away.thread.join(10)
    assert away.status()["code"] == "bad_address"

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
            for part in (first_and_second, refusals, signing_in, other_websites, hostile):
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
