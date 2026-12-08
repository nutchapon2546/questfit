import { useState } from 'react'
import { api } from '../lib/api'
import { slotInfo } from '../lib/town'
import { useAsync } from '../lib/useAsync'
import { Page, Progress, Spinner, Toast } from '../components/ui'

export default function Friends() {
  const { data, loading, reload } = useAsync(async () => {
    const [town, friends] = await Promise.all([api.myTown(), api.getFriends()])
    return { town, friends }
  })
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2500) }
  if (loading || !data) return <Spinner />
  const { town, friends } = data
  const left = 3 - town.referrals_used

  async function redeem(e: React.FormEvent) {
    e.preventDefault(); setBusy(true)
    try {
      const r = await api.redeemCode(code)
      if (r.ok) { flash(`เป็นเพื่อนกับ ${r.friend} แล้ว! ได้ +${r.bonus} ทั้งคู่ 🎉`); setCode(''); reload() }
      else flash(String(r.error))
    } catch (err) { flash('ผิดพลาด: ' + (err as Error).message) } finally { setBusy(false) }
  }
  async function share() {
    const text = `มาออกกำลังกายด้วยกันใน QuestFit! ใส่รหัสเพื่อนของฉัน ${town.friend_code} รับ 100 เหรียญทั้งคู่ ${location.origin}`
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); flash('คัดลอกข้อความแล้ว') } } catch { /* cancelled */ }
  }

  return (
    <Page title="เพื่อน">
      <Toast text={toast} />
      <section className="card mb-3 bg-gradient-to-br from-brand to-brand-dark text-center text-white">
        <p className="text-sm opacity-80">รหัสเพื่อนของฉัน</p>
        <p className="my-1 font-display text-4xl font-bold tracking-[0.3em]">{town.friend_code}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button className="btn bg-white/15 text-white" onClick={() => navigator.clipboard.writeText(town.friend_code).then(() => flash('คัดลอกรหัสแล้ว'))}>คัดลอก</button>
          <button className="btn bg-gold text-ink" onClick={share}>ชวนเพื่อน</button>
        </div>
        <p className="mt-2 text-xs opacity-80">เพื่อนใส่รหัสนี้แล้ว ได้ +100 ⭐🪙 ทั้งคู่</p>
      </section>

      <form onSubmit={redeem} className="card mb-3 space-y-2">
        <div className="flex items-center justify-between"><h2 className="h2">ใส่รหัสเพื่อน</h2><span className="text-sm text-muted">ใส่ได้อีก {left}/3</span></div>
        <div className="flex gap-2">
          <input className="input flex-1 text-center font-display text-xl uppercase tracking-[0.25em]" maxLength={5} placeholder="XXXXX" value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())} disabled={left <= 0} aria-label="รหัสเพื่อน" />
          <button className="btn-primary" disabled={busy || code.length !== 5 || left <= 0}>ยืนยัน</button>
        </div>
        <p className="text-xs text-muted">ใส่รหัสใคร ทั้งคุณและเพื่อนเห็นคะแนนกันทันที เพื่อนไม่ต้องใส่รหัสคุณซ้ำ</p>
      </form>

      <section className="card">
        <h2 className="h2 mb-2">อันดับเพื่อน ({friends.length})</h2>
        {friends.length === 0 ? <p className="text-sm text-muted">ยังไม่มีเพื่อน ชวนเพื่อนร่วมงานมาเล่นด้วยกัน</p> : (
          <ul className="space-y-3">
            {[{ id: 'me', display_name: 'ฉัน', points: town.points, town_level: town.town_level } as const, ...friends]
              .sort((a, b) => b.points - a.points)
              .map((f, i) => {
                const fr = friends.find((x) => x.id === f.id)
                return (
                  <li key={f.id} className={`rounded-xl p-3 ${f.id === 'me' ? 'bg-gold/15' : 'bg-slate-50'}`}>
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-center font-display text-lg font-bold text-brand">{i + 1}</span>
                      <div className="flex-1">
                        <div className="font-semibold">{f.display_name}</div>
                        <div className="text-xs text-muted">เมืองระดับ {f.town_level}{fr ? ` · ${fr.buildings.map((b) => slotInfo(b.slot).stages[b.level]).join('')}` : ''}</div>
                      </div>
                      <div className="text-right font-display font-bold">⭐ {f.points}</div>
                    </div>
                    {fr && fr.quest_frequency ? (
                      <div className="mt-2 pl-9"><div className="mb-1 flex justify-between text-xs text-muted"><span>เควสต์สัปดาห์นี้</span><span>{fr.week_sessions}/{fr.quest_frequency} ครั้ง</span></div>
                        <Progress value={fr.week_sessions} max={fr.quest_frequency} /></div>
                    ) : null}
                  </li>
                )
              })}
          </ul>
        )}
      </section>
    </Page>
  )
}
