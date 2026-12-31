"""Count saved code per month. Read only. Usage: python3 code_stats.py --year 2027"""
import argparse, collections, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, config, expand

NOISE = re.compile(r"(lock|node_modules|dist/|build/|vendor/|generated|\.min\.|\.svg|\.png|\.jpg|\.csv|\.pdf|\.ipynb|\.json$|\.sum$)")
CODE = re.compile(r"\.(go|rs|py|ts|tsx|js|jsx|mjs|cjs|css|scss|html|sql|sh|move|java|kt|swift|c|cc|cpp|h|vue|astro|ned|ftl)$")
TESTS = re.compile(r"(^|/)(tests?|__tests__|e2e|spec)/|_test\.|\.test\.|\.spec\.|(^|/)test_")
FEATURE = re.compile(r"^\W*(feat|feature)\b|^\W*(\w+(\([\w\-/, ]+\))?: *)?(add|build|implement|create|introduce|support|enable|launch)\b", re.I)
FIX = re.compile(r"\b(fix|fixes|fixed|bug|hotfix|broken|repair)\b", re.I)
UNDO = re.compile(r"\b(revert|rollback|undo|restore)\b", re.I)
AI = re.compile(r"claude|codex|copilot|cursor|gemini|anthropic|openai|aider|opencode|goose|devin|windsurf|antigravity|qwen|\bamp\b|droid", re.I)

def git(d, *a, timeout=100):
    return subprocess.run(["git", "-C", d, *a], capture_output=True, text=True, errors="ignore", timeout=timeout).stdout

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--year", type=int, required=True); y = ap.parse_args().year
    cfg = config(); repos = {}
    author = cfg["author"] or subprocess.run(["git", "config", "--global", "user.email"], capture_output=True, text=True).stdout.strip()
    if not author:
        sys.exit('Set "author" in config.json: without it, other people\'s code would be counted as yours.')
    for root in expand(cfg["code_roots"]):
        found = subprocess.run(["find", root, "-maxdepth", "9", "(", "-name", "node_modules", "-o", "-name", "vendor", "-o", "-name",
                                ".cache", ")", "-prune", "-o", "-name", ".git", "-print"], capture_output=True, text=True).stdout
        for g in found.splitlines():
            d = os.path.dirname(g); c = git(d, "rev-parse", "--path-format=absolute", "--git-common-dir").strip()
            if c:
                repos.setdefault(c, d)
    fmt = "--format=%x01%H%x02%ad%x02%(trailers:key=Co-Authored-By,separator=%x20)%x02%s"
    def log(d):
        return d, git(d, "log", "--all", "--no-merges", "--author=" + author, f"--since={y-1}-12-31", f"--until={y+1}-01-02",
                      "--numstat", "--date=format:%Y-%m-%d", fmt)
    commits = {}
    with ThreadPoolExecutor(4) as ex:
        for d, out in ex.map(log, repos.values()):
            for block in out.split("\x01")[1:]:
                head, _, body = block.partition("\n"); h, day, co, subject = (head.split("\x02", 3) + [""] * 3)[:4]
                if day[:4] != str(y) or h in commits:
                    continue
                k = collections.Counter()
                for line in body.split("\n"):
                    p = line.split("\t")
                    if len(p) == 3 and p[0].isdigit() and not NOISE.search(p[2]):
                        name = p[2].replace("}", "")
                        kind = ("test" if TESTS.search(name) else "code") if CODE.search(name) else "other"
                        k[kind] += int(p[0]); k["-" + kind] += int(p[1]); k["files_" + kind] += 1
                commits[h] = dict(day=day, repo=os.path.basename(d), subject=subject, ai=bool(AI.search(co)), k=k)
    months = collections.defaultdict(list); weeks = collections.Counter(); first = {}
    import datetime as dt
    for c in commits.values():
        months[c["day"][:7]].append(c); day = dt.date.fromisoformat(c["day"])
        weeks[(day - dt.timedelta(day.weekday())).isoformat()] += 1
        first[c["repo"]] = min(first.get(c["repo"], "9"), c["day"])
    pct = lambda a, b: round(100 * a / b, 1) if b else None
    table = {}
    for m, v in sorted(months.items()):
        size = lambda c: c["k"]["code"] + c["k"]["test"] + c["k"]["other"]
        normal = [c for c in v if size(c) <= 20000]; s = lambda x: sum(c["k"][x] for c in normal)
        coded = [c for c in v if c["k"]["files_code"] or c["k"]["files_test"]]
        table[m] = dict(commits=len(v), active_days=len({c["day"] for c in v}), code_added=s("code"), code_removed=s("-code"),
            tests_added=s("test"), tests_removed=s("-test"), features=sum(bool(FEATURE.search(c["subject"])) for c in v),
            fix_pct=pct(sum(bool(FIX.search(c["subject"])) for c in v), len(v)),
            undo_pct=pct(sum(bool(UNDO.search(c["subject"])) for c in v), len(v)),
            with_tests_pct=pct(sum(c["k"]["files_test"] > 0 for c in coded), len(coded)), code_commits=len(coded),
            ai_marked_pct=pct(sum(c["ai"] for c in v), len(v)), imports_left_out=len(v) - len(normal),
            top_repos=collections.Counter(c["repo"] for c in v).most_common(3))
    moved = lambda c: sum(n for x, n in c["k"].items() if not x.startswith("files"))
    big = [dict(day=c["day"], repo=c["repo"], added=c["k"]["code"] + c["k"]["test"], removed=c["k"]["-code"] + c["k"]["-test"],
                subject=c["subject"][:110]) for c in sorted(commits.values(), key=moved, reverse=True)[:25]]
    out = dict(year=y, months=table, weeks=dict(sorted(weeks.items())),
               days=dict(sorted(collections.Counter(c["day"] for c in commits.values()).items())), biggest_changes=big,
               first_commit_of_repo=dict(sorted(first.items(), key=lambda t: t[1])))
    os.makedirs(f"{DATA}/{y}", mode=0o700, exist_ok=True); json.dump(out, open(f"{DATA}/{y}/code.json", "w"), indent=1)
    for m, r in table.items():
        print(m, {k: v for k, v in r.items() if k != "top_repos"}, r["top_repos"])
    print("Saved", f"{DATA}/{y}/code.json", "| commits", len(commits), "| repos read", len(repos))

if __name__ == "__main__":
    main()
