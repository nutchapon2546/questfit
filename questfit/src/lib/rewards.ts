import { api } from './api'
import { POINTS } from './config'
import { weekStart } from './dates'

/** Add points and award any newly earned badges. Returns list of new badge codes. */
export async function afterActivity(extraPoints: number): Promise<string[]> {
  const profile = await api.getProfile()
  if (profile) await api.saveProfile({ points: (profile.points ?? 0) + extraPoints })
  const [sessions, checkins, badges, quest] = await Promise.all([api.listSessions(), api.listCheckins(), api.listBadges(), api.getQuest(weekStart())])
  const have = new Set(badges.map((b) => b.code))
  const earned: string[] = []
  const award = async (code: string, cond: boolean) => { if (cond && !have.has(code)) { await api.addBadge(code); earned.push(code) } }
  const valid = sessions.filter((s) => s.completion !== 'nope')
  await award('first_session', valid.length >= 1)
  await award('sessions_10', valid.length >= 10)
  await award('checkin_7', checkins.length >= 7)
  await award('met_1000', valid.reduce((a, s) => a + s.met_min, 0) >= 1000)
  await award('variety_3', new Set(valid.map((s) => s.activity_type)).size >= 3)
  if (quest) {
    const ws = weekStart()
    const week = valid.filter((s) => s.started_at.slice(0, 10) >= ws)
    const ok = week.filter((s) => s.duration_min >= quest.duration_min * 0.8).length >= quest.frequency
    if (ok && !have.has('quest_week')) {
      await award('quest_week', true)
      if (profile) await api.saveProfile({ points: (profile.points ?? 0) + extraPoints + POINTS.QUEST_COMPLETE })
    }
  }
  return earned
}
