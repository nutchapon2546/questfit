// ===== Study settings (edit to match the approved protocol) =====
export const STUDY = {
  /** Weeks at the start with tracking only (no quests). 0 = quests from week 1. */
  BASELINE_WEEKS: 0,
  /** Total study length in weeks. */
  TOTAL_WEEKS: 8,
  /** Weekly target capability c_n (MET-min/week). */
  TARGET_MET_MIN: 495,
  /** Default span s (weeks to reach c_n) at start. */
  DEFAULT_SPAN: 8,
  /** Reference intensity i for quest duration (MET), moderate walking >=100 steps/min. */
  QUEST_INTENSITY: 3.3,
  MIN_DURATION: 5,
  MAX_DURATION: 30,
  MIN_FREQ: 3,
  MAX_FREQ: 5,
}

// Approximate MET values (Compendium of Physical Activities). Verify before data collection.
export type GameId = 'walk' | 'squat' | 'jumping_jack' | 'stairs' | 'cardio' | 'stretch' | 'run' | 'cycle'
export interface GameDef {
  id: GameId
  name: string
  emoji: string
  met: number
  mode: 'timer' | 'camera' | 'counter'
  unit?: 'reps' | 'floors'
  description: string
}
export const GAMES: GameDef[] = [
  { id: 'walk', name: 'เดินเร็ว', emoji: '🚶', met: 3.3, mode: 'timer', description: 'เดินเร็วต่อเนื่อง จับเวลาในแอป' },
  { id: 'squat', name: 'สควอตชาเลนจ์', emoji: '🦵', met: 3.8, mode: 'camera', unit: 'reps', description: 'กล้องนับจำนวนสควอตให้อัตโนมัติ' },
  { id: 'jumping_jack', name: 'จัมปิ้งแจ็ค', emoji: '🤸', met: 8.0, mode: 'camera', unit: 'reps', description: 'กล้องนับจำนวนครั้งจากการยกแขน' },
  { id: 'stairs', name: 'ขึ้นบันได', emoji: '🪜', met: 4.0, mode: 'counter', unit: 'floors', description: 'กดนับชั้นที่ขึ้น พร้อมจับเวลา' },
  { id: 'cardio', name: 'คาร์ดิโอตามคลิป', emoji: '💃', met: 5.0, mode: 'timer', description: 'แอโรบิกแรงกระแทกต่ำ ตามคลิปที่ชอบ' },
  { id: 'stretch', name: 'ยืดเหยียด / โยคะ', emoji: '🧘', met: 2.5, mode: 'timer', description: 'ยืดเหยียดคลายกล้ามเนื้อ' },
  { id: 'run', name: 'วิ่ง', emoji: '🏃', met: 8.3, mode: 'timer', description: 'วิ่งเหยาะหรือวิ่งต่อเนื่อง' },
  { id: 'cycle', name: 'ปั่นจักรยาน', emoji: '🚴', met: 4.0, mode: 'timer', description: 'ปั่นสบายๆ ต่อเนื่อง' },
]
export const gameById = (id: string) => GAMES.find((g) => g.id === id) ?? GAMES[0]

export const POINTS = { PER_SESSION: 10, PER_10_MET_MIN: 1, CHECKIN: 5, WEIGHT: 5, QUEST_COMPLETE: 50 }

export const BADGES: Record<string, { name: string; emoji: string; desc: string }> = {
  first_session: { name: 'ก้าวแรก', emoji: '🌱', desc: 'ออกกำลังกายครั้งแรก' },
  sessions_10: { name: 'ขยันสม่ำเสมอ', emoji: '🔥', desc: 'ออกกำลังกายครบ 10 ครั้ง' },
  checkin_7: { name: 'นักนอนมีวินัย', emoji: '🌙', desc: 'เช็คอินการนอนครบ 7 วัน' },
  quest_week: { name: 'พิชิตเควสต์', emoji: '🏆', desc: 'ทำเควสต์ประจำสัปดาห์สำเร็จ' },
  met_1000: { name: 'พลังพันเมท', emoji: '⚡', desc: 'สะสมครบ 1,000 MET-min' },
  variety_3: { name: 'นักลองของ', emoji: '🎮', desc: 'เล่นเกมต่างกัน 3 แบบ' },
}
