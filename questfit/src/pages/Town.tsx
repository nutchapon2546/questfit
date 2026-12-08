import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { hoursLeft, slotInfo, SLOTS, upgradeCost } from '../lib/town'
import type { Building } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { BuildingArt, Mascot, Scene, SPOTS } from '../components/TownArt'
import { Hud } from '../components/Hud'
import { Spinner, Toast } from '../components/ui'

export default function Town() {
  const nav = useNavigate()
  const { data, loading, reload } = useAsync(() => api.myTown())
  const [sel, setSel] = useState<Building | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [justBuilt, setJustBuilt] = useState<string | null>(null)
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2500) }
  if (loading || !data) return <Spinner />
  const town = data
  const total = town.buildings.reduce((a, b) => a + b.level, 0)

  async function upgrade(b: Building) {
    const cost = upgradeCost(b.level, town.town_level)
    if (town.coins < cost) { flash('เหรียญไม่พอ ไปออกกำลังกายรับเหรียญเพิ่ม!'); return }
    const r = await api.upgrade(b.slot)
    if (!r.ok) { flash(String(r.error)); return }
    setSel(null); setJustBuilt(b.slot); setTimeout(() => setJustBuilt(null), 900)
    flash(r.level_up ? `🎉 เมืองขึ้นเป็น Lv.${town.town_level + 1}!` : `${b.level === 0 ? 'สร้าง' : 'อัปเกรด'}${slotInfo(b.slot).name}แล้ว!`)
    reload()
  }

  return (
    <div className="fixed inset-0 mx-auto max-w-md overflow-hidden bg-[#4E9E3A] select-none">
      <Scene />
      <Hud coins={town.coins} shields={town.shields} level={town.town_level} />
      <Toast text={toast} />

      <div className="absolute inset-x-6 top-[72px] z-10">
        <div className="rounded-full border-2 border-white/80 bg-[#5A3A1A]/85 p-1 shadow-lg">
          <div className="h-3 rounded-full bg-gradient-to-r from-[#FFE07A] to-[#F2A33C] transition-all" style={{ width: `${(total / 15) * 100}%` }} />
        </div>
        <p className="mt-1 text-center text-xs font-bold text-white drop-shadow">สร้างให้ครบ {total}/15 ★ เพื่อขึ้นเมืองถัดไป</p>
      </div>

      {town.buildings.map((b) => {
        const spot = SPOTS[b.slot]; const off = hoursLeft(b.disabled_until) > 0
        return (
          <button key={b.slot} onClick={() => setSel(b)} aria-label={`${slotInfo(b.slot).name} ระดับ ${b.level}`}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform active:scale-95"
            style={{ left: spot.left, top: spot.top, width: spot.size, aspectRatio: '1', animation: justBuilt === b.slot ? 'pop .7s ease-out' : undefined }}>
            <BuildingArt slot={b.slot} level={b.level} disabled={off} />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-2 text-[11px] font-bold text-white">
              {slotInfo(b.slot).name} {'★'.repeat(b.level)}
            </span>
          </button>
        )
      })}

      <div className="pointer-events-none absolute z-10 h-16 w-14 animate-[bob_2.4s_ease-in-out_infinite]" style={{ left: '44%', top: '45%' }}><Mascot /></div>

      {town.attacks.length > 0 && (
        <div className="absolute inset-x-4 top-[118px] z-20 rounded-2xl border-2 border-white/80 bg-[#B4541A]/90 px-3 py-2 text-sm text-white shadow-lg">
          🔨 <b>{town.attacks[0].by}</b> {town.attacks[0].detail.result === 'blocked' ? 'มาทุบแต่โล่กันไว้ได้!' : town.attacks[0].detail.result === 'hit' ? `ทุบ${slotInfo(String(town.attacks[0].detail.slot)).name}ของคุณ` : 'มาเยือนเมืองคุณ'}
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
        <Link to="/friends" className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-white/80 bg-[#4C7FA8] text-white shadow-lg">
          <span className="text-2xl">👥</span><span className="text-[10px] font-bold">เพื่อน</span></Link>
        <button onClick={() => nav('/town/spin')}
          className="relative -mb-1 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-b from-[#FF9E5E] to-[#E0533A] font-display text-xl font-bold text-white shadow-[0_6px_0_#9C2F1E,0_10px_20px_rgba(0,0,0,.3)] active:translate-y-1 active:shadow-[0_2px_0_#9C2F1E]">
          🎡<span className="leading-5">หมุน</span>
          {town.pending_hammers > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-gold px-2 text-sm text-ink">🔨{town.pending_hammers}</span>}
        </button>
        <Link to="/play" className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-white/80 bg-[#5DAE3E] text-white shadow-lg">
          <span className="text-2xl">💪</span><span className="text-[10px] font-bold">หาเหรียญ</span></Link>
      </div>

      {sel && (() => {
        const b = town.buildings.find((x) => x.slot === sel.slot) ?? sel
        const info = slotInfo(b.slot); const cost = b.level < 3 ? upgradeCost(b.level, town.town_level) : 0; const off = hoursLeft(b.disabled_until)
        return (
          <div className="absolute inset-0 z-30 flex items-end bg-black/40" onClick={() => setSel(null)}>
            <div className="w-full rounded-t-[28px] border-t-4 border-[#C98F2E] bg-[#FFF6E5] p-5 pb-8" style={{ animation: 'pop .3s ease-out' }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-4">
                <div className="h-28 w-28 shrink-0 rounded-2xl bg-[#F2D3A0] p-1"><BuildingArt slot={b.slot} level={Math.min(3, b.level + (b.level < 3 ? 1 : 0))} /></div>
                <div className="flex-1">
                  <p className="font-display text-2xl font-bold text-[#7A4A26]">{info.name}</p>
                  <p className="text-lg text-[#C98F2E]">{'★'.repeat(b.level)}<span className="text-[#E4CFA6]">{'★'.repeat(3 - b.level)}</span></p>
                  {off > 0 && <p className="text-sm font-semibold text-warn">🔧 โดนทุบ หยุดทำงานอีก {off} ชม. (อัปเกรดเพื่อซ่อมทันที)</p>}
                  {b.level < 3 ? <p className="text-sm text-muted">ภาพด้านซ้ายคือหน้าตาหลัง{b.level === 0 ? 'สร้าง' : 'อัปเกรด'}</p> : <p className="text-sm text-ok">ระดับสูงสุดแล้ว!</p>}
                </div>
              </div>
              {b.level < 3 && (
                <button onClick={() => upgrade(b)} disabled={town.coins < cost}
                  className="mt-4 w-full rounded-2xl border-2 border-[#2F7D32] bg-gradient-to-b from-[#8BD86A] to-[#4FAE45] py-3 font-display text-xl font-bold text-white shadow-[0_5px_0_#2F7D32] active:translate-y-1 disabled:grayscale">
                  {b.level === 0 ? 'สร้าง' : 'อัปเกรด'} · {cost} 🪙
                </button>
              )}
              {town.coins < cost && b.level < 3 && <p className="mt-2 text-center text-sm text-muted">ต้องการอีก {cost - town.coins} 🪙 — ออกกำลังกายหรือหมุนวงล้อ</p>}
            </div>
          </div>
        )
      })()}
      <span className="sr-only">{SLOTS.length} สิ่งก่อสร้าง</span>
    </div>
  )
}
