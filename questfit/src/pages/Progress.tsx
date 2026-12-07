import { Bar, BarChart, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { api } from '../lib/api'
import { BADGES } from '../lib/config'
import { thDate, weekStart } from '../lib/dates'
import { useAsync } from '../lib/useAsync'
import { Page, Spinner } from '../components/ui'

export default function ProgressPage() {
  const { data, loading } = useAsync(async () => {
    const [sessions, checkins, quests, badges] = await Promise.all([api.listSessions(), api.listCheckins(), api.listQuests(), api.listBadges()])
    return { sessions, checkins, quests, badges }
  })
  if (loading || !data) return <Spinner />
  const byWeek = new Map<string, number>()
  data.sessions.filter((s) => s.completion !== 'nope').forEach((s) => {
    const ws = weekStart(new Date(s.started_at)); byWeek.set(ws, (byWeek.get(ws) ?? 0) + s.met_min)
  })
  const weeks = [...new Set([...byWeek.keys(), ...data.quests.map((q) => q.week_start)])].sort()
  const weekly = weeks.map((ws) => ({ x: thDate(ws), met: Math.round(byWeek.get(ws) ?? 0), target: data.quests.find((q) => q.week_start === ws)?.target_met_min ?? null }))
  const daily = data.checkins.slice(-14).map((c) => ({ x: thDate(c.date), sleep: c.sleep_minutes ? Math.round((c.sleep_minutes / 60) * 10) / 10 : null, steps: c.steps }))
  const have = new Set(data.badges.map((b) => b.code))

  return (
    <Page title="ความคืบหน้า">
      <section className="card mb-3">
        <h2 className="h2 mb-2">MET-min รายสัปดาห์</h2>
        {weekly.length === 0 ? <p className="text-sm text-muted">ยังไม่มีข้อมูล</p> : (
          <div className="h-52"><ResponsiveContainer><ComposedChart data={weekly}>
            <XAxis dataKey="x" fontSize={12} /><YAxis fontSize={12} width={40} /><Tooltip /><Legend />
            <Bar dataKey="met" name="ทำได้" fill="#145078" radius={[6, 6, 0, 0]} />
            <Line dataKey="target" name="เป้าเควสต์" stroke="#E0A526" strokeWidth={3} dot={{ r: 3 }} />
          </ComposedChart></ResponsiveContainer></div>
        )}
      </section>
      <section className="card mb-3">
        <h2 className="h2 mb-2">การนอน 14 วันล่าสุด (ชม.)</h2>
        {daily.length === 0 ? <p className="text-sm text-muted">เช็คอินทุกวันเพื่อดูกราฟ</p> : (
          <div className="h-44"><ResponsiveContainer><BarChart data={daily}>
            <XAxis dataKey="x" fontSize={11} /><YAxis fontSize={12} width={30} domain={[0, 10]} /><Tooltip />
            <Bar dataKey="sleep" name="ชั่วโมงนอน" fill="#4C7FA8" radius={[6, 6, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        )}
      </section>
      <section className="card">
        <h2 className="h2 mb-2">แบดจ์</h2>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(BADGES).map(([code, b]) => (
            <div key={code} className={`rounded-xl p-2 text-center ${have.has(code) ? 'bg-gold/20' : 'bg-slate-50 opacity-50 grayscale'}`}>
              <div className="text-3xl" aria-hidden>{b.emoji}</div>
              <div className="text-xs font-semibold">{b.name}</div>
              <div className="text-[10px] text-muted">{have.has(code) ? 'ได้แล้ว' : b.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </Page>
  )
}
