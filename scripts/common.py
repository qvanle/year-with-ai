"""Shared helpers. Python 3.9+, standard library only."""
import csv, datetime as dt, glob, gzip, json, os, re

HOME = os.path.expanduser("~")
DATA = os.environ.get("YEAR_WITH_AI_DATA") or HOME + "/.year-with-ai"
DEFAULT_CONFIG = {
    "skip_tools": [],           # e.g. ["goose"]
    "more_places": {},          # extra file patterns per tool, e.g. {"codex": ["~/other/sessions/**/*.jsonl"]}
    # Claude Code homes. Apps that give Claude Code its own home need a line here.
    "transcript_roots": ["~/.claude", "~/Library/Application Support/orca/claude-profiles/*/home"],
    "history": "~/.claude/history.jsonl",
    "orca_db": "~/Library/Application Support/orca/agent-session-domain.db",  # skipped when Orca is not installed
    "code_roots": ["~/projects", "~/code", "~/src", "~/dev", "~/repos", "~/work"],
    "author": "",               # part of your git name or email; empty = git config user.email
    "exclude_path": r"/tmp/",   # chats started in these folders are tests, not real work
    "exclude_first_text": "",   # chats whose first message matches this are tests
    "exclude_chats": [],        # chat ids (or the start of one) to leave out
    "project_patterns": [r"/orca/workspaces/([^/]+)", r"/(?:projects|code|src|dev|repos|work)/([^/]+)"],
    "project_alias": {},        # {"old-name": "new-name"} when one project has two folder names
}

def config():
    p = os.path.join(DATA, "config.json")
    c = dict(DEFAULT_CONFIG)
    if os.path.exists(p):
        c.update(json.load(open(p)))
    return c

CONFIG = config()

def expand(patterns):
    out = []
    for p in patterns:
        for x in glob.glob(os.path.expanduser(p)):
            x = os.path.realpath(x)
            if x not in out:
                out.append(x)
    return out

# A name such as password or token, then = or : and a value.
KEY_VALUE = re.compile(r"(?i)\b([\w\-]*(?:password|passwd|secret|token|api_?key)[\w\-]*\s*[=:]\s*)[\"']?([^\s\"',;]{6,})")
SECRETS = [
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?(-----END [A-Z ]*PRIVATE KEY-----|$)", re.S), "<R>"),
    (re.compile(r"\{[^{}]*\"(access|refresh|id)_token\".*?(\}|$)", re.S), "<R>"),
    (re.compile(r"eyJ[\w\-.]+"), "<R>"),
    (re.compile(r"\b(sk|ghp|gho|github_pat|glpat|xox[abp])[-_][\w\-]{8,}"), "<R>"),
    (KEY_VALUE, r"\1<R>"),
    (re.compile(r"(?i)\b((?:password|passwd|passcode)\s+is\s+)[\"']?(?=[^\s\"',;]*\d)[^\s\"',;]{6,}"), r"\1<R>"),
    (re.compile(r"(?i)\b((?:mật\s*khẩu|mat\s*khau)(?:\s+(?:là|la))?\s*[=:]?\s*)[\"']?(?=[^\s\"',;]*\d)[^\s\"',;]{6,}"), r"\1<R>"),
    (re.compile(r"\b(AKIA|ASIA)[0-9A-Z]{16}\b"), "<R>"),
    (re.compile(r"\b(AIza[\w\-]{20,}|npm_[A-Za-z0-9]{20,})"), "<R>"),
    (re.compile(r"(?i)(://[^/\s:@]+:)[^@\s]+@"), r"\1<R>@"),
    (re.compile(r"[A-Za-z0-9_\-]{28,}"), "<R>"),
]
PASTE = re.compile(r"<pasted_content.*?(</pasted_content[^>]*>|$)|\[Pasted text[^\]]*\]", re.S)
IMAGE = re.compile(r"\[Image[^\]]*\]")

def clean(text, limit):
    """Remove pasted blocks and login keys BEFORE cutting, so half a key can never survive."""
    text = IMAGE.sub("[I]", PASTE.sub("[P]", text))
    for rx, rep in SECRETS:
        text = rx.sub(rep, text)
    return re.sub(r"\s+", " ", text).strip()[:limit]

def words(text):
    return len(re.sub(r"\[[PI]\]|<R>", " ", text).split())

def local(ts):
    """ISO string or milliseconds -> local naive datetime."""
    if isinstance(ts, (int, float)):
        return dt.datetime.fromtimestamp(ts / 1000)
    return dt.datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone().replace(tzinfo=None)

def project(path):
    path = path or ""
    m = next(filter(None, (re.search(p, path) for p in CONFIG["project_patterns"])), None)
    name = m.group(1) if m else (os.path.basename(path.rstrip("/")) or "home")
    return CONFIG["project_alias"].get(name, name)

def read_rows(path):
    if not os.path.exists(path):
        return []
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(x) for x in f if x.strip()]

def write_rows(path, rows):
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    tmp = path + ".tmp"
    with gzip.open(tmp, "wt", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)

def archive(year, kind):
    rows = []
    for p in sorted(glob.glob(f"{glob.escape(DATA)}/archive/{year}-*/{kind}.jsonl.gz")):
        rows += read_rows(p)
    return rows

def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))
