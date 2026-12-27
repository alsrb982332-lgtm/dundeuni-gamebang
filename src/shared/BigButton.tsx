import type { CSSProperties, ReactNode } from 'react'
import { Tap } from './Tap'
import css from './shared.module.css'

/* 유아용 큰 버튼 (최소 96px, coop 이면 120px) */
export function BigButton({ children, onTap, soft, coop, bounce, className, style, label }: {
  children: ReactNode; onTap: () => void; soft?: boolean; coop?: boolean; bounce?: boolean; className?: string; style?: CSSProperties; label?: string
}) {
  const cls = [css.big, soft && css.soft, coop && css.coop, bounce && css.bounce, className].filter(Boolean).join(' ')
  return <Tap className={cls} style={style} aria-label={label} onTap={() => onTap()}>{children}</Tap>
}

/* 큰 그림 카드 (글자는 보조) */
export function Card({ art, label, onTap, glow, dim, badge, className, style, today }: {
  art: ReactNode; label: string; onTap: () => void; glow?: boolean; dim?: boolean; badge?: ReactNode; className?: string; style?: CSSProperties
  /** 18차 7번: 오늘 한 놀이 — 부드러운 노란 별 */
  today?: boolean
}) {
  const cls = [css.card, glow && css.glow, dim && css.dim, today && css.today, className].filter(Boolean).join(' ')
  return (
    <Tap className={cls} style={style} aria-label={label} onTap={() => onTap()}>
      <span className={css.cardArt}>{art}</span>
      <span className={css.cardLabel}>{label}</span>
      {badge && <span className={css.badge}>{badge}</span>}
      {today && !badge && <span className={css.todayStar} aria-label="오늘 했어요"><svg viewBox="-30 -30 60 60" aria-hidden="true" data-raw=""><defs><radialGradient id="ddTodayG" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#FFFBE0" /><stop offset=".5" stopColor="#FFE27A" /><stop offset="1" stopColor="#F5B83D" /></radialGradient></defs><path d="M0 -24 L7 -8 L24 -7 L11 5 L15 22 L0 13 L-15 22 L-11 5 L-24 -7 L-7 -8 Z" fill="url(#ddTodayG)" stroke="#E9A92F" strokeWidth="2.5" strokeLinejoin="round" /><ellipse cx="-6" cy="-6" rx="5" ry="3" fill="#fff" opacity=".7" transform="rotate(-30 -6 -6)" /></svg></span>}
    </Tap>
  )
}
