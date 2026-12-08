import type { Slot } from '../lib/types'

/** Full-screen forest clearing background, top-down cartoon style (original art). */
export function Scene() {
  const trees: [number, number, number][] = [[20, 140, 34], [70, 110, 30], [130, 95, 26], [200, 88, 30], [265, 98, 28], [330, 115, 34], [375, 160, 30],
    [10, 260, 30], [380, 280, 32], [5, 400, 34], [385, 420, 30], [12, 560, 32], [382, 560, 34], [20, 700, 34], [372, 710, 32], [70, 790, 30], [150, 815, 28], [240, 815, 30], [320, 795, 32]]
  const rocks: [number, number][] = [[60, 210], [320, 220], [40, 480], [350, 500], [90, 740], [300, 745]]
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <radialGradient id="dirt" cx=".5" cy=".55" r=".6"><stop offset="0" stopColor="#F2C98A" /><stop offset=".7" stopColor="#E3AE68" /><stop offset="1" stopColor="#C98F4E" /></radialGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6FBF4A" /><stop offset="1" stopColor="#4E9E3A" /></linearGradient>
      </defs>
      <rect width="390" height="844" fill="url(#grass)" />
      <path d="M195 150 C320 150 372 260 368 440 C364 640 300 760 195 760 C90 760 24 640 22 440 C18 260 70 150 195 150Z" fill="#B98448" opacity=".5" />
      <path d="M195 165 C310 165 356 270 352 440 C348 630 290 745 195 745 C100 745 40 630 36 440 C32 270 80 165 195 165Z" fill="url(#dirt)" />
      <g fill="#D79A55" opacity=".55">{[[120, 300, 18], [270, 340, 14], [160, 520, 22], [250, 620, 16], [110, 650, 12], [290, 470, 10]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} />)}</g>
      <g fill="#FBE3B5" opacity=".7">{[[150, 260], [230, 300], [90, 420], [300, 400], [200, 560], [130, 600], [270, 690]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="2.5" />)}</g>
      <g fill="#5DAE3E">{[[60, 330], [330, 360], [70, 600], [325, 650], [180, 185]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l4 -12 l3 10 l4 -14 l3 14 l4 -10 l2 12z`} />)}</g>
      {rocks.map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y + 8} rx="16" ry="5" fill="#000" opacity=".12" /><path d={`M${x - 15} ${y + 6} Q${x - 14} ${y - 10} ${x} ${y - 12} Q${x + 15} ${y - 10} ${x + 15} ${y + 6}Z`} fill="#A3ABB5" /><path d={`M${x - 6} ${y - 8} Q${x} ${y - 11} ${x + 6} ${y - 7}`} stroke="#C8CED6" strokeWidth="3" fill="none" /></g>)}
      {trees.map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x + 4} cy={y + r * 0.8} rx={r * 0.9} ry={r * 0.3} fill="#000" opacity=".15" />
          <rect x={x - 4} y={y} width="8" height={r * 0.7} fill="#7A4A26" />
          <circle cx={x} cy={y - r * 0.2} r={r} fill="#2F7D32" />
          <circle cx={x - r * 0.35} cy={y - r * 0.45} r={r * 0.55} fill="#3E9E3A" />
          <circle cx={x + r * 0.3} cy={y - r * 0.5} r={r * 0.35} fill="#5DBE4F" />
        </g>
      ))}
      <g className="animate-[bob_3s_ease-in-out_infinite]">
        <path d="M60 420 q6 -14 0 -26" stroke="#FF8A3D" strokeWidth="3" fill="none" opacity=".0" />
      </g>
    </svg>
  )
}

/** Small original mascot that wanders the clearing. */
export function Mascot() {
  return (
    <svg viewBox="0 0 60 70" className="h-full w-full" aria-hidden>
      <ellipse cx="30" cy="66" rx="16" ry="4" fill="#000" opacity=".18" />
      <circle cx="30" cy="38" r="22" fill="#FFB07A" stroke="#D9824A" strokeWidth="2" />
      <path d="M12 30 Q30 4 48 30" fill="#145078" />
      <circle cx="22" cy="38" r="3" fill="#2B2B2B" /><circle cx="38" cy="38" r="3" fill="#2B2B2B" />
      <circle cx="17" cy="45" r="4" fill="#FF8A8A" opacity=".6" /><circle cx="43" cy="45" r="4" fill="#FF8A8A" opacity=".6" />
      <path d="M24 48 Q30 53 36 48" stroke="#2B2B2B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="21" y="58" width="6" height="8" rx="3" fill="#145078" /><rect x="33" y="58" width="6" height="8" rx="3" fill="#145078" />
    </svg>
  )
}

const Shadow = () => <ellipse cx="50" cy="92" rx="36" ry="7" fill="#000" opacity=".15" />
const Plot = ({ label }: { label: string }) => (
  <g>
    <ellipse cx="50" cy="82" rx="34" ry="12" fill="#B9884F" />
    <ellipse cx="50" cy="80" rx="30" ry="9" fill="#C99A5E" />
    <rect x="47" y="44" width="5" height="36" fill="#8A5A2B" />
    <rect x="30" y="40" width="40" height="18" rx="3" fill="#E8C48A" stroke="#8A5A2B" strokeWidth="2" />
    <text x="50" y="53" fontSize="10" textAnchor="middle" fill="#6B4320" fontWeight="700">{label}</text>
  </g>
)

function House({ level }: { level: number }) {
  if (level === 0) return <Plot label="สร้าง" />
  if (level === 1) return (<g><path d="M18 86 L50 38 L82 86Z" fill="#E9A23B" /><path d="M50 38 L50 86 L62 86Z" fill="#C97F22" /><path d="M42 86 L50 62 L58 86Z" fill="#5A3A1A" /></g>)
  if (level === 2) return (<g><rect x="24" y="56" width="52" height="32" fill="#B5793F" /><path d="M16 60 L50 30 L84 60Z" fill="#E6C76A" /><path d="M16 60 L50 30 L84 60" fill="none" stroke="#C9A445" strokeWidth="3" /><rect x="43" y="68" width="14" height="20" fill="#6B4320" /><rect x="29" y="64" width="10" height="9" fill="#BFE6FF" stroke="#6B4320" strokeWidth="1.5" /></g>)
  return (<g><rect x="20" y="50" width="60" height="38" fill="#F6EAD3" /><path d="M12 54 L50 22 L88 54Z" fill="#D9534F" /><rect x="66" y="26" width="8" height="16" fill="#8C3B38" /><rect x="43" y="64" width="14" height="24" rx="2" fill="#7A4A26" /><rect x="26" y="60" width="12" height="11" fill="#BFE6FF" stroke="#7A4A26" strokeWidth="2" /><rect x="62" y="60" width="12" height="11" fill="#BFE6FF" stroke="#7A4A26" strokeWidth="2" /><circle cx="24" cy="88" r="5" fill="#F28C8C" /><circle cx="78" cy="88" r="5" fill="#FFD166" /></g>)
}
function Garden({ level }: { level: number }) {
  if (level === 0) return <Plot label="สร้าง" />
  const rows = (<g><ellipse cx="50" cy="78" rx="36" ry="13" fill="#8B5E34" />{[68, 78, 88].map((y) => <path key={y} d={`M22 ${y - 2} Q50 ${y + 4} 78 ${y - 2}`} stroke="#6B4320" strokeWidth="3" fill="none" />)}</g>)
  const sprouts = [26, 40, 54, 68].map((x) => <g key={x}><path d={`M${x} 74 v-8`} stroke="#3E8E3A" strokeWidth="2" /><ellipse cx={x - 3} cy="66" rx="4" ry="2.5" fill="#6CC04A" /><ellipse cx={x + 3} cy="66" rx="4" ry="2.5" fill="#6CC04A" /></g>)
  if (level === 1) return <g>{rows}{sprouts}</g>
  const cabbage = [28, 44, 60, 74].map((x, i) => <circle key={x} cx={x} cy={72 + (i % 2) * 8} r="7" fill="#7BCB5C" stroke="#4E9A3A" strokeWidth="2" />)
  const fence = <g stroke="#B5793F" strokeWidth="3">{[12, 30, 70, 88].map((x) => <path key={x} d={`M${x} 90 v-18`} />)}<path d="M12 78 H30 M70 78 H88" /></g>
  if (level === 2) return <g>{rows}{cabbage}{fence}</g>
  return (<g>{rows}{cabbage}{fence}{[36, 64].map((x) => <g key={x}><path d={`M${x} 70 V34`} stroke="#3E8E3A" strokeWidth="3" /><circle cx={x} cy="30" r="9" fill="#FFC93C" /><circle cx={x} cy="30" r="4" fill="#8A5A2B" /></g>)}</g>)
}
function Court({ level }: { level: number }) {
  if (level === 0) return <Plot label="สร้าง" />
  const field = <g><rect x="12" y="58" width="76" height="32" rx="6" fill="#4FAE5A" /><rect x="16" y="62" width="68" height="24" rx="4" fill="none" stroke="#fff" strokeWidth="2" /><path d="M50 62 V86" stroke="#fff" strokeWidth="2" /><circle cx="50" cy="74" r="6" fill="none" stroke="#fff" strokeWidth="2" /></g>
  if (level === 1) return <g>{field}<circle cx="38" cy="76" r="5" fill="#fff" stroke="#333" strokeWidth="1" /></g>
  const hoop = <g><rect x="80" y="36" width="3" height="40" fill="#888" /><rect x="70" y="32" width="18" height="12" fill="#fff" stroke="#555" /><circle cx="76" cy="46" r="4" fill="none" stroke="#E07A5F" strokeWidth="2" /></g>
  if (level === 2) return <g>{field}{hoop}<circle cx="34" cy="74" r="5" fill="#E07A5F" /></g>
  return (<g><path d="M6 60 L18 40 H82 L94 60Z" fill="#4C7FA8" />{[46, 52].map((y) => <path key={y} d={`M14 ${y} H86`} stroke="#fff" strokeWidth="1.5" opacity=".6" />)}{field}{hoop}<path d="M20 40 V24" stroke="#555" strokeWidth="2" /><path d="M20 24 L32 28 L20 32Z" fill="#F2C14E" /></g>)
}
function Tree({ level }: { level: number }) {
  if (level === 0) return (<g><ellipse cx="50" cy="84" rx="18" ry="6" fill="#8A5A2B" /><rect x="38" y="66" width="24" height="18" rx="4" fill="#A8743F" /><ellipse cx="50" cy="66" rx="12" ry="4" fill="#D9B07A" /></g>)
  if (level === 1) return (<g><path d="M50 88 V60" stroke="#8A5A2B" strokeWidth="4" /><ellipse cx="42" cy="62" rx="9" ry="5" fill="#6CC04A" /><ellipse cx="58" cy="56" rx="9" ry="5" fill="#6CC04A" /></g>)
  if (level === 2) return (<g><rect x="45" y="56" width="10" height="34" fill="#8A5A2B" /><circle cx="50" cy="44" r="24" fill="#4FAE45" /><circle cx="36" cy="52" r="14" fill="#5DBE4F" /><circle cx="64" cy="50" r="14" fill="#5DBE4F" /></g>)
  return (<g><rect x="44" y="52" width="12" height="38" fill="#7A4A26" /><circle cx="50" cy="38" r="28" fill="#3E9E3A" /><circle cx="30" cy="48" r="16" fill="#4FAE45" /><circle cx="70" cy="46" r="16" fill="#4FAE45" />{[[40, 30], [60, 36], [48, 48], [30, 44], [70, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#E94F4F" />)}<rect x="62" y="80" width="26" height="4" fill="#B5793F" /><path d="M66 84 v6 M84 84 v6" stroke="#8A5A2B" strokeWidth="2" /></g>)
}
function Statue({ level }: { level: number }) {
  if (level === 0) return (<g><path d="M28 88 Q24 66 42 60 Q60 52 72 66 Q80 80 74 88Z" fill="#9AA3AE" /><path d="M42 60 Q50 66 56 58" stroke="#7E8792" strokeWidth="2" fill="none" /></g>)
  const base = <g><rect x="30" y="74" width="40" height="14" fill="#C9CED6" /><rect x="26" y="86" width="48" height="5" fill="#AEB5BF" /></g>
  if (level === 1) return <g>{base}<rect x="38" y="44" width="24" height="30" rx="3" fill="#9AA3AE" /></g>
  const runner = (fill: string) => <g fill={fill}><circle cx="50" cy="30" r="7" /><path d="M50 37 L46 56 L38 72 M46 56 L58 70 M48 42 L36 50 M48 42 L62 38" stroke={fill} strokeWidth="6" strokeLinecap="round" fill="none" /></g>
  if (level === 2) return <g>{base}{runner('#A9B1BB')}</g>
  return (<g><ellipse cx="50" cy="86" rx="40" ry="8" fill="#7EC8F2" stroke="#C9CED6" strokeWidth="4" />{base}{runner('#F2C14E')}<path d="M24 82 q-4 -10 2 -16 M76 82 q4 -10 -2 -16" stroke="#BFE6FF" strokeWidth="3" fill="none" /></g>)
}

export function BuildingArt({ slot, level, disabled }: { slot: Slot; level: number; disabled?: boolean }) {
  const Art = { house: House, garden: Garden, court: Court, tree: Tree, statue: Statue }[slot]
  return (
    <svg viewBox="0 0 100 100" className={`h-full w-full ${disabled ? 'grayscale' : ''}`} aria-hidden>
      <Shadow />
      <Art level={level} />
      {disabled && (<g><circle cx="78" cy="22" r="13" fill="#B4541A" /><text x="78" y="27" fontSize="14" textAnchor="middle">🔧</text>
        <g fill="#888" opacity=".6"><circle cx="40" cy="30" r="7" className="animate-ping" /><circle cx="52" cy="22" r="5" /></g></g>)}
    </svg>
  )
}

/** Map positions (% of screen) for the 5 plots. */
export const SPOTS: Record<Slot, { left: string; top: string; size: string }> = {
  house: { left: '66%', top: '33%', size: '36%' },
  garden: { left: '28%', top: '38%', size: '32%' },
  court: { left: '72%', top: '55%', size: '33%' },
  tree: { left: '27%', top: '57%', size: '30%' },
  statue: { left: '50%', top: '71%', size: '27%' },
}
