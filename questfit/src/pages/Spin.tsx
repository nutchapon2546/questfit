import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { OUTCOMES, SPIN_COST } from '../lib/town'
import type { Result } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { Hud } from '../components/Hud'
import { Spinner, Toast } from '../components/ui'

const ORDER = ['coins', 'hammer', 'coins', 'shield', 'coins', 'gift', 'coins', 'hammer'] // 8 × 45°

function Wheel({ angle, spinning }: { angle: number; spinning: boolean }) {
  return (
    <div className="relative mx-auto aspect-square w-[86%]">
      <div className="absolute inset-0 rounded-full bg-gradient-to-b from-[#FFE07A] to-[#C98F2E] p-3 shadow-[0_10px_30px_rgba(0,0,0,.45)]">
        <div className="relative h-full w-full rounded-full bg-[#7A4A26] p-2">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i} className="absolute h-3 w-3 rounded-full bg-[#FFF3B0] shadow-[0_0_8px_#FFE07A]"
              style={{ left: `${50 + 47 * Math.cos((i / 16) * 2 * Math.PI)}%`, top: `${50 + 47 * Math.sin((i / 16) * 2 * Math.PI)}%`, transform: 'translate(-50%,-50%)', animation: `blink ${spinning ? 0.3 : 1.2}s ${(i % 2) * (spinning ? 0.15 : 0.6)}s infinite` }} />
          ))}
          <svg viewBox="-100 -100 200 200" className="h-full w-full" style={{ transform: `rotate(${angle}deg)`, transition: spinning ? 'transform 3s cubic-bezier(.15,.9,.25,1)' : 'none' }}>
            {ORDER.map((o, i) => {
              const a0 = ((i * 45 - 112.5) * Math.PI) / 180, a1 = ((i * 45 - 67.5) * Math.PI) / 180, mid = ((i * 45 - 90) * Math.PI) / 180
              return (
                <g key={i}>
                  <path d={`M0 0 L${92 * Math.cos(a0)} ${92 * Math.sin(a0)} A92 92 0 0 1 ${92 * Math.cos(a1)} ${92 * Math.sin(a1)} Z`} fill={i % 2 ? OUTCOMES[o].color : shade(OUTCOMES[o].color)} stroke="#FFF6E5" strokeWidth="3" />
                  <text x={60 * Math.cos(mid)} y={60 * Math.sin(mid) + 11} fontSize="30" textAnchor="middle">{OUTCOMES[o].emoji}</text>
                </g>
              )
            })}
          </svg>
          <div className="absolute left-1/2 top-1/2 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#FFE07A] bg-brand font-display text-xs font-bold text-white shadow-lg">QF</div>
        </div>
      </div>
      <svg viewBox="0 0 40 50" className="absolute left-1/2 top-[-18px] z-10 h-12 w-10 -translate-x-1/2 drop-shadow-lg"><path d="M20 48 L4 10 A16 16 0 1 1 36 10Z" fill="#E0533A" stroke="#fff" strokeWidth="3" /><circle cx="20" cy="14" r="6" fill="#FFE07A" /></svg>
    </div>
  )
}
const shade = (hex: string) => {
  const n = parseInt(hex.slice(1), 16); const f = (c: number) => Math.max(0, Math.round(c * 0.85))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`
}

export default function Spin() {
  const nav = useNavigate()
  const { data, loading, reload } = useAsync(async () => ({ town: await api.myTown(), friends: await api.getFriends() }))
  const [angle, setAngle] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2500) }
  if (loading || !data) return <Spinner />
  const { town } = data

  async function spin() {
    if (spinning) return
    setResult(null)
    const r = await api.spin().catch((e) => ({ ok: false, error: (e as Error).message }) as Result)
    if (!r.ok) { flash(String(r.error)); return }
    const idxs = ORDER.map((o, i) => (o === r.outcome ? i : -1)).filter((i) => i >= 0)
    const seg = idxs[Math.floor(Math.random() * idxs.length)]
    setSpinning(true)
    setAngle((a) => a - (a % 360) + 360 * 6 - seg * 45 + (Math.random() * 24 - 12))
    setTimeout(() => { setSpinning(false); setResult(r); reload() }, 3100)
  }

  return (
    <div className="fixed inset-0 mx-auto max-w-md overflow-hidden bg-gradient-to-b from-[#1B3F66] via-[#245A8A] to-[#0E2A47] select-none">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1.5px)', backgroundSize: '26px 26px' }} />
      <Hud coins={town.coins} shields={town.shields} back="/town" title="วงล้อนำโชค" />
      <Toast text={toast} />
      <div className="absolute inset-x-0 top-[96px] text-center">
        <p className="font-display text-2xl font-bold text-[#FFE07A] drop-shadow">หมุนลุ้นรางวัล!</p>
        <p className="text-sm text-white/80">ครั้งละ {SPIN_COST} 🪙 · เหรียญ · ค้อน · โล่ · กล่องโชค</p>
      </div>
      <div className="absolute inset-x-0 top-[170px]"><Wheel angle={angle} spinning={spinning} /></div>

      <div className="absolute inset-x-0 bottom-0 px-6 pb-8" style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}>
        {town.pending_hammers > 0 && !spinning && (
          <button onClick={() => nav('/town/attack')} className="mb-3 w-full rounded-2xl border-2 border-white/70 bg-[#E07A5F] py-2.5 font-display font-bold text-white shadow-lg">🔨 ใช้ค้อนที่มีอยู่ ({town.pending_hammers})</button>
        )}
        <button onClick={spin} disabled={spinning || town.coins < SPIN_COST}
          className="w-full rounded-3xl border-4 border-white bg-gradient-to-b from-[#FF9E5E] to-[#E0533A] py-4 font-display text-3xl font-bold text-white shadow-[0_8px_0_#9C2F1E] active:translate-y-1.5 active:shadow-[0_3px_0_#9C2F1E] disabled:grayscale">
          {spinning ? 'กำลังหมุน…' : 'หมุน!'}
        </button>
        <p className="mt-2 text-center text-xs text-white/70">{town.coins < SPIN_COST ? 'เหรียญไม่พอ — ออกกำลังกายเพื่อรับเหรียญ' : `−${SPIN_COST} 🪙 ต่อครั้ง`}</p>
      </div>

      {result && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-6" onClick={() => setResult(null)}>
          <div className="w-full rounded-[28px] border-4 border-[#FFE07A] bg-[#FFF6E5] p-6 text-center shadow-2xl" style={{ animation: 'pop .45s ease-out' }} onClick={(e) => e.stopPropagation()}>
            <div className="text-7xl" style={{ animation: 'bob 1.5s ease-in-out infinite' }}>{OUTCOMES[String(result.outcome)]?.emoji}</div>
            <p className="mt-3 font-display text-2xl font-bold text-[#7A4A26]">
              {result.outcome === 'coins' ? `+${result.amount} เหรียญ` : result.outcome === 'gift' ? `กล่องโชค! +${result.amount}` : result.outcome === 'shield' ? 'ได้โล่ 1 อัน!' : 'ได้ค้อน!'}
            </p>
            <p className="text-sm text-muted">{result.outcome === 'hammer' ? 'ไปทุบเมืองเพื่อน สิ่งก่อสร้างจะหยุดทำงาน 24 ชม.' : result.outcome === 'shield' ? 'กันการโดนทุบได้ 1 ครั้ง' : 'เอาไปสร้างเมืองได้เลย'}</p>
            {result.outcome === 'hammer'
              ? <button className="mt-4 w-full rounded-2xl bg-[#E07A5F] py-3 font-display text-lg font-bold text-white shadow-[0_5px_0_#9C4A35]" onClick={() => nav('/town/attack')}>ไปทุบเลย 🔨</button>
              : <button className="mt-4 w-full rounded-2xl bg-brand py-3 font-display text-lg font-bold text-white shadow-[0_5px_0_#0E3A58]" onClick={() => setResult(null)}>เยี่ยม!</button>}
          </div>
        </div>
      )}
    </div>
  )
}
