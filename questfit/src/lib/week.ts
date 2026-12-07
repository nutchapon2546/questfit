import { api } from './api'
import { STUDY } from './config'
import { today, weekIndex, weekStart } from './dates'
import type { ActivitySession, Quest } from './types'

export interface WeekSummary {
  ws: string
  idx: number
  inBaseline: boolean
  quest: Quest | null
  questIsCurrent: boolean
  sessions: ActivitySession[]
  qualifying: number
  metMin: number
  checkedInToday: boolean
  weighedThisWeek: boolean
}

export async function loadWeek(studyStart: string | null): Promise<WeekSummary> {
  const ws = weekStart()
  const idx = weekIndex(studyStart, ws)
  const [current, all, sessions, checkins, weights] = await Promise.all([
    api.getQuest(ws), api.listQuests(), api.listSessions(ws), api.listCheckins(ws), api.listWeights(),
  ])
  const quest = current ?? (all.length ? all[all.length - 1] : null)
  const valid = sessions.filter((s) => s.completion !== 'nope' && s.started_at.slice(0, 10) >= ws)
  const qualifying = quest ? valid.filter((s) => s.duration_min >= quest.duration_min * 0.8).length : 0
  return {
    ws, idx, inBaseline: idx <= STUDY.BASELINE_WEEKS, quest, questIsCurrent: !!current,
    sessions: valid, qualifying, metMin: Math.round(valid.reduce((a, s) => a + s.met_min, 0)),
    checkedInToday: checkins.some((c) => c.date === today()),
    weighedThisWeek: weights.some((w) => w.week_start === ws),
  }
}
