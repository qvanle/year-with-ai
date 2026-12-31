"""Publish the shared page on RotexAI, from this computer. serve.py runs it when the person presses the button.
It signs in (OAuth for an app on this computer, PKCE), calls RotexAI's tools over MCP, and answers RotexAI's own
questions only with what the person pressed. The sign-in is kept in memory only: never in a file, a log, an address,
an error text or an answer to the page. What was published is kept in YYYY/published.json, which holds no secret, so
that the next time updates the same page. YEAR_WITH_AI_ROTEXAI names another RotexAI, for tests."""
import base64, functools, glob, hashlib, hmac, http.client, itertools, json, os, re, secrets, socket, sys, tempfile, threading, time, unicodedata
import urllib.error, urllib.parse, urllib.request, webbrowser
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA
from share import inside

ADDRESS = "https://mcp.rotexai.com/mcp"
AGENT = "year-with-ai/1"
CLIENT = "Year with AI on this computer"
PROJECT = "Year with AI"
LOOPBACK = ("127.0.0.1", "localhost")
COVER_TOOL = "catalog_set_app_cover"
MAX_ANSWER, MAX_SAID = 8 * 1024 * 1024, 4000            # the longest answer in bytes, the longest words for the page
KEPT = ("rotexai", "client_id", "project_id", "object_id", "url", "tag", "approved", "maybe", "cover", "name", "account")
ID = re.compile(r"[\w.-]{1,100}")
open_browser = webbrowser.open                              # the tests put their own here

class Stop(Exception):
    """Why publishing stopped: a code the page turns into a sentence, RotexAI's own words, and a link to go on."""
    def __init__(self, code, message="", link=None):
        super().__init__(code)
        self.code, self.message, self.link, self.no_access = code, message, link, False

# A "no access" refusal. A project made a moment ago answers so to its own owner for up to about a minute.
NO_ACCESS = re.compile(r"\b403\b|\bforbidden\b|\bmay not\b|\bno access\b|\bnot a member of this project\b|\bdo not have \S+ access\b", re.I)

def refusal(code, message, status=None):
    """RotexAI's refusal as one of our codes; `no_access` marks the kind that a new project gives for a while."""
    message = message if isinstance(message, str) else ""
    stop = named(code, message)
    stop.no_access = stop.code in ("failed", "writes_off") and (status == 403 or code == "FORBIDDEN" or bool(NO_ACCESS.search(message)))
    return stop

def named(code, message):
    low = message.lower()
    if "build hours" in low:
        return Stop("build_hours", message)
    if "removed from your rotexai account" in low:
        return Stop("signed_out", message)
    if "may not write" in low:
        return Stop("writes_off", message)
    if "may not create projects" in low:
        return Stop("create_off", message)
    return Stop({"ACCOUNT_SUSPENDED": "suspended", "PLAN_LIMIT": "plan_limit", "PLAN_CHANGED": "busy", "PUBLISH_IN_PROGRESS": "busy",
                 "CONFIRMATION_UNAVAILABLE": "pending", "ACCESS_MISMATCH": "access", "OBJECT_NOT_FOUND": "gone",
                 "NOT_FOUND": "gone"}.get(code if isinstance(code, str) else "", "failed"), message)

# ---- the web: only RotexAI's own addresses ----

class SameHost(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        a, b = urllib.parse.urlsplit(req.full_url), urllib.parse.urlsplit(newurl)
        if (a.scheme, a.netloc) != (b.scheme, b.netloc):
            return None
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def cut(sock):
    """Ends whatever another thread is reading from or writing to this socket."""
    try:
        socket.socket.shutdown(sock, socket.SHUT_RDWR)
    except OSError:
        pass

def watched(kind, web):
    """A connection that the program can cut."""
    class Watched(kind):
        def connect(self):
            super().connect()
            web.watch(self.sock)
    return Watched

class Plain(urllib.request.HTTPHandler):
    def __init__(self, web):
        super().__init__(); self.web = web
    def http_open(self, request):
        return self.do_open(watched(http.client.HTTPConnection, self.web), request)

class Sealed(urllib.request.HTTPSHandler):
    def __init__(self, web):
        super().__init__(); self.web = web
    def https_open(self, request):
        return self.do_open(watched(http.client.HTTPSConnection, self.web), request)

class Web:
    def __init__(self, home):
        self.stopped, self.socks, self.lock, self.mine = False, [], threading.Lock(), threading.local()
        # Loopback addresses are for tests, and only when RotexAI itself is named there.
        self.local = urllib.parse.urlsplit(home).hostname in LOOPBACK
        self.opener = urllib.request.build_opener(SameHost, Plain(self), Sealed(self),
                                                  *([urllib.request.ProxyHandler({})] if self.local else []))

    def watch(self, sock):
        with self.lock:
            self.socks = [s for s in self.socks if s.fileno() != -1] + [sock]
        self.mine.sock = sock
        limit = self.mine.limit
        if limit.ident is None:                             # a redirect makes a second connection
            limit.args = (sock,)
            limit.start()
        if self.stopped:
            cut(sock)

    def stop(self):
        """Cuts every answer that is still coming, and lets no new one start."""
        with self.lock:
            self.stopped = True
            for sock in self.socks:
                cut(sock)

    def allowed(self, url):
        if not isinstance(url, str) or len(url) > 2000 or re.search(r"[\x00-\x20\\\x7f]", url):
            return False
        try:
            p = urllib.parse.urlsplit(url); host = p.hostname or ""; p.port
        except ValueError:
            return False
        if p.username is not None or p.password is not None:
            return False
        if self.local:
            return p.scheme in ("http", "https") and host in LOOPBACK
        return p.scheme == "https" and (host == "rotexai.com" or host.endswith(".rotexai.com"))

    def send(self, url, data=None, headers=None, timeout=30):
        """The open answer, whatever its status. No answer at all is "offline". `timeout` is for the whole answer."""
        if not self.allowed(url):
            raise Stop("bad_address")
        if self.stopped:
            raise Stop("offline")
        limit = self.mine.limit = threading.Timer(timeout, cut)
        limit.daemon = True
        request = urllib.request.Request(url, data=data, headers=dict({"User-Agent": AGENT}, **(headers or {})))
        try:
            answer = self.opener.open(request, timeout=timeout)
        except urllib.error.HTTPError as e:
            if 300 <= e.code < 400:
                limit.cancel()
                raise Stop("bad_address")
            answer = e
        except (OSError, http.client.HTTPException, ValueError):
            limit.cancel()
            raise Stop("offline")
        answer.limit = limit
        return answer

def shut(answer):
    """For an answer that nobody reads."""
    answer.limit.cancel()
    answer.close()

def body_of(answer):
    try:
        with answer:
            data = answer.read(MAX_ANSWER + 1)
    except (OSError, ValueError, http.client.HTTPException):
        raise Stop("offline")
    finally:
        answer.limit.cancel()
    try:
        value = json.loads(data) if len(data) <= MAX_ANSWER else None
    except (ValueError, RecursionError):
        value = None
    return value if isinstance(value, dict) else {}

def unreachable(status):
    return status == 429 or status >= 500

def field(value, name):
    got = value.get(name) if isinstance(value, dict) else None
    if not isinstance(got, str) or not got:
        raise Stop("failed")
    return got

# ---- the sign-in ----

class SignIn:
    def __init__(self, web, address):
        self.web, self.address, self.access, self.refresh, self.until = web, address, None, None, 0
        self.id_token = None
        self.hidden = []                                    # secrets that no text for the page may hold

    def get(self, url):
        answer = self.web.send(url, headers={"Accept": "application/json"})
        status, value = answer.getcode(), body_of(answer)
        if status != 200:
            raise Stop("offline" if unreachable(status) else "failed")
        return value

    def discover(self):
        p = urllib.parse.urlsplit(self.address)
        about = self.get(f"{p.scheme}://{p.netloc}/.well-known/oauth-protected-resource{p.path}")
        self.resource = field(about, "resource")
        servers = about.get("authorization_servers")
        self.issuer = servers[0] if isinstance(servers, list) and servers and isinstance(servers[0], str) else ""
        meta = self.get(self.issuer.rstrip("/") + "/.well-known/openid-configuration")
        if meta.get("issuer") != self.issuer:
            raise Stop("bad_address")
        self.ends = {k: field(meta, k + "_endpoint") for k in ("authorization", "token", "registration", "revocation")}
        if not all(map(self.web.allowed, self.ends.values())):
            raise Stop("bad_address")

    def register(self):
        ask = dict(client_name=CLIENT, redirect_uris=["http://127.0.0.1/callback"], grant_types=["authorization_code", "refresh_token"],
                   response_types=["code"], token_endpoint_auth_method="none")
        answer = self.web.send(self.ends["registration"], json.dumps(ask).encode(), {"Content-Type": "application/json"})
        status, value = answer.getcode(), body_of(answer)
        if status not in (200, 201):
            raise Stop("offline" if unreachable(status) else "signin")
        return field(value, "client_id")

    def address_to_open(self, client, redirect):
        verifier, self.state = secrets.token_urlsafe(48), secrets.token_urlsafe(32)
        self.client, self.redirect, self.verifier = client, redirect, verifier
        self.hidden.append(verifier)
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
        url = self.ends["authorization"]
        return url + ("&" if "?" in url else "?") + urllib.parse.urlencode(dict(response_type="code", client_id=client,
            redirect_uri=redirect, scope="openid", state=self.state, code_challenge=challenge, code_challenge_method="S256",
            resource=self.resource))

    def form(self, url, **fields):
        answer = self.web.send(url, urllib.parse.urlencode(fields).encode(), {"Content-Type": "application/x-www-form-urlencoded"})
        return answer.getcode(), body_of(answer)

    def take(self, **grant):
        status, value = self.form(self.ends["token"], client_id=self.client, **grant)
        if status != 200:
            if unreachable(status):
                raise Stop("offline")
            raise Stop("signed_out")
        self.access = field(value, "access_token")
        self.refresh = value.get("refresh_token") or self.refresh
        if isinstance(value.get("id_token"), str):
            self.id_token = value["id_token"]
        left = value.get("expires_in")
        self.until = time.monotonic() + (left if type(left) is int else 300)
        self.hidden += [x for x in (self.access, self.refresh, self.id_token) if isinstance(x, str)]

    def exchange(self, code):
        self.hidden.append(code)
        self.take(grant_type="authorization_code", code=code, redirect_uri=self.redirect, code_verifier=self.verifier)

    def renew(self):
        if not self.refresh:
            raise Stop("signed_out")
        self.take(grant_type="refresh_token", refresh_token=self.refresh)

    def bearer(self):
        if self.until - time.monotonic() < 60:
            self.renew()
        return self.access

    def end(self):
        if self.refresh:
            self.web = Web(self.address)                    # its own, so that Stop does not cut this too
            try:
                self.form(self.ends["revocation"], token=self.refresh, client_id=self.client)
            except Stop:
                pass
        self.access = self.refresh = None

    def who(self):
        """(name or e-mail, a mark of the account) from the id_token. It came from the token address itself, so its
        signature is not checked. The name is shown and forgotten; only the mark is kept."""
        try:
            part = self.id_token.split(".")[1]
            claims = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
            name = next((claims[k] for k in ("email", "preferred_username", "name") if isinstance(claims.get(k), str) and claims[k]), "")
            sub = claims.get("sub")
            mark = hashlib.sha256(("sub:" + sub).encode()).hexdigest()[:16] if isinstance(sub, str) and sub else None
            return self.clean(name)[:200], mark
        except (AttributeError, IndexError, ValueError, TypeError, RecursionError):
            return "", None

    def clean(self, text):
        if not isinstance(text, str):
            return ""
        for secret in self.hidden:
            text = text.replace(secret, "...")
        return text[:MAX_SAID]

# ---- MCP ----

def messages(answer):
    """The JSON messages of an answer: one JSON body, or server-sent events as they come."""
    if "text/event-stream" not in (answer.headers.get("Content-Type") or ""):
        yield body_of(answer)
        return
    data, size = [], 0
    try:
        with answer:
            for raw in iter(lambda: answer.readline(MAX_ANSWER), b""):
                size += len(raw)                            # every byte counts, comments and empty lines too
                if size > MAX_ANSWER:
                    raise Stop("failed")
                line = raw.decode("utf-8", "replace").rstrip("\r\n")
                if line.startswith("data:"):
                    data.append(line[5:].lstrip(" "))
                elif not line and data:
                    try:
                        value = json.loads("\n".join(data))
                    except (ValueError, RecursionError):
                        value = None
                    data = []
                    if isinstance(value, dict):
                        yield value
    except (OSError, ValueError, http.client.HTTPException):
        raise Stop("offline")
    finally:
        answer.limit.cancel()

class Mcp:
    def __init__(self, web, sign):
        self.web, self.sign, self.session, self.ids = web, sign, None, itertools.count(1)

    def post(self, message, timeout):
        data = json.dumps(message, ensure_ascii=False).encode()
        for again in (False, True):
            headers = {"Authorization": "Bearer " + self.sign.bearer(), "Content-Type": "application/json",
                       "Accept": "application/json, text/event-stream"}
            if self.session:
                headers["Mcp-Session-Id"] = self.session
            answer = self.web.send(self.sign.address, data, headers, timeout)
            status = answer.getcode()
            if status != 401:
                break
            shut(answer)
            if again:
                raise Stop("signed_out")
            self.sign.renew()
        if status >= 400:
            error = body_of(answer).get("error")
            if unreachable(status) or status == 404:        # 404: the session is gone, a new run goes on
                raise Stop("offline")
            error = error if isinstance(error, dict) else {}
            raise refusal(error.get("code"), error.get("message"), status)
        return answer

    def request(self, method, params, timeout=60, ask=None):
        """`ask(params)` gives the person's "accept" or "decline" to RotexAI's question, or None to leave it open."""
        number = next(self.ids)
        for attempt in (0, 1):
            try:
                answer = self.post(dict(jsonrpc="2.0", id=number, method=method, params=params), timeout)
                if not self.session:
                    self.session = answer.headers.get("Mcp-Session-Id")
                for m in messages(answer):
                    if m.get("method") == "elicitation/create" and "id" in m and ask:
                        said = ask(m.get("params"))
                        if said:
                            result = dict(action=said, **({"content": {}} if said == "accept" else {}))
                            try:
                                shut(self.post(dict(jsonrpc="2.0", id=m["id"], result=result), 30))
                            except Stop as e:               # too late: the call's own answer says so
                                if e.code != "offline":
                                    raise
                    elif m.get("id") == number and ("result" in m or "error" in m):
                        if "error" in m:
                            error = m["error"] if isinstance(m["error"], dict) else {}
                            raise refusal(None, error.get("message"))
                        return m["result"] if isinstance(m["result"], dict) else {}
                raise Stop("offline")                       # the stream ended without our answer
            except Stop as e:
                # The same id again only fetches the answer that was lost; the server does nothing twice.
                if e.code != "offline" or attempt:
                    raise
                time.sleep(1)

    def start(self):
        self.request("initialize", dict(protocolVersion="2025-06-18", capabilities={"elicitation": {}},
                                        clientInfo={"name": "year-with-ai", "version": "1"}))
        shut(self.post(dict(jsonrpc="2.0", method="notifications/initialized"), 30))

    def tools(self):
        names, cursor = set(), None
        for _ in range(20):
            result = self.request("tools/list", {"cursor": cursor} if cursor else {})
            names.update(t.get("name") for t in result.get("tools") or [] if isinstance(t, dict))
            cursor = result.get("nextCursor")
            if not cursor:
                break
        return names

    def call(self, name, arguments, timeout=60, ask=None):
        """What a tool answers, or its refusal as a Stop."""
        result = self.request("tools/call", dict(name=name, arguments=arguments), timeout, ask)
        content = result.get("content")
        text = content[0].get("text") if isinstance(content, list) and content and isinstance(content[0], dict) else ""
        try:
            value = json.loads(text)
        except (TypeError, ValueError, RecursionError):
            value = None
        if result.get("isError"):
            if isinstance(value, dict):
                raise refusal(value.get("code"), value.get("message"))
            raise refusal(None, text)
        return value

# ---- what was published ----

def read_kept(path, rotexai):
    try:
        if not inside(path):
            return {}
        with open(path, encoding="utf-8") as f:
            value = json.load(f)
    except (OSError, ValueError, RecursionError):
        return {}
    if not isinstance(value, dict) or value.get("rotexai") != rotexai:
        return {}
    return {k: v for k, v in value.items() if k in KEPT and (v is True if k == "approved" else isinstance(v, str))}

def write_kept(path, value):
    folder = os.path.dirname(path)
    if not inside(folder):
        raise Stop("failed")
    handle, new = tempfile.mkstemp(prefix=".published-", dir=folder)
    with os.fdopen(handle, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=1)
    os.replace(new, path)

def cover_mark(inputs):
    """What the cover is made of: its words and what the picture is drawn from. Not the PNG, whose bytes differ between
    browsers."""
    made = [inputs["name"], inputs["facts"], "year-with-ai", inputs["drawn"]]
    return hashlib.sha256(json.dumps(made, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

def next_tag(tag):
    m = re.fullmatch(r"v(\d+)\.(\d+)\.(\d+)", tag or "")
    return f"v{m[1]}.{m[2]}.{int(m[3]) + 1}" if m else "v1.0.0"

def shown(params):
    """RotexAI's question, only when the page can show all of it and a yes or no is all it asks. Else None."""
    if not isinstance(params, dict) or params.get("mode", "form") != "form":
        return None
    schema, message = params.get("requestedSchema") or {}, params.get("message")
    if not isinstance(schema, dict) or schema.get("properties") or schema.get("required"):
        return None
    if not isinstance(message, str) or len(message) > MAX_SAID:
        return None
    return message if any(unicodedata.category(c)[0] in "LNPS" for c in message) else None

def portal_of(address):
    """The website that belongs to an MCP address: mcp.<name> -> portal.<name>, the same with a word before."""
    p = urllib.parse.urlsplit(address); first, _, rest = (p.hostname or "").partition(".")
    if p.hostname in LOOPBACK:
        return f"{p.scheme}://{p.netloc}"
    return f"https://{first[:-3]}portal.{rest}" if first.endswith("mcp") else "https://portal.rotexai.com"

# The page the browser shows when it comes back from the sign-in.
BACK = {True: dict(en="Done. You can go back to your page.", vi="Xong. Bạn quay lại trang của mình nhé."),
        False: dict(en="This sign-in is not the one that is waiting. You can go back to your page.",
                    vi="Lần đăng nhập này không phải lần đang chờ. Bạn quay lại trang của mình nhé.")}

class Publisher:
    signin_wait, answer_wait, build_wait, build_every, busy_wait = 30 * 60, 175, 10 * 60, 5, 5
    ready_wait, ready_every = 120, 3                        # for a project this run has just made
    clock = staticmethod(time.monotonic)

    def __init__(self, year, port, address=None):
        self.year, self.port = int(year), port
        self.address = address or os.environ.get("YEAR_WITH_AI_ROTEXAI") or ADDRESS
        self.path = f"{DATA}/{self.year}/published.json"
        self.lock, self.wake = threading.Lock(), threading.Event()
        self.thread, self.inputs, self.sign, self.waiting, self.reply = None, None, None, None, None
        self.cancelled, self.asked, self.lang = False, 0, "en"
        self.owner, self.web, self.unreadable = "", None, False
        self.new_project, self.ready_until = False, None
        self.view = dict(state="idle")

    def kept(self):
        return read_kept(self.path, self.address)

    def status(self, run=""):
        """What the page shows. The sign-in link, the account and the questions are for the page that pressed only:
        `run` is the value made at its press."""
        with self.lock:
            view = dict(self.view)
            mine = bool(self.owner) and hmac.compare_digest(str(run).encode(), self.owner.encode())
        view["mine"] = mine
        if not mine:
            for k in ("signin", "question"):
                view.pop(k, None)
        url = self.kept().get("url")
        view.update(published=url if url and Web(self.address).allowed(url) else None, again=self.inputs is not None)
        return view

    def show(self, **change):
        with self.lock:
            self.view.update(change)

    # ---- what the page asks ----

    def start(self, page, inputs, run=""):
        """`page` is the one HTML file, `inputs` is {name, facts, image, drawn, lang, mark}. None, None tries the last
        ones again. `run` belongs to the page that pressed. False when nothing was started."""
        with self.lock:
            if self.thread and self.thread.is_alive():
                return False
            if page is not None:
                self.inputs = dict(inputs, page=page)
            if not self.inputs:
                return False
            self.owner, self.web, self.unreadable = run, Web(self.address), False
            self.new_project, self.ready_until = False, None
            self.lang = self.inputs["lang"]
            self.cancelled, self.reply, self.waiting = False, None, None
            self.wake.clear()
            self.view = dict(state="running", step="signin")
            self.thread = threading.Thread(target=self.run, args=(dict(self.inputs),), daemon=True)
            self.thread.start()
        return True

    def last_mark(self):
        with self.lock:
            return (self.inputs or {}).get("mark")

    def answer(self, number, yes, project=None, run=""):
        with self.lock:
            question = self.view.get("question")
            mine = bool(self.owner) and hmac.compare_digest(str(run).encode(), self.owner.encode())
            if not mine or not question or number != question["id"] or self.reply is not None:
                return False
            if question["kind"] in ("project", "shared") and yes and project not in [p["id"] for p in question["choices"]]:
                return False
            self.reply = (yes, project)
            self.view.pop("question")
            self.wake.set()
            return True

    def cancel(self):
        with self.lock:
            if self.thread and self.thread.is_alive():
                self.cancelled = True
                self.view.update(stopping=True)
                self.view.pop("question", None)
                self.wake.set()
                # A moment to say no to RotexAI's question; then whatever is still coming is cut.
                later = threading.Timer(2, self.web.stop)
                later.daemon = True
                later.start()

    def callback(self, query):
        """The browser is back from the sign-in: (accepted, the words to show it). Accepted once."""
        got = {k: v[0] for k, v in urllib.parse.parse_qs(query).items()}
        with self.lock:
            ok = bool(self.waiting and hmac.compare_digest(got.get("state", "").encode(), self.waiting[0].encode())
                      and got.get("iss") == self.waiting[1] and ("code" in got or "error" in got))
            if ok:
                self.waiting, self.reply = None, got
                self.view.pop("signin", None)
                self.wake.set()
        return ok, BACK[ok][self.lang]

    # ---- the run ----

    def check(self):
        if self.cancelled:
            raise Stop("cancelled")

    def wait(self, seconds):
        """The person's answer, or None when the time is over. Cancel ends it at once."""
        self.wake.wait(seconds)
        with self.lock:
            reply, self.reply = self.reply, None
            self.wake.clear()
        return reply

    def question(self, kind, **more):
        with self.lock:
            self.check()
            self.asked += 1
            self.reply = None
            self.wake.clear()
            self.view["question"] = dict(id=self.asked, kind=kind, **more)
        reply = self.wait(self.answer_wait)
        with self.lock:
            self.view.pop("question", None)
        return reply

    def asker(self, kind, unanswered):
        def ask(params):
            message = shown(params)
            if message is None:                             # never a yes to what the person cannot read in full
                self.unreadable = True
                return "decline"
            reply = self.question(kind, message=self.sign.clean(message))
            if self.cancelled:
                return "decline"
            if reply is None:
                unanswered.append(True)
                return None
            return "accept" if reply[0] else "decline"
        return ask

    def run(self, inputs):
        try:
            web = self.web
            self.sign = SignIn(web, self.address)
            try:
                kept = dict(self.kept(), rotexai=self.address)
                self.signed_in(kept)
                account = self.confirm_account()
                mcp = Mcp(web, self.sign)
                mcp.start()
                done = self.publish(mcp, kept, inputs, web, account)
                self.show(state="done", step="ready", **done)
            finally:
                self.sign.end()
        except Stop as e:
            if self.cancelled:
                e = Stop("cancelled")
            if e.code == "signed_out":
                self.forget("client_id")
            link = e.link if e.link and Web(self.address).allowed(e.link) else None
            self.show(state="failed", code=e.code, message=self.sign.clean(e.message), link=link)
        except Exception:                                   # never a trace, a path or an address to the page
            self.show(state="failed", code="failed", message="")
        finally:
            with self.lock:
                self.waiting = None
                for k in ("signin", "question", "stopping", "preparing"):
                    self.view.pop(k, None)

    def forget(self, *keys):
        kept = self.kept()
        if any(kept.pop(k, None) for k in keys):
            write_kept(self.path, kept)

    def known(self):
        """The newest of other years' files, for the app's sign-in and the project: next year uses them again."""
        for path in sorted(glob.glob(f"{glob.escape(DATA)}/*/published.json"), reverse=True):
            kept = read_kept(path, self.address)
            if kept:
                return kept
        return {}

    def signed_in(self, kept):
        sign = self.sign
        sign.discover()
        saved = kept.get("client_id") or self.known().get("client_id")
        client = saved or sign.register()
        url = sign.address_to_open(client, f"http://127.0.0.1:{self.port}/callback")
        with self.lock:
            self.check()
            self.reply = None
            self.wake.clear()
            self.waiting = (sign.state, sign.issuer)
            self.view["signin"] = url
        try:
            open_browser(url)
        except (OSError, webbrowser.Error):                 # the page shows the link too
            pass
        reply = self.wait(self.signin_wait)
        if reply is None:
            # An app that RotexAI no longer knows never comes back: register anew the next time.
            if saved:
                self.forget("client_id")
            raise Stop("cancelled" if self.cancelled else "signin_timeout")
        self.check()
        if "code" not in reply:
            raise Stop("denied" if reply.get("error") == "access_denied" else "signin")
        sign.exchange(reply["code"])
        kept["client_id"] = client                          # approved now, so it is kept and used again
        write_kept(self.path, kept)

    def confirm_account(self):
        """Says which account is signed in, before anything is sent, and gives its mark."""
        name, mark = self.sign.who()
        if name:
            reply = self.question("account", account=name)
            self.check()
            if reply is None:
                raise Stop("no_answer")
            if not reply[0]:
                raise Stop("declined")
        return mark

    def not_ready(self, stop):
        """A new project refused: wait a little, so that the caller can try again, or give up."""
        if self.ready_until is None:
            self.ready_until = self.clock() + self.ready_wait
        if self.clock() >= self.ready_until:
            raise Stop("not_ready", stop.message)
        with self.lock:
            self.wake.clear()
            self.check()
            self.view["preparing"] = True
        self.pause(self.ready_every)                        # cancel ends it
        self.check()

    def pause(self, seconds):
        self.wake.wait(seconds)

    def publish(self, mcp, kept, inputs, web, account):
        def call(name, arguments, **more):
            while True:
                self.check()
                try:
                    got = mcp.call(name, arguments, **more)     # each try is a new call with its own id
                except Stop as e:
                    if not (self.new_project and e.no_access):
                        raise
                    self.not_ready(e)
                    continue
                self.show(preparing=False)
                return got
        def runtime(name, **arguments):
            got = call(name, dict(arguments, object_id=app), timeout=600)
            return got if isinstance(got, dict) else {}
        def save(**change):
            kept.update(change)
            for k in [k for k, v in kept.items() if v is None]:
                del kept[k]
            write_kept(self.path, kept)
        tools = mcp.tools()

        # A place: our project, and our app in it.
        self.show(step="place")
        project = self.project(call, kept, account)
        if project != kept.get("project_id") or account != kept.get("account"):
            save(project_id=project, account=account, object_id=None, url=None, tag=None, approved=None, cover=None)
        app = kept.get("object_id")
        if app and not self.made_here(call, app, project, kept):
            app = None
            save(object_id=None, url=None, tag=None, cover=None, name=None)
        if not app:
            app = self.new_app(call, inputs, kept, save)

        # The page goes in, is saved and gets a version number.
        self.show(step="sending")
        opened = runtime("runtime_workspace_open")
        for k in ("setup_error", "clone_error"):
            if opened.get(k):
                raise refusal(None, str(opened[k]))
        runtime("runtime_workspace_write", path="public/index.html", content=inputs["page"])
        saved = runtime("runtime_git_commit", message=PROJECT, push=True)
        same = bool(saved.get("nothing_to_commit")) and "tag" in kept
        tag = kept["tag"] if same else next_tag(kept.get("tag"))
        for attempt in range(6):
            try:
                runtime("runtime_git_tag", tag=tag)
                break
            except Stop as e:                               # the number is taken by an earlier, lost try
                if e.code != "failed" or attempt == 5:
                    raise
                tag, same = next_tag(tag), False
        save(tag=tag)

        self.show(step="building")
        url, live_before, visibility = self.go_live(call, app, project, tag, kept, save)
        if not web.allowed(url):
            raise Stop("bad_address")
        save(url=url, maybe=None)
        done = dict(url=url, open=f"{portal_of(self.address)}/#/project/{project}/apps/{app}/publish",
                    unchanged=same and live_before)
        asked = []
        mark = cover_mark(inputs)
        if COVER_TOOL in tools and mark != kept.get("cover"):     # the same cover again: nothing is sent or asked
            # The page is live: from here nothing undoes that, whatever happens to its cover. When other people can
            # read the app already, RotexAI asks first; a no, or no answer, leaves the cover as it was.
            self.show(step="ready")
            try:
                def ask(params, person=self.asker("cover", [])):
                    asked.append(True)                      # RotexAI asks only when people outside the project read it
                    return person(params)
                got = mcp.call(COVER_TOOL, dict(object_id=app, title=inputs["name"], description=" · ".join(inputs["facts"])[:300],
                               facts=inputs["facts"], kind="year-with-ai", image_base64=inputs["image"], image_type="image/png"),
                               timeout=330, ask=ask)
                done["cover"] = "kept" if isinstance(got, dict) and got.get("declined") else True
                if self.unreadable:
                    done["cover"] = "unreadable"
                if done["cover"] is True:
                    save(cover=mark)
            except Stop:
                done["cover"] = False
                save(cover=None)                            # whether it arrived is not known: send it next time
        done["readers"] = self.readers(mcp, visibility, bool(asked))
        return done

    def members(self, mcp_call):
        """(how many people are in the project now in use, whether this account owns it and nobody else is in it or
        invited), or None when RotexAI does not say."""
        try:
            got = mcp_call("catalog_list_members", {})
        except Stop as e:
            if e.code in ("cancelled", "signed_out", "offline"):
                raise
            return None
        me, members = (got.get("me"), got.get("members")) if isinstance(got, dict) else (None, None)
        if not isinstance(me, dict) or not isinstance(members, list) or not me.get("user_id"):
            return None
        alone = not got.get("invites") and all(isinstance(m, dict) and m.get("user_id") == me["user_id"] for m in members)
        return len(members), alone and me.get("kind") == "owner"

    def readers(self, mcp, visibility, asked):
        """Who can read the page, from what RotexAI itself answered. None when it did not say."""
        if visibility in ("public", "signed_in"):
            return dict(who=visibility)
        if visibility == "private":
            try:
                found = self.members(mcp.call)
            except Stop:
                found = None
            if found and found[1]:
                return dict(who="me")
            return dict(who="members", count=found[0]) if found and found[0] > 1 else dict(who="project")
        return dict(who="outside") if asked else None

    def made_here(self, call, app, project, kept):
        """Whether the app in published.json is still the one this program made: never write over another."""
        try:
            got = call("catalog_get_object", {"object_id": app})
        except Stop as e:
            if e.code != "gone":
                raise
            return False
        return isinstance(got, dict) and got.get("object_type") == "interface" and got.get("tenant_id") == project \
            and bool(kept.get("name")) and got.get("name") == kept["name"]

    def project(self, call, kept, account):
        listed = call("catalog_list_projects", {})
        listed = [p for p in listed if isinstance(p, dict) and isinstance(p.get("project_id"), str)
                  and ID.fullmatch(p["project_id"])] if isinstance(listed, list) else []
        there = [p["project_id"] for p in listed]
        def use(wanted):
            call("catalog_use_project", {"project_id": wanted})
            return wanted
        # Without a question: the one chosen for this account before, or one it owns and is alone in.
        for before in (kept, self.known()):
            if account and before.get("account") == account and before.get("project_id") in there:
                return use(before["project_id"])
        named = [p for p in listed if p.get("name") == PROJECT]
        for p in named:
            use(p["project_id"])
            found = self.members(call)
            if found and found[1]:
                return p["project_id"]
        choices = lambda of: [dict(id=p["project_id"], name=self.sign.clean(p.get("name"))) for p in of]
        if named:                                           # someone else may be in it: the person decides
            reply = self.question("shared", choices=choices(named) + [dict(id="", name="")])
            self.check()
            if not reply or not reply[0]:
                raise Stop("declined" if reply else "no_answer")
            if reply[1]:
                return use(reply[1])
        try:
            made = call("catalog_create_project", {"name": PROJECT})
        except Stop as e:
            if e.code != "plan_limit" or not listed:
                raise
            # No free place: the person picks one of theirs. Never picked for them.
            reply = self.question("project", choices=choices(listed))
            self.check()
            if not reply or not reply[0]:
                raise Stop("no_place", e.message)
            return use(reply[1])
        made = self.identifier(made, "project")
        self.new_project = True                             # from here a refusal may only mean "not yet"
        return made

    def identifier(self, value, key):
        got = field(value.get(key) if isinstance(value, dict) else None, "id")
        if not ID.fullmatch(got):
            raise Stop("failed")
        return got

    def new_app(self, call, inputs, kept, save):
        name = inputs["name"]
        for wanted in (name, name[:77] + " 2", name[:77] + " 3"):
            try:
                made = call("catalog_create_object", dict(kind="interface", name=wanted,
                                                          description=" · ".join(inputs["facts"])[:300]))
            except Stop as e:
                if e.code == "offline":
                    save(maybe=wanted)                      # it may have been made: the next try takes it
                raise
            # An app of this name that is not ours is left alone.
            if not (isinstance(made, dict) and made.get("existing")) or kept.get("maybe") == wanted:
                app = self.identifier(made, "object")
                save(object_id=app, name=wanted, maybe=None, url=None, tag=None, cover=None)
                return app
        raise Stop("name_taken")

    def approve(self, call, save):
        unanswered = []
        got = call("catalog_set_access", {"roles": [{"role": "User"}]}, timeout=330, ask=self.asker("access", unanswered))
        self.check()
        if self.unreadable:
            raise Stop("unreadable")
        got = got if isinstance(got, dict) else {}
        if got.get("declined"):
            raise Stop("declined")
        if got.get("changed"):
            save(approved=True)
        elif unanswered:
            raise Stop("no_answer")

    def go_live(self, call, app, project, tag, kept, save):
        """(address, was it live already, who may open it if RotexAI says). RotexAI asks the person before anything goes live."""
        if not kept.get("url") and not kept.get("approved"):
            self.approve(call, save)
        again = set()
        while True:
            unanswered = []
            try:
                got = call("catalog_publish_app", {"objects": [app]}, timeout=330, ask=self.asker("publish", unanswered))
                break
            except Stop as e:
                if e.code not in ("access", "busy") or e.code in again:
                    if e.code == "pending":
                        e.link = f"{portal_of(self.address)}/#/project/{project}"
                    raise
                again.add(e.code)
                if e.code == "access":
                    self.approve(call, save)
                else:
                    time.sleep(self.busy_wait)
        self.check()
        if self.unreadable:
            raise Stop("unreadable")
        got = got if isinstance(got, dict) else {}
        if got.get("declined"):
            raise Stop("no_answer" if unanswered else "declined")
        if got.get("pending"):
            raise Stop("pending", link=got.get("link"))
        items = got.get("items")
        item = next((i for i in items if isinstance(i, dict) and i.get("id") == app), {}) if isinstance(items, list) else {}
        if self.new_project and item.get("status") == "failed" and NO_ACCESS.search(str(item.get("message"))):
            self.not_ready(refusal(None, item["message"]))  # nothing went live: ask again
            return self.go_live(call, app, project, tag, kept, save)
        state, said, url = item.get("status"), item.get("message"), item.get("url")
        if not got.get("building"):
            if state not in ("published", "current"):
                e = refusal(None, said or got.get("message"))
                if state in ("failed", "waiting") and e.code == "failed":
                    e.code = "build_failed"
                raise e
            return url or self.site(call, app)["url"], state == "current", item.get("visibility")
        end = time.monotonic() + self.build_wait
        while True:
            site = self.site(call, app)
            build = site.get("build") if isinstance(site.get("build"), dict) else {}
            if site.get("live_version") == tag:
                return site.get("url"), False, None
            if build.get("version") == tag and build.get("status") in ("failed", "timed_out"):
                e = refusal(None, build.get("error"))
                if e.code == "failed":
                    e.code = "build_failed"
                raise e
            if time.monotonic() >= end:
                raise Stop("slow")
            self.wake.wait(self.build_every)                # cancel ends the pause
            self.check()

    def site(self, call, app):
        got = call("catalog_get_site", {"object_id": app})
        if not isinstance(got, dict):
            raise Stop("failed")
        return got
