import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../lib/api'
import { POINTS } from '../lib/config'
import { thDate, weekStart } from '../lib/dates'
import { afterActivity } from '../lib/rewards'
import { useAsync } from '../lib/useAsync'
import { Page, Spinner } from '../components/ui'

export default function Weight() {
  const ws = weekStart()
  const { data, loading, reload } = useAsync(() => api.listWeights())
  const [kg, setKg] = useState('')
  const [waist, setWaist] = useState('')
  const [busy, setBusy] = useState(false)
  if (loading || !data) return <Spinner />
  const thisWeek = data.find((w) => w.week_start === ws)

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true)
    try {
      await api.upsertWeight({ week_start: ws, weight_kg: Number(kg), waist_cm: waist ? Number(waist) : null })
      await afterActivity(thisWeek ? 0 : POINTS.WEIGHT)
      setKg(''); setWaist(''); reload()
    } catch (err) { alert('บันทึกไม่สำเร็จ: ' + (err as Error).message) } finally { setBusy(false) }
  }

  return (
    <Page title="น้ำหนักรายสัปดาห์" back={<Link to="/" className="text-2xl text-brand" aria-label="กลับ">‹</Link>}>
      <form onSubmit={save} className="card mb-3 space-y-3">
        <p className="text-sm text-muted">ชั่งตอนเช้า หลังเข้าห้องน้ำ ก่อนกินอาหาร ใช้เครื่องชั่งเดิมทุกครั้ง</p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">น้ำหนัก (กก.)</label><input type="number" step="0.1" min={25} max={250} required className="input" placeholder={thisWeek ? String(thisWeek.weight_kg) : ''} value={kg} onChange={(e) => setKg(e.target.value)} /></div>
          <div><label className="label">รอบเอว (ซม.) ไม่บังคับ</label><input type="number" step="0.5" min={40} max={200} className="input" value={waist} onChange={(e) => setWaist(e.target.value)} /></div>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{thisWeek ? 'แก้ไขน้ำหนักสัปดาห์นี้' : `บันทึก (+${POINTS.WEIGHT} ⭐)`}</button>
      </form>
      <section className="card">
        <h2 className="h2 mb-2">แนวโน้มน้ำหนัก</h2>
        {data.length < 2 ? <p className="text-sm text-muted">บันทึกอย่างน้อย 2 สัปดาห์เพื่อดูกราฟ</p> : (
          <div className="h-48"><ResponsiveContainer><LineChart data={data.map((w) => ({ x: thDate(w.week_start), kg: Number(w.weight_kg) }))}>
            <XAxis dataKey="x" fontSize={12} /><YAxis domain={['dataMin - 1', 'dataMax + 1']} fontSize={12} width={36} /><Tooltip />
            <Line type="monotone" dataKey="kg" stroke="#145078" strokeWidth={3} dot={{ r: 4 }} name="กก." />
          </LineChart></ResponsiveContainer></div>
        )}
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {[...data].reverse().map((w) => <li key={w.week_start} className="flex justify-between py-1.5"><span>สัปดาห์ {thDate(w.week_start)}</span><b>{w.weight_kg} กก.{w.waist_cm ? ` · เอว ${w.waist_cm}` : ''}</b></li>)}
        </ul>
      </section>
    </Page>
  )
}
