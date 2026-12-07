import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { susScore } from '../lib/scoring'
import PsqiForm from '../components/PsqiForm'
import { Page, Scale } from '../components/ui'

// SUS items (Brooke, 1996), Thai paraphrase. Replace with the validated Thai SUS wording if required.
const SUS = [
  'ฉันคิดว่าอยากใช้แอปนี้บ่อยๆ', 'ฉันรู้สึกว่าแอปนี้ซับซ้อนเกินจำเป็น', 'ฉันคิดว่าแอปนี้ใช้งานง่าย', 'ฉันคิดว่าต้องมีคนช่วยจึงจะใช้แอปนี้ได้',
  'ฉันรู้สึกว่าฟังก์ชันต่างๆ ในแอปเชื่อมโยงกันดี', 'ฉันรู้สึกว่าแอปนี้มีความไม่สอดคล้องกันมากเกินไป', 'ฉันคิดว่าคนส่วนใหญ่จะเรียนรู้การใช้แอปนี้ได้เร็ว',
  'ฉันรู้สึกว่าแอปนี้ใช้งานยุ่งยาก', 'ฉันรู้สึกมั่นใจเมื่อใช้แอปนี้', 'ฉันต้องเรียนรู้หลายอย่างก่อนจะใช้แอปนี้ได้',
]

export default function Survey() {
  const { kind = 'psqi', phase = 'post' } = useParams()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const [sus, setSus] = useState<(number | null)[]>(Array(10).fill(null))
  const back = <Link to="/me" className="text-2xl text-brand" aria-label="กลับ">‹</Link>

  async function submit(answers: Record<string, unknown>, score: number) {
    setBusy(true)
    try { await api.saveQuestionnaire({ kind: kind as 'psqi' | 'sus', phase: phase as 'pre' | 'post', answers, score }); alert('บันทึกแล้ว ขอบคุณครับ'); nav('/me') }
    catch (e) { alert('บันทึกไม่สำเร็จ: ' + (e as Error).message) } finally { setBusy(false) }
  }

  if (kind === 'psqi') return (
    <Page title={`แบบประเมินการนอน (${phase === 'pre' ? 'ก่อน' : 'หลัง'})`} back={back}>
      <div className="card"><PsqiForm busy={busy} onSubmit={(a, s) => submit({ ...a, components: s.components }, s.global)} /></div>
    </Page>
  )

  return (
    <Page title="ความพึงพอใจในการใช้งาน (SUS)" back={back}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (sus.some((v) => v == null)) { alert('กรุณาตอบให้ครบทุกข้อ'); return } submit({ items: sus }, susScore(sus as number[])) }}>
        {SUS.map((q, i) => (
          <div key={i} className="card"><p className="mb-2 text-sm font-semibold">{i + 1}. {q}</p>
            <Scale value={sus[i]} onChange={(v) => { const n = [...sus]; n[i] = v; setSus(n) }} labels={['ไม่เห็นด้วยอย่างยิ่ง', 'เห็นด้วยอย่างยิ่ง']} /></div>
        ))}
        <button className="btn-primary w-full" disabled={busy}>ส่งแบบประเมิน</button>
      </form>
    </Page>
  )
}
