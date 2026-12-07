import { useState } from 'react'
import { psqiScore, type PsqiAnswers } from '../lib/scoring'
import { Scale } from './ui'

// NOTE: Item wording below is a short paraphrase for app development.
// Replace with the validated Thai PSQI wording (with permission) before data collection.
const Q5 = [
  'นอนไม่หลับภายใน 30 นาที', 'ตื่นกลางดึกหรือตื่นเช้ากว่าปกติ', 'ต้องลุกไปเข้าห้องน้ำ', 'หายใจไม่สะดวก', 'ไอหรือกรนเสียงดัง',
  'รู้สึกหนาวเกินไป', 'รู้สึกร้อนเกินไป', 'ฝันร้าย', 'มีอาการปวด', 'สาเหตุอื่น',
]
const FREQ = ['ไม่เคยเลยในเดือนที่ผ่านมา', 'น้อยกว่า 1 ครั้ง/สัปดาห์', '1–2 ครั้ง/สัปดาห์', '3 ครั้ง/สัปดาห์ขึ้นไป']

export default function PsqiForm({ onSubmit, busy }: { onSubmit: (a: PsqiAnswers, score: ReturnType<typeof psqiScore>) => void; busy?: boolean }) {
  const [a, setA] = useState<PsqiAnswers>({ bedTime: '23:00', latencyMin: 15, wakeTime: '06:30', sleepHours: 7, q5: Array(10).fill(0), quality: 1, meds: 0, awake: 0, enthusiasm: 0 })
  const set = (p: Partial<PsqiAnswers>) => setA({ ...a, ...p })
  const FreqPick = ({ v, on }: { v: number; on: (n: number) => void }) => (
    <select className="input" value={v} onChange={(e) => on(Number(e.target.value))}>{FREQ.map((f, i) => <option key={i} value={i}>{f}</option>)}</select>
  )
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSubmit(a, psqiScore(a)) }}>
      <p className="text-sm text-muted">คำถามเกี่ยวกับการนอนในช่วง <b>1 เดือนที่ผ่านมา</b></p>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">1. ปกติเข้านอนกี่โมง</label><input type="time" className="input" value={a.bedTime} onChange={(e) => set({ bedTime: e.target.value })} required /></div>
        <div><label className="label">3. ปกติตื่นกี่โมง</label><input type="time" className="input" value={a.wakeTime} onChange={(e) => set({ wakeTime: e.target.value })} required /></div>
        <div><label className="label">2. ใช้เวลากี่นาทีกว่าจะหลับ</label><input type="number" min={0} max={240} className="input" value={a.latencyMin} onChange={(e) => set({ latencyMin: Number(e.target.value) })} required /></div>
        <div><label className="label">4. นอนหลับจริงกี่ชั่วโมง/คืน</label><input type="number" step="0.5" min={0} max={16} className="input" value={a.sleepHours} onChange={(e) => set({ sleepHours: Number(e.target.value) })} required /></div>
      </div>
      <div className="space-y-2">
        <p className="label">5. บ่อยแค่ไหนที่นอนหลับยากเพราะ…</p>
        {Q5.map((q, i) => (
          <div key={i}><p className="text-sm">{String.fromCharCode(97 + i)}) {q}</p><FreqPick v={a.q5[i]} on={(n) => { const q5 = [...a.q5]; q5[i] = n; set({ q5 }) }} /></div>
        ))}
      </div>
      <div><p className="label">6. โดยรวมคุณภาพการนอนเป็นอย่างไร</p>
        <select className="input" value={a.quality} onChange={(e) => set({ quality: Number(e.target.value) })}>
          {['ดีมาก', 'ค่อนข้างดี', 'ค่อนข้างแย่', 'แย่มาก'].map((t, i) => <option key={i} value={i}>{t}</option>)}
        </select></div>
      <div><p className="label">7. บ่อยแค่ไหนที่ใช้ยาช่วยให้นอนหลับ</p><FreqPick v={a.meds} on={(n) => set({ meds: n })} /></div>
      <div><p className="label">8. บ่อยแค่ไหนที่ง่วงจนทำกิจกรรมประจำวันได้ยาก</p><FreqPick v={a.awake} on={(n) => set({ awake: n })} /></div>
      <div><p className="label">9. การมีแรงกระตือรือร้นทำงานให้สำเร็จเป็นปัญหาแค่ไหน</p>
        <Scale value={a.enthusiasm} min={0} max={3} onChange={(n) => set({ enthusiasm: n })} labels={['ไม่เป็นปัญหา', 'เป็นปัญหามาก']} /></div>
      <button className="btn-primary w-full" disabled={busy}>บันทึกแบบสอบถาม</button>
    </form>
  )
}
