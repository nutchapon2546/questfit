import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { gameById } from '../lib/config'
import { thDate } from '../lib/dates'
import { useAsync } from '../lib/useAsync'
import { loadWeek } from '../lib/week'
import { Page, Progress, Spinner } from '../components/ui'

export default function Home() {
  const { data, loading } = useAsync(async () => {
    const profile = await api.getProfile()
    const [week, town] = await Promise.all([loadWeek(profile?.study_start ?? null), api.myTown().catch(() => null)])
    return { profile, week, town }
  })
  if (loading || !data) return <Spinner />
  const { profile, week, town } = data
  const q = week.quest
  const done = q ? week.qualifying >= q.frequency : false

  return (
    <Page>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">สวัสดี</p>
          <h1 className="h1">{profile?.display_name || 'นักผจญภัย'}</h1>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl bg-gold/20 px-3 py-2 text-center">
            <div className="font-display text-xl font-bold text-ink">⭐ {town?.points ?? profile?.points ?? 0}</div>
            <div className="text-[11px] text-muted">คะแนน</div>
          </div>
          <Link to="/town" className="rounded-2xl bg-amber-100 px-3 py-2 text-center">
            <div className="font-display text-xl font-bold text-ink">🪙 {town?.coins ?? 0}</div>
            <div className="text-[11px] text-muted">เหรียญ</div>
          </Link>
        </div>
      </div>

      <section className="card mb-3 bg-gradient-to-br from-brand to-brand-dark text-white">
        <div className="flex items-center justify-between">
          <p className="text-sm opacity-80">สัปดาห์ที่ {week.idx} · เริ่ม {thDate(week.ws)}</p>
          {done && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">สำเร็จแล้ว 🏆</span>}
        </div>
        {week.inBaseline ? (
          <>
            <h2 className="mt-1 font-display text-xl font-bold">สัปดาห์เก็บข้อมูลตั้งต้น</h2>
            <p className="mt-1 text-sm opacity-90">ใช้ชีวิตและออกกำลังกายตามปกติ บันทึกกิจกรรมและเช็คอินทุกวัน เควสต์จะเริ่มสัปดาห์หน้า</p>
          </>
        ) : q ? (
          <>
            <h2 className="mt-1 font-display text-xl font-bold">เควสต์: ออกกำลังกาย {q.frequency} ครั้ง × {q.duration_min} นาที</h2>
            <p className="text-sm opacity-90">เล่นเกมไหนก็ได้ ครั้งละอย่างน้อย {Math.round(q.duration_min * 0.8)} นาที</p>
            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-sm"><span>ครั้งที่ทำแล้ว</span><b>{week.qualifying}/{q.frequency}</b></div>
              <Progress value={week.qualifying} max={q.frequency} color="bg-gold" />
              <div className="flex justify-between text-sm"><span>พลังงานสะสม</span><b>{week.metMin}/{Math.round(q.target_met_min)} MET-min</b></div>
              <Progress value={week.metMin} max={q.target_met_min} color="bg-white" />
            </div>
            {!week.questIsCurrent && <p className="mt-2 text-xs opacity-80">กำลังรอเควสต์ใหม่ของสัปดาห์นี้ แสดงเควสต์ล่าสุดไปก่อน</p>}
          </>
        ) : <p className="mt-2">ยังไม่มีเควสต์</p>}
        <Link to="/play" className="btn mt-4 w-full bg-white text-brand">เริ่มเล่นเกม 🎮</Link>
      </section>

      <div className="mb-3 grid grid-cols-2 gap-3">
        <Link to="/checkin" className={`card ${week.checkedInToday ? '' : 'ring-2 ring-gold'}`}>
          <div className="text-2xl">🌙</div>
          <div className="font-semibold">เช็คอินวันนี้</div>
          <div className="text-xs text-muted">{week.checkedInToday ? 'เรียบร้อยแล้ว ✓' : 'การนอน ก้าว อารมณ์'}</div>
        </Link>
        <Link to="/weight" className={`card ${week.weighedThisWeek ? '' : 'ring-2 ring-gold'}`}>
          <div className="text-2xl">⚖️</div>
          <div className="font-semibold">น้ำหนักสัปดาห์นี้</div>
          <div className="text-xs text-muted">{week.weighedThisWeek ? 'บันทึกแล้ว ✓' : 'ยังไม่ได้บันทึก'}</div>
        </Link>
      </div>

      <Link to="/progress" className="card mb-3 flex items-center gap-3"><span className="text-2xl">📈</span><span className="flex-1 font-semibold">ความคืบหน้าและแบดจ์</span><span className="text-muted">›</span></Link>

      <section className="card">
        <h2 className="h2 mb-2">กิจกรรมสัปดาห์นี้</h2>
        {week.sessions.length === 0 ? <p className="text-sm text-muted">ยังไม่มีกิจกรรม เริ่มเกมแรกกันเลย</p> : (
          <ul className="divide-y divide-slate-100">
            {week.sessions.map((s, i) => {
              const g = gameById(s.activity_type)
              return (
                <li key={s.id ?? i} className="flex items-center gap-3 py-2">
                  <span className="text-2xl" aria-hidden>{g.emoji}</span>
                  <div className="flex-1"><div className="font-semibold">{g.name}</div><div className="text-xs text-muted">{thDate(s.started_at.slice(0, 10))} · {Math.round(s.duration_min)} นาที{s.reps ? ` · ${s.reps} ครั้ง` : ''}{s.floors ? ` · ${s.floors} ชั้น` : ''}</div></div>
                  <div className="text-right text-sm"><b>{Math.round(s.met_min)}</b><div className="text-[11px] text-muted">MET-min</div></div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </Page>
  )
}
