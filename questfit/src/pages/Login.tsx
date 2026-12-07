import { useState } from 'react'
import { api, DEMO } from '../lib/api'

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    const err = mode === 'in' ? await api.signIn(email, pw) : await api.signUp(email, pw)
    setBusy(false)
    if (err) setMsg(err)
    else if (mode === 'up' && !DEMO) setMsg('สมัครสำเร็จ ถ้าระบบส่งอีเมลยืนยัน ให้กดลิงก์ในอีเมลก่อนเข้าสู่ระบบ')
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <img src="/icon.svg" alt="" className="mx-auto mb-3 h-20 w-20" />
        <h1 className="h1 text-3xl">QuestFit</h1>
        <p className="text-muted">เควสต์ออกกำลังกายที่ปรับตามตัวคุณ</p>
      </div>
      <form onSubmit={submit} className="card space-y-3">
        <div><label className="label" htmlFor="email">อีเมล</label><input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="pw">รหัสผ่าน (อย่างน้อย 6 ตัว)</label><input id="pw" className="input" type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {msg && <p className="rounded-lg bg-brand-soft p-2 text-sm text-brand">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>{mode === 'in' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</button>
        <button type="button" className="w-full text-sm text-brand underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'ยังไม่มีบัญชี? สมัครสมาชิก' : 'มีบัญชีแล้ว? เข้าสู่ระบบ'}
        </button>
      </form>
    </div>
  )
}
