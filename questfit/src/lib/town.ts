import type { Slot } from './types'
export const SLOTS: { slot: Slot; name: string; stages: string[] }[] = [
  { slot: 'house', name: 'บ้าน', stages: ['🏕️', '🛖', '🏠', '🏡'] },
  { slot: 'garden', name: 'สวนผัก', stages: ['🟫', '🌱', '🥬', '🌻'] },
  { slot: 'court', name: 'ลานกีฬา', stages: ['⬜', '⚽', '🏀', '🏟️'] },
  { slot: 'tree', name: 'ต้นไม้', stages: ['🪵', '🌿', '🌳', '🌲'] },
  { slot: 'statue', name: 'รูปปั้น', stages: ['🪨', '🗿', '🏛️', '🏆'] },
]
export const slotInfo = (s: string) => SLOTS.find((x) => x.slot === s) ?? SLOTS[0]
export const upgradeCost = (level: number, townLevel: number) => [50, 100, 200][level] * townLevel
export const SPIN_COST = 20
export const OUTCOMES: Record<string, { emoji: string; label: string; color: string }> = {
  coins: { emoji: '🪙', label: 'เหรียญ', color: '#F2C14E' },
  hammer: { emoji: '🔨', label: 'ค้อน', color: '#E07A5F' },
  shield: { emoji: '🛡️', label: 'โล่', color: '#4C7FA8' },
  gift: { emoji: '🎁', label: 'กล่องโชค', color: '#81B29A' },
}
export function hoursLeft(until: string | null) {
  if (!until) return 0
  return Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 3600000))
}
