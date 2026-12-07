"""Shared helpers for QuestFit scripts. Set environment variables before running:
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_KEY=<service_role key from Supabase > Project Settings > API>  (keep secret!)
"""
import os, datetime as dt, requests

URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
H = {"apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}

def need_env():
    if not URL or not KEY:
        raise SystemExit("Set SUPABASE_URL and SUPABASE_SERVICE_KEY first (see README).")

def get(table, params=None):
    r = requests.get(f"{URL}/rest/v1/{table}", headers=H, params=params or {"select": "*"}, timeout=30)
    r.raise_for_status(); return r.json()

def upsert(table, rows, on_conflict):
    r = requests.post(f"{URL}/rest/v1/{table}", headers={**H, "Prefer": "resolution=merge-duplicates,return=minimal"},
                      params={"on_conflict": on_conflict}, json=rows, timeout=30)
    r.raise_for_status()

def monday(d: dt.date) -> dt.date:
    return d - dt.timedelta(days=d.weekday())

# ---- Study settings: keep in sync with src/lib/config.ts ----
TARGET = 495          # c_n, MET-min/week
INTENSITY = 3.3       # i, MET
MIN_D, MAX_D, MIN_F, MAX_F = 5, 30, 3, 5
BASELINE_WEEKS = 0

# Model features (weekly, per participant). Must be computable from BOTH the open datasets
# (PMData, LifeSnaps) and the app, so the trained model can be applied to app users.
FEATURES = ["steps_mean", "exercise_min", "met_min", "sessions", "sleep_min_mean", "mood_mean", "stress_mean", "prev_goal_met"]
