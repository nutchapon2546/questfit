import { Link } from 'react-router-dom'
import { GAMES } from '../lib/config'
import { Page } from '../components/ui'

export default function Play() {
  return (
    <Page title="เลือกเกม">
      <p className="mb-3 text-sm text-muted">ทุกเกมนับรวมในเควสต์ประจำสัปดาห์ เกมที่หนักกว่าได้ MET-min มากกว่า</p>
      <div className="grid grid-cols-2 gap-3">
        {GAMES.map((g) => (
          <Link key={g.id} to={`/play/${g.id}`} className="card flex flex-col gap-1 active:scale-[.98]">
            <span className="text-3xl" aria-hidden>{g.emoji}</span>
            <span className="font-semibold">{g.name}</span>
            <span className="text-xs text-muted">{g.description}</span>
            <span className="mt-1 text-[11px] font-semibold text-brand">{g.mode === 'camera' ? '📷 ใช้กล้อง' : g.mode === 'counter' ? '🔢 กดนับ' : '⏱️ จับเวลา'} · {g.met} MET</span>
          </Link>
        ))}
      </div>
    </Page>
  )
}
