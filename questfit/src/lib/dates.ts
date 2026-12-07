const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => ymd(new Date())
export function mondayOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  return x
}
export const weekStart = (d = new Date()) => ymd(mondayOf(d))
export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number)
  const x = new Date(y, m - 1, d + n)
  return ymd(x)
}
export function weekIndex(studyStart: string | null, ws = weekStart()): number {
  if (!studyStart) return 1
  const a = new Date(studyStart + 'T00:00:00').getTime()
  const b = new Date(ws + 'T00:00:00').getTime()
  return Math.floor((b - a) / (7 * 86400000)) + 1
}
export function minutesBetween(bed: string, wake: string): number {
  const [bh, bm] = bed.split(':').map(Number)
  const [wh, wm] = wake.split(':').map(Number)
  let m = wh * 60 + wm - (bh * 60 + bm)
  if (m <= 0) m += 24 * 60
  return m
}
export const thDate = (s: string) =>
  new Date(s + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
