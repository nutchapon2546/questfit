import { STUDY } from './config'
import type { Quest } from './types'

/** c_w = c0 + ((cn - c0)/s) * min(max(w - o, 0), s) */
export function capability(c0: number, w: number, s: number, o: number, cn = STUDY.TARGET_MET_MIN) {
  if (c0 >= cn) return cn
  return c0 + ((cn - c0) / s) * Math.min(Math.max(w - o, 0), s)
}

/** Convert weekly capability into frequency f and duration d (rounded to 5 min). */
export function toSchedule(cw: number, i = STUDY.QUEST_INTENSITY) {
  for (let f = STUDY.MIN_FREQ; f <= STUDY.MAX_FREQ; f++) {
    const d = Math.round(cw / (i * f) / 5) * 5
    if (d <= STUDY.MAX_DURATION) return { frequency: f, duration_min: Math.max(STUDY.MIN_DURATION, d) }
  }
  return { frequency: STUDY.MAX_FREQ, duration_min: STUDY.MAX_DURATION }
}

export function initialQuest(c0: number, weekStartStr: string, weekIdx = 1): Quest {
  const s = STUDY.DEFAULT_SPAN
  const o = STUDY.BASELINE_WEEKS
  const cw = capability(c0, weekIdx, s, o)
  const { frequency, duration_min } = toSchedule(cw)
  return {
    week_start: weekStartStr,
    week_index: weekIdx,
    duration_min,
    frequency,
    intensity_met: STUDY.QUEST_INTENSITY,
    target_met_min: Math.round(STUDY.QUEST_INTENSITY * duration_min * frequency),
    c0,
    span: s,
    offset_weeks: o,
    risk_score: null,
    rule_applied: 'initial',
  }
}
