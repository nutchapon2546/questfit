export interface Profile {
  id: string
  display_name: string
  sex: 'male' | 'female' | 'other' | null
  birth_year: number | null
  height_cm: number | null
  baseline_weight_kg: number | null
  baseline_met_min: number | null
  study_start: string | null // YYYY-MM-DD (Monday)
  consent: boolean
  points: number
  onboarded: boolean
  friend_code?: string | null
  coins?: number
}
export interface ActivitySession {
  id?: string
  user_id?: string
  activity_type: string
  started_at: string
  ended_at: string
  duration_min: number
  reps: number | null
  floors: number | null
  met: number
  met_min: number
  completion: 'done' | 'almost' | 'nope'
  rpe: number
  note?: string | null
}
export interface DailyCheckin {
  id?: string
  user_id?: string
  date: string
  steps: number | null
  bed_time: string | null
  wake_time: string | null
  sleep_minutes: number | null
  sleep_quality: number | null
  mood: number | null
  stress: number | null
  soreness: number | null
  no_exercise_reason: string | null
}
export interface WeeklyWeight {
  id?: string
  user_id?: string
  week_start: string
  weight_kg: number
  waist_cm: number | null
}
export interface Quest {
  id?: string
  user_id?: string
  week_start: string
  week_index: number
  duration_min: number
  frequency: number
  intensity_met: number
  target_met_min: number
  c0: number
  span: number
  offset_weeks: number
  risk_score: number | null
  rule_applied: string | null
}
export interface Questionnaire {
  id?: string
  user_id?: string
  kind: 'psqi' | 'sus' | 'ipaq'
  phase: 'pre' | 'post'
  answers: Record<string, unknown>
  score: number | null
  created_at?: string
}
export interface Badge { code: string; earned_at: string }

export type Slot = 'house' | 'garden' | 'court' | 'tree' | 'statue'
export interface Building { slot: Slot; level: number; disabled_until: string | null }
export interface Town {
  coins: number; points: number; shields: number; pending_hammers: number; town_level: number
  friend_code: string; referrals_used: number; buildings: Building[]
  attacks: { by: string; at: string; detail: { result: string; slot?: string } }[]
}
export interface Friend {
  id: string; display_name: string; friend_code: string; points: number; town_level: number
  week_sessions: number; quest_frequency: number | null; buildings: { slot: Slot; level: number; disabled: boolean }[]
}
export type Result = { ok: boolean; error?: string; [k: string]: unknown }
