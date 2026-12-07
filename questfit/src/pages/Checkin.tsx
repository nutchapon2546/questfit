import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { POINTS } from '../lib/config'
import { addDays, minutesBetween, today } from '../lib/dates'
import { afterActivity } from '../lib/rewards'
import type { DailyCheckin } from '../lib/types'
import { Page, Scale } from '../components/ui'

const REASONS = [['', '— ไม่ระบุ —'], ['busy', 'ไม่มีเวลา / งานยุ่ง'], ['tired', 'เหนื่อย / อ่อนเพลีย'], ['sick', 'ไม่สบาย / บาดเจ็บ'], ['weather', 'สภาพอากาศ'], ['other', 'อื่นๆ']]

export default function Checkin() {
  const nav = useNavigate()
  const [date, setDate] = useState(today())
  const [c, setC] = useState<DailyCheckin>({ date, steps: null, bed_time: '23:00', wake_time: '06:30', sleep_minutes: null, sleep_quality: null, mood: null, stress: null, soreness: null, no_exercise_reason: null })
  const [existing, setExisting] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.listCheckins(date).then((list) => {
      const found = list.find((x) => x.date === date)
      setExisting(!!found)
      setC(found ? { ...found, bed_time: found.bed_time?.slice(0, 5) ?? '23:00', wake_time: found.wake_time?.slice(0, 5) ?? '06:30' }
        : { date, steps: null, bed_time: '23:00', wake_time: '06:30', sleep_minutes: null, sleep_quality: null, mood: null, stress: null, soreness: null, no_exercise_reason: null })
    })
  }, [date])

  const sleepMin = c.bed_time && c.wake_time ? minutesBetween(c.bed_time, c.wake_time) : null
  const set = (p: Partial<DailyCheckin>) => setC({ ...c, ...p })

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!c.sleep_quality || !c.mood || !c.stress) { alert('กรุณาให้คะแนนการนอน อารมณ์ และความเครียด'); return }
    setBusy(true)
    try {
      await api.upsertCheckin({ ...c, date, sleep_minutes: sleepMin })
      await afterActivity(existing ? 0 : POINTS.CHECKIN)
      nav('/')
    } catch (err) { alert('บันทึกไม่สำเร็จ: ' + (err as Error).message) } finally { setBusy(false) }
  }

  return (
    <Page title="เช็คอินประจำวัน">
      <div className="mb-3 grid grid-cols-2 gap-2">
        {[today(), addDays(today(), -1)].map((d, i) => (
          <button key={d} onClick={() => setDate(d)} className={`rounded-xl border py-2 font-semibold ${date === d ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white'}`}>{i === 0 ? 'วันนี้' : 'เมื่อวาน'}</button>
        ))}
      </div>
      <form onSubmit={save} className="space-y-3">
        <section className="card space-y-3">
          <h2 className="h2">🌙 การนอนเมื่อคืน</h2>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">เข้านอน</label><input type="time" className="input" value={c.bed_time ?? ''} onChange={(e) => set({ bed_time: e.target.value })} required /></div>
            <div><label className="label">ตื่นนอน</label><input type="time" className="input" value={c.wake_time ?? ''} onChange={(e) => set({ wake_time: e.target.value })} required /></div>
          </div>
          {sleepMin != null && <p className="text-sm text-muted">นอนประมาณ <b>{Math.floor(sleepMin / 60)} ชม. {sleepMin % 60} นาที</b></p>}
          <div><p className="label">คุณภาพการนอน</p><Scale value={c.sleep_quality} onChange={(v) => set({ sleep_quality: v })} labels={['แย่มาก', 'ดีมาก']} /></div>
        </section>
        <section className="card space-y-3">
          <h2 className="h2">👣 ก้าวเดิน{date === today() ? 'เมื่อวาน' : 'วันนั้น'}</h2>
          <input type="number" min={0} max={100000} className="input" placeholder="เช่น 6500" value={c.steps ?? ''} onChange={(e) => set({ steps: e.target.value === '' ? null : Number(e.target.value) })} />
          <p className="text-xs text-muted">ดูได้จากแอป Health (iPhone) หรือ Google Fit / Samsung Health (Android)</p>
        </section>
        <section className="card space-y-3">
          <h2 className="h2">🙂 วันนี้รู้สึกอย่างไร</h2>
          <div><p className="label">อารมณ์</p><Scale value={c.mood} onChange={(v) => set({ mood: v })} labels={['แย่มาก', 'ดีมาก']} /></div>
          <div><p className="label">ความเครียด</p><Scale value={c.stress} onChange={(v) => set({ stress: v })} labels={['ไม่เครียด', 'เครียดมาก']} /></div>
          <div><p className="label">ความเมื่อยล้ากล้ามเนื้อ</p><Scale value={c.soreness} onChange={(v) => set({ soreness: v })} labels={['ไม่เมื่อย', 'เมื่อยมาก']} /></div>
          <div><label className="label">ถ้าเมื่อวานไม่ได้ออกกำลังกาย เพราะอะไร</label>
            <select className="input" value={c.no_exercise_reason ?? ''} onChange={(e) => set({ no_exercise_reason: e.target.value || null })}>{REASONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
        </section>
        <button className="btn-primary w-full" disabled={busy}>{existing ? 'อัปเดตเช็คอิน' : `บันทึก (+${POINTS.CHECKIN} ⭐)`}</button>
      </form>
    </Page>
  )
}
