"""Show the report in your browser, on this computer only. Usage: python3 serve.py --year 2027 [--port 9325]"""
import argparse, hmac, json, os, secrets, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA
from share import Refused, inside, share

MAX_BODY = 5 * 1024 * 1024
SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "report")

def make_server(year, port):
    files = {"/data.json": f"{DATA}/{year}/journey.json", "/story.json": f"{DATA}/{year}/story.json"}
    if not os.path.exists(files["/data.json"]):
        sys.exit(f"{files['/data.json']} is missing. Run journey.py first.")
    hosts, token = set(), secrets.token_urlsafe(32)

    class Handler(SimpleHTTPRequestHandler):
        timeout = 30

        def __init__(self, *a, **k):
            super().__init__(*a, directory=SITE, **k)
        def translate_path(self, path):
            mine = files.get(path.split("?")[0])
            if mine:
                return mine if inside(mine) else os.devnull + "/no"     # a link out of the data folder is not served
            return super().translate_path(path)
        def send_head(self):
            # Another website could point its own name at this computer to read the report; refuse unknown names.
            if self.headers.get("Host") not in hosts:
                self.send_error(403); return None
            if self.path.split("?")[0] == "/token.json":   # only our own page can read this answer
                self.answer(200, {"token": token}, body=self.command != "HEAD"); return None
            return super().send_head()
        def answer(self, status, value, body=True):
            data = json.dumps(value).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if body:
                self.wfile.write(data)
        def refused(self):
            """Why this request may not start a share: (status, words), or None."""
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
            if self.path != "/share":
                return self.send_error(404)
            no = self.refused()
            if no:
                return self.answer(no[0], {"ok": False, "error": no[1], "hits": []})
            try:
                ask = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            except (ValueError, RecursionError):
                return self.answer(400, {"ok": False, "error": "That is not JSON.", "hits": []})
            try:
                self.answer(200, share(year, ask))
            except Refused as e:
                self.answer(422, {"ok": False, "error": str(e), "hits": e.hits})
            except Exception:                               # never send a trace or a path to the page
                self.answer(500, {"ok": False, "error": "The page could not be made.", "hits": []})
        def end_headers(self):
            self.send_header("Cache-Control", "no-store"); self.send_header("X-Content-Type-Options", "nosniff"); self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            super().end_headers()
        def log_message(self, *a):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    hosts.update({f"localhost:{server.server_port}", f"127.0.0.1:{server.server_port}"})
    return server

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); ap.add_argument("--port", type=int, default=9325)
    o = ap.parse_args(); server = make_server(o.year, o.port)
    print(f"http://localhost:{server.server_port}", flush=True)
    server.serve_forever()

if __name__ == "__main__":
    main()
