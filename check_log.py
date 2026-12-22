#!/usr/bin/env python3
"""Exit 1 (alarm) if no RFI log was added/updated today (Riyadh time).

OK when either: the newest log's file name carries today's date (dd-mm-yyyy),
or the log folder was changed by a commit made today.
"""
import re, glob, os, sys, datetime, subprocess

TZ = datetime.timezone(datetime.timedelta(hours=3))      # Asia/Riyadh
today = datetime.datetime.now(TZ).date()
files = glob.glob("log/*.xlsx")
reason = None

dates = []
for f in files:
    m = re.search(r"(\d{2})-(\d{2})-(\d{4})", os.path.basename(f))
    if m:
        dates.append(datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1))))
newest = max(dates) if dates else None
if newest == today:
    reason = f"log file dated {newest:%d-%m-%Y}"

if not reason:
    out = subprocess.run(["git", "log", "-1", "--format=%cI", "--", "log"],
                         capture_output=True, text=True).stdout.strip()
    if out:
        last = datetime.datetime.fromisoformat(out).astimezone(TZ).date()
        if last == today:
            reason = f"log folder committed today ({last})"

if reason:
    print(f"OK: {reason}")
    sys.exit(0)
print(f"ALARM: the RFI log was not updated today ({today:%d-%m-%Y}). Newest log in repo: "
      f"{newest:%d-%m-%Y}" if newest else f"ALARM: no RFI log updated today ({today:%d-%m-%Y}).")
sys.exit(1)
