import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ActivitySession, Badge, DailyCheckin, Profile, Quest, Questionnaire, WeeklyWeight } from './types'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const DEMO = !URL || !KEY

export interface AuthUser { id: string; email: string }

export interface Backend {
  getUser(): Promise<AuthUser | null>
  onAuth(cb: (u: AuthUser | null) => void): () => void
  signUp(email: string, password: string): Promise<string | null>
  signIn(email: string, password: string): Promise<string | null>
  signOut(): Promise<void>
  getProfile(): Promise<Profile | null>
  saveProfile(p: Partial<Profile>): Promise<void>
  addSession(s: ActivitySession): Promise<void>
  listSessions(fromDate?: string): Promise<ActivitySession[]>
  upsertCheckin(c: DailyCheckin): Promise<void>
  listCheckins(fromDate?: string): Promise<DailyCheckin[]>
  upsertWeight(w: WeeklyWeight): Promise<void>
  listWeights(): Promise<WeeklyWeight[]>
  getQuest(weekStart: string): Promise<Quest | null>
  listQuests(): Promise<Quest[]>
  createInitialQuest(q: Quest): Promise<void>
  saveQuestionnaire(q: Questionnaire): Promise<void>
  listQuestionnaires(): Promise<Questionnaire[]>
  listBadges(): Promise<Badge[]>
  addBadge(code: string): Promise<void>
}

// ---------------- Supabase backend ----------------
class SupabaseBackend implements Backend {
  sb: SupabaseClient
  constructor() { this.sb = createClient(URL!, KEY!) }
  private async uid() { const { data } = await this.sb.auth.getUser(); if (!data.user) throw new Error('not signed in'); return data.user.id }
  private check<T>(r: { data: T; error: { message: string } | null }) { if (r.error) throw new Error(r.error.message); return r.data }
  async getUser() { const { data } = await this.sb.auth.getUser(); return data.user ? { id: data.user.id, email: data.user.email ?? '' } : null }
  onAuth(cb: (u: AuthUser | null) => void) {
    const { data } = this.sb.auth.onAuthStateChange((_e, s) => cb(s?.user ? { id: s.user.id, email: s.user.email ?? '' } : null))
    return () => data.subscription.unsubscribe()
  }
  async signUp(email: string, password: string) { const { error } = await this.sb.auth.signUp({ email, password }); return error?.message ?? null }
  async signIn(email: string, password: string) { const { error } = await this.sb.auth.signInWithPassword({ email, password }); return error?.message ?? null }
  async signOut() { await this.sb.auth.signOut() }
  async getProfile() { const id = await this.uid(); return this.check(await this.sb.from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null }
  async saveProfile(p: Partial<Profile>) { const id = await this.uid(); this.check(await this.sb.from('profiles').upsert({ ...p, id })) }
  async addSession(s: ActivitySession) { const user_id = await this.uid(); this.check(await this.sb.from('activity_sessions').insert({ ...s, user_id })) }
  async listSessions(from?: string) {
    let q = this.sb.from('activity_sessions').select('*').order('started_at', { ascending: false })
    if (from) q = q.gte('started_at', from)
    return this.check(await q) as ActivitySession[]
  }
  async upsertCheckin(c: DailyCheckin) { const user_id = await this.uid(); this.check(await this.sb.from('daily_checkins').upsert({ ...c, user_id }, { onConflict: 'user_id,date' })) }
  async listCheckins(from?: string) {
    let q = this.sb.from('daily_checkins').select('*').order('date', { ascending: true })
    if (from) q = q.gte('date', from)
    return this.check(await q) as DailyCheckin[]
  }
  async upsertWeight(w: WeeklyWeight) { const user_id = await this.uid(); this.check(await this.sb.from('weekly_weights').upsert({ ...w, user_id }, { onConflict: 'user_id,week_start' })) }
  async listWeights() { return this.check(await this.sb.from('weekly_weights').select('*').order('week_start')) as WeeklyWeight[] }
  async getQuest(ws: string) { return this.check(await this.sb.from('quests').select('*').eq('week_start', ws).maybeSingle()) as Quest | null }
  async listQuests() { return this.check(await this.sb.from('quests').select('*').order('week_start')) as Quest[] }
  async createInitialQuest(q: Quest) {
    this.check(await this.sb.rpc('create_initial_quest', { p_week_start: q.week_start, p_week_index: q.week_index, p_c0: q.c0, p_duration: q.duration_min, p_frequency: q.frequency, p_span: q.span, p_offset: q.offset_weeks }))
  }
  async saveQuestionnaire(q: Questionnaire) { const user_id = await this.uid(); this.check(await this.sb.from('questionnaires').insert({ ...q, user_id })) }
  async listQuestionnaires() { return this.check(await this.sb.from('questionnaires').select('*')) as Questionnaire[] }
  async listBadges() { return this.check(await this.sb.from('badges').select('code, earned_at')) as Badge[] }
  async addBadge(code: string) { const user_id = await this.uid(); await this.sb.from('badges').upsert({ user_id, code }, { onConflict: 'user_id,code', ignoreDuplicates: true }) }
}

// ---------------- Demo backend (localStorage, for preview without Supabase) ----------------
type Store = { user: AuthUser | null; profile: Profile | null; sessions: ActivitySession[]; checkins: DailyCheckin[]; weights: WeeklyWeight[]; quests: Quest[]; questionnaires: Questionnaire[]; badges: Badge[] }
const KEY_LS = 'questfit-demo'
function load(): Store {
  try { const s = localStorage.getItem(KEY_LS); if (s) return JSON.parse(s) } catch { /* ignore */ }
  return { user: null, profile: null, sessions: [], checkins: [], weights: [], quests: [], questionnaires: [], badges: [] }
}
class DemoBackend implements Backend {
  s: Store = load()
  listeners: ((u: AuthUser | null) => void)[] = []
  private save() { try { localStorage.setItem(KEY_LS, JSON.stringify(this.s)) } catch { /* ignore */ } }
  private id() { return Math.random().toString(36).slice(2) }
  async getUser() { return this.s.user }
  onAuth(cb: (u: AuthUser | null) => void) { this.listeners.push(cb); return () => { this.listeners = this.listeners.filter((l) => l !== cb) } }
  private emit() { this.listeners.forEach((l) => l(this.s.user)) }
  async signUp(email: string) { this.s.user = { id: 'demo', email }; this.save(); this.emit(); return null }
  async signIn(email: string) { return this.signUp(email) }
  async signOut() { this.s.user = null; this.save(); this.emit() }
  async getProfile() { return this.s.profile }
  async saveProfile(p: Partial<Profile>) { this.s.profile = { ...(this.s.profile ?? { id: 'demo', display_name: '', sex: null, birth_year: null, height_cm: null, baseline_weight_kg: null, baseline_met_min: null, study_start: null, consent: false, points: 0, onboarded: false }), ...p }; this.save() }
  async addSession(x: ActivitySession) { this.s.sessions.unshift({ ...x, id: this.id() }); this.save() }
  async listSessions(from?: string) { return this.s.sessions.filter((x) => !from || x.started_at >= from) }
  async upsertCheckin(c: DailyCheckin) { this.s.checkins = [...this.s.checkins.filter((x) => x.date !== c.date), c].sort((a, b) => a.date.localeCompare(b.date)); this.save() }
  async listCheckins(from?: string) { return this.s.checkins.filter((x) => !from || x.date >= from) }
  async upsertWeight(w: WeeklyWeight) { this.s.weights = [...this.s.weights.filter((x) => x.week_start !== w.week_start), w].sort((a, b) => a.week_start.localeCompare(b.week_start)); this.save() }
  async listWeights() { return this.s.weights }
  async getQuest(ws: string) { return this.s.quests.find((q) => q.week_start === ws) ?? null }
  async listQuests() { return this.s.quests }
  async createInitialQuest(q: Quest) { if (!this.s.quests.find((x) => x.week_start === q.week_start)) this.s.quests.push(q); this.save() }
  async saveQuestionnaire(q: Questionnaire) { this.s.questionnaires.push({ ...q, created_at: new Date().toISOString() }); this.save() }
  async listQuestionnaires() { return this.s.questionnaires }
  async listBadges() { return this.s.badges }
  async addBadge(code: string) { if (!this.s.badges.find((b) => b.code === code)) { this.s.badges.push({ code, earned_at: new Date().toISOString() }); this.save() } }
}

export const api: Backend = DEMO ? new DemoBackend() : new SupabaseBackend()
