// IPAQ short form: MET-min/week = 8*vig + 4*mod + 3.3*walk
export function ipaqMetMin(a: { vigDays: number; vigMin: number; modDays: number; modMin: number; walkDays: number; walkMin: number }) {
  return Math.round(8 * a.vigDays * a.vigMin + 4 * a.modDays * a.modMin + 3.3 * a.walkDays * a.walkMin)
}

// PSQI global score (0-21) from 7 components (Buysse et al., 1989)
export interface PsqiAnswers {
  bedTime: string; latencyMin: number; wakeTime: string; sleepHours: number
  q5: number[] // 10 items a..j, 0-3
  quality: number; meds: number; awake: number; enthusiasm: number
}
const band = (v: number, cuts: number[]) => cuts.findIndex((c) => v <= c) === -1 ? cuts.length : cuts.findIndex((c) => v <= c)
export function psqiScore(a: PsqiAnswers) {
  const c1 = a.quality
  const lat = a.latencyMin <= 15 ? 0 : a.latencyMin <= 30 ? 1 : a.latencyMin <= 60 ? 2 : 3
  const c2 = band(lat + (a.q5[0] ?? 0), [0, 2, 4])
  const c3 = a.sleepHours > 7 ? 0 : a.sleepHours >= 6 ? 1 : a.sleepHours >= 5 ? 2 : 3
  const [bh, bm] = a.bedTime.split(':').map(Number)
  const [wh, wm] = a.wakeTime.split(':').map(Number)
  let inBed = (wh * 60 + wm - (bh * 60 + bm)) / 60
  if (inBed <= 0) inBed += 24
  const eff = (a.sleepHours / inBed) * 100
  const c4 = eff >= 85 ? 0 : eff >= 75 ? 1 : eff >= 65 ? 2 : 3
  const dist = a.q5.slice(1).reduce((s, x) => s + (x ?? 0), 0)
  const c5 = band(dist, [0, 9, 18])
  const c6 = a.meds
  const c7 = band(a.awake + a.enthusiasm, [0, 2, 4])
  const components = { c1, c2, c3, c4, c5, c6, c7 }
  return { global: c1 + c2 + c3 + c4 + c5 + c6 + c7, components, efficiency: Math.round(eff) }
}

// SUS = 2.5 * [sum(odd - 1) + sum(5 - even)]
export function susScore(q: number[]) {
  let s = 0
  q.forEach((v, i) => (s += i % 2 === 0 ? v - 1 : 5 - v))
  return s * 2.5
}
