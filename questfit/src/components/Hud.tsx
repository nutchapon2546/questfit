import { Link } from 'react-router-dom'
export function Hud({ coins, shields, level, back = '/', title }: { coins: number; shields: number; level?: number; back?: string; title?: string }) {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <Link to={back} aria-label="กลับ" className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-white/70 bg-brand text-2xl text-white shadow-lg">‹</Link>
      <div className="flex flex-1 items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border-2 border-[#C98F2E] bg-gradient-to-b from-[#FFE8A8] to-[#F2C14E] py-1 pl-1 pr-3 font-display font-bold text-ink shadow-md">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/70">🪙</span>{coins.toLocaleString()}
        </div>
        <div className="flex items-center gap-1 rounded-full border-2 border-[#2E5E86] bg-gradient-to-b from-[#BFE0FA] to-[#7FB5E0] py-1 pl-1 pr-3 font-display font-bold text-ink shadow-md">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/70">🛡️</span>{shields}/3
        </div>
      </div>
      {(title || level) && <div className="rounded-xl border-2 border-white/70 bg-[#7A4A26] px-3 py-1 font-display text-sm font-bold text-[#FFE8A8] shadow-md">{title ?? `เมือง Lv.${level}`}</div>}
    </div>
  )
}
