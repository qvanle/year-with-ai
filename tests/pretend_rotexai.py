"""A RotexAI that is not there: sign-in, registration and MCP on loopback, behaving as publishing expects, also when
it refuses, is slow or stops half way. Used by test_publish.py, and on its own by test_share_page.mjs:
python3 pretend_rotexai.py [port]    prints its MCP address; POST /_set {mode} starts over, GET /_seen says what happened."""
import base64, hashlib, itertools, json, sys, threading, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

QUESTIONS = dict(access="Change access in Year with AI?\nUser:",
                 cover="Change the cover of My road? Anyone with its link sees the change at once.\nA new picture",
                 publish="Publish to Year with AI? This makes the following live:\n- My road (site, private): v1.0.0, first publish\n"
                         "Rollback and unpublishing stay in the portal.")
COVER = "catalog_set_app_cover"

class Refuse(Exception):
    def __init__(self, code, message):
        self.value = dict(code=code, message=message) if code else message

class Pretend:
    def __init__(self, port=0):
        self.number, self.lock = itertools.count(1), threading.Lock()
        self.reset()
        pretend = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass
            def reply(self, status, value=None, headers={}):
                data = b"" if value is None else json.dumps(value).encode()
                self.send_response(status)
                for k, v in dict({"Content-Type": "application/json", "Content-Length": str(len(data))}, **headers).items():
                    self.send_header(k, v)
                self.end_headers(); self.wfile.write(data)
            def body(self):
                return self.rfile.read(int(self.headers.get("Content-Length") or 0))
            def do_GET(self):
                path, _, query = self.path.partition("?"); base = pretend.base
                if path == "/.well-known/oauth-protected-resource/mcp":
                    if pretend.mode.get("redirect"):
                        return self.reply(302, headers={"Location": "http://localhost:1/elsewhere"})
                    return self.reply(200, dict(resource=base + "/mcp", authorization_servers=[base + "/realms/workflows"]))
                if path == "/realms/workflows/.well-known/openid-configuration":
                    at = base + "/realms/workflows"
                    return self.reply(200, dict(issuer=at, authorization_endpoint=pretend.mode.get("authorize", base + "/authorize"),
                        token_endpoint=base + "/token", registration_endpoint=base + "/register", revocation_endpoint=base + "/revoke"))
                if path == "/authorize":
                    q = {k: v[0] for k, v in urllib.parse.parse_qs(query).items()}
                    code = f"CODE-{next(pretend.number)}"
                    pretend.codes[code] = q
                    back = dict(state=q["state"], iss=base + "/realms/workflows",
                                **({"error": "access_denied"} if pretend.mode.get("deny") else {"code": code}))
                    return self.reply(302, headers={"Location": q["redirect_uri"] + "?" + urllib.parse.urlencode(back)})
                if path == "/_endless":
                    return self.endless()
                if path == "/_seen":
                    return self.reply(200, dict(calls=pretend.calls, answers=pretend.answers, cover=pretend.cover))
                self.reply(404, {})
            def endless(self):
                """An answer that does not end: silent, chattering comments, or too large."""
                how = pretend.mode.get("endless")
                self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.end_headers()
                began = time.time()
                try:
                    while pretend.mode.get("endless") == how and time.time() - began < 30:
                        if how == "flood":
                            self.wfile.write(b": " + b"k" * 65536 + b"\n")
                        else:
                            if how == "chatter":
                                self.wfile.write(b": k\n")
                            self.wfile.flush(); time.sleep(0.2)
                except OSError:
                    pass
            def do_POST(self):
                path, data = self.path, self.body()
                if path == "/_set":
                    pretend.reset(json.loads(data or b"{}")); return self.reply(200, {})
                if path == "/_open":                         # from now on others read the apps
                    pretend.mode["open"] = True; return self.reply(200, {})
                if path == "/register":
                    pretend.registered += 1
                    return self.reply(201, dict(client_id=f"mcp-{next(pretend.number)}"))
                if path in ("/token", "/revoke"):
                    form = {k: v[0] for k, v in urllib.parse.parse_qs(data.decode()).items()}
                    if path == "/revoke":
                        pretend.revoked.append(form["token"]); pretend.tokens.clear()
                        return self.reply(200, {})
                    return self.reply(*pretend.token(form))
                if path != "/mcp":
                    return self.reply(404, {})
                return self.mcp(json.loads(data))
            def mcp(self, m):
                if (self.headers.get("Authorization") or "")[7:] not in pretend.tokens:
                    return self.reply(401, dict(error=dict(code="UNAUTHORIZED", message="no token")))
                if pretend.mode.get("status"):
                    return self.reply(pretend.mode["status"], dict(error=dict(code="X", message="x")))
                if m.get("method") == "initialize":
                    session = f"s{next(pretend.number)}"
                    return self.reply(200, dict(jsonrpc="2.0", id=m["id"], result={}), {"Mcp-Session-Id": session})
                session = self.headers.get("Mcp-Session-Id")
                if not session:
                    return self.reply(400, dict(error=dict(code="X", message="no session")))
                if "method" not in m:                       # the answer to a question
                    waiting = pretend.asked.get(m["id"])
                    if not waiting:
                        return self.reply(404, {})
                    pretend.answers.append(m["result"]); waiting[1] = m["result"]["action"]; waiting[0].set()
                    return self.reply(202)
                if "id" not in m:
                    return self.reply(202)
                key = (session, m["id"])
                if key in pretend.done:                     # the same id again: the lost answer
                    if not self.lost(pretend.done[key][0]):
                        self.result(m, pretend.done[key][1])
                    return
                if m["method"] == "tools/list" and pretend.mode.get("endless"):
                    return self.endless()
                if m["method"] == "tools/list":
                    names = ["catalog_list_projects"] + ([] if pretend.mode.get("no_cover") else [COVER])
                    return self.result(m, dict(tools=[dict(name=n) for n in names]))
                name, args = m["params"]["name"], m["params"]["arguments"]
                pretend.calls.append(name)
                if pretend.mode.get("delay") == name:
                    time.sleep(pretend.mode.get("seconds", 1))
                stream = []
                def ask(kind):
                    event, number = threading.Event(), f"agw_catalog_s_{kind}-{next(pretend.number)}"
                    pretend.asked[number] = waiting = [event, None]
                    self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.end_headers()
                    stream.append(True)
                    self.event(dict(jsonrpc="2.0", id=number, method="elicitation/create", params=dict(mode="form",
                        message=pretend.mode.get("message", QUESTIONS[kind]), requestedSchema=pretend.mode.get("schema", dict(type="object", properties={})))))
                    event.wait(pretend.mode.get("patience", 20))
                    del pretend.asked[number]
                    return waiting[1]
                try:
                    with pretend.lock if name not in ("catalog_publish_app", "catalog_set_access", COVER) else threading.Lock():
                        value = pretend.tool(name, args, ask)
                    result = dict(content=[dict(type="text", text=json.dumps(value))])
                except Refuse as e:
                    text = e.value if isinstance(e.value, str) else json.dumps(e.value)
                    result = dict(content=[dict(type="text", text=text)], isError=True)
                pretend.done[key] = (name, result)
                if pretend.mode.get("signout") == name:
                    pretend.tokens.clear(); pretend.signed_out = True
                if self.lost(name):
                    return
                if stream:
                    return self.event(dict(jsonrpc="2.0", id=m["id"], result=result))
                self.result(m, result, events=name.startswith("runtime_"))
            def lost(self, tool):
                drop = pretend.mode.get("drop")
                if drop and drop["tool"] == tool and drop["times"] > 0:
                    drop["times"] -= 1
                    self.close_connection = True
                    return True
                return False
            def event(self, value):
                try:
                    self.wfile.write(b"event: message\ndata: " + json.dumps(value).encode() + b"\n\n"); self.wfile.flush()
                except OSError:
                    pass
            def result(self, m, result, events=False):
                value = dict(jsonrpc="2.0", id=m["id"], result=result)
                if events:
                    self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.end_headers()
                    return self.event(value)
                self.reply(200, value)

        self.server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        self.server.daemon_threads = True
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        self.address = self.base + "/mcp"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def reset(self, mode=None):
        """A new, empty account; `mode` says what goes wrong."""
        self.mode = mode or {}
        self.projects, self.objects, self.codes, self.done, self.asked = [], [], {}, {}, {}
        self.calls, self.answers, self.revoked, self.issued, self.tokens = [], [], [], [], set()
        self.current, self.made_at = None, None
        self.cover, self.registered, self.signed_out = None, 0, False

    def token(self, form):
        if form["grant_type"] == "authorization_code":
            q = self.codes.pop(form["code"], None)
            proof = base64.urlsafe_b64encode(hashlib.sha256(form["code_verifier"].encode()).digest()).rstrip(b"=").decode()
            if not q or proof != q["code_challenge"] or q["code_challenge_method"] != "S256" or q["redirect_uri"] != form["redirect_uri"] \
                    or q["client_id"] != form["client_id"] or q["resource"] != self.address:
                return 400, dict(error="invalid_grant")
            self.signed_out = False
        elif self.signed_out or form["refresh_token"] not in self.issued:
            return 400, dict(error="invalid_grant")
        n = next(self.number)
        access, refresh = f"TOKEN-ACCESS-{n}", f"TOKEN-REFRESH-{n}"
        self.tokens.add(access); self.issued += [access, refresh]
        who = self.mode.get("account", "pp@example.test")   # who signs in
        claims = base64.urlsafe_b64encode(json.dumps(dict(sub="sub-" + who, email=who)).encode()).rstrip(b"=").decode()
        return 200, dict(access_token=access, refresh_token=refresh, expires_in=self.mode.get("expires", 300), id_token=f"e30.{claims}.sig")

    def project(self, ident):
        return next((p for p in self.projects if p["project_id"] == ident), None)

    def tool(self, name, args, ask):
        mode = self.mode
        # A project made a moment ago refuses its own owner for `not_ready` seconds of the test's clock.
        wait = mode.get("not_ready")
        if wait and self.made_at is not None and name not in ("catalog_list_projects", "catalog_create_project", "catalog_use_project") \
                and mode["clock"]() - self.made_at < wait:
            raise Refuse(None, "Not a member of this project" if int(mode["clock"]()) % 2 else 'You do not have "edit" access to this app')
        if name == "catalog_list_projects":
            return [dict({k: v for k, v in p.items() if k not in ("others", "kind", "invites")}, current=False) for p in self.projects + mode.get("theirs", [])]
        if name == "catalog_create_project":
            if mode.get("full"):
                raise Refuse("PLAN_LIMIT", "Your plan has 3 projects")
            made = dict(project_id=f"p{next(self.number)}", name=args["name"], coding_agents_may_write=True)
            self.projects.append(made); self.current = made["project_id"]
            self.made_at = mode["clock"]() if "clock" in mode else None
            return dict(project=dict(id=made["project_id"], name=args["name"]), current=True)
        if name == "catalog_use_project":
            self.current = args["project_id"]
            return dict(project_id=self.current)
        if name == "catalog_list_members":
            here = self.project(self.current) or next((p for p in mode.get("theirs", []) if p["project_id"] == self.current), {})
            me = dict(user_id="me", kind=here.get("kind", "owner"))
            others = [dict(user_id=f"u{i}") for i in range(here.get("others", mode.get("team", 0)))]
            return dict(me=me, members=[me] + others, invites=[{}] * here.get("invites", 0))
        if name == "catalog_get_object":
            there = next((o for o in self.objects if o["id"] == args["object_id"]), None)
            if not there:
                raise Refuse("OBJECT_NOT_FOUND", "Object not found")
            return dict(id=there["id"], name=there["name"], object_type="interface", tenant_id=there.get("tenant"))
        if name == "catalog_create_object":
            there = next((o for o in self.objects if o["name"] == args["name"]), None)
            if there:
                return dict(object=dict(id=there["id"], slug="s"), existing=True)
            made = dict(args, tenant=self.current, id=f"a{next(self.number)}", page="", saved=None, commit=0, tags={}, live=None, approved=False, polls=0)
            self.objects.append(made)
            return dict(object=dict(id=made["id"], slug="s"))
        if name == "catalog_set_access":
            said = ask("access")
            if said != "accept":
                return dict(changed=False, message="nothing changed", **({"declined": True} if said else {}))
            self.approved = True
            for o in self.objects:
                o["approved"] = True
            return dict(changed=True)
        if name == COVER:
            if mode.get("cover_fails") or args.get("image_type") != "image/png":
                raise Refuse("IMAGE_TYPE", "Upload a PNG, JPEG or WebP image")
            if mode.get("open"):                            # others read the app already: the person is asked
                said = ask("cover")
                if said != "accept":
                    return dict(changed=False, declined=True, message="The person did not confirm; nothing changed")
            self.cover = args
            return {k: args[k] for k in ("title", "description", "facts", "kind")}
        ident = args.get("object_id") or args["objects"][0]
        app = next((o for o in self.objects if o["id"] == ident), None)
        if not app:
            raise Refuse("OBJECT_NOT_FOUND", "Object not found")
        url = mode.get("url", f"{self.base}/site/{ident}/")
        if name == "catalog_get_site":
            build = None
            if app.get("building"):
                app["polls"] += 1
                status = mode.get("build_ends", "live") if app["polls"] >= 2 and not mode.get("slow") else "building"
                if status == "live":
                    app["live"], app["building"] = app["building"], None
                else:
                    build = dict(version=app["building"], status=status, error="esbuild stopped")
            return dict(slug="s", live_version=app["live"], url=url, **({"build": build} if build else {}))
        if name.startswith("runtime_"):
            if mode.get("hours") == name:
                raise Refuse(None, "Your 2 build hours are used. They reset on 1 February.")
            if mode.get("writes_off"):
                raise Refuse("FORBIDDEN", "coding agents may not write in this project")
            if name == "runtime_workspace_open":
                return dict(path="/w")
            if name == "runtime_workspace_write":
                assert args["path"] == "public/index.html"
                app["page"] = args["content"]
                return dict(ok=True)
            if name == "runtime_git_commit":
                if app["page"] == app["saved"]:
                    return dict(commit=app["commit"], nothing_to_commit=True)
                app["saved"] = app["page"]; app["commit"] += 1
                return dict(commit=app["commit"])
            if app["tags"].setdefault(args["tag"], app["commit"]) != app["commit"]:
                raise Refuse(None, f"tag {args['tag']} is on another commit")
            return dict(tag=args["tag"])
        assert name == "catalog_publish_app", name
        tag = max((t for t, c in app["tags"].items() if c == app["commit"]), key=lambda t: int(t.split(".")[-1]))
        item = dict(id=ident, name=app["name"], kind="interface", tag=tag)
        if app["live"] == tag:
            return dict(published=False, items=[dict(item, status="current")])
        if not app["approved"]:
            raise Refuse("ACCESS_MISMATCH", "the access changed")
        if mode.get("pending"):
            return dict(published=False, pending=True, link=self.base + "/portal/publish/1", items=[item])
        said = ask("publish")
        if said is None:
            return dict(published=False, pending=True, link=self.base + "/portal/publish/1", items=[item])
        if said != "accept":
            return dict(published=False, declined=True, items=[item])
        if mode.get("build_ends") or mode.get("slow"):
            app["building"], app["polls"] = tag, 0
            return dict(published=False, building=True, items=[dict(item, status="building")])
        app["live"] = tag
        visibility = mode.get("visibility", "signed_in" if mode.get("open") else "private")
        return dict(published=True, items=[dict(item, status="published", url=url, **({"visibility": visibility} if visibility else {}))])

if __name__ == "__main__":
    print(Pretend(int((sys.argv[1:] or [0])[0])).address, flush=True)
    threading.Event().wait()
