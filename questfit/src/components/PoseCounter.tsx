import { useEffect, useRef, useState } from 'react'

type Kind = 'squat' | 'jumping_jack'
interface LM { x: number; y: number; visibility?: number }

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

function angle(a: LM, b: LM, c: LM) {
  const ab = Math.atan2(a.y - b.y, a.x - b.x)
  const cb = Math.atan2(c.y - b.y, c.x - b.x)
  let deg = Math.abs(((ab - cb) * 180) / Math.PI)
  if (deg > 180) deg = 360 - deg
  return deg
}

/** Counts reps from the front camera using MediaPipe Pose. Calls onRep for each completed rep. */
export default function PoseCounter({ kind, active, onRep }: { kind: Kind; active: boolean; onRep: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [hint, setHint] = useState('กำลังเปิดกล้อง…')
  const activeRef = useRef(active)
  const onRepRef = useRef(onRep)
  activeRef.current = active
  onRepRef.current = onRep

  useEffect(() => {
    let stop = false
    let stream: MediaStream | null = null
    let raf = 0
    let phase: 'up' | 'down' = 'up'
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })
        if (stop || !video.current) return
        video.current.srcObject = stream
        await video.current.play()
        setHint('กำลังโหลดตัวตรวจจับท่าทาง…')
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
        const fileset = await FilesetResolver.forVisionTasks(WASM)
        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numPoses: 1,
        })
        if (stop) return
        setStatus('ready')
        setHint(kind === 'squat' ? 'ยืนให้เห็นทั้งตัว หันข้างเล็กน้อย' : 'ยืนให้เห็นทั้งตัว ยกแขนเหนือศีรษะ')
        const loop = () => {
          if (stop || !video.current) return
          const v = video.current
          if (v.readyState >= 2) {
            const res = landmarker.detectForVideo(v, performance.now())
            const lm = res.landmarks?.[0] as LM[] | undefined
            const ctx = canvas.current?.getContext('2d')
            if (ctx && canvas.current) {
              canvas.current.width = v.videoWidth; canvas.current.height = v.videoHeight
              ctx.clearRect(0, 0, v.videoWidth, v.videoHeight)
              if (lm) { ctx.fillStyle = '#F2C14E'; lm.forEach((p) => { ctx.beginPath(); ctx.arc(p.x * v.videoWidth, p.y * v.videoHeight, 5, 0, 7); ctx.fill() }) }
            }
            if (lm && activeRef.current) {
              if (kind === 'squat') {
                const L = angle(lm[23], lm[25], lm[27]); const R = angle(lm[24], lm[26], lm[28])
                const visL = (lm[25].visibility ?? 1) + (lm[27].visibility ?? 1)
                const visR = (lm[26].visibility ?? 1) + (lm[28].visibility ?? 1)
                const knee = visL >= visR ? L : R
                if (phase === 'up' && knee < 100) { phase = 'down'; setHint('ดีมาก! ลุกขึ้น') }
                else if (phase === 'down' && knee > 160) { phase = 'up'; onRepRef.current(); setHint('ย่อลงอีกครั้ง') }
              } else {
                const handsUp = lm[15].y < lm[0].y && lm[16].y < lm[0].y
                const handsDown = lm[15].y > lm[11].y && lm[16].y > lm[12].y
                if (phase === 'up' && handsUp) { phase = 'down'; setHint('ลดแขนลง') }
                else if (phase === 'down' && handsDown) { phase = 'up'; onRepRef.current(); setHint('ยกแขนขึ้นอีกครั้ง') }
              }
            }
          }
          raf = requestAnimationFrame(loop)
        }
        loop()
      } catch (e) {
        console.warn('pose error', e)
        setStatus('error')
        setHint('เปิดกล้องหรือโหลดตัวตรวจจับไม่ได้ ใช้ปุ่ม +1 นับเองแทนได้')
      }
    })()
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()) }
  }, [kind])

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-ink" style={{ aspectRatio: '4 / 3' }}>
        <video ref={video} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
        {status !== 'ready' && <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-white">{hint}</div>}
      </div>
      {status === 'ready' && <p className="mt-2 text-center text-sm text-muted">{hint}</p>}
    </div>
  )
}
