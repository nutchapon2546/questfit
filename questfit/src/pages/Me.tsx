import { Link } from 'react-router-dom'
import { api, DEMO } from '../lib/api'
import { STUDY } from '../lib/config'
import { thDate, weekIndex } from '../lib/dates'
import { useAsync } from '../lib/useAsync'
import { Page, Spinner } from '../components/ui'

export default function Me() {
  const { data, loading } = useAsync(async () => {
    const [user, profile, qs] = await Promise.all([api.getUser(), api.getProfile(), api.listQuestionnaires()])
    return { user, profile, qs }
  })
  if (loading || !data) return <Spinner />
  const { user, profile, qs } = data
  const idx = weekIndex(profile?.study_start ?? null)
  const has = (k: string, p: string) => qs.some((q) => q.kind === k && q.phase === p)
  const endPhase = idx >= STUDY.TOTAL_WEEKS

  return (
    <Page title="ข้อมูลของฉัน">
      <section className="card mb-3 space-y-1 text-sm">
        <p><b>{profile?.display_name}</b> · {user?.email}</p>
        <p>เริ่มโครงการ: {profile?.study_start ? thDate(profile.study_start) : '-'} · สัปดาห์ที่ {idx}/{STUDY.TOTAL_WEEKS}</p>
        <p>คะแนนสะสม: ⭐ {profile?.points ?? 0}</p>
        <p>ระดับเริ่มต้น: {profile?.baseline_met_min ?? '-'} MET-min/สัปดาห์</p>
      </section>
      <section className="card mb-3">
        <h2 className="h2 mb-2">แบบสอบถาม</h2>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center justify-between"><span>การนอน (PSQI) ก่อนเริ่ม</span><span>{has('psqi', 'pre') ? '✓ ทำแล้ว' : <Link className="text-brand underline" to="/survey/psqi/pre">ทำเลย</Link>}</span></li>
          <li className="flex items-center justify-between"><span>การนอน (PSQI) หลังจบ</span><span>{has('psqi', 'post') ? '✓ ทำแล้ว' : endPhase ? <Link className="text-brand underline" to="/survey/psqi/post">ทำเลย</Link> : <span className="text-muted">เปิดสัปดาห์ที่ {STUDY.TOTAL_WEEKS}</span>}</span></li>
          <li className="flex items-center justify-between"><span>ความพึงพอใจ (SUS)</span><span>{has('sus', 'post') ? '✓ ทำแล้ว' : endPhase ? <Link className="text-brand underline" to="/survey/sus/post">ทำเลย</Link> : <span className="text-muted">เปิดสัปดาห์ที่ {STUDY.TOTAL_WEEKS}</span>}</span></li>
        </ul>
      </section>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <Link to="/checkin" className="btn-ghost">🌙 เช็คอิน</Link>
        <Link to="/weight" className="btn-ghost">⚖️ น้ำหนัก</Link>
        <Link to="/progress" className="btn-ghost">📈 กราฟ</Link>
      </div>
      <button className="btn w-full border border-slate-200 bg-white text-warn" onClick={() => api.signOut()}>ออกจากระบบ</button>
      {DEMO && <button className="mt-3 w-full text-xs text-muted underline" onClick={() => { localStorage.removeItem('questfit-demo'); location.reload() }}>ล้างข้อมูลโหมดทดลอง</button>}
      <p className="mt-6 text-center text-xs text-muted">ติดตั้งเป็นแอป: iPhone กดปุ่มแชร์ › เพิ่มไปยังหน้าจอโฮม · Android กดเมนู ⋮ › ติดตั้งแอป</p>
    </Page>
  )
}
