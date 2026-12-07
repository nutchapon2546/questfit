"""Run once per week (e.g., Monday morning). For each participant it reviews last week,
applies the Staircase Capability Model rules (optionally gated by the ML risk score),
and writes the quest for the new week.

Usage:  python weekly_quest.py            # normal run for the current week
        python weekly_quest.py --dry-run  # print decisions without writing
"""
import argparse, datetime as dt, os, statistics as st
from common import get, upsert, monday, need_env, TARGET, INTENSITY, MIN_D, MAX_D, MIN_F, MAX_F, BASELINE_WEEKS, FEATURES

# Revision thresholds (adjust to match Table 1 in the proposal)
REGRESS_COMPLETION = 0.5   # completed < 50% of sessions  -> R1 regress
REGRESS_RPE = 7            # or mean RPE >= 7 (0-10 scale) -> R1 regress
PROGRESS_RPE = 4           # all sessions done and mean RPE <= 4 -> R2 progress
RISK_THRESHOLD = 0.5       # high predicted risk suppresses R2 progress
SHIFT_REASONS = {"busy", "weather"}  # missed mainly for external reasons -> R3 shift

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.joblib")

def capability(c0, w, s, o):
    if c0 >= TARGET: return TARGET
    return c0 + (TARGET - c0) / s * min(max(w - o, 0), s)

def schedule(cw):
    for f in range(MIN_F, MAX_F + 1):
        d = round(cw / (INTENSITY * f) / 5) * 5
        if d <= MAX_D: return f, max(MIN_D, d)
    return MAX_F, MAX_D

def load_model():
    if os.path.exists(MODEL_PATH):
        import joblib
        return joblib.load(MODEL_PATH)
    return None

def week_features(sessions, checkins, quest):
    valid = [s for s in sessions if s["completion"] != "nope"]
    qual = [s for s in valid if float(s["duration_min"]) >= quest["duration_min"] * 0.8]
    mean = lambda xs: st.mean(xs) if xs else 0.0
    return {
        "steps_mean": mean([c["steps"] for c in checkins if c.get("steps") is not None]),
        "exercise_min": sum(float(s["duration_min"]) for s in valid),
        "met_min": sum(float(s["met_min"]) for s in valid),
        "sessions": len(valid),
        "sleep_min_mean": mean([c["sleep_minutes"] for c in checkins if c.get("sleep_minutes")]),
        "mood_mean": mean([c["mood"] for c in checkins if c.get("mood")]),
        "stress_mean": mean([c["stress"] for c in checkins if c.get("stress")]),
        "prev_goal_met": 1.0 if len(qual) >= quest["frequency"] else 0.0,
    }, len(qual), valid

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--dry-run", action="store_true"); args = ap.parse_args()
    need_env()
    model = load_model()
    this_monday = monday(dt.date.today())
    last_monday = this_monday - dt.timedelta(days=7)
    profiles = get("profiles", {"select": "*", "onboarded": "eq.true"})
    print(f"Week starting {this_monday}: {len(profiles)} participants, model={'yes' if model else 'no'}")
    for p in profiles:
        uid = p["id"]
        quests = get("quests", {"select": "*", "user_id": f"eq.{uid}", "order": "week_start.desc", "limit": "1"})
        if not quests: print(f"  {uid[:8]}: no quest yet, skip"); continue
        last = quests[0]
        if last["week_start"] >= str(this_monday): print(f"  {uid[:8]}: quest for this week exists, skip"); continue
        start = dt.date.fromisoformat(p["study_start"]) if p.get("study_start") else last_monday
        w = (this_monday - start).days // 7 + 1
        sessions = get("activity_sessions", {"select": "*", "user_id": f"eq.{uid}", "started_at": f"gte.{last_monday}", "and": f"(started_at.lt.{this_monday})"})
        checkins = get("daily_checkins", {"select": "*", "user_id": f"eq.{uid}", "date": f"gte.{last_monday}", "and": f"(date.lt.{this_monday})"})
        feats, n_qual, valid = week_features(sessions, checkins, last)
        completion = n_qual / last["frequency"]
        rpe = st.mean([s["rpe"] for s in valid]) if valid else None
        reasons = [c["no_exercise_reason"] for c in checkins if c.get("no_exercise_reason")]
        main_reason = max(set(reasons), key=reasons.count) if reasons else None
        risk = float(model.predict_proba([[feats[f] for f in FEATURES]])[0][1]) if model else None

        s, o = float(last["span"]), float(last["offset_weeks"])
        if w <= BASELINE_WEEKS:
            rule = "baseline"
        elif completion < REGRESS_COMPLETION and main_reason in SHIFT_REASONS:
            rule = "R3_shift"; o += 1
        elif completion < REGRESS_COMPLETION or (rpe is not None and rpe >= REGRESS_RPE):
            rule = "R1_regress"; s += 1; o += 1
        elif completion >= 1 and rpe is not None and rpe <= PROGRESS_RPE and (risk is None or risk < RISK_THRESHOLD):
            rule = "R2_progress"; s = max(1.0, s - 1)
        else:
            rule = "keep"
        cw = capability(float(last["c0"]), w, s, o)
        f, d = schedule(cw)
        row = {"user_id": uid, "week_start": str(this_monday), "week_index": w, "duration_min": d, "frequency": f,
               "intensity_met": INTENSITY, "target_met_min": round(INTENSITY * d * f), "c0": last["c0"], "span": s,
               "offset_weeks": o, "risk_score": risk, "rule_applied": rule}
        print(f"  {uid[:8]} w{w}: completion={completion:.0%} rpe={rpe} reason={main_reason} risk={risk} -> {rule}: {f}x{d} min (c_w={cw:.0f})")
        if not args.dry_run:
            upsert("quests", [row], "user_id,week_start")

if __name__ == "__main__":
    main()
