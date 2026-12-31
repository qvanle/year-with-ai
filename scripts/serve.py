"""Show the report in your browser, on this computer only. Usage: python3 serve.py --year 2027 [--port 9325]"""
import argparse, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "report")

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); ap.add_argument("--port", type=int, default=9325)
    o = ap.parse_args(); files = {"/data.json": f"{DATA}/{o.year}/journey.json", "/story.json": f"{DATA}/{o.year}/story.json"}
    if not os.path.exists(files["/data.json"]):
        sys.exit(f"{files['/data.json']} is missing. Run journey.py first.")
    hosts = {f"localhost:{o.port}", f"127.0.0.1:{o.port}"}

    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=SITE, **k)
        def translate_path(self, path):
            return files.get(path.split("?")[0]) or super().translate_path(path)
        def send_head(self):
            # Another website could point its own name at this computer to read the report; refuse unknown names.
            if self.headers.get("Host") not in hosts:
                self.send_error(403); return None
            return super().send_head()
        def end_headers(self):
            self.send_header("Cache-Control", "no-store"); self.send_header("X-Content-Type-Options", "nosniff"); self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
            super().end_headers()
        def log_message(self, *a):
            pass

    print(f"http://localhost:{o.port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", o.port), Handler).serve_forever()

if __name__ == "__main__":
    main()
