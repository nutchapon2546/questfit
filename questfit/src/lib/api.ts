import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ActivitySession, Badge, DailyCheckin, Friend, Profile, Quest, Questionnaire, Result, Slot, Town, WeeklyWeight } from './types'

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
  addPoints(points: number, reason: string): Promise<void>
  redeemCode(code: string): Promise<Result>
  getFriends(): Promise<Friend[]>
  myTown(): Promise<Town>
  upgrade(slot: Slot): Promise<Result>
  spin(): Promise<Result>
  attack(friendId: string): Promise<Result>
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
  async addPoints(points: number, reason: string) { this.check(await this.sb.rpc('add_points', { p_points: points, p_reason: reason })) }
  async redeemCode(code: string) { return this.check(await this.sb.rpc('redeem_friend_code', { p_code: code })) as Result }
  async getFriends() { return this.check(await this.sb.rpc('get_friends')) as Friend[] }
  async myTown() { return this.check(await this.sb.rpc('my_town')) as Town }
  async upgrade(slot: Slot) { return this.check(await this.sb.rpc('upgrade_building', { p_slot: slot })) as Result }
  async spin() { return this.check(await this.sb.rpc('spin_wheel')) as Result }
  async attack(friendId: string) { return this.check(await this.sb.rpc('attack_friend', { p_friend: friendId })) as Result }
}

// ---------------- Demo backend (localStorage, for preview without Supabase) ----------------
type Store = { user: AuthUser | null; profile: Profile | null; sessions: ActivitySession[]; checkins: DailyCheckin[]; weights: WeeklyWeight[]; quests: Quest[]; questionnaires: Questionnaire[]; badges: Badge[]; town?: Town; friends?: Friend[] }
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
  private town(): Town {
    if (!this.s.town) this.s.town = { coins: this.s.profile?.points ?? 0, points: this.s.profile?.points ?? 0, shields: 0, pending_hammers: 0, town_level: 1, friend_code: 'DEMO7', referrals_used: 0,
      buildings: (['house', 'garden', 'court', 'tree', 'statue'] as Slot[]).map((slot) => ({ slot, level: 0, disabled_until: null })), attacks: [] }
    return this.s.town
  }
  async addPoints(points: number) { const t = this.town(); t.coins += points; t.points += points; if (this.s.profile) this.s.profile.points += points; this.save() }
  async redeemCode(code: string) {
    const t = this.town(); const c = code.trim().toUpperCase()
    if (c === t.friend_code) return { ok: false, error: 'ใส่รหัสของตัวเองไม่ได้' }
    if (c.length !== 5) return { ok: false, error: 'ไม่พบรหัสนี้' }
    this.s.friends = this.s.friends ?? []
    if (this.s.friends.find((f) => f.friend_code === c)) return { ok: false, error: 'เป็นเพื่อนกันอยู่แล้ว' }
    if (t.referrals_used >= 3) return { ok: false, error: 'ใส่รหัสครบ 3 คนแล้ว' }
    t.referrals_used++; await this.addPoints(100)
    this.s.friends.push({ id: c, display_name: 'เพื่อน ' + c, friend_code: c, points: 100 + Math.floor(Math.random() * 300), town_level: 1, week_sessions: Math.floor(Math.random() * 4), quest_frequency: 3,
      buildings: (['house', 'garden', 'court', 'tree', 'statue'] as Slot[]).map((slot) => ({ slot, level: Math.floor(Math.random() * 3), disabled: false })) })
    this.save(); return { ok: true, friend: 'เพื่อน ' + c, bonus: 100 }
  }
  async getFriends() { return this.s.friends ?? [] }
  async myTown() { return this.town() }
  async upgrade(slot: Slot) {
    const t = this.town(); const b = t.buildings.find((x) => x.slot === slot)!
    if (b.level >= 3) return { ok: false, error: 'ระดับสูงสุดแล้ว' }
    const cost = [50, 100, 200][b.level] * t.town_level
    if (t.coins < cost) return { ok: false, error: 'เหรียญไม่พอ' }
    t.coins -= cost; b.level++; b.disabled_until = null
    let level_up = false
    if (t.buildings.every((x) => x.level >= 3)) { t.town_level++; t.buildings.forEach((x) => (x.level = 0)); level_up = true }
    this.save(); return { ok: true, cost, level_up }
  }
  async spin() {
    const t = this.town(); if (t.coins < 20) return { ok: false, error: 'เหรียญไม่พอ (ต้องใช้ 20)' }
    t.coins -= 20; const r = Math.random(); let outcome = 'coins'; let amount = 0
    if (r < 0.45) amount = 10 + Math.floor(Math.random() * 51)
    else if (r < 0.7) { if (this.s.friends?.length) outcome = 'hammer'; else amount = 30 }
    else if (r < 0.85) { if (t.shields < 3) outcome = 'shield'; else amount = 20 }
    else { outcome = 'gift'; amount = 80 + Math.floor(Math.random() * 71) }
    if (outcome === 'hammer') t.pending_hammers++; else if (outcome === 'shield') t.shields++; else t.coins += amount
    this.save(); return { ok: true, outcome, amount }
  }
  async attack(friendId: string) {
    const t = this.town(); const f = this.s.friends?.find((x) => x.id === friendId)
    if (!f || t.pending_hammers < 1) return { ok: false, error: 'ไม่มีค้อน' }
    t.pending_hammers--; t.coins += 40
    const b = f.buildings.find((x) => x.level > 0 && !x.disabled)
    if (b) b.disabled = true
    this.save(); return { ok: true, result: b ? 'hit' : 'empty', slot: b?.slot, reward: 40, friend: f.display_name }
  }
}

export const api: Backend = DEMO ? new DemoBackend() : new SupabaseBackend()
