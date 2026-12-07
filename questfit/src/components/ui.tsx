import type { ReactNode } from 'react'

export function Scale({ value, onChange, labels, max = 5, min = 1 }: { value: number | null; onChange: (v: number) => void; labels?: [string, string]; max?: number; min?: number }) {
  const opts = Array.from({ length: max - min + 1 }, (_, i) => i + min)
  return (
    <div>
      <div className="flex gap-1.5">
        {opts.map((n) => (
          <button key={n} type="button" onClick={() => onChange(n)}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold border ${value === n ? 'bg-brand text-white border-brand' : 'bg-white text-ink border-slate-200'}`}>
            {n}
          </button>
        ))}
      </div>
      {labels && <div className="mt-1 flex justify-between text-xs text-muted"><span>{labels[0]}</span><span>{labels[1]}</span></div>}
    </div>
  )
}

const RPE_TEXT = ['สบายมาก', 'เบามาก', 'เบา', 'ปานกลาง', 'ค่อนข้างหนัก', 'หนัก', 'หนัก', 'หนักมาก', 'หนักมาก', 'หนักมากที่สุด', 'สุดกำลัง']
export function RpePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="label">ความเหนื่อย (RPE 0–10)</span>
        <span className="font-display text-xl text-brand">{value} <span className="text-sm text-muted font-sans">{RPE_TEXT[value]}</span></span>
      </div>
      <input type="range" min={0} max={10} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-brand" aria-label="RPE" />
    </div>
  )
}

export function Progress({ value, max, color = 'bg-brand' }: { value: number; max: number; color?: string }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0)
  return (
    <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Page({ title, children, back }: { title?: string; children: ReactNode; back?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 pt-5 pb-28">
      {(title || back) && <div className="mb-4 flex items-center gap-2">{back}{title && <h1 className="h1">{title}</h1>}</div>}
      {children}
    </div>
  )
}

export function Spinner() {
  return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-soft border-t-brand" /></div>
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null
  return <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-2 text-white shadow-lg">{text}</div>
}
