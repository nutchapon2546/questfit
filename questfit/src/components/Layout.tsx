import { NavLink, Outlet } from 'react-router-dom'
import { DEMO } from '../lib/api'

const tabs = [
  { to: '/', label: 'หน้าหลัก', icon: '🏠' },
  { to: '/play', label: 'เล่นเกม', icon: '🎮' },
  { to: '/checkin', label: 'เช็คอิน', icon: '🌙' },
  { to: '/progress', label: 'ความคืบหน้า', icon: '📈' },
  { to: '/me', label: 'ฉัน', icon: '👤' },
]

export default function Layout() {
  return (
    <div className="min-h-screen">
      {DEMO && <div className="bg-gold/90 py-1 text-center text-xs font-semibold text-ink">โหมดทดลอง: ข้อมูลเก็บในเครื่องนี้เท่านั้น (ยังไม่ได้เชื่อม Supabase)</div>}
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-md">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === '/'}
              className={({ isActive }) => `flex flex-1 flex-col items-center py-2 text-[11px] ${isActive ? 'text-brand font-bold' : 'text-muted'}`}>
              <span className="text-xl leading-6" aria-hidden>{t.icon}</span>{t.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
