import { useId, type CSSProperties } from 'react'
import css from './sparkle.module.css'

/* 뾰로롱 반짝 마법 (배경 없음 — 별만 또렷하게)
   19차 B: 숨 쉬는 빛 + 도는 빛살 + 주인공 별 빛 번짐(렌즈 플레어) + 둘레를 도는 빛 가루 추가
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
        <linearGradient id={id + 'r'} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF3B0" stopOpacity=".8" /><stop offset="1" stopColor="#FFF3B0" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* 뒤에서 숨 쉬듯 부푸는 빛 + 천천히 도는 빛살 (주인공 별 뒤) */}
      <g transform="translate(48 54)">
        <circle r="46" fill={`url(#${id}h)`} className={css.bloom} />
        <g className={css.rays}>
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={i % 2 ? 'M-2.2 -14 L0 -40 L2.2 -14Z' : 'M-3.4 -14 L0 -56 L3.4 -14Z'} fill={`url(#${id}r)`} transform={`rotate(${i * 36})`} />
          ))}
        </g>
      </g>
      {STARS.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <g className={css.star} style={{ animationDelay: i * 0.4 + 's' }}>
            <circle r={p.s * 1.15} fill={`url(#${id}h)`} className={css.halo} />
            <path d={star(p.s)} fill={`url(#${id}f)`} stroke="#F2B400" strokeWidth={Math.max(1, p.s * 0.05)} strokeLinejoin="round" />
            <path d={star(p.s * 0.42)} fill="#fff" opacity=".9" />
            {i === 0 && <path d={star(p.s * 1.9)} fill="#FFFBE0" opacity=".35" className={css.flare} />}
          </g>
        </g>
      ))}
      {glitter && GLITTER.map(([x, y], i) => (
        <g key={'g' + i} transform={`translate(${x} ${y})`}>
          <circle r={i % 3 ? 1.8 : 2.6} fill={['#FFE27A', '#FFFFFF', '#FFC0DA'][i % 3]} className={css.glitter} style={{ animationDelay: i * 0.23 + 's' }} />
        </g>
      ))}
      {glitter && (
        <g transform="translate(48 54)">
          <g className={css.orbit}>
            {[0, 120, 240].map((a, i) => <circle key={a} r={i ? 2 : 2.8} cx={Math.cos(a * Math.PI / 180) * 38} cy={Math.sin(a * Math.PI / 180) * 30} fill={['#FFFFFF', '#FFE27A', '#BFE8FF'][i]} />)}
          </g>
        </g>
      )}
    </svg>
  )
}
