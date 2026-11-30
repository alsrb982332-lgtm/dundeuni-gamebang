import { useId, type CSSProperties } from 'react'
import css from './sparkle.module.css'

/* 반짝반짝 별 묶음 (배경 없음 — 별만 또렷하게)
   별 4개가 한 묶음, 하나씩 차례로 「뾰로롱」 반짝이고 금가루가 살살 떨어짐. 번쩍임 없이 1.6초에 한 바퀴 */
const STARS = [
  { x: 48, y: 54, s: 34 },
  { x: 90, y: 26, s: 16 },
  { x: 96, y: 84, s: 21 },
  { x: 18, y: 96, s: 13 },
]
const GLITTER = [[30, 20], [70, 12], [108, 50], [62, 100], [10, 60], [80, 64], [40, 110], [104, 108], [20, 34], [56, 30]]

const star = (s: number) => {
  const k = s * 0.13
  return `M0 ${-s} C${k} ${-k} ${k} ${-k} ${s} 0 C${k} ${k} ${k} ${k} 0 ${s} C${-k} ${k} ${-k} ${k} ${-s} 0 C${-k} ${-k} ${-k} ${-k} 0 ${-s}Z`
}

export function Sparkle({ className, style, glitter = true }: { className?: string; style?: CSSProperties; glitter?: boolean }) {
  const id = 'sp' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox="0 0 120 124" className={[css.sparkle, className].filter(Boolean).join(' ')} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={id + 'f'} cx=".5" cy=".5" r=".55">
          <stop offset="0" stopColor="#FFFFFF" /><stop offset=".35" stopColor="#FFF4B8" /><stop offset=".75" stopColor="#FFD34D" /><stop offset="1" stopColor="#F5A800" />
        </radialGradient>
        <radialGradient id={id + 'h'} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFF6C9" stopOpacity=".95" /><stop offset=".45" stopColor="#FFE27A" stopOpacity=".45" /><stop offset="1" stopColor="#FFE27A" stopOpacity="0" />
        </radialGradient>
      </defs>
      {STARS.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <g className={css.star} style={{ animationDelay: i * 0.4 + 's' }}>
            <circle r={p.s * 1.15} fill={`url(#${id}h)`} className={css.halo} />
            <path d={star(p.s)} fill={`url(#${id}f)`} stroke="#F2B400" strokeWidth={Math.max(1, p.s * 0.05)} strokeLinejoin="round" />
            <path d={star(p.s * 0.42)} fill="#fff" opacity=".9" />
          </g>
        </g>
      ))}
      {glitter && GLITTER.map(([x, y], i) => (
        <g key={'g' + i} transform={`translate(${x} ${y})`}>
          <circle r={i % 3 ? 1.8 : 2.6} fill={['#FFE27A', '#FFFFFF', '#FFC0DA'][i % 3]} className={css.glitter} style={{ animationDelay: i * 0.23 + 's' }} />
        </g>
      ))}
    </svg>
  )
}
