import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { slotInfo } from '../lib/town'
import type { Friend, Result } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { BuildingArt, Scene, SPOTS } from '../components/TownArt'
import { Hud } from '../components/Hud'
import { Spinner } from '../components/ui'

export default function Attack() {
  const { data, loading, reload } = useAsync(async () => ({ town: await api.myTown(), friends: await api.getFriends() }))
  const [target, setTarget] = useState<Friend | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [anim, setAnim] = useState(false)
  if (loading || !data) return <Spinner />
  const { town, friends } = data

  async function smash() {
    if (!target) return
    const r = await api.attack(target.id)
    setAnim(true)
    setTimeout(() => { setAnim(false); setResult(r); reload() }, 1100)
  }

  if (!target) return (
    <div className="fixed inset-0 mx-auto max-w-md overflow-y-auto bg-gradient-to-b from-[#6B2E1E] to-[#2A1410]">
      <Hud coins={town.coins} shields={town.shields} back="/town/spin" title={`🔨 × ${town.pending_hammers}`} />
      <div className="px-4 pt-24">
        <p className="mb-4 text-center font-display text-2xl font-bold text-[#FFE07A]">เลือกเมืองที่จะไปทุบ</p>
        {town.pending_hammers < 1 && <p className="mb-4 text-center text-white/80">ไม่มีค้อนแล้ว หมุนวงล้อเพื่อลุ้นค้อน</p>}
        <div className="space-y-3">
          {friends.map((f) => (
            <button key={f.id} disabled={town.pending_hammers < 1} onClick={() => setTarget(f)}
              className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#C98F2E] bg-[#FFF6E5] p-3 text-left shadow-lg disabled:opacity-50">
              <div className="flex h-14 w-24 shrink-0 items-end justify-center gap-0.5 rounded-xl bg-[#E3AE68] px-1">
                {f.buildings.map((b) => <div key={b.slot} className="h-9 w-9"><BuildingArt slot={b.slot} level={b.level} disabled={b.disabled} /></div>).slice(0, 3)}
              </div>
              <div className="flex-1"><p className="font-display text-lg font-bold text-[#7A4A26]">{f.display_name}</p><p className="text-xs text-muted">เมือง Lv.{f.town_level} · ⭐ {f.points}</p></div>
              <span className="text-3xl">🔨</span>
            </button>
          ))}
          {friends.length === 0 && <Link to="/friends" className="block rounded-2xl bg-white/10 p-4 text-center text-white">ยังไม่มีเพื่อน — ไปใส่รหัสเพื่อนก่อน</Link>}
        </div>
      </div>
    </div>
  )

  const hitSlot = result?.slot as string | undefined
  return (
    <div className="fixed inset-0 mx-auto max-w-md overflow-hidden bg-[#4E9E3A]">
      <Scene />
      <Hud coins={town.coins} shields={town.shields} back="/town" title={`เมืองของ ${target.display_name}`} />
      {target.buildings.map((b) => {
        const s = SPOTS[b.slot]; const hit = hitSlot === b.slot
        return (
          <div key={b.slot} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: s.left, top: s.top, width: s.size, aspectRatio: '1', animation: hit ? 'shake .4s 2' : undefined }}>
            <BuildingArt slot={b.slot} level={b.level} disabled={b.disabled || hit} />
          </div>
        )
      })}
      {anim && <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 text-[110px]" style={{ animation: 'smash 1.1s ease-in forwards' }}>🔨</div>}
      {!result && !anim && (
        <div className="absolute inset-x-0 bottom-0 px-6 pb-8">
          <p className="mb-2 text-center font-display text-lg font-bold text-white drop-shadow">แตะเพื่อทุบ!</p>
          <button onClick={smash} className="w-full rounded-3xl border-4 border-white bg-gradient-to-b from-[#FF9E5E] to-[#E0533A] py-4 font-display text-3xl font-bold text-white shadow-[0_8px_0_#9C2F1E] active:translate-y-1.5">🔨 ทุบ!</button>
        </div>
      )}
      {result && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-6">
          <div className="w-full rounded-[28px] border-4 border-[#FFE07A] bg-[#FFF6E5] p-6 text-center" style={{ animation: 'pop .45s ease-out' }}>
            <div className="text-6xl">{result.result === 'blocked' ? '🛡️' : result.result === 'hit' ? '💥' : '🍃'}</div>
            <p className="mt-2 font-display text-xl font-bold text-[#7A4A26]">
              {!result.ok ? String(result.error) : result.result === 'blocked' ? `${result.friend} มีโล่กันไว้!` : result.result === 'hit' ? `${slotInfo(String(result.slot)).name}ของ ${result.friend} หยุดทำงาน 24 ชม.!` : `เมืองของ ${result.friend} ยังว่างอยู่`}
            </p>
            {result.ok && <p className="mt-1 font-display text-2xl font-bold text-[#C98F2E]">+{String(result.reward)} 🪙</p>}
            <Link to="/town" className="mt-4 block rounded-2xl bg-brand py-3 font-display text-lg font-bold text-white shadow-[0_5px_0_#0E3A58]">กลับเมืองของฉัน</Link>
          </div>
        </div>
      )}
    </div>
  )
}
