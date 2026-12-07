import { useState } from 'react'
import { api } from '../lib/api'
import { weekStart } from '../lib/dates'
import { ipaqMetMin } from '../lib/scoring'
import { initialQuest } from '../lib/staircase'
import PsqiForm from '../components/PsqiForm'
import { Page } from '../components/ui'

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [p, setP] = useState({ display_name: '', sex: 'female' as 'male' | 'female' | 'other', birth_year: 1990, height_cm: 165, baseline_weight_kg: 60 })
  const [ip, setIp] = useState({ vigDays: 0, vigMin: 0, modDays: 0, modMin: 0, walkDays: 3, walkMin: 20, sitHours: 8 })
  const [consent, setConsent] = useState(false)
  const metMin = ipaqMetMin(ip)
  const num = (v: string) => (v === '' ? 0 : Number(v))

  async function finish(psqiAnswers: unknown, score: { global: number }) {
    setBusy(true)
    try {
      const ws = weekStart()
      await api.saveProfile({ ...p, baseline_met_min: metMin, study_start: ws, consent: true, onboarded: false, points: 0 })
      await api.saveQuestionnaire({ kind: 'ipaq', phase: 'pre', answers: ip, score: metMin })
      await api.saveQuestionnaire({ kind: 'psqi', phase: 'pre', answers: psqiAnswers as Record<string, unknown>, score: score.global })
      await api.upsertWeight({ week_start: ws, weight_kg: p.baseline_weight_kg, waist_cm: null })
      await api.createInitialQuest(initialQuest(metMin, ws, 1))
      await api.saveProfile({ onboarded: true })
      onDone()
    } catch (e) { alert('บันทึกไม่สำเร็จ: ' + (e as Error).message) } finally { setBusy(false) }
  }

  const steps = ['ยินยอม', 'ข้อมูลส่วนตัว', 'กิจกรรมทางกาย', 'การนอน']
  return (
    <Page title="เริ่มต้นใช้งาน">
      <div className="mb-4 flex gap-1">{steps.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded ${i <= step ? 'bg-brand' : 'bg-slate-200'}`} />)}</div>
      <p className="mb-3 text-sm text-muted">ขั้นที่ {step + 1}/4 · {steps[step]}</p>

      {step === 0 && (
        <div className="card space-y-3">
          <h2 className="h2">ข้อมูลสำหรับผู้เข้าร่วมวิจัย</h2>
          <p className="text-sm leading-relaxed">แอปนี้เป็นส่วนหนึ่งของงานวิจัยระดับปริญญาโท แอปจะเก็บข้อมูลการออกกำลังกาย การนอน น้ำหนัก และแบบสอบถาม เพื่อใช้ปรับเควสต์ให้เหมาะกับคุณ และวิเคราะห์ผลในภาพรวมโดยไม่ระบุตัวตน คุณถอนตัวได้ทุกเมื่อ</p>
          <p className="text-xs text-muted">[ใส่ข้อความเอกสารชี้แจงผู้เข้าร่วมวิจัยฉบับที่ได้รับอนุมัติจากคณะกรรมการจริยธรรมที่นี่]</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={consent} onChange={(e) => setConsent(e.target.checked)} />ฉันอ่านและยินยอมเข้าร่วมการวิจัย</label>
          <button className="btn-primary w-full" disabled={!consent} onClick={() => setStep(1)}>ถัดไป</button>
        </div>
      )}

      {step === 1 && (
        <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); setStep(2) }}>
          <div><label className="label">ชื่อเล่น (แสดงในแอป)</label><input className="input" required value={p.display_name} onChange={(e) => setP({ ...p, display_name: e.target.value })} /></div>
          <div><label className="label">เพศ</label>
            <select className="input" value={p.sex} onChange={(e) => setP({ ...p, sex: e.target.value as typeof p.sex })}><option value="female">หญิง</option><option value="male">ชาย</option><option value="other">ไม่ระบุ/อื่นๆ</option></select></div>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="label">ปีเกิด (ค.ศ.)</label><input type="number" min={1940} max={2010} className="input" value={p.birth_year} onChange={(e) => setP({ ...p, birth_year: num(e.target.value) })} /></div>
            <div><label className="label">ส่วนสูง (ซม.)</label><input type="number" min={100} max={230} className="input" value={p.height_cm} onChange={(e) => setP({ ...p, height_cm: num(e.target.value) })} /></div>
            <div><label className="label">น้ำหนัก (กก.)</label><input type="number" step="0.1" min={25} max={250} className="input" value={p.baseline_weight_kg} onChange={(e) => setP({ ...p, baseline_weight_kg: num(e.target.value) })} /></div>
          </div>
          <p className="text-sm text-muted">BMI ≈ {(p.baseline_weight_kg / ((p.height_cm / 100) ** 2)).toFixed(1)}</p>
          <button className="btn-primary w-full">ถัดไป</button>
        </form>
      )}

      {step === 2 && (
        <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); setStep(3) }}>
          <p className="text-sm text-muted">ใน <b>7 วันที่ผ่านมา</b> (ดัดแปลงจาก IPAQ ฉบับสั้น)</p>
          {([['vig', 'กิจกรรมหนัก (เช่น วิ่ง ยกของหนัก)'], ['mod', 'กิจกรรมปานกลาง (เช่น ปั่นจักรยานสบายๆ)'], ['walk', 'เดิน (อย่างน้อยครั้งละ 10 นาที)']] as const).map(([k, t]) => (
            <div key={k}><p className="label">{t}</p>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} max={7} className="input" aria-label={`${t} วัน`} value={ip[`${k}Days`]} onChange={(e) => setIp({ ...ip, [`${k}Days`]: num(e.target.value) })} />
                <input type="number" min={0} max={600} className="input" aria-label={`${t} นาทีต่อวัน`} value={ip[`${k}Min`]} onChange={(e) => setIp({ ...ip, [`${k}Min`]: num(e.target.value) })} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted"><span>วัน/สัปดาห์</span><span>นาที/วัน</span></div>
            </div>
          ))}
          <div><label className="label">นั่งเฉลี่ยกี่ชั่วโมงต่อวัน</label><input type="number" min={0} max={24} className="input" value={ip.sitHours} onChange={(e) => setIp({ ...ip, sitHours: num(e.target.value) })} /></div>
          <div className="rounded-xl bg-brand-soft p-3 text-sm">ระดับกิจกรรมเริ่มต้นของคุณ ≈ <b>{metMin}</b> MET-min/สัปดาห์</div>
          <button className="btn-primary w-full">ถัดไป</button>
        </form>
      )}

      {step === 3 && <div className="card"><PsqiForm busy={busy} onSubmit={finish} /></div>}
    </Page>
  )
}
