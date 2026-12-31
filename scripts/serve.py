"""Show the report in your browser, on this computer only. Usage: python3 serve.py --year 2027 [--port 9325]"""
import argparse, base64, hashlib, hmac, html, io, json, os, re, secrets, signal, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA
from share import LOCK, Refused, inside, prepare
import publish

MAX_BODY = 5 * 1024 * 1024
SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "report")

# A file opened from the disk may load nothing: all it needs is inside it.
ONLY_ITSELF = "default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:"
SPECIFIER = re.compile(r"""((?:^|;)\s*(?:import|export)\b[^'"();]*?\bfrom\s*|(?:^|;)\s*import\s*|\bimport\s*\(\s*)(['"])\./([\w.-]+\.js)\2""", re.M)

def data_address(kind, data):
    return f"data:{kind};base64,{base64.b64encode(data).decode()}"

def one_file(public):
    """The shared page as one HTML file that opens from the disk. Scripts are modules at data: addresses, found by an
    import map that lang.js writes for the language shown; the data answers the page's own fetch."""
    def read(name, mode="r"):
        path = os.path.join(public, name)
        if os.path.islink(path) or not inside(path):
            raise OSError(name)
        with open(path, mode, **({} if "b" in mode else {"encoding": "utf-8"})) as f:
            return f.read()
    names = sorted(os.listdir(public))
    modules = {n: data_address("text/javascript", SPECIFIER.sub(r"\1'ywa/\3'", read(n)).encode())
               for n in names if n.endswith(".js") and n != "lang.js"}
    held = {n: json.loads(read(n)) for n in names if n.endswith(".json")}
    script = lambda text: "<script>" + text.replace("</script", "<\\/script") + "</script>"
    value = lambda x: json.dumps(x, ensure_ascii=False).replace("<", "\\u003c")
    start = script(f"""
const HELD = {value(held)}, MODULES = {value(modules)}
window.fetch = url => Promise.resolve(HELD[url] ? new Response(JSON.stringify(HELD[url])) : new Response('', {{ status: 404 }}))
window.oneFile = lang => {{
  const map = {{}}
  for (const [name, at] of Object.entries(MODULES)) if (!/\\.vi\\.js$/.test(name)) map['ywa/' + name] = (lang === 'vi' && MODULES[name.replace(/js$/, 'vi.js')]) || at
  return map
}}
""")
    style = re.sub(r"url\((fonts/[\w.-]+\.ttf)\)", lambda m: f"url({data_address('font/ttf', read(m[1], 'rb'))})", read("style.css"))
    licences = "\n".join(read(f"fonts/{n}") for n in sorted(os.listdir(os.path.join(public, "fonts"))) if n.startswith("OFL"))
    page = read("index.html")
    for old, new in (('<meta charset="utf-8">', f'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{ONLY_ITSELF}">' + start),
                     ('href="favicon.svg"', f'href="{data_address("image/svg+xml", read("favicon.svg", "rb"))}"'),
                     ('<link rel="stylesheet" href="style.css">', f"<style>/* The fonts' licences:\n{licences.replace('*/', '* /')}\n*/\n{style}</style>"),
                     ('<script src="lang.js"></script>', script(read("lang.js")))):
        if page.count(old) != 1:
            raise OSError("index.html")
        page = page.replace(old, new)
    return page.encode()

PUBLISH = ("/publish/start", "/publish/status", "/publish/answer", "/publish/cancel")

def cover_of(ask):
    """What the page says of the cover: its title, three facts, its picture (PNG), what the picture is drawn from and the language. None if not so."""
    name, facts, image, drawn = ask.get("name"), ask.get("facts"), ask.get("image"), ask.get("drawn")
    if not (isinstance(name, str) and name.strip() and isinstance(facts, list) and len(facts) <= 3
            and all(isinstance(f, str) for f in facts) and isinstance(image, str)
            and isinstance(drawn, dict) and len(json.dumps(drawn)) <= 2000):
        return None
    try:
        picture = base64.b64decode(image, validate=True)
    except ValueError:
        return None
    if not picture.startswith(b"\x89PNG") or len(picture) > 2 * 1024 * 1024:
        return None
    line = lambda text, most: " ".join(text.split())[:most]
    mark = ask.get("mark")
    return dict(name=line(name, 80), facts=[line(f, 40) for f in facts], image=image, drawn=drawn, lang="vi" if ask.get("lang") == "vi" else "en",
                mark=mark if isinstance(mark, str) else "")

def mark_of(page):
    """The fingerprint of the prepared page: its words, its numbers and what the cover is drawn from are all in it."""
    return hashlib.sha256(page).hexdigest()

def make_server(year, port):
    files = {"/data.json": f"{DATA}/{year}/journey.json"}
    files.update({f"/{n}": f"{DATA}/{year}/{n}" for n in ("story.json", "story.en.json", "story.vi.json")})
    if not os.path.exists(files["/data.json"]):
        sys.exit(f"{files['/data.json']} is missing. Run journey.py first.")
    hosts, token = set(), secrets.token_urlsafe(32)
    made = f"{DATA}/{year}/share"                           # what share.py writes; public/ in it is the page

    class Handler(SimpleHTTPRequestHandler):
        timeout = 30

        def __init__(self, *a, **k):
            super().__init__(*a, directory=SITE, **k)
        def translate_path(self, path):
            mine = files.get(path.split("?")[0])
            if mine:
                return mine if inside(mine) else os.devnull + "/no"     # a link out of the data folder is not served
            if path.startswith("/share/"):                  # the preview of the shared page
                rel = os.path.relpath(super().translate_path(path[len("/share"):]), SITE)
                shown = os.path.join(made, "public", rel, "")[:-1] + ("/" if path.split("?")[0].endswith("/") else "")
                return shown if inside(shown) else os.devnull + "/no"
            return super().translate_path(path)
        def send_head(self):
            # Another website could point its own name at this computer to read the report; refuse unknown names.
            if self.headers.get("Host") not in hosts:
                self.send_error(403); return None
            if self.path.split("?")[0] == "/token.json":   # only our own page can read this answer
                self.answer(200, {"token": token}, body=self.command != "HEAD"); return None
            if self.path.split("?")[0] == "/langs.json":   # the stories there are: asking for a missing one logs an error
                there = [n for n in ("story.json", "story.en.json", "story.vi.json") if os.path.isfile(files[f"/{n}"])]
                self.answer(200, {"files": there}, body=self.command != "HEAD"); return None
            if self.path.split("?")[0] == "/callback":     # the browser is back from the RotexAI sign-in
                return self.back()
            return super().send_head()
        def back(self):
            if self.command != "GET" or self.client_address[0] != "127.0.0.1":
                self.send_error(404); return None
            ok, words = publisher.callback(self.path.partition("?")[2])
            data = f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>RotexAI</title><p style="font:20px system-ui,sans-serif;margin:15vh auto;max-width:26em;padding:0 20px">{html.escape(words)}</p>'.encode()
            self.send_response(200 if ok else 400)
            self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        def answer(self, status, value, body=True):
            data = json.dumps(value).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if body:
                self.wfile.write(data)
        def refused(self):
            """Why this request may not start a share or a publish: (status, words), or None."""
            h = self.headers; host = h.get("Host")
            if self.client_address[0] != "127.0.0.1" or host not in hosts:
                return 403, "Only this computer may do this."
            if h.get("Origin") != f"http://{host}":
                return 403, "Only the report page may do this."
            if not hmac.compare_digest((h.get("X-Share-Token") or "").encode(), token.encode()):
                return 403, "Open the report page again."
            if (h.get("Content-Type") or "").split(";")[0].strip().lower() != "application/json":
                return 415, "Send JSON."
            length = h.get("Content-Length") or ""
            if not (length.isascii() and length.isdigit()) or h.get("Transfer-Encoding"):
                return 411, "Say how long the request is."
            if len(length) > 9 or int(length) > MAX_BODY:
                return 413, "The request is too large."
        def do_POST(self):
            if self.path not in ("/share",) + PUBLISH:
                return self.send_error(404)
            no = self.refused()
            if no:
                return self.answer(no[0], {"ok": False, "error": no[1], "hits": []})
            try:
                ask = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            except (ValueError, RecursionError):
                return self.answer(400, {"ok": False, "error": "That is not JSON.", "hits": []})
            try:
                if self.path == "/share":
                    with LOCK:                              # no other share between the page and its fingerprint
                        out = prepare(year, ask)
                        try:
                            out["mark"] = mark_of(one_file(os.path.join(made, "public")))
                        except (OSError, ValueError):
                            out["mark"] = ""                # then publishing says the page is not ready
                    return self.answer(200, out)
                self.answer(*self.publishing(ask if isinstance(ask, dict) else {}))
            except Refused as e:
                self.answer(422, {"ok": False, "error": str(e), "hits": e.hits})
            except Exception:                               # never send a trace or a path to the page
                self.answer(500, {"ok": False, "error": "The page could not be made.", "hits": []})
        def publishing(self, ask):
            """(status, answer) of a /publish route. What is sent is exactly the page the person previewed: its
            fingerprint comes back with the press, and the bytes are fixed here."""
            run = ask.get("run") if isinstance(ask.get("run"), str) else ""
            if self.path == "/publish/start":
                again = ask.get("again") is True
                inputs = None if again else cover_of(ask)
                if not again and not inputs:
                    return 422, {"ok": False, "error": "no_cover"}
                try:
                    with LOCK:
                        if not inside(made):
                            raise OSError(made)
                        page = one_file(os.path.join(made, "public"))
                except (OSError, ValueError):
                    return 409, {"ok": False, "error": "no_page"}
                if mark_of(page) != (publisher.last_mark() if again else inputs["mark"]):
                    return 409, {"ok": False, "error": "changed"}
                new = secrets.token_urlsafe(24)
                if publisher.start(None if again else page.decode(), inputs, new):
                    return 200, dict(publisher.status(new), ok=True, run=new)
            elif self.path == "/publish/answer":
                publisher.answer(ask.get("id"), ask.get("yes") is True, ask.get("project"), run)
            elif self.path == "/publish/cancel":
                publisher.cancel()
            return 200, dict(publisher.status(run), ok=True)
        def end_headers(self):
            self.send_header("Cache-Control", "no-store"); self.send_header("X-Content-Type-Options", "nosniff"); self.send_header("Referrer-Policy", "no-referrer")
            # Only our own page may frame the preview. blob: is for the cover picture, drawn in the page.
            framed = "'self'" if getattr(self, "path", "").startswith("/share/") else "'none'"
            self.send_header("Content-Security-Policy", f"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' blob:; frame-ancestors {framed}")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            super().end_headers()
        def log_message(self, *a):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    hosts.update({f"localhost:{server.server_port}", f"127.0.0.1:{server.server_port}"})
    publisher = server.publisher = publish.Publisher(year, server.server_port)
    return server

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); ap.add_argument("--port", type=int, default=9325)
    o = ap.parse_args(); server = make_server(o.year, o.port)
    print(f"http://localhost:{server.server_port}", flush=True)
    def end(*a):
        raise KeyboardInterrupt
    # Closing the terminal or stopping the program must still end the sign-in it holds.
    ways = [getattr(signal, n) for n in ("SIGINT", "SIGTERM", "SIGHUP") if hasattr(signal, n)]
    for way in ways:
        signal.signal(way, end)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        for way in ways:                                    # a second signal does not cut the ending short
            signal.signal(way, signal.SIG_IGN)
        server.publisher.cancel()
        if server.publisher.thread:
            server.publisher.thread.join(10)

if __name__ == "__main__":
    main()
