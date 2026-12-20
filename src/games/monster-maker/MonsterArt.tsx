import { useId, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { PARTS, partOf, SLOTS, type Part, type Parts, type Pick, type Slot } from './logic'
import css from './monster.module.css'
import { artStyle } from '../../shared/art/svg'

/* 괴물 그림 (오리지널 SVG) — 연결점(소켓) 방식으로 한 마리처럼 합치기
   좌표: 괴물 한 마리 = 가로 300 기준. 몸통 data 의 sockets(neck·hip·back)에 머리·다리·날개의 기준점(anchor)을 맞춤
   - 머리: 기준점 = 아래 가운데(0,0), 위로 그려짐. 크기는 목 폭(neck.w/100)에 맞춰 0.85~1.15배
   - 다리: 기준점 = 위 가운데, 엉덩이 폭(hip.w/120)에 맞춰 0.85~1.15배, 두 다리 (왼쪽은 좌우 뒤집음)
   - 팔: 기준점 = 어깨(몸통 옆, SHOULDER), 왼팔을 그리고 오른팔은 뒤집음
   - 날개: 등(back)에 왼쪽 날개를 그리고 오른쪽은 뒤집음, 뿔: 머리 위(top)
   - 그리는 순서: 날개 → 팔 → 다리 → 몸통 → 이음새 띠 → 머리 → 뿔
   7차(2026-12-02): 머리 도깨비·외눈박이·공룡·사자 / 몸통 +비늘 / 다리 5 / 팔 4 / 날개 4 / 뿔 4 */

export const OUT = '#3B3651'
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const SHOULDER = { dx: 74, y: 208 }

/* 색 섞기 (#rrggbb) */
function hex(c: string) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
export function mix(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const lighten = (c: string, t = 0.45) => mix(c, '#ffffff', t)
const darken = (c: string, t = 0.25) => mix(c, '#3b3651', t)
/* 19차 B: 테두리는 몸 색의 진한 톤 (stroke=currentColor 에 svg 의 color 로 넣음) */
export const lineOf = (c: string) => (artStyle() === 'old' ? OUT : mix(c, '#2A2740', 0.55))

const DEFAULT_BODY = PARTS.body[0]

/* ---------------- 머리 4종 ---------------- */
function Head({ id, fill, uid }: { id: string; fill: string; uid: string }) {
  const f = `url(#${uid}-hg)`
  const eye = (x: number, y: number, r = 7) => (
    <g className={css.eyes}><ellipse cx={x} cy={y} rx={r} ry={r * 1.18} fill="#2A2740" /><circle cx={x - r * 0.32} cy={y - r * 0.4} r={r * 0.4} fill="#fff" /><circle cx={x + r * 0.36} cy={y + r * 0.38} r={r * 0.18} fill="#fff" /></g>
  )
  const cheeks = (y: number, dx: number) => (
    <><ellipse cx={-dx} cy={y} rx="9" ry="6" fill="#FF8AB8" opacity=".5" /><ellipse cx={dx} cy={y} rx="9" ry="6" fill="#FF8AB8" opacity=".5" /></>
  )
  switch (id) {
    case 'dk': return ( /* 도깨비: 삐죽 머리카락 · 굵은 눈썹 · 웃는 입에 작은 송곳니 */
      <g>
        <g className={css.curlHair}>
          <path d="M-46 -78 L-50 -118 L-30 -104 L-18 -140 L-2 -110 L12 -142 L22 -108 L40 -126 L46 -80 Z" fill="#8C7CC8" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        </g>
        <circle cx="0" cy="-56" r="56" fill={f} stroke="currentColor" strokeWidth="4" />
        <path d="M-34 -78 L-12 -84 M34 -78 L12 -84" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
        {eye(-21, -64, 8)}{eye(21, -64, 8)}
        <ellipse cx="0" cy="-48" rx="7" ry="5" fill={darken(fill, 0.2)} />
        {cheeks(-38, 38)}
        <path d="M-28 -34 Q0 -6 28 -34 Q0 -24 -28 -34Z" fill="#E9849B" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-19 -24 L-14 -34 L-9 -23 Z M9 -23 L14 -34 L19 -24 Z" fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
    )
    case 'cy': return ( /* 외눈박이 */
      <g>
        <circle cx="0" cy="-58" r="58" fill={f} stroke="currentColor" strokeWidth="4" />
        <g className={css.blinkEye}>
          <path d="M-15 -90 l-7 -11 M0 -94 v-12 M15 -90 l7 -11" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="-66" r="27" fill="#fff" stroke="currentColor" strokeWidth="3.5" />
          <circle cx="3" cy="-62" r="13" fill="#2A2740" /><circle cx="-2" cy="-67" r="5.2" fill="#fff" /><circle cx="8" cy="-57" r="2.4" fill="#fff" />
        </g>
        {cheeks(-34, 36)}
        <path d="M-14 -24 Q0 -12 14 -24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    )
    case 'dn': return ( /* 공룡: 등 가시 · 큰 주둥이 · 콧구멍 · 작은 이빨 */
      <g>
        {[[-26, -92, -118], [0, -100, -130], [26, -92, -118]].map(([x, b, t], i) => (
          <path key={i} d={`M${x - 14} ${b} L${x} ${t} L${x + 14} ${b} Z`} fill="#FFB27A" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        ))}
        <path d="M-54 -14 Q-64 -70 -40 -98 Q0 -122 40 -98 Q64 -70 54 -14 Q0 6 -54 -14Z" fill={f} stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="0" cy="-32" rx="40" ry="20" fill={lighten(fill, 0.35)} />
        {eye(-24, -74, 8)}{eye(24, -74, 8)}
        <ellipse cx="-10" cy="-46" rx="4" ry="3" fill={OUT} opacity=".6" /><ellipse cx="10" cy="-46" rx="4" ry="3" fill={OUT} opacity=".6" />
        {cheeks(-50, 42)}
        <g className={css.yawnMouth}>
          <path d="M-30 -30 Q0 -12 30 -30" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M-22 -25 L-18 -17 L-14 -23 Z M14 -23 L18 -17 L22 -25 Z" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>
    )
    default: return ( /* li 사자: 갈기 · 귀 · 주둥이 */
      <g>
        <g className={css.curlHair}><path d={scallop(0, -58, 60, 60, 14, 14)} fill="#F2B261" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /></g>
        {[-1, 1].map((s) => <g key={s}><circle cx={s * 32} cy="-92" r="12" fill={f} stroke="currentColor" strokeWidth="3.5" /><circle cx={s * 32} cy="-92" r="5.5" fill="#F4A7C0" /></g>)}
        <circle cx="0" cy="-56" r="44" fill={f} stroke="currentColor" strokeWidth="4" />
        {eye(-16, -66, 7)}{eye(16, -66, 7)}
        <ellipse cx="-10" cy="-38" rx="13" ry="10" fill={lighten(fill, 0.5)} /><ellipse cx="10" cy="-38" rx="13" ry="10" fill={lighten(fill, 0.5)} />
        {[[-14, -40], [-8, -34], [8, -34], [14, -40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill={OUT} opacity=".6" />)}
        <path d="M-9 -52 L9 -52 L0 -43 Z" fill="#E9849B" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M0 -43 v5 M-9 -32 Q-4 -28 0 -38 Q4 -28 9 -32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    )
  }
}

/* ---------------- 몸통 4종 ---------------- */
function scallop(cx: number, cy: number, rx: number, ry: number, n: number, bump: number) {
  const P = (k: number, out = 0) => {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(a) * (rx + out), cy + Math.sin(a) * (ry + out)]
  }
  let d = ''
  for (let k = 0; k < n; k++) {
    const [x0, y0] = P(k), [xm, ym] = P(k + 0.5, bump), [x1, y1] = P(k + 1)
    d += (k ? '' : `M${x0.toFixed(1)} ${y0.toFixed(1)}`) + ` Q${xm.toFixed(1)} ${ym.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d + 'Z'
}

function Body({ part, fill }: { part: Part; fill: string }) {
  switch (part.id) {
    case '1': return (
      <g>
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={fill} fillOpacity=".92" stroke="currentColor" strokeWidth="4" />
        <ellipse cx="118" cy="196" rx="22" ry="34" fill="#fff" opacity=".45" transform="rotate(20 118 196)" />
        {[[176, 214, 9], [190, 252, 6], [140, 270, 7], [164, 286, 5], [116, 244, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="2" />)}
      </g>
    )
    case '2': return (
      <g>
        <path d={scallop(150, 234, 82, 84, 16, 13)} fill={fill} stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <path d={scallop(150, 246, 46, 46, 10, 7)} fill={lighten(fill, 0.4)} />
        {[[120, 200], [180, 206], [150, 190]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q6 -8 12 0`} fill="none" stroke={darken(fill, 0.25)} strokeWidth="3" strokeLinecap="round" />)}
      </g>
    )
    case '3': return (
      <g>
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={fill} stroke="currentColor" strokeWidth="4" />
        {[-52, -18, 18, 52].map((dx, i) => <path key={i} d={`M${150 + dx * 0.55} 148 Q${150 + dx * 1.25} 234 ${150 + dx * 0.55} 320`} fill="none" stroke={darken(fill, 0.22)} strokeWidth="7" strokeLinecap="round" opacity=".7" />)}
        <ellipse cx="150" cy="250" rx="60" ry="60" fill="#FF9EA8" stroke="#F3F8E3" strokeWidth="8" />
        <ellipse cx="150" cy="250" rx="64" ry="64" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".5" />
        {[[130, 230], [160, 222], [176, 248], [122, 258], [150, 272], [168, 280], [140, 248]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.4" ry="5.5" fill={OUT} transform={`rotate(${i * 25 - 60} ${x} ${y})`} />)}
      </g>
    )
    default: { /* 4 비늘: 옆구리 비늘 + 줄무늬 배 */
      const belly = [214, 238, 262, 286].map((y) => { const w = 48 * Math.sqrt(Math.max(0, 1 - ((y - 254) / 62) ** 2)); return { y, w } })
      return (
        <g>
          <ellipse cx="150" cy="234" rx="86" ry="90" fill={fill} stroke="currentColor" strokeWidth="4" />
          <ellipse cx="150" cy="254" rx="50" ry="64" fill={lighten(fill, 0.5)} />
          {belly.map(({ y, w }, i) => <path key={i} d={`M${150 - w} ${y} Q150 ${y + 7} ${150 + w} ${y}`} fill="none" stroke={darken(fill, 0.18)} strokeWidth="3" strokeLinecap="round" />)}
          {[[96, 196], [118, 176], [182, 176], [204, 196], [86, 226], [214, 226], [90, 258], [210, 258], [102, 288], [198, 288], [150, 166]].map(([x, y], i) => (
            <path key={i} d={`M${x - 11} ${y} Q${x} ${y + 13} ${x + 11} ${y}`} fill="none" stroke={darken(fill, 0.28)} strokeWidth="3.5" strokeLinecap="round" />
          ))}
        </g>
      )
    }
  }
}

/* 이음새 띠: 몸통 종류를 따라감 (털 목도리 / 말랑 테두리 / 초록 껍질 띠) */
function Seam({ kind, x, y, w, fill }: { kind?: string; x: number; y: number; w: number; fill: string }) {
  if (kind === 'fur') {
    const n = Math.max(5, Math.round(w / 20))
    return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={x - w / 2 + (i + 0.5) * (w / n)} cy={y + (i % 2 ? 2 : -2)} r={w / n / 1.55} fill={lighten(fill, 0.2)} stroke="currentColor" strokeWidth="3" />)}</g>
  }
  if (kind === 'melon') return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height="18" rx="9" fill="#5FB65E" stroke="currentColor" strokeWidth="3" />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x - w / 2 + 10 + i * ((w - 20) / 4)} ${y - 6} v12`} stroke="#B9E6A8" strokeWidth="4" strokeLinecap="round" />)}
    </g>
  )
  return <rect x={x - w / 2} y={y - 10} width={w} height="20" rx="10" fill={lighten(fill, 0.35)} fillOpacity=".95" stroke="currentColor" strokeWidth="3" />
}

/* ---------------- 다리 5종 (기준점 = 위 가운데, 발끝은 +x 쪽) ---------------- */
function Leg({ id, color }: { id: string; color: string }) {
  switch (id) {
    case 'sp': {
      const coil = 'M0 -4 C16 2 16 12 0 15 C-16 18 -16 28 0 31 C16 34 16 44 0 47 C-16 50 -16 58 0 60'
      return (
        <g>
          <path d={coil} fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          <path d={coil} fill="none" stroke="#C3CCEB" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="0" cy="68" rx="23" ry="11" fill={color} stroke="currentColor" strokeWidth="3.5" />
        </g>
      )
    }
    case 'bd': { /* 참새: 가는 다리 + 발가락 셋 */
      const toes = 'M0 52 L-15 66 M0 52 L2 70 M0 52 L18 64 M0 52 L-6 44'
      return (
        <g>
          <path d="M0 0 L0 52" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          <path d="M0 0 L0 52" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
          <path d={toes} stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d={toes} stroke={color} strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="0" cy="4" rx="17" ry="13" fill="#E3C59E" stroke="currentColor" strokeWidth="3.5" />
        </g>
      )
    }
    case 'el': return ( /* 코끼리: 굵은 기둥 + 하얀 발톱 */
      <g>
        <path d="M-20 -4 L-22 56 Q-22 66 -12 66 L12 66 Q22 66 22 56 L20 -4Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-12 18 q12 5 24 0 M-12 30 q12 5 24 0" fill="none" stroke={darken(color, 0.2)} strokeWidth="2.5" strokeLinecap="round" />
        {[-12, 0, 12].map((x) => <path key={x} d={`M${x - 6} 66 Q${x - 6} 56 ${x} 56 Q${x + 6} 56 ${x + 6} 66Z`} fill="#FFF8EE" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />)}
      </g>
    )
    case 'dn': return ( /* 공룡: 굵은 허벅지 + 발톱 셋 + 점무늬 */
      <g>
        <path d="M-18 -4 Q-32 24 -12 42 L-12 54 L18 54 L14 42 Q32 22 18 -4Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-22 66 Q-24 50 -8 50 L18 50 Q32 52 30 66Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        {[-14, 4, 22].map((x) => <path key={x} d={`M${x - 5} 65 L${x} 75 L${x + 5} 65Z`} fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />)}
        <circle cx="-4" cy="14" r="4.5" fill={darken(color, 0.2)} /><circle cx="8" cy="28" r="3.5" fill={darken(color, 0.2)} />
      </g>
    )
    default: return ( /* hu 사람: 다리 + 양말 + 운동화 */
      <g>
        <rect x="-9" y="-4" width="18" height="48" rx="8" fill="#FFD9B8" stroke="currentColor" strokeWidth="3.5" />
        <rect x="-11" y="32" width="22" height="12" rx="5" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
        <path d="M-14 46 Q-16 62 -6 63 L26 63 Q35 63 33 54 Q30 46 14 46 Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-10 63 L30 63" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="12" cy="52" r="2.5" fill="#fff" />
      </g>
    )
  }
}

/* ---------------- 팔 4종 (기준점 = 어깨, 왼팔: -x 쪽으로 뻗음) ---------------- */
function Arm({ id, color }: { id: string; color: string }) {
  switch (id) {
    case 'bug': return ( /* 곤충: 마디 팔 + 갈고리 */
      <g>
        <path d="M14 0 L-34 -28 L-60 6" fill="none" stroke="currentColor" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M14 0 L-34 -28 L-60 6" fill="none" stroke={color} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="-34" cy="-28" r="7" fill={color} stroke="currentColor" strokeWidth="3" />
        <path d="M-60 6 q-14 0 -16 12 M-60 6 q2 12 -4 18" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </g>
    )
    case 'mk': return ( /* 원숭이: 길고 털 난 팔 + 손 */
      <g>
        <path d="M14 0 Q-48 -16 -60 44" fill="none" stroke="currentColor" strokeWidth="24" strokeLinecap="round" />
        <path d="M14 0 Q-48 -16 -60 44" fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" />
        <path d="M-30 -8 l-4 -6 M-46 0 l-6 -4" stroke={darken(color, 0.2)} strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="-60" cy="54" rx="14" ry="12" fill="#F3D3B0" stroke="currentColor" strokeWidth="3.5" />
        <path d="M-68 62 v5 M-60 64 v6 M-52 62 v5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
    case 'hu': return ( /* 사람: 반팔 소매 + 손 흔드는 팔 */
      <g>
        <path d="M14 0 Q-30 4 -46 -34" fill="none" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
        <path d="M14 0 Q-30 4 -46 -34" fill="none" stroke="#FFD9B8" strokeWidth="13" strokeLinecap="round" />
        <path d="M14 0 L-16 -1" stroke="currentColor" strokeWidth="28" strokeLinecap="round" />
        <path d="M14 0 L-16 -1" stroke={color} strokeWidth="21" strokeLinecap="round" />
        <ellipse cx="-38" cy="-46" rx="5" ry="8" transform="rotate(30 -38 -46)" fill="#FFD9B8" stroke="currentColor" strokeWidth="3" />
        <circle cx="-50" cy="-44" r="13" fill="#FFD9B8" stroke="currentColor" strokeWidth="3.5" />
      </g>
    )
    default: return ( /* cr 집게 */
      <g>
        <path d="M14 0 L-36 -6" stroke="currentColor" strokeWidth="16" strokeLinecap="round" />
        <path d="M14 0 L-36 -6" stroke={color} strokeWidth="10" strokeLinecap="round" />
        <path d="M-40 -2 Q-62 20 -84 8 Q-68 4 -56 -6Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <g className={css.pincer}><path d="M-40 -10 Q-60 -46 -86 -32 Q-70 -26 -56 -14Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" /></g>
        <circle cx="-38" cy="-6" r="9" fill={color} stroke="currentColor" strokeWidth="3" />
      </g>
    )
  }
}

/* ---------------- 날개 4종 (기준점 = 등, 왼쪽 날개: -x 쪽) ---------------- */
function Wing({ id, color }: { id: string; color: string }) {
  switch (id) {
    case 'bd': return ( /* 새: 깃털 4장 + 윗깃 */
      <g>
        {[3, 2, 1, 0].map((i) => {
          const cx = -104 + i * 8, cy = -56 + i * 24
          return <ellipse key={i} cx={cx} cy={cy} rx={54 - i * 7} ry="15" transform={`rotate(${-26 + i * 16} ${cx} ${cy})`} fill={i % 2 ? color : lighten(color, 0.4)} stroke="currentColor" strokeWidth="3.5" />
        })}
        <path d="M-36 -34 Q-80 -92 -128 -78 Q-104 -40 -46 6Z" fill={lighten(color, 0.55)} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
      </g>
    )
    case 'bug': return ( /* 곤충(잠자리): 투명한 날개 두 장 + 날개맥 */
      <g>
        <ellipse cx="-96" cy="-48" rx="70" ry="22" transform="rotate(22 -96 -48)" fill={color} fillOpacity=".8" stroke="currentColor" strokeWidth="3.5" />
        <ellipse cx="-86" cy="4" rx="56" ry="18" transform="rotate(-14 -86 4)" fill={color} fillOpacity=".8" stroke="currentColor" strokeWidth="3.5" />
        <path d="M-38 -26 L-150 -70 M-70 -38 l-10 14 M-100 -50 l-8 14 M-128 -61 l-6 12 M-38 -8 L-132 16 M-70 -4 l-6 12 M-100 4 l-4 11" fill="none" stroke="#8FB8D8" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="-120" cy="-66" rx="12" ry="5" transform="rotate(22 -120 -66)" fill="#fff" opacity=".7" />
      </g>
    )
    case 'dn': return ( /* 공룡(익룡): 뼈대 하나 + 가죽 막 */
      <g>
        <path d="M-30 -20 L-100 -78 L-170 -60 Q-140 -40 -130 -10 Q-96 -14 -84 16 Q-56 10 -30 30Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-30 -20 L-100 -78 L-170 -60" fill="none" stroke={darken(color, 0.3)} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-100 -78 q-2 -12 8 -16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </g>
    )
    default: return ( /* bat 박쥐: 손가락 뼈 + 물결 막 */
      <g>
        <path d="M-30 -24 L-80 -62 L-160 -72 Q-150 -34 -168 -8 Q-140 -6 -138 24 Q-110 14 -96 38 Q-70 18 -30 24Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-30 -24 L-80 -62 L-160 -72 M-80 -62 L-168 -8 M-80 -62 L-138 24 M-80 -62 L-96 38" fill="none" stroke={darken(color, 0.3)} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-80 -62 q-4 -12 6 -16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </g>
    )
  }
}

/* ---------------- 뿔 4종 (기준점 = 머리 꼭대기 가운데) ---------------- */
function Horn({ id, color, uid }: { id: string; color: string; uid: string }) {
  switch (id) {
    case 'rb': {
      const h = (s: number) => (
        <g key={s} transform={`translate(${s * 26} 6) rotate(${s * 14})`}>
          <path d="M-12 2 Q-10 -36 0 -44 Q10 -36 12 2 Z" fill={`url(#${uid}-rb)`} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="0" cy="-42" r="5" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
        </g>
      )
      return <g>{h(-1)}{h(1)}</g>
    }
    case 'dk': return ( /* 도깨비 뿔: 가운데 큰 뿔 하나 */
      <g className={css.hornShine}>
        <path d="M-17 8 Q-14 -34 0 -54 Q14 -34 17 8Z" fill={color} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M-14 -8 Q0 -2 14 -8 M-10 -28 Q0 -23 10 -28" fill="none" stroke="#F2B84B" strokeWidth="4" strokeLinecap="round" />
      </g>
    )
    case 'ant': return ( /* 더듬이: 꼬불 줄기 + 동그란 끝 */
      <g>
        {[-1, 1].map((s) => (
          <g key={s} className={css.antenna}>
            <path d={`M${s * 12} 8 Q${s * 38} -22 ${s * 24} -46`} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <circle cx={s * 24} cy="-52" r="10" fill={color} stroke="currentColor" strokeWidth="3.5" />
            <circle cx={s * 24 - 3} cy="-55" r="3" fill="#fff" />
          </g>
        ))}
      </g>
    )
    default: { /* deer 사슴뿔: 가지 뿔 */
      const d = (s: number) => `M${s * 16} 8 Q${s * 22} -20 ${s * 40} -46 M${s * 25} -14 L${s * 46} -20 M${s * 32} -32 L${s * 24} -54`
      return (
        <g className={css.hornShine}>
          {[-1, 1].map((s) => <g key={s}><path d={d(s)} fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" /><path d={d(s)} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>)}
        </g>
      )
    }
  }
}

/* ---------------- 효과 입자 ---------------- */
function BodyFx({ kind }: { kind?: string }) {
  if (kind === 'bubbles') return <g className={css.fxBubbles}>{[[110, 200], [196, 230], [150, 170], [126, 280], [180, 290]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6 + (i % 3) * 3} fill="#fff" fillOpacity=".5" stroke="#9ED8F0" strokeWidth="2.5" style={{ animationDelay: i * 0.18 + 's' }} />)}</g>
  if (kind === 'fur') return <g className={css.fxFur}>{[[90, 210], [210, 220], [120, 160], [184, 168], [150, 320]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q8 -10 0 -20 q-8 -10 0 -18`} fill="none" stroke="#C9A4E0" strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: i * 0.15 + 's' }} />)}</g>
  if (kind === 'seeds') return <g className={css.fxSeeds}>{[[-1, -1], [1, -1], [-1, 0.3], [1, 0.3], [0, 1]].map(([dx, dy], i) => <ellipse key={i} cx={150} cy={250} rx="4" ry="6" fill={OUT} style={{ '--dx': dx * 90 + 'px', '--dy': dy * 80 + 'px', animationDelay: i * 0.1 + 's' } as CSSProperties} />)}</g>
  if (kind === 'shine') return <g className={css.fxShine}>{[[104, 196], [196, 206], [150, 176], [120, 270], [182, 282]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 10} Q${x + 2} ${y - 2} ${x + 10} ${y} Q${x + 2} ${y + 2} ${x} ${y + 10} Q${x - 2} ${y + 2} ${x - 10} ${y} Q${x - 2} ${y - 2} ${x} ${y - 10}Z`} fill="#FFF7C2" stroke="#E8B21E" strokeWidth="2" style={{ animationDelay: i * 0.15 + 's' }} />)}</g>
  return null
}

const Defs = ({ uid, headFill, bodyFill, solid }: { uid: string; headFill: string; bodyFill: string; solid?: boolean }) => (
  <defs>
    {solid ? <linearGradient id={`${uid}-hg`}><stop offset="0" stopColor={headFill} /></linearGradient> : (
      <linearGradient id={`${uid}-hg`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={headFill} /><stop offset=".86" stopColor={headFill} /><stop offset="1" stopColor={mix(headFill, bodyFill, 0.55)} />
      </linearGradient>
    )}
    <linearGradient id={`${uid}-rb`} x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#FFB7B2" /><stop offset=".3" stopColor="#FFDAC1" /><stop offset=".5" stopColor="#FFF5BA" /><stop offset=".72" stopColor="#B5EAD7" /><stop offset="1" stopColor="#C7CEEA" />
    </linearGradient>
  </defs>
)

/* ---------------- 합친 괴물 ---------------- */
export type Phase = 'idle' | 'build' | 'show' | 'still'
export type Fx = Partial<Record<Slot, boolean>>

export function Monster({ pick, color, phase = 'idle', fx = {}, ghost = false, focus, onPart, className, style, parts = PARTS, children, x, y, width, height }: {
  pick: Pick; color?: string; phase?: Phase; fx?: Fx; ghost?: boolean; focus?: Slot | null
  onPart?: (slot: Slot) => void; className?: string; style?: CSSProperties; parts?: Parts; children?: ReactNode
  /** 다른 SVG 안에 넣을 때 (상상도화지 「내 괴물」 스티커) */
  x?: number; y?: number; width?: number; height?: number
}) {
  const uid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const head = partOf('head', pick.head, parts)
  const body = partOf('body', pick.body, parts)
  const leg = partOf('leg', pick.leg, parts)
  const arm = partOf('arm', pick.arm, parts)
  const wing = partOf('wing', pick.wing, parts)
  const horn = partOf('horn', pick.horn, parts)
  const so = (body ?? DEFAULT_BODY).sockets!
  const bodyFill = color ?? (body ?? DEFAULT_BODY).color
  const headFill = head ? (color ? mix(color, '#ffffff', 0.25) : head.color) : '#fff'
  const hs = clamp(so.neck.w / 100, 0.85, 1.15)
  const ls = clamp(so.hip.w / 120, 0.85, 1.15)
  const headTop = (head?.top ?? -116)
  const tap = (s: Slot) => onPart ? { onPointerDown: (e: RPE) => { e.stopPropagation(); onPart(s) }, style: { cursor: 'pointer' } } : {}
  const dash = { fill: 'none', stroke: '#9AA3C4', strokeWidth: 4, strokeDasharray: '10 9', strokeLinecap: 'round' as const }
  const ring = (s: Slot) => (focus === s ? css.focusGhost : css.ghost)
  const both = (node: ReactNode, cls: string) => (
    <><g className={cls}>{node}</g><g transform="scale(-1 1)"><g className={cls}>{node}</g></g></>
  )

  const fxCls = SLOTS.map((s) => fx[s] && partOf(s, pick[s], parts)?.fx && css['fx_' + partOf(s, pick[s], parts)!.fx])
  const cls = [css.mon, css['ph_' + phase], ...fxCls, fx.wing && !fx.leg && css.flyUp, className].filter(Boolean).join(' ')
  return (
    <svg viewBox="-30 -70 360 490" className={cls} style={{ color: lineOf(bodyFill), ...(width !== undefined ? { ...style, width, height } : style) }} aria-hidden="true" x={x} y={y} width={width} height={height}>
      <Defs uid={uid} headFill={headFill} bodyFill={bodyFill} />
      <g className={css.whole}>
        {/* 날개 (맨 뒤) */}
        {wing ? (
          <g className={css.inWing} {...tap('wing')}><g transform={`translate(${so.back.x} ${so.back.y})`}>{both(<Wing id={wing.id} color={wing.color} />, css.wing)}</g></g>
        ) : ghost && <g transform={`translate(${so.back.x} ${so.back.y})`} className={ring('wing')}><ellipse cx="-110" cy="-40" rx="44" ry="30" {...dash} opacity=".5" /><ellipse cx="110" cy="-40" rx="44" ry="30" {...dash} opacity=".5" /></g>}

        {/* 팔 (몸통 뒤에서 옆으로) */}
        {arm ? (
          <g className={css.inArm} {...tap('arm')}><g transform={`translate(${so.back.x} ${SHOULDER.y})`}>
            <g transform={`translate(${-SHOULDER.dx} 0)`}><g className={css.arm}><Arm id={arm.id} color={arm.color} /></g></g>
            <g transform={`translate(${SHOULDER.dx} 0) scale(-1 1)`}><g className={css.arm}><Arm id={arm.id} color={arm.color} /></g></g>
          </g></g>
        ) : ghost && <g className={ring('arm')}>{[-1, 1].map((s) => <rect key={s} x={s < 0 ? so.back.x - SHOULDER.dx - 52 : so.back.x + SHOULDER.dx + 4} y={SHOULDER.y - 12} width="48" height="24" rx="12" {...dash} />)}</g>}

        {/* 다리 */}
        {leg ? (
          <g className={css.inLeg} {...tap('leg')}>
            {[-1, 1].map((s) => <g key={s} transform={`translate(${so.hip.x + s * so.hip.w * 0.27} ${so.hip.y - 6}) scale(${s * ls} ${ls})`}><Leg id={leg.id} color={leg.color} /></g>)}
          </g>
        ) : ghost && <g className={ring('leg')}>{[-1, 1].map((s) => <rect key={s} x={so.hip.x + s * so.hip.w * 0.27 - 14} y={so.hip.y - 4} width="28" height="70" rx="14" {...dash} />)}</g>}

        {/* 몸통 + 이음새 */}
        {body ? (
          <g className={css.inBody} {...tap('body')}>
            <Body part={body} fill={bodyFill} />
            {fx.body && <BodyFx kind={body.fx} />}
            {leg && <Seam kind={body.seam} x={so.hip.x} y={so.hip.y} w={so.hip.w} fill={bodyFill} />}
            {head && <Seam kind={body.seam} x={so.neck.x} y={so.neck.y} w={so.neck.w} fill={bodyFill} />}
          </g>
        ) : ghost && <ellipse cx="150" cy="234" rx="86" ry="90" {...dash} className={ring('body')} />}

        {/* 머리 + 뿔 */}
        {head ? (
          <g className={css.inHead}><g transform={`translate(${so.neck.x} ${so.neck.y + 8}) scale(${hs})`}>
            <g {...tap('head')}><Head id={head.id} fill={headFill} uid={uid} /></g>
            {horn && <g className={css.inHorn} {...tap('horn')}><g transform={`translate(0 ${headTop + 10})`}><Horn id={horn.id} color={horn.color} uid={uid} /></g></g>}
            {fx.horn && horn?.fx === 'rainbow' && (
              <g transform={`translate(0 ${headTop - 18})`}><g className={css.rainbowArc}>
                {['#FFB7B2', '#FFF5BA', '#B5EAD7', '#C7CEEA'].map((c, i) => <path key={c} d={`M${-70 + i * 9} 0 A${70 - i * 9} ${70 - i * 9} 0 0 1 ${70 - i * 9} 0`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" />)}
              </g></g>
            )}
          </g></g>
        ) : ghost && <circle cx={so.neck.x} cy={so.neck.y - 52} r="56" {...dash} className={ring('head')} />}
        {ghost && head && !horn && <g transform={`translate(${so.neck.x} ${so.neck.y + 8 + (headTop + 4) * hs})`} className={ring('horn')}><path d="M-38 0 Q-36 -30 -26 -36 M38 0 Q36 -30 26 -36" {...dash} opacity=".6" /></g>}
        {children}
      </g>
    </svg>
  )
}

/* 부품 카드 그림 (부품 하나만) */
export function PartIcon({ slot, id, color, parts = PARTS }: { slot: Slot; id: string; color?: string; parts?: Parts }) {
  const uid = 'p' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const p = partOf(slot, id, parts)
  if (!p) return null
  const fillHead = color ? mix(color, '#ffffff', 0.25) : p.color
  const defs = <Defs uid={uid} headFill={fillHead} bodyFill={fillHead} solid />
  switch (slot) {
    case 'head': return <svg viewBox="-86 -148 172 170" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}<Head id={id} fill={fillHead} uid={uid} /></svg>
    case 'body': return <svg viewBox="56 132 188 196" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}<Body part={p} fill={color ?? p.color} /></svg>
    case 'leg': return <svg viewBox="-72 -10 144 92" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}{[-1, 1].map((s) => <g key={s} transform={`translate(${s * 32} 0) scale(${s} 1)`}><Leg id={id} color={p.color} /></g>)}</svg>
    case 'arm': return <svg viewBox="-94 -66 116 140" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}<Arm id={id} color={p.color} /></svg>
    case 'wing': return <svg viewBox="-180 -104 360 156" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}<Wing id={id} color={p.color} /><g transform="scale(-1 1)"><Wing id={id} color={p.color} /></g></svg>
    default: return <svg viewBox="-60 -66 120 80" aria-hidden="true" style={{ color: lineOf(color ?? p.color) }}>{defs}<Horn id={id} color={p.color} uid={uid} /></svg>
  }
}

export const ALL_SLOTS = SLOTS
