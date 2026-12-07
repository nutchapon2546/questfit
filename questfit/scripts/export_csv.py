"""Export all study data to CSV files (folder ./export) for analysis in Python, SPSS or Excel.
Usage: python export_csv.py"""
import os, pandas as pd
from common import get, need_env

need_env()
os.makedirs("export", exist_ok=True)
for t in ["profiles", "activity_sessions", "daily_checkins", "weekly_weights", "quests", "questionnaires", "badges"]:
    rows = get(t, {"select": "*", "limit": "100000"})
    pd.DataFrame(rows).to_csv(f"export/{t}.csv", index=False, encoding="utf-8-sig")
    print(f"{t}: {len(rows)} rows")
print("Saved to ./export")
