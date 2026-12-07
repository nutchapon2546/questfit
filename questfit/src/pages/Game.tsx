import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { BADGES, gameById, POINTS } from '../lib/config'
import { afterActivity } from '../lib/rewards'
import PoseCounter from '../components/PoseCounter'
import { Page, RpePicker } from '../components/ui'

const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`

export default function Game() {
  const { gameId = 'walk' } = useParams()
  const g = gameById(gameId)
  const nav = useNavigate()
  const [phase, setPhase] = useState<'ready' | 'running' | 'paused' | 'finish' | 'saved'>('ready')
  const [sec, setSec] = useState(0)
  const [count, setCount] = useState(0)
  const [startedAt, setStartedAt] = useState<string>('')
  const [completion, setCompletion] = useState<'done' | 'almost' | 'nope'>('done')
  const [rpe, setRpe] = useState(4)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ metMin: number; points: number; badges: string[] } | null>(null)
  const tick = useRef<number | null>(null)

  useEffect(() => {
    if (phase === 'running') tick.current = window.setInterval(() => setSec((s) => s + 1), 1000)
    return () => { if (tick.current) clearInterval(tick.current) }
  }, [phase])

  const minutes = sec / 60
  const metMin = Math.round(g.met * minutes * 10) / 10

  async function save() {
    setBusy(true)
    try {
      await api.addSession({
        activity_type: g.id, started_at: startedAt, ended_at: new Date().toISOString(),
        duration_min: Math.round(minutes * 10) / 10, reps: g.unit === 'reps' ? count : null, floors: g.unit === 'floors' ? count : null,
        met: g.met, met_min: metMin, completion, rpe, note: note || null,
      })
      const pts = completion === 'nope' ? 0 : POINTS.PER_SESSION + Math.floor(metMin / 10) * POINTS.PER_10_MET_MIN
      const badges = await afterActivity(pts)
      setResult({ metMin, points: pts, badges })
      setPhase('saved')
    } catch (e) { alert('บันทึกไม่สำเร็จ: ' + (e as Error).message) } finally { setBusy(false) }
  }

  const back = <Link to="/play" className="text-2xl text-brand" aria-label="กลับ">‹</Link>

  if (phase === 'saved' && result) return (
    <Page title="บันทึกแล้ว!" back={back}>
      <div className="card text-center">
        <div className="text-6xl">{g.emoji}</div>
        <p className="mt-2 font-display text-3xl font-bold text-brand">+{result.points} ⭐</p>
        <p className="text-muted">{Math.round(minutes)} นาที · {result.metMin} MET-min</p>
        {result.badges.length > 0 && (
          <div className="mt-4 rounded-xl bg-gold/20 p-3">
            <p className="font-semibold">ได้รับแบดจ์ใหม่!</p>
            {result.badges.map((b) => <p key={b} className="text-lg">{BADGES[b]?.emoji} {BADGES[b]?.name}</p>)}
          </div>
        )}
        <button className="btn-primary mt-4 w-full" onClick={() => nav('/')}>กลับหน้าหลัก</button>
      </div>
    </Page>
  )

  return (
    <Page title={`${g.emoji} ${g.name}`} back={back}>
      <p className="mb-3 text-sm text-muted">{g.description} · {g.met} MET</p>

      {g.mode === 'camera' && phase !== 'finish' && (
        <div className="mb-3"><PoseCounter kind={g.id as 'squat' | 'jumping_jack'} active={phase === 'running'} onRep={() => setCount((c) => c + 1)} /></div>
      )}

      {phase !== 'finish' && (
        <div className="card mb-3 text-center">
          <div className="font-display text-6xl font-bold tabular-nums text-brand">{fmt(sec)}</div>
          {g.unit && <div className="mt-2 font-display text-3xl font-bold text-ink">{count} <span className="text-base font-sans text-muted">{g.unit === 'reps' ? 'ครั้ง' : 'ชั้น'}</span></div>}
          <div className="mt-1 text-sm text-muted">≈ {metMin} MET-min</div>
          {g.unit && phase === 'running' && <button className="btn-ghost mt-3 w-full text-lg" onClick={() => setCount((c) => c + 1)}>+1 {g.unit === 'reps' ? 'ครั้ง' : 'ชั้น'}</button>}
        </div>
      )}

      {phase === 'ready' && <button className="btn-primary w-full text-lg" onClick={() => { setStartedAt(new Date().toISOString()); setPhase('running') }}>เริ่ม ▶</button>}
      {(phase === 'running' || phase === 'paused') && (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-ghost" onClick={() => setPhase(phase === 'running' ? 'paused' : 'running')}>{phase === 'running' ? 'พัก ⏸' : 'ต่อ ▶'}</button>
          <button className="btn-primary" onClick={() => setPhase('finish')}>จบ ⏹</button>
        </div>
      )}

      {phase === 'finish' && (
        <div className="card space-y-4">
          <p className="text-center">ใช้เวลา <b>{fmt(sec)}</b>{g.unit ? <> · <b>{count}</b> {g.unit === 'reps' ? 'ครั้ง' : 'ชั้น'}</> : null}</p>
          <div>
            <p className="label">ทำได้ตามที่ตั้งใจไหม</p>
            <div className="grid grid-cols-3 gap-2">
              {([['done', 'ทำครบ'], ['almost', 'เกือบครบ'], ['nope', 'ไม่ไหว']] as const).map(([v, t]) => (
                <button key={v} type="button" onClick={() => setCompletion(v)} className={`rounded-xl border py-2.5 font-semibold ${completion === v ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white'}`}>{t}</button>
              ))}
            </div>
          </div>
          <RpePicker value={rpe} onChange={setRpe} />
          <div><label className="label">บันทึกเพิ่มเติม (ไม่บังคับ)</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy || sec < 10} onClick={save}>บันทึกกิจกรรม</button>
          {sec < 10 && <p className="text-center text-xs text-muted">ต้องทำอย่างน้อย 10 วินาทีจึงบันทึกได้</p>}
          <button className="w-full text-sm text-muted underline" onClick={() => setPhase('paused')}>ย้อนกลับไปทำต่อ</button>
        </div>
      )}
    </Page>
  )
}
