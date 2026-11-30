import { useId, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { PARTS, partOf, SLOTS, type Part, type Parts, type Pick, type Slot } from './logic'
import css from './monster.module.css'

/* 괴물 그림 (오리지널 SVG) — 연결점(소켓) 방식으로 한 마리처럼 합치기
   좌표: 괴물 한 마리 = 가로 300 기준. 몸통 data 의 sockets(neck·hip·back)에 머리·다리·날개의 기준점(anchor)을 맞춤
   - 머리: 기준점 = 아래 가운데(0,0), 위로 그려짐. 크기는 목 폭(neck.w/100)에 맞춰 0.85~1.15배
   - 다리: 기준점 = 위 가운데, 엉덩이 폭(hip.w/120)에 맞춰 0.85~1.15배, 두 다리
   - 날개: 등(back)에, 뿔: 머리 위(top)
   - 그리는 순서: 날개 → 다리 → 몸통 → 이음새 띠 → 머리 → 뿔 */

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

const DEFAULT_BODY = PARTS.body[0]

/* ---------------- 머리 4종 ---------------- */
function Head({ id, fill, uid }: { id: string; fill: string; uid: string }) {
  const f = `url(#${uid}-hg)`
  const eye = (x: number, y: number, r = 7) => (
    <g className={css.eyes}><circle cx={x} cy={y} r={r} fill={OUT} /><circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.32} fill="#fff" /></g>
  )
  const cheeks = (y: number, dx: number) => (
    <><ellipse cx={-dx} cy={y} rx="9" ry="6" fill="#FF8AB8" opacity=".5" /><ellipse cx={dx} cy={y} rx="9" ry="6" fill="#FF8AB8" opacity=".5" /></>
  )
  switch (id) {
    case 'A': return (
      <g>
        <circle cx="0" cy="-58" r="58" fill={f} stroke={OUT} strokeWidth="4" />
        <g className={css.blinkEye}>
          <path d="M-15 -90 l-7 -11 M0 -94 v-12 M15 -90 l7 -11" stroke={OUT} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="-66" r="27" fill="#fff" stroke={OUT} strokeWidth="3.5" />
          <circle cx="3" cy="-62" r="13" fill={OUT} /><circle cx="8" cy="-67" r="4.5" fill="#fff" />
        </g>
        {cheeks(-34, 36)}
        <path d="M-14 -24 Q0 -12 14 -24" fill="none" stroke={OUT} strokeWidth="3.5" strokeLinecap="round" />
      </g>
    )
    case 'B': return (
      <g>
        {[-1, 1].map((s) => <g key={s}><circle cx={s * 42} cy="-94" r="13" fill={f} stroke={OUT} strokeWidth="3.5" /><circle cx={s * 42} cy="-94" r="6" fill="#F4A7C0" /></g>)}
        <ellipse cx="0" cy="-54" rx="66" ry="54" fill={f} stroke={OUT} strokeWidth="4" />
        {eye(-22, -80, 6.5)}{eye(22, -80, 6.5)}
        <ellipse cx="-10" cy="-63" rx="4" ry="3" fill={OUT} opacity=".55" /><ellipse cx="10" cy="-63" rx="4" ry="3" fill={OUT} opacity=".55" />
        <g className={css.yawnMouth}>
          <path d="M-46 -46 Q0 -40 46 -46 Q40 -4 0 -2 Q-40 -4 -46 -46Z" fill="#E9849B" stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="0" cy="-13" rx="17" ry="7" fill="#F7B8C7" />
          <rect x="-13" y="-45" width="11" height="13" rx="4" fill="#fff" stroke={OUT} strokeWidth="2.5" />
          <rect x="2" y="-45" width="11" height="13" rx="4" fill="#fff" stroke={OUT} strokeWidth="2.5" />
        </g>
      </g>
    )
    case 'C': return (
      <g>
        <circle cx="0" cy="-48" r="50" fill={f} stroke={OUT} strokeWidth="4" />
        <g className={css.curlHair}>
          {[[-46, -86, 22], [-26, -110, 24], [2, -120, 25], [30, -110, 24], [48, -86, 22], [0, -94, 20]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#8BCB6A" stroke={OUT} strokeWidth="3.5" />
          ))}
          {[[-40, -90], [-22, -114], [6, -124], [30, -112], [44, -88], [-8, -98], [14, -96]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" fill="#5FA845" />)}
        </g>
        {eye(-18, -44, 7.5)}{eye(18, -44, 7.5)}
        {cheeks(-28, 32)}
        <path d="M-11 -22 Q0 -13 11 -22" fill="none" stroke={OUT} strokeWidth="3.5" strokeLinecap="round" />
      </g>
    )
    default: { /* D 별사탕 */
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 ? 40 : 66
        return `${(Math.cos(a) * r).toFixed(1)},${(-60 + Math.sin(a) * r).toFixed(1)}`
      }).join(' ')
      const spark = (x: number, y: number) => <path d={`M${x} ${y - 9} Q${x + 2} ${y - 2} ${x + 9} ${y} Q${x + 2} ${y + 2} ${x} ${y + 9} Q${x - 2} ${y + 2} ${x - 9} ${y} Q${x - 2} ${y - 2} ${x} ${y - 9}Z`} fill="#FFF7C2" stroke="#E8B21E" strokeWidth="2" />
      return (
        <g>
          <polygon points={pts} fill={OUT} stroke={OUT} strokeWidth="20" strokeLinejoin="round" />
          <polygon points={pts} fill={f} stroke={fill} strokeWidth="12" strokeLinejoin="round" />
          {eye(-16, -64, 7)}{eye(16, -64, 7)}
          <path d="M-10 -42 Q0 -33 10 -42" fill="none" stroke={OUT} strokeWidth="3.5" strokeLinecap="round" />
          <g className={css.twinkle}>{spark(-34, -46)}{spark(34, -46)}</g>
        </g>
      )
    }
  }
}

/* ---------------- 몸통 3종 ---------------- */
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
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={fill} fillOpacity=".92" stroke={OUT} strokeWidth="4" />
        <ellipse cx="118" cy="196" rx="22" ry="34" fill="#fff" opacity=".45" transform="rotate(20 118 196)" />
        {[[176, 214, 9], [190, 252, 6], [140, 270, 7], [164, 286, 5], [116, 244, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="2" />)}
      </g>
    )
    case '2': return (
      <g>
        <path d={scallop(150, 234, 82, 84, 16, 13)} fill={fill} stroke={OUT} strokeWidth="4" strokeLinejoin="round" />
        <path d={scallop(150, 246, 46, 46, 10, 7)} fill={lighten(fill, 0.4)} />
        {[[120, 200], [180, 206], [150, 190]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q6 -8 12 0`} fill="none" stroke={darken(fill, 0.25)} strokeWidth="3" strokeLinecap="round" />)}
      </g>
    )
    default: return ( /* 3 수박 */
      <g>
        <ellipse cx="150" cy="234" rx="86" ry="90" fill={fill} stroke={OUT} strokeWidth="4" />
        {[-52, -18, 18, 52].map((dx, i) => <path key={i} d={`M${150 + dx * 0.55} 148 Q${150 + dx * 1.25} 234 ${150 + dx * 0.55} 320`} fill="none" stroke={darken(fill, 0.22)} strokeWidth="7" strokeLinecap="round" opacity=".7" />)}
        <ellipse cx="150" cy="250" rx="60" ry="60" fill="#FF9EA8" stroke="#F3F8E3" strokeWidth="8" />
        <ellipse cx="150" cy="250" rx="64" ry="64" fill="none" stroke={OUT} strokeWidth="2.5" opacity=".5" />
        {[[130, 230], [160, 222], [176, 248], [122, 258], [150, 272], [168, 280], [140, 248]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.4" ry="5.5" fill={OUT} transform={`rotate(${i * 25 - 60} ${x} ${y})`} />)}
      </g>
    )
  }
}

/* 이음새 띠: 몸통 종류를 따라감 (털 목도리 / 말랑 테두리 / 초록 껍질 띠) */
function Seam({ kind, x, y, w, fill }: { kind?: string; x: number; y: number; w: number; fill: string }) {
  if (kind === 'fur') {
    const n = Math.max(5, Math.round(w / 20))
    return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={x - w / 2 + (i + 0.5) * (w / n)} cy={y + (i % 2 ? 2 : -2)} r={w / n / 1.55} fill={lighten(fill, 0.2)} stroke={OUT} strokeWidth="3" />)}</g>
  }
  if (kind === 'melon') return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height="18" rx="9" fill="#5FB65E" stroke={OUT} strokeWidth="3" />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x - w / 2 + 10 + i * ((w - 20) / 4)} ${y - 6} v12`} stroke="#B9E6A8" strokeWidth="4" strokeLinecap="round" />)}
    </g>
  )
  return <rect x={x - w / 2} y={y - 10} width={w} height="20" rx="10" fill={lighten(fill, 0.35)} fillOpacity=".95" stroke={OUT} strokeWidth="3" />
}

/* ---------------- 다리 2종 (기준점 = 위 가운데) ---------------- */
function Leg({ id, color }: { id: string; color: string }) {
  if (id === 's') {
    const coil = 'M0 -4 C16 2 16 12 0 15 C-16 18 -16 28 0 31 C16 34 16 44 0 47 C-16 50 -16 58 0 60'
    return (
      <g>
        <path d={coil} fill="none" stroke={OUT} strokeWidth="11" strokeLinecap="round" />
        <path d={coil} fill="none" stroke="#C3CCEB" strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="0" cy="68" rx="23" ry="11" fill={color} stroke={OUT} strokeWidth="3.5" />
      </g>
    )
  }
  return (
    <g>
      <rect x="-8" y="-4" width="16" height="42" rx="7" fill="#F5A64A" stroke={OUT} strokeWidth="3.5" />
      <path d="M-31 54 Q-27 33 0 35 Q27 33 31 54 Q23 60 16 52 Q8 62 0 54 Q-8 62 -16 52 Q-23 60 -31 54Z" fill={color} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
    </g>
  )
}

/* ---------------- 뿔 · 날개 ---------------- */
function Horns({ uid }: { uid: string }) {
  const h = (s: number) => (
    <g key={s} transform={`translate(${s * 26} 6) rotate(${s * 14})`}>
      <path d="M-12 2 Q-10 -36 0 -44 Q10 -36 12 2 Z" fill={`url(#${uid}-rb)`} stroke={OUT} strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="0" cy="-42" r="5" fill="#fff" stroke={OUT} strokeWidth="2.5" />
    </g>
  )
  return <g>{h(-1)}{h(1)}</g>
}
function Wings({ uid }: { uid: string }) {
  const one = (
    <g>
      <ellipse cx="-92" cy="-40" rx="62" ry="44" transform="rotate(-20 -92 -40)" fill={`url(#${uid}-wg)`} stroke={OUT} strokeWidth="3.5" />
      <ellipse cx="-74" cy="30" rx="38" ry="30" transform="rotate(22 -74 30)" fill={`url(#${uid}-wg)`} stroke={OUT} strokeWidth="3.5" />
      <circle cx="-104" cy="-46" r="11" fill="#fff" opacity=".7" /><circle cx="-76" cy="-30" r="6" fill="#fff" opacity=".7" /><circle cx="-78" cy="32" r="7" fill="#fff" opacity=".7" />
    </g>
  )
  return (
    <g>
      <g className={css.wing}>{one}</g>
      <g transform="scale(-1 1)"><g className={css.wing}>{one}</g></g>
    </g>
  )
}

/* ---------------- 효과 입자 ---------------- */
function BodyFx({ kind }: { kind?: string }) {
  if (kind === 'bubbles') return <g className={css.fxBubbles}>{[[110, 200], [196, 230], [150, 170], [126, 280], [180, 290]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6 + (i % 3) * 3} fill="#fff" fillOpacity=".5" stroke="#9ED8F0" strokeWidth="2.5" style={{ animationDelay: i * 0.18 + 's' }} />)}</g>
  if (kind === 'fur') return <g className={css.fxFur}>{[[90, 210], [210, 220], [120, 160], [184, 168], [150, 320]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q8 -10 0 -20 q-8 -10 0 -18`} fill="none" stroke="#C9A4E0" strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: i * 0.15 + 's' }} />)}</g>
  if (kind === 'seeds') return <g className={css.fxSeeds}>{[[-1, -1], [1, -1], [-1, 0.3], [1, 0.3], [0, 1]].map(([dx, dy], i) => <ellipse key={i} cx={150} cy={250} rx="4" ry="6" fill={OUT} style={{ '--dx': dx * 90 + 'px', '--dy': dy * 80 + 'px', animationDelay: i * 0.1 + 's' } as CSSProperties} />)}</g>
  return null
}

/* ---------------- 합친 괴물 ---------------- */
export type Phase = 'idle' | 'build' | 'show' | 'still'
export type Fx = { head?: boolean; body?: boolean; leg?: boolean; extra?: boolean }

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
  const extra = partOf('extra', pick.extra, parts)
  const so = (body ?? DEFAULT_BODY).sockets!
  const bodyFill = color ?? (body ?? DEFAULT_BODY).color
  const headFill = head ? (color ? mix(color, '#ffffff', 0.25) : head.color) : '#fff'
  const hs = clamp(so.neck.w / 100, 0.85, 1.15)
  const ls = clamp(so.hip.w / 120, 0.85, 1.15)
  const headTop = (head?.top ?? -116)
  const tap = (s: Slot) => onPart ? { onPointerDown: (e: RPE) => { e.stopPropagation(); onPart(s) }, style: { cursor: 'pointer' } } : {}
  const dash = { fill: 'none', stroke: '#9AA3C4', strokeWidth: 4, strokeDasharray: '10 9', strokeLinecap: 'round' as const }
  const ring = (s: Slot) => (focus === s ? css.focusGhost : css.ghost)

  const cls = [css.mon, css['ph_' + phase], fx.head && head?.fx && css['fx_' + head.fx], fx.leg && leg?.fx && css['fx_' + leg.fx], fx.extra && extra?.fx && css['fx_' + extra.fx], className].filter(Boolean).join(' ')
  return (
    <svg viewBox="-30 -70 360 490" className={cls} style={width !== undefined ? { ...style, width, height } : style} aria-hidden="true" x={x} y={y} width={width} height={height}>
      <defs>
        <linearGradient id={`${uid}-hg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={headFill} /><stop offset=".86" stopColor={headFill} /><stop offset="1" stopColor={mix(headFill, bodyFill, 0.55)} />
        </linearGradient>
        <linearGradient id={`${uid}-rb`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFB7B2" /><stop offset=".3" stopColor="#FFDAC1" /><stop offset=".5" stopColor="#FFF5BA" /><stop offset=".72" stopColor="#B5EAD7" /><stop offset="1" stopColor="#C7CEEA" />
        </linearGradient>
        <radialGradient id={`${uid}-wg`} cx=".7" cy=".5" r=".8">
          <stop offset="0" stopColor="#FFE3F4" /><stop offset=".6" stopColor={extra?.color ?? '#F6C6EA'} /><stop offset="1" stopColor="#CDB8F2" />
        </radialGradient>
      </defs>
      <g className={css.whole}>
        {/* 날개 (뒤) */}
        {extra?.id === 'b' && <g className={css.inExtra} {...tap('extra')}><g transform={`translate(${so.back.x} ${so.back.y})`}><Wings uid={uid} /></g></g>}
        {ghost && !extra && <g transform={`translate(${so.back.x} ${so.back.y})`} className={ring('extra')}><ellipse cx="-96" cy="-30" rx="40" ry="30" {...dash} opacity=".5" /><ellipse cx="96" cy="-30" rx="40" ry="30" {...dash} opacity=".5" /></g>}

        {/* 다리 */}
        {leg ? (
          <g className={css.inLeg} {...tap('leg')}>
            {[-1, 1].map((s) => <g key={s} transform={`translate(${so.hip.x + s * so.hip.w * 0.27} ${so.hip.y - 6}) scale(${ls})`}><Leg id={leg.id} color={leg.color} /></g>)}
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
            {extra?.id === 'r' && <g className={css.inExtra} {...tap('extra')}><g transform={`translate(0 ${headTop + 10})`}><Horns uid={uid} /></g></g>}
            {fx.extra && extra?.fx === 'rainbow' && (
              <g transform={`translate(0 ${headTop - 18})`}><g className={css.rainbowArc}>
                {['#FFB7B2', '#FFF5BA', '#B5EAD7', '#C7CEEA'].map((c, i) => <path key={c} d={`M${-70 + i * 9} 0 A${70 - i * 9} ${70 - i * 9} 0 0 1 ${70 - i * 9} 0`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" />)}
              </g></g>
            )}
          </g></g>
        ) : ghost && <circle cx={so.neck.x} cy={so.neck.y - 52} r="56" {...dash} className={ring('head')} />}
        {ghost && head && !extra && <g transform={`translate(${so.neck.x} ${so.neck.y + 8 + (headTop + 4) * hs})`} className={ring('extra')}><path d="M-38 0 Q-36 -30 -26 -36 M38 0 Q36 -30 26 -36" {...dash} opacity=".6" /></g>}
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
  const defs = (
    <defs>
      <linearGradient id={`${uid}-hg`}><stop offset="0" stopColor={fillHead} /></linearGradient>
      <linearGradient id={`${uid}-rb`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FFB7B2" /><stop offset=".3" stopColor="#FFDAC1" /><stop offset=".5" stopColor="#FFF5BA" /><stop offset=".72" stopColor="#B5EAD7" /><stop offset="1" stopColor="#C7CEEA" /></linearGradient>
      <radialGradient id={`${uid}-wg`} cx=".7" cy=".5" r=".8"><stop offset="0" stopColor="#FFE3F4" /><stop offset=".6" stopColor={p.color} /><stop offset="1" stopColor="#CDB8F2" /></radialGradient>
    </defs>
  )
  if (slot === 'head') return <svg viewBox="-80 -142 160 156" aria-hidden="true">{defs}<Head id={id} fill={fillHead} uid={uid} /></svg>
  if (slot === 'body') return <svg viewBox="56 132 188 196" aria-hidden="true">{defs}<Body part={p} fill={color ?? p.color} /></svg>
  if (slot === 'leg') return <svg viewBox="-64 -10 128 96" aria-hidden="true">{defs}{[-1, 1].map((s) => <g key={s} transform={`translate(${s * 30} 0)`}><Leg id={id} color={p.color} /></g>)}</svg>
  if (id === 'r') return <svg viewBox="-56 -62 112 76" aria-hidden="true">{defs}<g transform="translate(0 8)"><Horns uid={uid} /></g></svg>
  return <svg viewBox="-170 -100 340 180" aria-hidden="true">{defs}<Wings uid={uid} /></svg>
}

export const ALL_SLOTS = SLOTS
