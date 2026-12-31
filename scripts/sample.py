"""Build small, blind files for the judges.
Usage: python3 sample.py --year 2027 [--split 2027-07-01] [--per-period 200] [--chats 90] [--batches 3]
       python3 sample.py --year 2027 --quick      (60 messages for a quick journey)"""
import argparse, csv, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import DATA, archive, read_csv

def usable(year):
    """The messages a judge can mark, and a sentence on why they are fewer than all."""
    every = archive(year, "messages")
    kept = [m for m in every if not m["skip"]]
    msgs = [m for m in kept if m["words"] >= 4]
    print(f"{len(msgs)} of {len(every)} messages can be marked: {len(every) - len(kept)} are from test chats or other AIs, "
          f"{len(kept) - len(msgs)} are shorter than 4 words.")
    return msgs

def quick(year):
    y = f"{DATA}/{year}"; os.makedirs(y, mode=0o700, exist_ok=True)
    if os.path.exists(f"{y}/marks-quick.csv"):
        sys.exit(f"{y}/marks-quick.csv already exists. Move it away first, so old marks are never mixed with a new sample.")
    msgs = usable(year)
    pick = random.Random(year).sample(msgs, min(60, len(msgs))); ids = [f"q{i:03d}" for i in range(1, len(pick) + 1)]
    with open(f"{y}/quick.tsv", "w", encoding="utf-8") as f:
        f.write("".join(f"{i}\t{m['text'][:220]}\n" for i, m in zip(ids, pick)))
    with open(f"{y}/quick-key.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["id", "date", "message"]); w.writerows([i, m["time"][:10], m["text"][:220]] for i, m in zip(ids, pick))
    for name in ("quick.tsv", "quick-key.csv"):
        os.chmod(f"{y}/{name}", 0o600)
    print("messages", len(pick), "->", f"{y}/quick.tsv")

def main():
    ap = argparse.ArgumentParser(); a = ap.add_argument
    a("--year", type=int, required=True); a("--split", action="append", help="first day of a new period; may repeat")
    a("--per-period", type=int, default=200); a("--chats", type=int, default=90); a("--batches", type=int, default=3)
    a("--anchors", type=int, default=60); a("--out"); a("--quick", action="store_true"); o = ap.parse_args()
    if o.quick:
        return quick(o.year)
    out = o.out or f"{DATA}/{o.year}/judging"; os.makedirs(out, mode=0o700, exist_ok=True)
    if any(f.startswith("lab_") for f in os.listdir(out)):
        sys.exit(f"{out} already holds marks. Use --out for a new folder, so old marks are never mixed with a new sample.")
    rnd = random.Random(o.year); cuts = sorted(o.split or [f"{o.year}-07-01"])
    period = lambda t: 1 + sum(t[:10] >= c for c in cuts)
    msgs = usable(o.year)
    pick = []
    for p in range(1, len(cuts) + 2):
        pool = [m for m in msgs if period(m["time"]) == p]; print("period", p, "messages available", len(pool))
        pick += [(f"P{p}", m["time"][:10], m["text"][:220]) for m in rnd.sample(pool, min(o.per_period, len(pool)))]
    # Anchors: messages already marked last year. They show if this year's judges are stricter or softer.
    before = f"{DATA}/{o.year-1}/marks-messages.csv"
    if os.path.exists(before):
        for r in rnd.sample(read_csv(before), o.anchors):
            pick.append(("anchor:" + r["id"], r["date"], r["message"]))
    else:
        print("No marks from last year: no anchors, so do not compare the message scores with last year.")
    rnd.shuffle(pick); ids = [f"m{i:04d}" for i in range(1, len(pick) + 1)]
    with open(f"{out}/key_messages.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["id", "period", "date", "message"]); w.writerows([i, *p] for i, p in zip(ids, pick))
    def batches(items, extra):
        size = -(-len(items) // o.batches); parts = [items[i * size:(i + 1) * size] for i in range(o.batches)]
        return [p + parts[(i + 1) % len(parts)][:extra] for i, p in enumerate(parts)]
    for i, b in enumerate(batches([f"{i}\t{p[2]}" for i, p in zip(ids, pick)], 30), 1):
        open(f"{out}/msgs_{i}.tsv", "w").write("\n".join(b) + "\n")
    chats = [c for c in archive(o.year, "chats") if not c["skip"] and c["human"] >= 3]
    print("chats available", len(chats)); quarter = {}
    for c in chats:
        quarter.setdefault((int(c["start"][5:7]) - 1) // 3, []).append(c)
    share = max(1, o.chats // max(1, len(quarter))); take = [c for q in quarter.values() for c in rnd.sample(q, min(share, len(q)))]
    left = [c for c in chats if c not in take]; take += rnd.sample(left, min(len(left), max(0, o.chats - len(take))))
    take.sort(key=lambda c: c["start"]); digest = []
    for i, c in enumerate(take, 1):
        c["cid"] = f"c{i:03d}"; n = ", ".join(f"{k} {c[k]}" for k in ("human", "stops", "tools", "edits", "tests", "commits", "pushes", "errors", "subagents"))
        digest.append(f"{c['cid']} | {c['start']} | {c['project']} | {n}\nUSER MESSAGES:\n" + "\n".join("- " + x for x in c["messages"]) + f"\nLAST AI TEXT: {c['last']}")
    rnd.shuffle(digest)
    for i, b in enumerate(batches(digest, 6), 1):
        open(f"{out}/chats_{i}.txt", "w").write("\n=====\n".join(b) + "\n")
    with open(f"{out}/key_chats.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["id", "chat", "start", "project", "source"]); w.writerows([c["cid"], c["key"], c["start"], c["project"], c["source"]] for c in take)
    json.dump(dict(year=o.year, cuts=cuts, batches=o.batches, messages=len(pick), chats=len(take)), open(f"{out}/plan.json", "w"))
    print("messages", len(pick), "chats", len(take), "->", out)

if __name__ == "__main__":
    main()
