import { useId, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { PARTS, partOf, SLOTS, type Part, type Parts, type Pick, type Slot } from './logic'
import css from './monster.module.css'
import { artStyle } from '../../shared/art/svg'

/* 괴물 그림 (오리지널 SVG) — 연결점(소켓) 방식으로 한 마리처럼 합치기
   19차 B 다시 그림 (2026-12-21, 부모: 「팔이랑 날개가 겹치고, 효과도 파닥파닥 흔들흔들뿐, 부품 그림 품질이 바닥」)
   - 자리: 날개는 등 위쪽(몸 뒤)에서 위·바깥으로 펼침, 팔은 몸 옆구리(몸 앞)에서 아래·바깥으로 → 서로 겹치지 않음
   - 그림: 부품마다 입체 그라디언트(빛 받는 쪽 밝게) · 광택 · 그늘 · 무늬를 다시 그림. 테두리는 몸 색 진한 톤(currentColor)
   - 효과: 숨쉬기·눈 깜빡임·날개 살랑(평소) + 부품별 효과(먼지 폴폴·반짝 가루·빛 고리·물방울·털 날림·손 흔들기 물결 …)
   좌표: 괴물 한 마리 = 가로 300 기준, 몸통 중심 (150,234). 몸통 data 의 sockets(neck·hip·back)에 맞춤
   그리는 순서: 그림자 → 날개 → 다리 → 몸통 → 이음새 → 팔 → 머리 → 뿔 */

export const OUT = '#3B3651'
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/* 색 섞기 (#rrggbb) */
function hex(c: string) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
export function mix(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const lighten = (c: string, t = 0.45) => mix(c, '#ffffff', t)
const darken = (c: string, t = 0.25) => mix(c, '#3b3651', t)
/* 테두리는 몸 색의 진한 톤 (stroke=currentColor 에 svg 의 color 로 넣음) */
export const lineOf = (c: string) => (artStyle() === 'old' ? OUT : mix(c, '#2A2740', 0.55))

const DEFAULT_BODY = PARTS.body[0]
const SW = 3.6 /* 테두리 굵기 */

/* ---------- 그라디언트 모음: 그리는 중에 필요한 색을 등록하고 맨 끝에 <defs> 로 ---------- */
class Paint {
  private m = new Map<string, ReactNode>()
  constructor(private uid: string) {}
  private add(key: string, mk: (id: string) => ReactNode) {
    const id = this.uid + key.replace(/[^a-zA-Z0-9]/g, '')
    if (!this.m.has(id)) this.m.set(id, mk(id))
    return `url(#${id})`
  }
  /** 둥근 입체 (왼쪽 위에서 빛) */
  ball(c: string, hi = 0.55, lo = 0.2) {
    return this.add('b' + c + hi + lo, (id) => (
      <radialGradient key={id} id={id} cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor={lighten(c, hi)} /><stop offset=".5" stopColor={c} /><stop offset="1" stopColor={darken(c, lo)} />
      </radialGradient>
    ))
  }
  /** 위→아래 (기둥·팔·다리) */
  tube(c: string) {
    return this.add('t' + c, (id) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={darken(c, 0.12)} /><stop offset=".35" stopColor={lighten(c, 0.35)} /><stop offset=".7" stopColor={c} /><stop offset="1" stopColor={darken(c, 0.22)} />
      </linearGradient>
    ))
  }
  /** 위가 밝은 판 (날개·뿔) */
  sheet(c: string, a = 1) {
    return this.add('s' + c + a, (id) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={lighten(c, 0.55)} stopOpacity={a} /><stop offset=".55" stopColor={c} stopOpacity={a} /><stop offset="1" stopColor={darken(c, 0.18)} stopOpacity={a} />
      </linearGradient>
    ))
  }
  /** 무지갯빛 투명 날개 */
  glass() {
    return this.add('glass', (id) => (
      <linearGradient key={id} id={id} x1="1" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity=".75" /><stop offset=".3" stopColor="#CDEBFF" stopOpacity=".6" /><stop offset=".6" stopColor="#E9D5FF" stopOpacity=".55" /><stop offset=".85" stopColor="#C8F5E4" stopOpacity=".55" /><stop offset="1" stopColor="#FFE3F1" stopOpacity=".6" />
      </linearGradient>
    ))
  }
  /** 무지개 뿔 */
  rainbow() {
    return this.add('rb', (id) => (
      <linearGradient key={id} id={id} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#FFB7B2" /><stop offset=".3" stopColor="#FFDAC1" /><stop offset=".5" stopColor="#FFF5BA" /><stop offset=".72" stopColor="#B5EAD7" /><stop offset="1" stopColor="#C7CEEA" />
      </linearGradient>
    ))
  }
  /** 빛 번짐 (가운데 밝고 바깥 투명) */
  glow(c: string) {
    return this.add('g' + c, (id) => (
      <radialGradient key={id} id={id}>
        <stop offset="0" stopColor={c} stopOpacity=".9" /><stop offset=".45" stopColor={c} stopOpacity=".35" /><stop offset="1" stopColor={c} stopOpacity="0" />
      </radialGradient>
    ))
  }
  /** 눈 (남색 + 아래쪽 홍채 빛) */
  eye(iris: string) {
    return this.add('e' + iris, (id) => (
      <radialGradient key={id} id={id} cx=".5" cy=".72" r=".7">
        <stop offset="0" stopColor={iris} /><stop offset=".55" stopColor={mix(iris, '#2A2740', 0.6)} /><stop offset="1" stopColor="#221E36" />
      </radialGradient>
    ))
  }
  defs() { return <defs>{[...this.m.values()]}</defs> }
}

/* 그라디언트 정의는 맨 마지막 자식으로 — React 는 앞 형제(그림)를 다 그린 뒤 이것을 그리므로 쓰인 색이 모두 모여 있음 */
const Defs = ({ P }: { P: Paint }) => P.defs()

/* ---------- 공통 조각 ---------- */
const Eye = ({ P, x, y, r, iris = '#7C6BD6' }: { P: Paint; x: number; y: number; r: number; iris?: string }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * 1.18} fill={P.eye(iris)} />
    <ellipse cx={x - r * 0.3} cy={y - r * 0.42} rx={r * 0.42} ry={r * 0.46} fill="#fff" />
    <circle cx={x + r * 0.38} cy={y + r * 0.42} r={r * 0.17} fill="#fff" opacity=".9" />
  </g>
)
const Cheek = ({ P, x, y, r = 11 }: { P: Paint; x: number; y: number; r?: number }) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={P.glow('#FF8FA8')} />
const Gloss = ({ x, y, rx, ry, rot = -30, o = 0.55 }: { x: number; y: number; rx: number; ry: number; rot?: number; o?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity={o} transform={`rotate(${rot} ${x} ${y})`} />
)

/* 둥근 물결 테두리 (털·갈기) */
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

/* ---------------- 머리 4종 (기준점 = 아래 가운데, 위로 그려짐) ---------------- */
function Head({ id, fill, P }: { id: string; fill: string; P: Paint }) {
  const skin = P.ball(fill, 0.5, 0.18)
  switch (id) {
    case 'dk': return ( /* 도깨비: 보라 곱슬머리 · 뾰족 귀 · 굵은 눈썹 · 송곳니 웃음 */
      <g>
        {[-1, 1].map((s) => <path key={s} d={`M${s * 46} -70 Q${s * 74} -84 ${s * 72} -50 Q${s * 62} -44 ${s * 50} -48Z`} fill={skin} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />)}
        <g className={css.curlHair}>
          <path d="M-50 -74 Q-62 -112 -34 -110 Q-30 -142 -6 -128 Q8 -150 26 -126 Q52 -134 48 -104 Q66 -96 52 -72 Z" fill={P.ball('#9B86D9', 0.45, 0.25)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
          <path d="M-30 -112 Q-22 -122 -10 -118 M6 -128 Q16 -134 24 -124 M30 -114 Q40 -116 44 -106" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="0" cy="-56" r="56" fill={skin} stroke="currentColor" strokeWidth={SW} />
        <path d="M-36 -80 Q-24 -90 -10 -82 M36 -80 Q24 -90 10 -82" stroke={darken(fill, 0.6)} strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <g className={css.eyes}><Eye P={P} x={-21} y={-62} r={9} /><Eye P={P} x={21} y={-62} r={9} /></g>
        <ellipse cx="0" cy="-46" rx="6.5" ry="4.5" fill={darken(fill, 0.3)} />
        <Cheek P={P} x={-38} y={-40} /><Cheek P={P} x={38} y={-40} />
        <path d="M-27 -34 Q0 -2 27 -34 Q0 -24 -27 -34Z" fill="#7A2E3B" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <path d="M-12 -18 Q0 -10 12 -18 Q0 -24 -12 -18Z" fill="#FF8FA3" />
        <path d="M-19 -31 L-14 -22 L-9 -30.5 Z M9 -30.5 L14 -22 L19 -31 Z" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <Gloss x={-26} y={-92} rx={16} ry={8} />
      </g>
    )
    case 'cy': return ( /* 외눈박이: 큰 눈 하나(속눈썹·홍채) · 작은 귀 · 앙 다문 웃음 */
      <g>
        {[-1, 1].map((s) => <g key={s}><circle cx={s * 46} cy="-100" r="13" fill={skin} stroke="currentColor" strokeWidth={SW} /><circle cx={s * 46} cy="-100" r="6" fill="#F7A9C4" /></g>)}
        <circle cx="0" cy="-58" r="58" fill={skin} stroke="currentColor" strokeWidth={SW} />
        <g className={css.blinkEye}>
          <path d="M-18 -92 l-7 -12 M0 -96 v-13 M18 -92 l7 -12" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="0" cy="-66" r="27" fill="#fff" stroke="currentColor" strokeWidth="3.2" />
          <circle cx="2" cy="-63" r="17" fill={P.eye('#55C3B8')} />
          <circle cx="2" cy="-63" r="8" fill="#1E1A30" />
          <ellipse cx="-5" cy="-71" rx="6.5" ry="7" fill="#fff" /><circle cx="9" cy="-56" r="2.8" fill="#fff" />
        </g>
        <Cheek P={P} x={-36} y={-34} r={12} /><Cheek P={P} x={36} y={-34} r={12} />
        <path d="M-16 -26 Q0 -12 16 -26" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M-3 -19 v6 h6 v-6" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <Gloss x={-30} y={-94} rx={15} ry={8} />
      </g>
    )
    case 'dn': return ( /* 공룡: 등 가시 · 둥근 주둥이 · 콧구멍 · 작은 이빨 */
      <g>
        {[[-30, -96, -124], [0, -106, -140], [30, -96, -124]].map(([x, b, t], i) => (
          <path key={i} d={`M${x - 15} ${b} Q${x - 4} ${t + 6} ${x} ${t} Q${x + 4} ${t + 6} ${x + 15} ${b} Z`} fill={P.sheet('#FFB27A')} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        ))}
        <path d="M-56 -16 Q-68 -72 -42 -100 Q0 -126 42 -100 Q68 -72 56 -16 Q0 8 -56 -16Z" fill={skin} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-44 -30 Q0 -54 44 -30 Q30 -4 0 -4 Q-30 -4 -44 -30Z" fill={lighten(fill, 0.45)} />
        <g className={css.eyes}><Eye P={P} x={-24} y={-76} r={9.5} iris="#6FB57A" /><Eye P={P} x={24} y={-76} r={9.5} iris="#6FB57A" /></g>
        <ellipse cx="-10" cy="-48" rx="4" ry="3" fill={darken(fill, 0.45)} /><ellipse cx="10" cy="-48" rx="4" ry="3" fill={darken(fill, 0.45)} />
        <Cheek P={P} x={-44} y={-52} /><Cheek P={P} x={44} y={-52} />
        <g className={css.yawnMouth}>
          <path d="M-30 -30 Q0 -12 30 -30" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M-22 -25 L-18 -17 L-14 -23 Z M14 -23 L18 -17 L22 -25 Z" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </g>
        <Gloss x={-26} y={-98} rx={16} ry={7} />
      </g>
    )
    default: return ( /* li 사자: 두 겹 갈기 · 귀 · 볼록 주둥이 · 하트 코 */
      <g>
        <g className={css.curlHair}>
          <path d={scallop(0, -58, 66, 64, 16, 16)} fill={P.ball('#E9A04B', 0.4, 0.22)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
          <path d={scallop(0, -58, 54, 52, 14, 10)} fill={P.ball('#F6C26B', 0.45, 0.15)} />
        </g>
        {[-1, 1].map((s) => <g key={s}><circle cx={s * 34} cy="-94" r="13" fill={skin} stroke="currentColor" strokeWidth={SW} /><circle cx={s * 34} cy="-94" r="6" fill="#F4A7C0" /></g>)}
        <circle cx="0" cy="-56" r="44" fill={skin} stroke="currentColor" strokeWidth={SW} />
        <g className={css.eyes}><Eye P={P} x={-16} y={-66} r={8} iris="#C98A3A" /><Eye P={P} x={16} y={-66} r={8} iris="#C98A3A" /></g>
        <ellipse cx="-10" cy="-38" rx="13" ry="10" fill={lighten(fill, 0.55)} /><ellipse cx="10" cy="-38" rx="13" ry="10" fill={lighten(fill, 0.55)} />
        {[[-15, -40], [-9, -34], [9, -34], [15, -40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill={darken(fill, 0.5)} />)}
        <path d="M-9 -52 Q0 -56 9 -52 Q6 -44 0 -42 Q-6 -44 -9 -52Z" fill="#E9849B" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M0 -42 v4 M-9 -32 Q-4 -27 0 -37 Q4 -27 9 -32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <Cheek P={P} x={-30} y={-44} r={9} /><Cheek P={P} x={30} y={-44} r={9} />
        <Gloss x={-18} y={-86} rx={12} ry={6} />
      </g>
    )
  }
}

/* ---------------- 몸통 4종 ---------------- */
function Body({ part, fill, P }: { part: Part; fill: string; P: Paint }) {
  const g = P.ball(fill, 0.5, 0.2)
  switch (part.id) {
    case '1': return ( /* 젤리: 반투명 광택 + 속 거품 */
      <g>
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={g} stroke="currentColor" strokeWidth={SW} />
        <ellipse cx="156" cy="252" rx="54" ry="56" fill={P.glow('#FFFFFF')} opacity=".7" />
        {[[176, 214, 9], [190, 254, 6], [138, 272, 8], [166, 290, 5], [118, 246, 5], [196, 286, 4]].map(([x, y, r], i) => (
          <g key={i}><circle cx={x} cy={y} r={r} fill="#fff" fillOpacity=".25" stroke="#fff" strokeOpacity=".9" strokeWidth="2" /><circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#fff" /></g>
        ))}
        <path d="M90 214 Q98 168 140 152" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="9" strokeLinecap="round" />
        <circle cx="96" cy="236" r="4" fill="#fff" opacity=".8" />
      </g>
    )
    case '2': return ( /* 털복숭이: 몽글 테두리 + 배 털 + 털결 */
      <g>
        <path d={scallop(150, 234, 82, 84, 18, 12)} fill={g} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d={scallop(152, 250, 48, 50, 12, 7)} fill={P.ball(lighten(fill, 0.45), 0.5, 0.08)} />
        {[[112, 196], [190, 200], [150, 178], [104, 250], [198, 254], [128, 300], [176, 302]].map(([x, y], i) => (
          <path key={i} d={`M${x - 7} ${y + 3} q4 -9 7 -2 q3 -9 7 0`} fill="none" stroke={darken(fill, 0.28)} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <Gloss x={112} y={186} rx={20} ry={10} rot={-35} o={0.5} />
      </g>
    )
    case '3': return ( /* 수박: 초록 껍질 줄무늬 + 하얀 속껍질 + 빨간 속살 + 씨 */
      <g>
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={g} stroke="currentColor" strokeWidth={SW} />
        {[-58, -24, 12, 46].map((dx, i) => (
          <path key={i} d={`M${150 + dx * 0.5} 148 Q${150 + dx * 1.3 - 8} 190 ${150 + dx * 1.2} 234 Q${150 + dx * 1.3 + 8} 280 ${150 + dx * 0.5} 320`} fill="none" stroke={darken(fill, 0.3)} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
        ))}
        <circle cx="150" cy="252" r="64" fill="#F6FBEA" stroke={darken(fill, 0.1)} strokeWidth="2" />
        <circle cx="150" cy="252" r="56" fill={P.ball('#FF8C9A', 0.4, 0.12)} />
        {[[130, 232], [160, 222], [178, 248], [122, 262], [150, 276], [170, 284], [140, 250]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 6} Q${x + 4} ${y} ${x} ${y + 5} Q${x - 4} ${y} ${x} ${y - 6}Z`} fill="#2E2A3F" transform={`rotate(${i * 25 - 60} ${x} ${y})`} />
        ))}
        <Gloss x={110} y={188} rx={18} ry={9} rot={-40} />
        <Gloss x={132} y={226} rx={12} ry={6} rot={-30} o={0.45} />
      </g>
    )
    default: { /* 4 비늘: 옆구리 비늘 줄 + 배판 */
      const plates = [204, 230, 256, 282].map((y) => { const w = 46 * Math.sqrt(Math.max(0, 1 - ((y - 248) / 68) ** 2)); return { y, w } })
      const scales: [number, number][] = []
      for (const [y, xs] of [[176, [112, 136, 164, 188]], [200, [92, 112, 188, 208]], [226, [84, 104, 196, 216]], [252, [86, 106, 194, 214]], [278, [96, 116, 184, 204]]] as [number, number[]][]) for (const x of xs) scales.push([x, y])
      return (
        <g>
          <ellipse cx="150" cy="234" rx="86" ry="90" fill={g} stroke="currentColor" strokeWidth={SW} />
          {scales.map(([x, y], i) => <path key={i} d={`M${x - 11} ${y} Q${x} ${y + 16} ${x + 11} ${y}`} fill={darken(fill, 0.1)} stroke={darken(fill, 0.32)} strokeWidth="2.4" strokeLinecap="round" />)}
          <ellipse cx="150" cy="248" rx="52" ry="68" fill={P.ball(lighten(fill, 0.5), 0.5, 0.06)} />
          {plates.map(({ y, w }, i) => <path key={i} d={`M${150 - w} ${y} Q150 ${y + 8} ${150 + w} ${y}`} fill="none" stroke={darken(fill, 0.2)} strokeWidth="3" strokeLinecap="round" />)}
          <Gloss x={112} y={190} rx={18} ry={9} rot={-38} />
        </g>
      )
    }
  }
}

/* 이음새 띠: 몸통 종류를 따라감 (털 목도리 / 말랑 테두리 / 초록 껍질 띠) */
function Seam({ kind, x, y, w, fill, P }: { kind?: string; x: number; y: number; w: number; fill: string; P: Paint }) {
  if (kind === 'fur') {
    const n = Math.max(5, Math.round(w / 18))
    return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={x - w / 2 + (i + 0.5) * (w / n)} cy={y + (i % 2 ? 2 : -2)} r={w / n / 1.5} fill={P.ball(lighten(fill, 0.25), 0.5, 0.1)} stroke="currentColor" strokeWidth="3" />)}</g>
  }
  if (kind === 'melon') return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height="18" rx="9" fill={P.sheet('#5FB65E')} stroke="currentColor" strokeWidth="3" />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x - w / 2 + 10 + i * ((w - 20) / 4)} ${y - 5} v10`} stroke="#C9F0B8" strokeWidth="4" strokeLinecap="round" />)}
    </g>
  )
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height="20" rx="10" fill={P.sheet(lighten(fill, 0.3))} stroke="currentColor" strokeWidth="3" />
      <path d={`M${x - w / 2 + 10} ${y - 4} H${x + w / 2 - 10}`} stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

/* ---------------- 다리 5종 (기준점 = 위 가운데, 발끝은 +x 쪽) ---------------- */
function Leg({ id, color, P }: { id: string; color: string; P: Paint }) {
  switch (id) {
    case 'sp': {
      const coil = 'M0 -2 C18 3 18 13 0 16 C-18 19 -18 29 0 32 C18 35 18 45 0 48 C-18 51 -18 58 0 61'
      return (
        <g>
          <path d={coil} fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
          <path d={coil} fill="none" stroke={P.tube('#C9D2EE')} strokeWidth="7" strokeLinecap="round" />
          <path d={coil} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" transform="translate(-2 -1)" />
          <path d="M-22 64 Q-24 52 0 52 Q26 52 30 62 Q30 74 4 74 L-14 74 Q-24 74 -22 64Z" fill={P.ball(color, 0.5, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
          <path d="M-16 60 Q-4 55 12 57" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    }
    case 'bd': { /* 참새: 깃털 바지 + 가는 다리 + 발가락 셋 */
      const toes = 'M0 54 L-14 68 M0 54 L3 72 M0 54 L19 66 M0 54 L-7 46'
      return (
        <g>
          <path d="M0 6 L0 54" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          <path d="M0 6 L0 54" stroke={P.tube(color)} strokeWidth="6" strokeLinecap="round" />
          {[16, 28, 40].map((y) => <path key={y} d={`M-3.5 ${y} h7`} stroke={darken(color, 0.3)} strokeWidth="1.8" strokeLinecap="round" />)}
          <path d={toes} stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d={toes} stroke={color} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d={scallop(0, 6, 18, 15, 8, 4)} fill={P.ball('#EFD7B4', 0.5, 0.15)} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )
    }
    case 'el': return ( /* 코끼리: 굵은 기둥 + 주름 + 하얀 발톱 */
      <g>
        <path d="M-21 -4 L-23 58 Q-23 68 -12 68 L12 68 Q23 68 23 58 L21 -4Z" fill={P.tube(color)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-13 16 q13 6 26 0 M-13 30 q13 6 26 0 M-11 44 q11 5 22 0" fill="none" stroke={darken(color, 0.25)} strokeWidth="2.4" strokeLinecap="round" />
        {[-12, 0, 12].map((x) => <path key={x} d={`M${x - 6} 68 Q${x - 6} 57 ${x} 57 Q${x + 6} 57 ${x + 6} 68Z`} fill="#FFF8EE" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />)}
      </g>
    )
    case 'dn': return ( /* 공룡: 굵은 허벅지 + 발톱 셋 + 점무늬 */
      <g>
        <path d="M-19 -4 Q-34 24 -12 42 L-12 54 L18 54 L14 42 Q34 22 19 -4Z" fill={P.ball(color, 0.45, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-22 68 Q-24 50 -8 50 L18 50 Q34 52 31 68Z" fill={P.ball(color, 0.45, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        {[-14, 4, 22].map((x) => <path key={x} d={`M${x - 5} 67 Q${x} 80 ${x + 5} 67Z`} fill="#fff" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />)}
        <circle cx="-5" cy="14" r="4.5" fill={darken(color, 0.2)} /><circle cx="8" cy="28" r="3.5" fill={darken(color, 0.2)} /><circle cx="-8" cy="32" r="2.5" fill={darken(color, 0.2)} />
        <path d="M-12 4 Q-20 18 -14 30" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
    default: return ( /* hu 사람: 다리 + 줄무늬 양말 + 운동화 */
      <g>
        <rect x="-9" y="-4" width="18" height="46" rx="8" fill={P.tube('#FFD9B8')} stroke="currentColor" strokeWidth={SW} />
        <rect x="-11" y="30" width="22" height="14" rx="5" fill="#fff" stroke="currentColor" strokeWidth="2.4" />
        <path d="M-11 35 h22 M-11 39 h22" stroke={color} strokeWidth="2" />
        <path d="M-15 46 Q-17 62 -6 63 L27 63 Q36 63 34 54 Q31 46 14 46 Z" fill={P.ball(color, 0.45, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-12 64 L32 64" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M4 50 l6 3 M10 48 l6 3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <path d="M-9 49 Q-4 46 2 48" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )
  }
}

/* ---------------- 팔 4종 (기준점 = 어깨(몸 옆구리), 왼팔: -x·아래로 뻗음) ---------------- */
function Arm({ id, color, P }: { id: string; color: string; P: Paint }) {
  switch (id) {
    case 'bug': return ( /* 곤충: 마디 팔 + 관절 + 갈고리 손 */
      <g>
        <path d="M10 0 L-26 18 L-44 52" fill="none" stroke="currentColor" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M10 0 L-26 18 L-44 52" fill="none" stroke={P.tube(color)} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="-26" cy="18" r="8" fill={P.ball(color)} stroke="currentColor" strokeWidth="3" />
        <path d="M-44 52 q-12 2 -14 14 M-44 52 q4 12 -2 20" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        <path d="M-4 2 L-22 12" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )
    case 'mk': return ( /* 원숭이: 길고 털 난 팔 + 손바닥 */
      <g>
        <path d="M10 0 Q-36 10 -44 58" fill="none" stroke="currentColor" strokeWidth="25" strokeLinecap="round" />
        <path d="M10 0 Q-36 10 -44 58" fill="none" stroke={P.tube(color)} strokeWidth="17" strokeLinecap="round" />
        <path d="M-14 4 l-3 -6 M-28 12 l-6 -3 M-38 28 l-7 -1" stroke={darken(color, 0.25)} strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="-44" cy="68" rx="14" ry="12" fill={P.ball('#F3D3B0', 0.5, 0.15)} stroke="currentColor" strokeWidth={SW} />
        <path d="M-52 76 v5 M-44 78 v6 M-36 76 v5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
    case 'hu': return ( /* 사람: 볼록 소매 + 손 */
      <g>
        <path d="M6 0 Q-22 18 -34 50" fill="none" stroke="currentColor" strokeWidth="19" strokeLinecap="round" />
        <path d="M6 0 Q-22 18 -34 50" fill="none" stroke={P.tube('#FFD9B8')} strokeWidth="12" strokeLinecap="round" />
        <path d="M14 -2 Q-14 -14 -22 14 Q-6 24 14 14Z" fill={P.ball(color, 0.45, 0.18)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-12 0 Q-6 -6 4 -6" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        <circle cx="-36" cy="60" r="13" fill={P.ball('#FFD9B8', 0.5, 0.15)} stroke="currentColor" strokeWidth={SW} />
        <ellipse cx="-26" cy="54" rx="5" ry="7" transform="rotate(-30 -26 54)" fill="#FFD9B8" stroke="currentColor" strokeWidth="2.6" />
      </g>
    )
    default: return ( /* cr 집게: 팔 마디 + 큰 집게 (윗집게가 딸깍) */
      <g>
        <path d="M10 0 L-26 26" stroke="currentColor" strokeWidth="17" strokeLinecap="round" />
        <path d="M10 0 L-26 26" stroke={P.tube(color)} strokeWidth="10" strokeLinecap="round" />
        <circle cx="-28" cy="28" r="10" fill={P.ball(color)} stroke="currentColor" strokeWidth="3" />
        <path d="M-34 34 Q-46 72 -74 64 Q-58 58 -48 40Z" fill={P.ball(color, 0.45, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <g className={css.pincer}><path d="M-34 30 Q-70 18 -82 46 Q-66 40 -50 44Z" fill={P.ball(color, 0.5, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" /></g>
        <path d="M-46 48 l3 6 M-56 56 l2 6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-40 40 Q-52 30 -66 32" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )
  }
}

/* ---------------- 날개 4종 (기준점 = 등 위쪽, 왼쪽 날개: -x·위로 펼침) ---------------- */
const polar = (deg: number, r: number) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r]
function Wing({ id, color, P }: { id: string; color: string; P: Paint }) {
  switch (id) {
    case 'bd': { /* 새: 긴 깃털 7장 + 윗깃 5장 (부채꼴) */
      const feather = (deg: number, len: number, w: number, fill: string, k: string) => {
        const [x, y] = polar(deg, len), [nx, ny] = polar(deg + 90, w)
        return <path key={k} d={`M0 0 Q${x * 0.5 + nx} ${y * 0.5 + ny} ${x} ${y} Q${x * 0.5 - nx} ${y * 0.5 - ny} 0 0Z`} fill={fill} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      }
      return (
        <g>
          {[186, 197, 208, 219, 230, 241, 252].map((d, i) => feather(d, 122 - Math.abs(i - 2) * 8, 21, P.sheet(i % 2 ? color : lighten(color, 0.25)), 'f' + d))}
          {[196, 210, 224, 238].map((d) => feather(d, 70, 20, P.sheet(lighten(color, 0.5)), 'c' + d))}
          <path d="M-10 -6 Q-40 -40 -60 -48" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    }
    case 'bug': return ( /* 곤충(잠자리): 무지갯빛 투명 날개 두 장 + 날개맥 */
      <g>
        <path d="M0 0 Q-60 -86 -142 -96 Q-160 -88 -144 -74 Q-80 -40 0 0Z" fill={P.glass()} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 0 Q-80 -24 -150 -28 Q-164 -16 -148 -6 Q-80 6 0 0Z" fill={P.glass()} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 0 Q-70 -60 -144 -84 M-40 -30 l-12 -22 M-80 -56 l-10 -22 M-112 -72 l-6 -16 M0 0 Q-80 -14 -150 -16 M-48 -9 l-6 12 M-96 -14 l-4 12" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="-126" cy="-86" rx="12" ry="4" transform="rotate(10 -126 -86)" fill="#fff" opacity=".85" />
      </g>
    )
    case 'dn': return ( /* 익룡: 날개뼈 + 가죽 막 (물결 끝) */
      <g>
        <path d="M0 0 L-56 -70 L-160 -96 Q-136 -64 -134 -34 Q-104 -40 -92 -10 Q-58 -20 -40 10Z" fill={P.sheet(color)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M0 0 L-56 -70 L-160 -96" fill="none" stroke={darken(color, 0.32)} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-56 -70 L-134 -34 M-56 -70 L-92 -10" fill="none" stroke={darken(color, 0.22)} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-56 -70 q-4 -12 6 -18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M-20 -14 Q-60 -60 -120 -80" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
    default: return ( /* bat 박쥐: 손가락 뼈 + 물결 막 */
      <g>
        <path d="M0 0 L-50 -66 L-150 -88 Q-142 -52 -158 -28 Q-130 -26 -126 4 Q-100 -8 -86 18 Q-58 0 -26 16Z" fill={P.sheet(color)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M0 0 L-50 -66 L-150 -88 M-50 -66 L-158 -28 M-50 -66 L-126 4 M-50 -66 L-86 18" fill="none" stroke={darken(color, 0.3)} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-50 -66 q-4 -12 6 -16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M-18 -16 Q-50 -56 -110 -76" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
  }
}

/* ---------------- 뿔 4종 (기준점 = 머리 꼭대기 가운데) ---------------- */
function Horn({ id, color, P }: { id: string; color: string; P: Paint }) {
  switch (id) {
    case 'rb': {
      const h = (s: number) => (
        <g key={s} transform={`translate(${s * 26} 6) rotate(${s * 14})`}>
          <path d="M-12 2 Q-10 -36 0 -46 Q10 -36 12 2 Z" fill={P.rainbow()} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
          <path d="M-10 -8 Q0 -2 10 -10 M-8 -22 Q0 -17 8 -24 M-5 -34 Q0 -30 5 -36" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="0" cy="-44" r="4.5" fill="#fff" />
        </g>
      )
      return <g className={css.hornShine}>{h(-1)}{h(1)}</g>
    }
    case 'dk': return ( /* 도깨비 뿔: 금빛 외뿔 + 나선 띠 */
      <g className={css.hornShine}>
        <path d="M-17 8 Q-14 -34 0 -56 Q14 -34 17 8Z" fill={P.ball(color, 0.55, 0.2)} stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" />
        <path d="M-15 -6 Q0 2 15 -8 M-11 -26 Q0 -20 11 -28 M-6 -42 Q0 -38 6 -44" fill="none" stroke="#E0A21E" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M-7 -4 Q-6 -30 0 -46" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
    case 'ant': return ( /* 더듬이: 꼬불 줄기 + 빛나는 동그란 끝 */
      <g>
        {[-1, 1].map((s) => (
          <g key={s} className={css.antenna}>
            <path d={`M${s * 12} 8 Q${s * 40} -20 ${s * 24} -46`} fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={s * 24} cy="-54" r="18" fill={P.glow(lighten(color, 0.3))} />
            <circle cx={s * 24} cy="-54" r="10" fill={P.ball(color, 0.6, 0.15)} stroke="currentColor" strokeWidth="3.2" />
            <circle cx={s * 24 - 3.5} cy="-57.5" r="3.2" fill="#fff" />
          </g>
        ))}
      </g>
    )
    default: { /* deer 사슴뿔: 가지 뿔 */
      const d = (s: number) => `M${s * 16} 8 Q${s * 22} -20 ${s * 40} -48 M${s * 25} -14 L${s * 48} -22 M${s * 32} -32 L${s * 22} -56`
      return (
        <g className={css.hornShine}>
          {[-1, 1].map((s) => <g key={s}><path d={d(s)} fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /><path d={d(s)} fill="none" stroke={P.tube(color)} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><path d={`M${s * 15} 2 Q${s * 20} -18 ${s * 34} -38`} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" /></g>)}
        </g>
      )
    }
  }
}

/* ---------------- 효과 그림 (효과가 켜졌을 때만) ---------------- */
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y} Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r} Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y} Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z`
function BodyFx({ kind, P }: { kind?: string; P: Paint }) {
  if (kind === 'bubbles') return <g className={css.fxBubbles}>{[[110, 210], [196, 232], [150, 176], [126, 282], [182, 292], [92, 250], [208, 196]].map(([x, y], i) => <g key={i} style={{ animationDelay: i * 0.14 + 's' }}><circle cx={x} cy={y} r={7 + (i % 3) * 3} fill={P.glow('#E6F7FF')} stroke="#9ED8F0" strokeWidth="2" /><circle cx={x - 3} cy={y - 3} r="2" fill="#fff" /></g>)}</g>
  if (kind === 'fur') return <g className={css.fxFur}>{[[88, 210], [212, 220], [118, 160], [184, 166], [150, 324], [100, 290], [204, 284]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q8 -10 0 -20 q-8 -10 0 -18`} fill="none" stroke="#C9A4E0" strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: i * 0.12 + 's' }} />)}</g>
  if (kind === 'seeds') return <g className={css.fxSeeds}>{[[-1, -1], [1, -1], [-1, 0.3], [1, 0.3], [0, 1], [-0.4, -1.2], [0.5, 0.9]].map(([dx, dy], i) => <ellipse key={i} cx={150} cy={250} rx="4" ry="6" fill="#2E2A3F" style={{ '--dx': dx * 90 + 'px', '--dy': dy * 80 + 'px', animationDelay: i * 0.08 + 's' } as CSSProperties} />)}</g>
  if (kind === 'shine') return <g className={css.fxShine}>{[[104, 196, 11], [196, 206, 9], [150, 176, 13], [120, 270, 8], [182, 282, 10], [218, 246, 7]].map(([x, y, r], i) => <g key={i} style={{ animationDelay: i * 0.12 + 's' }}><circle cx={x} cy={y} r={r * 1.8} fill={P.glow('#FFF3B0')} /><path d={spark(x, y, r)} fill="#FFF8D2" stroke="#F2B84B" strokeWidth="1.5" /></g>)}</g>
  return null
}
/** 다리 효과: 발밑에서 먼지가 폴폴 */
const Dust = ({ x, y, P }: { x: number; y: number; P: Paint }) => (
  <g className={css.dust}>{[-24, 0, 24].map((dx, i) => <circle key={i} cx={x + dx} cy={y} r={10 + (i % 2) * 4} fill={P.glow('#E8E0D2')} style={{ '--dx': dx * 0.8 + 'px', animationDelay: i * 0.07 + 's' } as CSSProperties} />)}</g>
)
/** 날개 효과: 반짝 가루가 흩날림 */
const WingDust = ({ x, y }: { x: number; y: number }) => (
  <g className={css.wingDust}>{[[-150, -40], [-120, 10], [-170, -90], [150, -40], [120, 10], [170, -90], [-90, -60], [90, -60]].map(([dx, dy], i) => <path key={i} d={spark(x + dx, y + dy, 6 + (i % 3) * 2)} fill={['#FFF3B0', '#FFFFFF', '#FFD6EA'][i % 3]} stroke="#F2C14E" strokeWidth="1" style={{ animationDelay: i * 0.11 + 's' }} />)}</g>
)

/* ---------------- 합친 괴물 ---------------- */
export type Phase = 'idle' | 'build' | 'show' | 'still'
export type Fx = Partial<Record<Slot, boolean>>
/* 어깨·날개 뿌리 자리 (몸통 중심 기준) */
const SHOULDER = { dx: 74, dy: -16 }
const WING_ROOT = { dx: 42, dy: -44 }

export function Monster({ pick, color, phase = 'idle', fx = {}, ghost = false, focus, onPart, className, style, parts = PARTS, children, x, y, width, height }: {
  pick: Pick; color?: string; phase?: Phase; fx?: Fx; ghost?: boolean; focus?: Slot | null
  onPart?: (slot: Slot) => void; className?: string; style?: CSSProperties; parts?: Parts; children?: ReactNode
  /** 다른 SVG 안에 넣을 때 (상상도화지 「내 괴물」 스티커) */
  x?: number; y?: number; width?: number; height?: number
}) {
  const uid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const P = new Paint(uid)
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
  const cx = so.back.x, cy = 234
  const footY = so.hip.y - 6 + 74 * ls
  const tap = (s: Slot) => onPart ? { onPointerDown: (e: RPE) => { e.stopPropagation(); onPart(s) }, style: { cursor: 'pointer' } } : {}
  const dash = { fill: 'none', stroke: '#9AA3C4', strokeWidth: 4, strokeDasharray: '10 9', strokeLinecap: 'round' as const }
  const ring = (s: Slot) => (focus === s ? css.focusGhost : css.ghost)

  const fxCls = SLOTS.map((s) => fx[s] && partOf(s, pick[s], parts)?.fx && css['fx_' + partOf(s, pick[s], parts)!.fx])
  const cls = [css.mon, css['ph_' + phase], ...fxCls, fx.wing && !fx.leg && css.flyUp, className].filter(Boolean).join(' ')
  const side = (s: number, dx: number, dy: number, node: ReactNode, inner: string, k = 1) => (
    <g key={s} transform={`translate(${cx + s * dx} ${cy + dy}) scale(${(s < 0 ? 1 : -1) * k} ${k})`}><g className={inner}>{node}</g></g>
  )
  const art = (
    <g className={css.whole}>
      {/* 날개 (몸 뒤, 등 위쪽에서 위·바깥으로) */}
      {wing ? (
        <g className={css.inWing} {...tap('wing')}>{[-1, 1].map((s) => side(s, WING_ROOT.dx, WING_ROOT.dy, <Wing id={wing.id} color={wing.color} P={P} />, css.wing, 0.8))}</g>
      ) : ghost && <g className={ring('wing')}>{[-1, 1].map((s) => <path key={s} transform={`translate(${cx + s * WING_ROOT.dx} ${cy + WING_ROOT.dy}) scale(${-s} 1)`} d="M0 0 Q-60 -90 -150 -90 Q-130 -30 0 0Z" {...dash} opacity=".6" />)}</g>}

      {/* 다리 */}
      {leg ? (
        <g className={css.inLeg} {...tap('leg')}>
          {[-1, 1].map((s) => <g key={s} transform={`translate(${so.hip.x + s * so.hip.w * 0.27} ${so.hip.y - 6}) scale(${s * ls} ${ls})`}><g className={css.leg}><Leg id={leg.id} color={leg.color} P={P} /></g></g>)}
        </g>
      ) : ghost && <g className={ring('leg')}>{[-1, 1].map((s) => <rect key={s} x={so.hip.x + s * so.hip.w * 0.27 - 14} y={so.hip.y - 4} width="28" height="70" rx="14" {...dash} />)}</g>}

      {/* 몸통 + 이음새 */}
      {body ? (
        <g className={css.inBody} {...tap('body')}>
          <g className={css.belly}><Body part={body} fill={bodyFill} P={P} /></g>
          {fx.body && <BodyFx kind={body.fx} P={P} />}
          {leg && <Seam kind={body.seam} x={so.hip.x} y={so.hip.y} w={so.hip.w} fill={bodyFill} P={P} />}
          {head && <Seam kind={body.seam} x={so.neck.x} y={so.neck.y} w={so.neck.w} fill={bodyFill} P={P} />}
        </g>
      ) : ghost && <ellipse cx="150" cy="234" rx="86" ry="90" {...dash} className={ring('body')} />}

      {/* 팔 (몸 옆구리, 몸 앞에서 아래로) */}
      {arm ? (
        <g className={css.inArm} {...tap('arm')}>
          {side(-1, SHOULDER.dx, SHOULDER.dy, <Arm id={arm.id} color={arm.color} P={P} />, css.arm + ' ' + css.armL)}
          {side(1, SHOULDER.dx, SHOULDER.dy, <Arm id={arm.id} color={arm.color} P={P} />, css.arm + ' ' + css.armR)}
          {fx.arm && arm.fx === 'wave' && <g className={css.waveArcs}>{[0, 1, 2].map((i) => <path key={i} d={`M${cx - SHOULDER.dx - 70 - i * 10} ${cy + 20 - i * 6} q-10 16 0 32`} fill="none" stroke="#B9A6E8" strokeWidth="4" strokeLinecap="round" style={{ animationDelay: i * 0.12 + 's' }} />)}</g>}
          {fx.arm && arm.fx === 'snap' && <g className={css.snapStar}>{[-1, 1].map((s) => <path key={s} d={spark(cx + s * (SHOULDER.dx + 78), cy + 44, 14)} fill="#FFF3B0" stroke="#F2B84B" strokeWidth="2" />)}</g>}
        </g>
      ) : ghost && <g className={ring('arm')}>{[-1, 1].map((s) => <rect key={s} x={cx + s * (SHOULDER.dx + 22) - 16} y={cy + SHOULDER.dy + 10} width="32" height="56" rx="16" {...dash} />)}</g>}

      {/* 머리 + 뿔 */}
      {head ? (
        <g className={css.inHead}><g transform={`translate(${so.neck.x} ${so.neck.y + 8}) scale(${hs})`}>
          <g className={css.headBob}>
            <g {...tap('head')}><Head id={head.id} fill={headFill} P={P} /></g>
            {horn && <g className={css.inHorn} {...tap('horn')}><g transform={`translate(0 ${headTop + 10})`}>
              {fx.horn && horn.fx === 'shine' && <circle cx="0" cy="-26" r="48" fill={P.glow('#FFF0A8')} className={css.hornHalo} />}
              <Horn id={horn.id} color={horn.color} P={P} />
              {fx.horn && <g className={css.hornSparks}>{[[-40, -50], [38, -62], [0, -84], [-24, -20], [30, -14]].map(([x2, y2], i) => <path key={i} d={spark(x2, y2, 8)} fill="#FFF8D2" stroke="#F2B84B" strokeWidth="1.4" style={{ animationDelay: i * 0.13 + 's' }} />)}</g>}
            </g></g>}
            {fx.horn && horn?.fx === 'rainbow' && (
              <g transform={`translate(0 ${headTop - 18})`}><g className={css.rainbowArc}>
                {['#FFB7B2', '#FFDAC1', '#FFF5BA', '#B5EAD7', '#C7CEEA'].map((c, i) => <path key={c} d={`M${-78 + i * 9} 0 A${78 - i * 9} ${78 - i * 9} 0 0 1 ${78 - i * 9} 0`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" />)}
              </g></g>
            )}
          </g>
        </g></g>
      ) : ghost && <circle cx={so.neck.x} cy={so.neck.y - 52} r="56" {...dash} className={ring('head')} />}
      {ghost && head && !horn && <g transform={`translate(${so.neck.x} ${so.neck.y + 8 + (headTop + 4) * hs})`} className={ring('horn')}><path d="M-38 0 Q-36 -30 -26 -36 M38 0 Q36 -30 26 -36" {...dash} opacity=".6" /></g>}
      {fx.leg && leg && <Dust x={cx} y={footY} P={P} />}
      {fx.wing && wing && <WingDust x={cx} y={cy - 40} />}
      {children}
    </g>
  )
  return (
    <svg viewBox="-30 -70 360 490" className={cls} style={{ color: lineOf(bodyFill), ...(width !== undefined ? { ...style, width, height } : style) }} aria-hidden="true" x={x} y={y} width={width} height={height} data-raw="">
      {/* 바닥 그림자 (몸이 뛰어도 땅에 남음) */}
      {leg && <ellipse cx={cx} cy={footY + 2} rx={70} ry={10} fill="#2A2740" opacity=".12" className={css.shadow} />}
      {art}
      <Defs P={P} />
    </svg>
  )
}

/* 부품 카드 그림 (부품 하나만) — 카드에 꽉 차게, 빛 받는 입체로 */
export function PartIcon({ slot, id, color, parts = PARTS }: { slot: Slot; id: string; color?: string; parts?: Parts }) {
  const uid = 'p' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const P = new Paint(uid)
  const p = partOf(slot, id, parts)
  if (!p) return null
  const fillHead = color ? mix(color, '#ffffff', 0.25) : p.color
  const st = { color: lineOf(color ?? p.color) }
  let vb = '', node: ReactNode = null
  switch (slot) {
    case 'head': vb = '-82 -150 164 164'; node = <Head id={id} fill={fillHead} P={P} />; break
    case 'body': vb = '58 136 184 196'; node = <Body part={p} fill={color ?? p.color} P={P} />; break
    case 'leg': vb = '-62 -12 124 96'; node = [-1, 1].map((s) => <g key={s} transform={`translate(${s * 28} 0) scale(${s} 1)`}><Leg id={id} color={p.color} P={P} /></g>); break
    case 'arm': vb = '-96 -16 116 112'; node = <Arm id={id} color={p.color} P={P} />; break
    case 'wing': vb = '-168 -128 184 164'; node = <Wing id={id} color={p.color} P={P} />; break
    default: vb = '-62 -72 124 84'; node = <Horn id={id} color={p.color} P={P} />
  }
  return <svg viewBox={vb} aria-hidden="true" style={st} data-raw="">{node}<Defs P={P} /></svg>
}

export const ALL_SLOTS = SLOTS
