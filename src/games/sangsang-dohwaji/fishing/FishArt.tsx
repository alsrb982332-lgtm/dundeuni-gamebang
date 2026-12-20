import { memo, type ReactNode } from 'react'
import { O } from '../WorldArt'
import { colorById, fishById, stickerText, type Sticker } from './logic'
import css from './fishing.module.css'

/* 장난감 물고기 그림 (앱개선 D) — 모두 오리지널 SVG, 상상도화지 그림체(굵은 남색 테두리·동글동글)
   - 가운데 (0,0), 오른쪽을 봄. 몸 옆에 동그란 스티커(숫자·모양·글자), 등에 작은 태엽, 입에 자석 고리
   - 입은 두 장(열림/닫힘)을 바꿔 끼움 → 부모 <g> 에 css.open 이 붙으면 열린 입 (뻐끔뻐끔, 다시 그리지 않음)
   - 찌르는 바늘·피·손질 장면 없음 */

/** 입 위치 (오른쪽을 볼 때, 크기 1 기준) — 입질 판정에 씀 */
export const MOUTH: Record<string, { x: number; y: number }> = {
  dongle: { x: 84, y: 8 }, puffer: { x: 66, y: 8 }, octopus: { x: 52, y: 6 }, crab: { x: 62, y: 4 }, starfish: { x: 58, y: 0 },
  jelly: { x: 50, y: 4 }, turtle: { x: 122, y: 6 }, squid: { x: 104, y: 4 }, shrimp: { x: 74, y: -14 }, seahorse: { x: 62, y: -52 },
  clownfish: { x: 82, y: 8 }, babywhale: { x: 118, y: 22 },
  /* 장난감: 입 대신 위쪽 고리 */
  robot: { x: 0, y: -104 }, teddy: { x: 0, y: -86 }, car: { x: 12, y: -64 }, ball: { x: 0, y: -66 }, duck: { x: 30, y: -76 }, rocket: { x: 0, y: -40 },
}
export const mouthOf = (sp: string) => MOUTH[sp] ?? MOUTH.dongle
/** 그림 크기 (반폭·반높이, 크기 1 기준) — 화면 안에 두기·탭 판정 */
export const HALF: Record<string, { w: number; h: number }> = {
  dongle: { w: 110, h: 60 }, puffer: { w: 80, h: 68 }, octopus: { w: 64, h: 80 }, crab: { w: 90, h: 56 }, starfish: { w: 70, h: 70 },
  jelly: { w: 60, h: 80 }, turtle: { w: 130, h: 70 }, squid: { w: 120, h: 50 }, shrimp: { w: 80, h: 50 }, seahorse: { w: 60, h: 90 },
  clownfish: { w: 108, h: 58 }, babywhale: { w: 140, h: 80 },
  robot: { w: 80, h: 100 }, teddy: { w: 70, h: 92 }, car: { w: 100, h: 64 }, ball: { w: 60, h: 66 }, duck: { w: 88, h: 76 }, rocket: { w: 100, h: 60 },
}
export const halfOf = (sp: string) => HALF[sp] ?? HALF.dongle

const S = { stroke: O, strokeWidth: 5, strokeLinejoin: 'round' as const }
const Eye = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => <g><ellipse cx={x} cy={y} rx={r} ry={r * 1.15} fill="#2A2740" /><circle cx={x - r * 0.3} cy={y - r * 0.38} r={r * 0.4} fill="#fff" /><circle cx={x + r * 0.36} cy={y + r * 0.36} r={r * 0.18} fill="#fff" /></g>
const Gloss = ({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity=".45" transform={`rotate(-18 ${x} ${y})`} />
const Key = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-3" y="-14" width="6" height="14" fill="#C9CEDA" stroke={O} strokeWidth="3" />
    <path d="M-16 -22 Q-16 -30 -6 -26 L0 -18 L6 -26 Q16 -30 16 -22 Q16 -12 0 -14 Q-16 -12 -16 -22Z" fill="#E3E7EF" stroke={O} strokeWidth="3" strokeLinejoin="round" />
  </g>
)
/** 입 (열림/닫힘) + 자석 고리 */
const Mouth = ({ sp }: { sp: string }) => {
  const m = mouthOf(sp)
  if (fishById(sp).toy) return (
    <g>
      <path d={`M${m.x} ${m.y + 8} V${m.y + 20}`} stroke={O} strokeWidth="5" />
      <circle cx={m.x} cy={m.y} r="9" fill="none" stroke="#8A93A6" strokeWidth="5" />
      <circle cx={m.x} cy={m.y} r="9" fill="none" stroke="#E3E7EF" strokeWidth="2" />
    </g>
  )
  return (
    <g>
      <ellipse className={css.mo} cx={m.x - 6} cy={m.y} rx="9" ry="10" fill="#7A2E3A" stroke={O} strokeWidth="3" />
      <path className={css.mc} d={`M${m.x - 14} ${m.y} Q${m.x - 6} ${m.y + 6} ${m.x + 1} ${m.y}`} fill="none" stroke={O} strokeWidth="4" strokeLinecap="round" />
      <circle cx={m.x + 6} cy={m.y} r="8" fill="none" stroke="#8A93A6" strokeWidth="5" />
      <circle cx={m.x + 6} cy={m.y} r="8" fill="none" stroke="#E3E7EF" strokeWidth="2" />
    </g>
  )
}
const Badge = ({ x, y, st }: { x: number; y: number; st?: Sticker }) => !st ? null : (
  <g transform={`translate(${x} ${y})`}>
    <circle r="22" fill="#fff" stroke={O} strokeWidth="3.5" />
    <text className={css.badgeTxt} y="10" textAnchor="middle" fontSize={st.kind === 'shape' ? 30 : 28} fontFamily="Jua, sans-serif" fill={O}>{stickerText(st)}</text>
  </g>
)

function body(sp: string, c: string, d: string): ReactNode {
  switch (sp) {
    case 'puffer': return (
      <g>
        <path d="M-60 0 L-86 -24 L-86 24Z" fill={d} {...S} />
        {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 58} ${Math.sin(a) * 58} L${Math.cos(a) * 72} ${Math.sin(a) * 72}`} stroke={O} strokeWidth="5" strokeLinecap="round" /> })}
        <circle r="62" fill={c} {...S} /><path d="M-30 30 Q0 54 40 34" fill="none" stroke="#fff" strokeWidth="6" opacity=".6" />
        <Gloss x={-14} y={-34} rx={18} ry={9} /><Eye x={34} y={-14} r={10} /><Key x={-8} y={-60} />
      </g>
    )
    case 'octopus': return (
      <g>
        {[-36, -12, 12, 36].map((x, i) => <path key={i} d={`M${x} 20 Q${x - 14} 54 ${x + 4} 70 Q${x + 16} 78 ${x + 12} 60`} fill="none" stroke={d} strokeWidth="16" strokeLinecap="round" />)}
        <path d="M-58 20 Q-62 -70 0 -72 Q62 -70 58 20 Q30 34 0 26 Q-30 34 -58 20Z" fill={c} {...S} />
        <Gloss x={-18} y={-46} rx={16} ry={9} /><Eye x={16} y={-14} r={9} /><Eye x={-16} y={-14} r={7} /><Key x={-30} y={-62} />
      </g>
    )
    case 'crab': return (
      <g>
        {[-46, -26, 26, 46].map((x, i) => <path key={i} d={`M${x} 20 L${x * 1.5} 48`} stroke={O} strokeWidth="7" strokeLinecap="round" />)}
        <path d="M-62 -10 L-80 -50" stroke={O} strokeWidth="7" strokeLinecap="round" /><path d="M62 -10 L80 -50" stroke={O} strokeWidth="7" strokeLinecap="round" />
        <path d="M-96 -54 Q-96 -80 -76 -76 L-80 -62 L-66 -66 Q-62 -46 -80 -42 Q-96 -40 -96 -54Z" fill={c} {...S} />
        <path d="M96 -54 Q96 -80 76 -76 L80 -62 L66 -66 Q62 -46 80 -42 Q96 -40 96 -54Z" fill={c} {...S} />
        <ellipse rx="72" ry="42" fill={c} {...S} /><Gloss x={-24} y={-20} rx={18} ry={8} />
        <path d="M-14 -40 V-58 M14 -40 V-58" stroke={O} strokeWidth="5" /><Eye x={-14} y={-60} r={8} /><Eye x={14} y={-60} r={8} /><Key x={-44} y={-34} />
      </g>
    )
    case 'starfish': return (
      <g>
        <path d={Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 30 : 70, a = (i / 10) * Math.PI * 2 - Math.PI / 2; return `${i ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}` }).join(' ') + 'Z'} fill={c} {...S} />
        {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return <circle key={i} cx={Math.cos(a) * 48} cy={Math.sin(a) * 48} r="4" fill="#fff" opacity=".7" /> })}
        <Gloss x={-10} y={-30} rx={10} ry={6} /><Eye x={14} y={-10} r={7} /><Key x={-22} y={-40} />
      </g>
    )
    case 'jelly': return (
      <g>
        {[-30, -10, 10, 30].map((x, i) => <path key={i} d={`M${x} 10 Q${x - 10} 40 ${x} 62 Q${x + 10} 80 ${x} 92`} fill="none" stroke={d} strokeWidth="7" strokeLinecap="round" opacity=".8" />)}
        <path d="M-58 12 Q-58 -64 0 -64 Q58 -64 58 12 Q44 20 30 12 Q16 22 0 12 Q-16 22 -30 12 Q-44 20 -58 12Z" fill={c} opacity=".85" {...S} />
        <Gloss x={-20} y={-38} rx={16} ry={8} /><Eye x={16} y={-14} r={8} /><Eye x={-14} y={-14} r={6} /><Key x={-28} y={-56} />
      </g>
    )
    case 'turtle': return (
      <g>
        <ellipse cx="-50" cy="36" rx="26" ry="12" fill="#9ED98F" {...S} transform="rotate(30 -50 36)" /><ellipse cx="48" cy="40" rx="26" ry="12" fill="#9ED98F" {...S} transform="rotate(-30 48 40)" />
        <path d="M-100 8 L-124 0 L-100 -6Z" fill="#9ED98F" {...S} />
        <ellipse cx="98" cy="0" rx="30" ry="24" fill="#9ED98F" {...S} />
        <path d="M-96 14 Q-96 -76 0 -76 Q96 -76 96 14 Z" fill={c} {...S} />
        <path d="M-40 -60 L-50 -10 L0 -30 L50 -10 L40 -60 M-50 -10 L-90 10 M50 -10 L90 10 M0 -30 V10" fill="none" stroke={d} strokeWidth="5" />
        <Gloss x={-30} y={-54} rx={20} ry={8} /><Eye x={108} y={-6} r={7} /><Key x={-20} y={-74} />
      </g>
    )
    case 'squid': return (
      <g>
        {[-14, -4, 6, 16].map((y, i) => <path key={i} d={`M60 ${y} Q90 ${y + (i - 1.5) * 8} 110 ${y + (i - 1.5) * 14}`} fill="none" stroke={d} strokeWidth="8" strokeLinecap="round" />)}
        <path d="M-110 0 L-80 -40 L-60 -10Z M-110 0 L-80 40 L-60 10Z" fill={d} {...S} />
        <path d="M-90 0 Q-60 -42 30 -36 Q76 -30 76 0 Q76 30 30 36 Q-60 42 -90 0Z" fill={c} {...S} />
        <Gloss x={-20} y={-22} rx={22} ry={7} /><Eye x={50} y={-10} r={9} /><Key x={-30} y={-38} />
      </g>
    )
    case 'shrimp': return (
      <g>
        <path d="M-70 30 L-92 44 L-84 20Z" fill={d} {...S} />
        <path d="M-70 26 Q-80 -30 -20 -44 Q40 -54 66 -20 Q70 -6 56 -4 Q30 -26 -10 -18 Q-46 -8 -44 26Z" fill={c} {...S} />
        {[-36, -12, 12, 36].map((x, i) => <path key={i} d={`M${x} ${-30 - i * 2} q-6 16 -2 28`} fill="none" stroke={d} strokeWidth="4" />)}
        <path d="M60 -26 Q90 -60 110 -50 M58 -22 Q96 -40 112 -26" fill="none" stroke={O} strokeWidth="3" strokeLinecap="round" />
        <Gloss x={0} y={-40} rx={16} ry={6} /><Eye x={50} y={-28} r={7} /><Key x={-30} y={-44} />
      </g>
    )
    case 'seahorse': return (
      <g>
        <path d="M-6 -86 Q36 -90 36 -60 L66 -60 Q70 -46 40 -40 Q30 -20 24 0 Q44 30 20 60 Q0 86 -24 70 Q-38 56 -20 50 Q-2 50 0 40 Q4 20 -14 0 Q-30 -30 -26 -60 Q-24 -82 -6 -86Z" fill={c} {...S} />
        <path d="M-26 -40 L-44 -50 L-36 -30 L-48 -24 L-30 -16" fill={d} {...S} strokeWidth={3} />
        <Gloss x={0} y={-70} rx={10} ry={5} /><Eye x={16} y={-66} r={7} /><Key x={-30} y={-74} />
      </g>
    )
    case 'babywhale': return (
      <g>
        <path d="M-120 10 L-150 -24 L-146 34Z" fill={c} {...S} />
        <path d="M-130 20 Q-128 -70 10 -76 Q126 -74 132 10 Q132 76 10 80 Q-90 80 -130 20Z" fill={c} {...S} />
        <path d="M-70 50 Q10 84 110 40 Q90 74 10 74 Q-50 74 -70 50Z" fill="#CFEBFF" />
        <path d="M-20 -76 Q-30 -100 -46 -106 M-20 -76 Q-18 -104 -20 -116 M-20 -76 Q-6 -100 10 -108" fill="none" stroke="#9ED1FF" strokeWidth="6" strokeLinecap="round" />
        <Gloss x={-40} y={-46} rx={30} ry={10} /><Eye x={86} y={-10} r={10} /><Key x={-70} y={-62} />
      </g>
    )
    /* ---------- 장난감 (로봇·곰 인형·자동차·공·고무 오리·로켓) ---------- */
    case 'robot': return (
      <g>
        <rect x="-36" y="40" width="22" height="34" rx="6" fill={d} {...S} /><rect x="14" y="40" width="22" height="34" rx="6" fill={d} {...S} />
        <rect x="-74" y="-8" width="24" height="42" rx="11" fill={d} {...S} /><rect x="50" y="-8" width="24" height="42" rx="11" fill={d} {...S} />
        <rect x="-50" y="-16" width="100" height="62" rx="14" fill={c} {...S} />
        <path d="M0 -76 V-96" stroke={O} strokeWidth="5" />
        <rect x="-42" y="-78" width="84" height="58" rx="16" fill={c} {...S} />
        <circle cx="-17" cy="-52" r="13" fill="#fff" stroke={O} strokeWidth="3.5" /><circle cx="17" cy="-52" r="13" fill="#fff" stroke={O} strokeWidth="3.5" />
        <Eye x={-14} y={-52} r={6} /><Eye x={20} y={-52} r={6} />
        <rect x="-16" y="-36" width="32" height="9" rx="4" fill="#fff" stroke={O} strokeWidth="3" />
        <path d="M-6 -36 V-27 M6 -36 V-27" stroke={O} strokeWidth="2.5" />
        <circle cx="-34" cy="-2" r="5" fill="#FFE27A" stroke={O} strokeWidth="2.5" /><circle cx="34" cy="-2" r="5" fill="#F47C7C" stroke={O} strokeWidth="2.5" />
        <Gloss x={-22} y={-68} rx={12} ry={5} />
      </g>
    )
    case 'teddy': return (
      <g>
        <circle cx="-38" cy="-62" r="18" fill={c} {...S} /><circle cx="38" cy="-62" r="18" fill={c} {...S} />
        <circle cx="-38" cy="-62" r="8" fill="#FFD9C2" /><circle cx="38" cy="-62" r="8" fill="#FFD9C2" />
        <ellipse cx="-28" cy="76" rx="20" ry="14" fill={c} {...S} /><ellipse cx="28" cy="76" rx="20" ry="14" fill={c} {...S} />
        <ellipse cx="-48" cy="30" rx="14" ry="24" fill={c} {...S} transform="rotate(20 -48 30)" /><ellipse cx="48" cy="30" rx="14" ry="24" fill={c} {...S} transform="rotate(-20 48 30)" />
        <ellipse cx="0" cy="38" rx="44" ry="40" fill={c} {...S} />
        <ellipse cx="0" cy="42" rx="27" ry="24" fill="#FFE9D6" />
        <circle cx="0" cy="-28" r="46" fill={c} {...S} />
        <ellipse cx="10" cy="-14" rx="21" ry="16" fill="#FFE9D6" stroke={O} strokeWidth="3" />
        <ellipse cx="14" cy="-20" rx="8" ry="6" fill={O} />
        <path d="M14 -14 V-6 M6 -4 Q14 0 22 -4" fill="none" stroke={O} strokeWidth="3" strokeLinecap="round" />
        <Eye x={-12} y={-38} r={6} /><Eye x={26} y={-38} r={6} />
        <ellipse cx="-24" cy="-18" rx="7" ry="4.5" fill="#FF8AB8" opacity=".55" />
        <Gloss x={-20} y={-56} rx={12} ry={6} />
      </g>
    )
    case 'car': return (
      <g>
        <path d="M-96 18 Q-96 -6 -70 -8 L-40 -10 L-22 -44 Q-16 -54 -2 -54 L40 -54 Q52 -54 58 -44 L74 -10 Q98 -8 98 16 V28 Q98 36 90 36 H-88 Q-96 36 -96 28Z" fill={c} {...S} />
        <path d="M-28 -12 L-14 -42 H8 V-12Z" fill="#CFEBFF" stroke={O} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M20 -12 V-42 H38 Q46 -42 50 -34 L60 -12Z" fill="#CFEBFF" stroke={O} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="90" cy="8" r="7" fill="#FFE27A" stroke={O} strokeWidth="3" />
        <path d="M-96 12 H-84" stroke={d} strokeWidth="6" strokeLinecap="round" />
        {[-56, 58].map((x) => <g key={x}><circle cx={x} cy="38" r="21" fill="#5A5670" {...S} /><circle cx={x} cy="38" r="8" fill="#E3E7EF" /></g>)}
        <Gloss x={-56} y={-2} rx={14} ry={5} />
      </g>
    )
    case 'ball': return (
      <g>
        <circle r="56" fill={c} {...S} />
        <path d="M-50 -24 Q0 4 50 -24" fill="none" stroke="#fff" strokeWidth="10" opacity=".9" />
        <path d="M-50 30 Q0 2 50 30" fill="none" stroke="#fff" strokeWidth="10" opacity=".9" />
        <circle r="56" fill="none" {...S} />
        <Gloss x={-22} y={-32} rx={14} ry={7} />
      </g>
    )
    case 'duck': return (
      <g>
        <path d="M-62 -2 L-88 -24 L-74 12Z" fill={c} {...S} />
        <ellipse cx="-6" cy="16" rx="68" ry="38" fill={c} {...S} />
        <path d="M-34 8 Q-8 -12 18 8 Q-6 30 -34 8Z" fill={d} stroke={O} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="32" cy="-36" r="34" fill={c} {...S} />
        <path d="M60 -42 Q88 -42 86 -30 Q76 -20 60 -26Z" fill="#FF8F5A" {...S} />
        <Eye x={42} y={-46} r={6} />
        <ellipse cx="30" cy="-26" rx="7" ry="4.5" fill="#FF8AB8" opacity=".5" />
        <Gloss x={-24} y={-4} rx={18} ry={7} />
      </g>
    )
    case 'rocket': return (
      <g>
        <path d="M-70 -14 L-100 0 L-70 14Z" fill="#FFD54F" stroke={O} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-50 -26 L-82 -58 L-64 -26Z M-50 26 L-82 58 L-64 26Z" fill={c} {...S} />
        <path d="M-72 -28 H30 Q76 -28 98 0 Q76 28 30 28 H-72Z" fill="#F4F6FA" {...S} />
        <path d="M30 -28 Q76 -28 98 0 Q76 28 30 28Z" fill={c} {...S} />
        <circle cx="10" cy="0" r="13" fill="#CFEBFF" stroke={O} strokeWidth="4" />
        <path d="M-72 -28 V28" stroke={d} strokeWidth="6" />
        <Gloss x={-8} y={-16} rx={18} ry={5} />
      </g>
    )
    case 'clownfish': return (
      <g>
        <path d="M-74 0 L-110 -32 L-104 0 L-110 32Z" fill="#F9A45C" {...S} />
        <path d="M-10 -52 Q10 -76 36 -50" fill="#F9A45C" {...S} />
        <ellipse rx="84" ry="54" fill="#F9A45C" {...S} />
        <path d="M-40 -48 Q-26 0 -40 48 L-56 40 Q-46 0 -56 -40Z M30 -50 Q44 0 30 50 L14 52 Q28 0 14 -52Z" fill="#fff" stroke={O} strokeWidth="3" />
        <Gloss x={-6} y={-30} rx={20} ry={8} /><Eye x={56} y={-10} r={9} /><Key x={-20} y={-54} />
      </g>
    )
    default: return (
      <g>
        <path d="M-72 0 L-112 -34 L-104 0 L-112 34Z" fill={d} {...S} />
        <path d="M-20 -50 Q0 -78 30 -52" fill={d} {...S} />
        <ellipse rx="86" ry="56" fill={c} {...S} />
        <path d="M-30 -40 Q-18 0 -30 40 M-6 -48 Q6 0 -6 48" stroke={d} strokeWidth="5" fill="none" opacity=".7" />
        <Gloss x={-6} y={-30} rx={22} ry={9} /><Eye x={54} y={-12} r={9} /><Key x={-20} y={-56} />
      </g>
    )
  }
}
/** 스티커 자리 (몸 옆) */
const BADGE: Record<string, { x: number; y: number }> = {
  dongle: { x: -4, y: 12 }, puffer: { x: -8, y: 16 }, octopus: { x: 0, y: -40 }, crab: { x: 0, y: 4 }, starfish: { x: 0, y: 8 },
  jelly: { x: 0, y: -30 }, turtle: { x: -4, y: -32 }, squid: { x: -10, y: 4 }, shrimp: { x: -6, y: -26 }, seahorse: { x: 6, y: 6 },
  clownfish: { x: -8, y: 12 }, babywhale: { x: -20, y: 10 },
  robot: { x: 0, y: 18 }, teddy: { x: 0, y: 42 }, car: { x: -60, y: 4 }, ball: { x: 0, y: 2 }, duck: { x: -40, y: 22 }, rocket: { x: -34, y: 0 },
}

export const ToyFish = memo(function ToyFish({ sp, color, st, open = false }: { sp: string; color: string; st?: Sticker; open?: boolean }) {
  const c = colorById(color)
  const id = fishById(sp).id === sp ? sp : 'dongle'
  const b = BADGE[id] ?? BADGE.dongle
  return (
    <g className={open ? css.open : undefined}>
      {body(id, c.hex, c.dark)}
      <Badge x={b.x} y={b.y} st={st} />
      <Mouth sp={id} />
    </g>
  )
})

/** 바다 쓰레기 (장난감 느낌, 더럽지 않게) */
export function TrashArt({ id }: { id: string }) {
  if (id === 'can') return (
    <g><rect x="-30" y="-44" width="60" height="88" rx="10" fill="#E3E7EF" {...S} /><rect x="-30" y="-18" width="60" height="36" fill="#F47C7C" stroke={O} strokeWidth="3" /><ellipse cx="0" cy="-44" rx="30" ry="8" fill="#C9CEDA" {...S} strokeWidth={3} /></g>
  )
  if (id === 'bottle') return (
    <g transform="rotate(-20)"><path d="M-14 -70 H14 V-54 Q30 -44 30 -24 V54 Q30 64 20 64 H-20 Q-30 64 -30 54 V-24 Q-30 -44 -14 -54Z" fill="#CFEBFF" opacity=".9" {...S} /><rect x="-16" y="-84" width="32" height="16" rx="4" fill="#6BB3F0" {...S} strokeWidth={3} /><rect x="-30" y="-6" width="60" height="26" fill="#7CCB8A" stroke={O} strokeWidth="3" /></g>
  )
  return (
    <g><path d="M-46 -30 Q-40 50 0 54 Q40 50 46 -30 Q20 -22 0 -30 Q-20 -22 -46 -30Z" fill="#F4F6FA" opacity=".95" {...S} /><path d="M-30 -30 Q-30 -60 -12 -56 Q-4 -40 -10 -28 M30 -30 Q30 -60 12 -56 Q4 -40 10 -28" fill="none" stroke={O} strokeWidth="4" /></g>
  )
}
