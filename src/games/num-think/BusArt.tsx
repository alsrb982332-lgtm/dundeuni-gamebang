import { useId } from 'react'
import { dinoURL, dunURL, friendURL } from '../../shared/art/clay'
import css from './numthink.module.css'

/* 18차 1번: 열 칸 버스 — 옆에서 본 진짜 버스 (5자리 = 한 층 창문 5개 · 10자리 = 위층 5 + 아래층 5)
   승객은 점토 친구·공룡 그림(창문 안에 윗몸만), 빈자리는 파란 의자가 보임.
   버스 몸통만 코드로 그림(의뢰서 예외) — 점토 느낌: 둥근 모서리 · 부드러운 그라디언트 · 위쪽 빛 · 아래 그림자. data-raw 라서 그림체 변환이 건드리지 않음.
   맞히면 css.go → 「부릉!」 하고 오른쪽으로 달려 나감 */

export const RIDERS: string[] = [
  friendURL('bear', 'joy'), friendURL('rabbit', 'joy'), friendURL('chick', 'joy'), friendURL('monster', 'joy'), friendURL('maeumi', 'joy'),
  dunURL('wave'), dinoURL(71, 'happy'), dinoURL(14, 'happy'), dinoURL(50, 'happy'), dinoURL(85, 'happy'), dinoURL(23, 'happy'), dinoURL(102, 'happy'),
]

export function BusArt({ seats, riders }: { seats: 5 | 10; riders: string[] }) {
  const id = useId().replace(/:/g, '')
  const two = seats === 10
  const W = 640, top = 24, bodyH = two ? 268 : 170, H = top + bodyH + 54
  const rows = two ? [top + 22, top + 132] : [top + 26]
  const winW = 82, winH = two ? 92 : 104, x0 = 40, gap = 10
  const wheelY = top + bodyH
  return (
    <svg className={css.busArt} viewBox={`0 0 ${W} ${H}`} data-raw="" role="img" aria-label={`${seats}자리 버스에 ${riders.length}명`}>
      <defs>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE58A" /><stop offset=".55" stopColor="#F9CE45" /><stop offset="1" stopColor="#E3A92A" /></linearGradient>
        <linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E8F6FF" /><stop offset="1" stopColor="#B9DDF5" /></linearGradient>
        <radialGradient id={id + 'w'} cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#6B6F80" /><stop offset=".7" stopColor="#3E4152" /><stop offset="1" stopColor="#2C2E3B" /></radialGradient>
        <radialGradient id={id + 'h'} cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#C9CED8" /></radialGradient>
        <linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8EC3EE" /><stop offset="1" stopColor="#5D97CF" /></linearGradient>
        {rows.flatMap((y, r) => Array.from({ length: 5 }, (_, k) => <clipPath key={r * 5 + k} id={`${id}c${r * 5 + k}`}><rect x={x0 + k * (winW + gap)} y={y} width={winW} height={winH} rx="16" /></clipPath>))}
      </defs>
      <ellipse cx={W / 2} cy={wheelY + 42} rx={W * 0.44} ry="12" fill="#000" opacity=".12" />
      <g className={css.busBody}>
        {/* 몸통 */}
        <rect x="16" y={top} width={W - 40} height={bodyH} rx="34" fill={`url(#${id}b)`} stroke="#C98F1C" strokeWidth="4" />
        <rect x="30" y={top + 8} width={W - 90} height="14" rx="7" fill="#fff" opacity=".45" />
        {two && <rect x="16" y={top + 120} width={W - 40} height="8" fill="#E3A92A" opacity=".7" />}
        <rect x="16" y={wheelY - 34} width={W - 40} height="20" fill="#F08A5D" opacity=".85" />
        {/* 앞 유리 · 운전석 · 앞불 */}
        <path d={`M${W - 116} ${top + 22} h58 q18 0 18 18 v${(two ? 200 : 104) - 18} h-76 z`} fill={`url(#${id}g)`} stroke="#C98F1C" strokeWidth="3" />
        <rect x={W - 106} y={top + 34} width="12" height={two ? 170 : 74} rx="6" fill="#fff" opacity=".6" />
        <circle cx={W - 36} cy={wheelY - 50} r="12" fill="#FFF6C8" stroke="#C98F1C" strokeWidth="3" />
        <rect x="6" y={wheelY - 52} width="16" height="22" rx="6" fill="#F07F6B" />
        {/* 창문 + 승객 / 빈 의자 */}
        {rows.flatMap((y, r) => Array.from({ length: 5 }, (_, k) => {
          const i = r * 5 + k, x = x0 + k * (winW + gap), who = riders[i]
          return <g key={i} data-seat={who ? 'full' : 'empty'}>
            <rect x={x} y={y} width={winW} height={winH} rx="16" fill={`url(#${id}g)`} />
            <g clipPath={`url(#${id}c${i})`}>
              {who
                ? <image href={who} x={x + 3} y={y + 5} width={winW - 6} height={winH - 5} preserveAspectRatio="xMidYMax meet" className={css.rider} />
                : <g><rect x={x + 16} y={y + winH * 0.38} width={winW - 32} height={winH * 0.5} rx="12" fill={`url(#${id}s)`} /><rect x={x + 22} y={y + winH * 0.44} width={winW - 44} height="8" rx="4" fill="#fff" opacity=".45" /></g>}
            </g>
            <rect x={x} y={y} width={winW} height={winH} rx="16" fill="none" stroke="#C98F1C" strokeWidth="4" />
            <path d={`M${x + 10} ${y + 14} q8 -6 20 -6`} stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" />
          </g>
        }))}
      </g>
      {/* 바퀴 */}
      {[130, W - 150].map((cx) => <g key={cx} className={css.wheel} style={{ transformOrigin: `${cx}px ${wheelY}px` }}>
        <circle cx={cx} cy={wheelY} r="38" fill={`url(#${id}w)`} />
        <circle cx={cx} cy={wheelY} r="16" fill={`url(#${id}h)`} />
        <rect x={cx - 3} y={wheelY - 30} width="6" height="14" rx="3" fill="#8A8EA0" />
      </g>)}
      <g className={css.puff} aria-hidden="true">
        <circle cx="0" cy={wheelY - 10} r="14" fill="#fff" opacity=".9" /><circle cx="-18" cy={wheelY - 24} r="10" fill="#fff" opacity=".7" />
      </g>
    </svg>
  )
}
