#!/usr/bin/env python3
"""Rebuild index.html from template.html + the newest RFI Master Log in ./log.

A task is "done" when its latest RFI revision is Approved / Approved with Comments.
Usage: python3 build.py            (writes index.html)
"""
import re, sys, json, glob, os, datetime, collections
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
APPROVED = ("approved", "approved with comments")

TASKS = [  # (name, level tag used by the stage chips)
    ("Conduits PC", None), ("Earth Raft", None),
    ("Wall GF", [1]), ("Slab GF", [1]), ("Wall FF", [1]), ("Slab FF", [1]), ("Wall RF", [1]),
    ("Wiring", [2]), ("TV Wiring", None), ("Cable", None),
    ("Termination Panel", None), ("3rd Fix", [3]), ("T&C", [4]), ("Desnagging", [5]),
]
WEIGHT_GROUPS = [  # same weights as the page (TASK_GROUPS in the HTML)
    (30, ["Conduits PC", "Earth Raft", "Wall GF", "Slab GF", "Wall FF", "Slab FF", "Wall RF"]),
    (30, ["Wiring", "TV Wiring", "Cable"]),
    (30, ["Termination Panel", "3rd Fix"]),
    (10, ["T&C"]),
]
WEIGHT = {n: pct / len(ts) for pct, ts in WEIGHT_GROUPS for n in ts}


def log_date(path):
    m = re.search(r"(\d{2})-(\d{2})-(\d{4})", os.path.basename(path))
    return datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None


def newest_log():
    files = glob.glob(os.path.join(HERE, "log", "*.xlsx"))
    if not files:
        sys.exit("No .xlsx file found in ./log")
    files.sort(key=lambda p: (log_date(p) or datetime.date.min, os.path.getmtime(p)))
    return files[-1]


def classify(desc):
    """Return (task name, floor) for an electrical RFI description, or (None, None)."""
    t = re.sub(r"\s+", " ", str(desc)).lower()
    fl = None
    m = re.search(r"\(\s*\d+\s*-\s*(gf|ff|roof)", t)
    if m:
        fl = m.group(1)
    if "gf&ff" in t.replace(" ", ""):
        fl = "gfff"
    if fl is None:
        if re.search(r"\(\s*\d+\s*-\s*(1st|first)\s*floor", t): fl = "ff"
        elif re.search(r"\(\s*\d+\s*-\s*ground\s*floor", t): fl = "gf"
    if re.search(r"testing\s*(&|and)\s*commissioning", t):
        return "T&C", fl
    if "conduits under pc" in t or ("conduits" in t and "under pc" in t):
        return "Conduits PC", fl
    if "earthing of raft" in t:
        return "Earth Raft", fl
    if "first fix at walls" in t:
        return ("Wall RF", "roof") if "roof" in t else ("Wall", fl)
    if "risers" in t:
        return "Slab", fl
    if "2nd fix" in t and "wiring" in t and "tv system" in t:
        return "TV Wiring", fl
    if "2nd fix" in t and "wiring" in t:
        return "Wiring", fl
    if "main cable" in t:
        return "Cable", fl
    if "termination of electrical distribution panels" in t:
        return "Termination Panel", fl
    if "3rd fix" in t and "internal" in t and "switches" in t and "sockets" in t:
        return "3rd Fix Sockets", fl  # tracked for the materials page only (not a progress task)
    if "3rd fix" in t and "internal" in t and "lighting fixtures" in t:
        return "3rd Fix", fl          # only internal lighting closes this item
    return None, fl


def read_log(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb["WIR-RFIs Log"]
    rows = ws.iter_rows(values_only=True)
    head = [str(c).strip() if c is not None else "" for c in next(rows)]
    col = {h: i for i, h in enumerate(head)}
    need = ["RFI No.", "Rev", "Category", "Building No.", "Document Title/Description/Location",
            "Final Status Date", "Status"]
    miss = [n for n in need if n not in col]
    if miss:
        sys.exit(f"Log columns not found: {miss}. Found: {head}")
    latest = {}
    for r in rows:
        if not r or r[col["Category"]] != "Electrical" or not r[col["RFI No."]]:
            continue
        k = str(r[col["RFI No."]]).strip()
        rev = r[col["Rev"]] or 0
        if k not in latest or rev >= (latest[k][col["Rev"]] or 0):
            latest[k] = r
    return latest, col


def villa_in_text(desc):
    t = re.sub(r"\s+", " ", str(desc))
    nums = set(int(x) for x in re.findall(r"(?:villa|building|bldg)\s*(?:no\.?)?\s*\(?\s*(\d{1,3})\b", t, re.I))
    nums |= set(int(x) for x in re.findall(r"\(\s*(\d{1,3})\s*-\s*(?:gf|ff|roof|flat|1st|first|ground)", t, re.I))
    nums = {n for n in nums if 1 <= n <= 126}
    return nums.pop() if len(nums) == 1 else None


def evidence(latest, col):
    ev = collections.defaultdict(lambda: collections.defaultdict(list))
    for k, r in latest.items():
        name, fl = classify(r[col["Document Title/Description/Location"]])
        if name == "Wall":
            name = {"gf": "Wall GF", "ff": "Wall FF"}.get(fl)
        elif name == "Slab":
            name = {"gf": "Slab GF", "ff": "Slab FF"}.get(fl)
        if not name:
            continue
        b = str(r[col["Building No."]] or "").strip()
        v = villa_in_text(r[col["Document Title/Description/Location"]])
        if v is not None and b != str(v):
            print(f"WARNING building mismatch: {k} column says '{b}', description says {v} -> using {v}")
            b = str(v)
        if b.isdigit():
            rec = (k.replace("RAC-AEC-MK31-RFI-", ""), r[col["Rev"]] or 0,
                   r[col["Final Status Date"]], str(r[col["Status"]] or "").strip())
            if name == "Wiring":
                # "Wiring" task = FIRST-FLOOR wire pulling only (flats 11 & 12; early RFIs used 1-4 numbering,
                # where 3 = 11 and 4 = 12). Ground-floor-only wiring RFIs (flats 01 & 02) do not count.
                d = str(r[col["Document Title/Description/Location"]])
                m = re.search(r"flat\s*(?:no\.?)?\s*([\d,&\s]+)", d, re.I) or re.search(r"1st\s*floor\W*([\d,&\s]+)", d, re.I)
                nums = set(int(x) for x in re.findall(r"\d+", m.group(1))) if m else set()
                if nums & {11, 12, 3, 4}:
                    ev[int(b)]["Wiring"].append(rec)
                    ev[int(b)]["Wiring FF"].append(rec)
            else:
                ev[int(b)][name].append(rec)
    return ev


def stage_of(flags):
    g = lambda names: all(flags[n] for n in names)
    if not g(WEIGHT_GROUPS[0][1]): return 1
    if not g(WEIGHT_GROUPS[1][1]): return 2
    if not g(WEIGHT_GROUPS[2][1]): return 3
    if not flags["T&C"]: return 4
    return 5


def build_data(ev):
    data = {}
    for b in range(1, 127):
        tasks, flags = [], {}
        for name, lv in TASKS:
            rows = [x for x in ev.get(b, {}).get(name, []) if x[3].lower() in APPROVED]
            done = bool(rows)
            t = {"name": name, "s": done or None, "p": done, "m": done, "pend": None, "gap": False, "t": done}
            if lv: t["lv"] = lv
            if rows:
                rows.sort(key=lambda x: (str(x[2]), x[0]))
                dts = [x[2] for x in rows if x[2]]
                t["rfi"] = " / ".join(x[0] for x in rows)
                t["rfiDate"] = max(dts).date().isoformat() if dts else None
                t["rfiTip"] = " · ".join(f"{x[0]} r{x[1]} {x[2].date().isoformat() if x[2] else ''} {x[3]}" for x in rows)
            tasks.append(t); flags[name] = done
        counted = [t for t in tasks if t["name"] in WEIGHT]
        pctW = sum(WEIGHT[t["name"]] for t in counted if t["t"])
        taskdone = [t["t"] for t in tasks]
        socket_rows = [x for x in ev.get(b, {}).get("3rd Fix Sockets", []) if x[3].lower() in APPROVED]
        data[str(b)] = {
            "extra": {"3rd Fix Sockets": bool(socket_rows),
                      "Wiring FF": bool([x for x in ev.get(b, {}).get("Wiring FF", []) if x[3].lower() in APPROVED])},
            "stage": stage_of(flags), "total": sum(taskdone), "all": all(taskdone),
            "remaining": [t["name"] for t in tasks if not t["t"]], "issues": [], "tasks": tasks,
            "taskdone": taskdone, "pct": round(pctW, 1), "ntasks": len(tasks), "mismatches": [],
            "pending": [], "sitenotes": [], "missing": [],
            "pctDone": sum(1 for t in counted if t["t"]), "pctTotal": len(counted),
        }
    return data


def load_edits(data):
    """Manual task edits saved from the page (task_edits_progress.json in the repo root).

    An edit is dropped as soon as the log agrees with it, so a manual override never
    goes stale once the RFI is approved (or withdrawn) in the log.
    """
    p = os.path.join(HERE, "task_edits_progress.json")
    if not os.path.exists(p):
        return {}
    raw = json.load(open(p, encoding="utf-8"))
    raw = raw.get("edits", raw) if isinstance(raw, dict) else {}
    kept, dropped = {}, 0
    for b, tasks in raw.items():
        if b not in data or not isinstance(tasks, dict):
            continue
        cur = {t["name"]: t["t"] for t in data[b]["tasks"]}
        for name, v in tasks.items():
            v = (v is True or v == "true")
            if name in cur and cur[name] != v:
                kept.setdefault(b, {})[name] = v
            else:
                dropped += 1
    print(f"Manual edits: {sum(len(v) for v in kept.values())} applied, {dropped} dropped (log already agrees)")
    return kept


def main():
    path = newest_log()
    latest, col = read_log(path)
    data = build_data(build_ev := evidence(latest, col))
    edits = load_edits(data)
    tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    d = log_date(path)
    riyadh = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3)))
    stamp = f"log of {d.strftime('%d-%m-%Y') if d else os.path.basename(path)} · generated {riyadh.strftime('%Y-%m-%d %H:%M')}"
    html = (tpl.replace("__DATA__", json.dumps(data)).replace("__STAMP__", stamp)
            .replace("__EDITS__", json.dumps(edits)))
    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(html)
    n = sum(d_["total"] for d_ in data.values())
    print(f"Built index.html from {os.path.basename(path)}: {len(latest)} electrical RFIs, {n} tasks done")


if __name__ == "__main__":
    main()
