import { useId } from 'react'
import css from './ambient.module.css'

/* 첫 화면 배경 장식 (19차 B) — 예전엔 이모지(⭐🦕☀️…)가 흐리게 둥둥. 이제 그린 배경:
   흘러가는 솜구름 + 둥실 떠오르는 빛 방울(보케) + 차례로 반짝이는 별빛. transform·opacity 만, 천천히. 그림 변환이 손대지 않게 data-raw */
const ORBS = [[40, 120, 26, '#FFD6E8'], [330, 80, 34, '#D6ECFF'], [300, 420, 22, '#FFF0B8'], [70, 520, 30, '#DDF7E6'], [210, 260, 18, '#EAD9FF'], [360, 620, 24, '#FFE0CC'], [150, 680, 20, '#D6ECFF']] as const
const STARS = [[70, 60, 10], [250, 40, 7], [370, 200, 9], [30, 330, 7], [180, 560, 8], [340, 520, 11], [110, 430, 6], [260, 700, 9]] as const

export function AmbientSky({ className, tint = '#FFE27A' }: { className?: string; tint?: string }) {
  const id = 'am' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice" className={[css.sky, className].filter(Boolean).join(' ')} aria-hidden="true" data-raw="">
      <defs>
        {ORBS.map(([, , , c], i) => (
          <radialGradient key={i} id={id + 'o' + i}><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor={c} stopOpacity=".75" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
        ))}
        <radialGradient id={id + 'g'}><stop offset="0" stopColor={tint} stopOpacity=".55" /><stop offset="1" stopColor={tint} stopOpacity="0" /></radialGradient>
        <linearGradient id={id + 'c'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#EEF3FB" /></linearGradient>
      </defs>
      {[[60, 170, 0.9, 70], [300, 330, 0.7, 95], [120, 610, 0.8, 85]].map(([x, y, s, d], i) => (
        <g key={'c' + i} className={css.drift} style={{ animationDuration: d + 's', animationDelay: -i * 23 + 's' }}>
          <g transform={`translate(${x} ${y}) scale(${s})`} opacity=".85">
            <path d="M-52 14 C-66 14 -66 -8 -48 -8 C-46 -28 -18 -32 -8 -16 C0 -34 34 -30 34 -8 C52 -10 58 14 40 14Z" fill={`url(#${id}c)`} />
            <ellipse cx="-20" cy="-14" rx="12" ry="5" fill="#fff" />
          </g>
        </g>
      ))}
      {ORBS.map(([x, y, r], i) => (
        <g key={'o' + i} transform={`translate(${x} ${y})`}>
          <circle r={r} fill={`url(#${id}o${i})`} className={css.orb} style={{ animationDelay: -i * 1.7 + 's', animationDuration: 7 + (i % 3) * 2 + 's' }} />
        </g>
      ))}
      {STARS.map(([x, y, s], i) => (
        <g key={'s' + i} transform={`translate(${x} ${y})`}>
          <g className={css.star} style={{ animationDelay: -i * 0.65 + 's' }}>
            <circle r={s * 2} fill={`url(#${id}g)`} />
            <path d={`M0 ${-s} Q${s * 0.15} ${-s * 0.15} ${s} 0 Q${s * 0.15} ${s * 0.15} 0 ${s} Q${-s * 0.15} ${s * 0.15} ${-s} 0 Q${-s * 0.15} ${-s * 0.15} 0 ${-s}Z`} fill="#FFFBEA" stroke={tint} strokeWidth=".8" />
            <circle r={s * 0.2} fill="#fff" />
          </g>
        </g>
      ))}
    </svg>
  )
}
