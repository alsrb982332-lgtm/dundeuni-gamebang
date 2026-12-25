import type { CSSProperties } from 'react'
import { PALETTE } from './art/Art'
import { LiveFriend } from './actor/Live'
import { useFace } from './face'
import { useSettings, type Role } from './settings'
import { roomKid } from './room'
import css from './faceBuddy.module.css'

/* 18차-B: 내 얼굴 친구 — 부모가 넣은 아이 얼굴 사진을 동그란 머리로, 아바타 색 몸통에 얹은 캐릭터
   사진이 없으면 아바타 동물 친구(Friend) 그대로 */
export function FaceBuddy({ kid = roomKid(), mood = 'happy', className, style }: { kid?: Role; mood?: 'happy' | 'cheer'; className?: string; style?: CSSProperties }) {
  const s = useSettings()
  const url = useFace(kid)
  const a = s.avatars[kid]
  const col = PALETTE[a.color]
  if (!url) return <LiveFriend kind={a.kind} color={col} mood={mood === 'cheer' ? 'happy' : mood} wave={mood === 'cheer'} className={className} style={style} />
  return (
    <svg viewBox="0 0 140 170" className={[css.buddy, mood === 'cheer' ? css.cheer : '', className].join(' ')} style={style} aria-hidden="true">
      <defs><clipPath id={`fb-${kid}`}><circle cx="70" cy="58" r="50" /></clipPath></defs>
      {/* 팔 */}
      <g className={css.armL}><path d="M46 120 L18 94" stroke={col.d} strokeWidth="16" strokeLinecap="round" /><circle cx="18" cy="94" r="11" fill={col.b} stroke={col.d} strokeWidth="3" /></g>
      <g className={css.armR}><path d="M94 120 L122 94" stroke={col.d} strokeWidth="16" strokeLinecap="round" /><circle cx="122" cy="94" r="11" fill={col.b} stroke={col.d} strokeWidth="3" /></g>
      {/* 몸통 */}
      <path d="M34 168 Q30 108 70 104 Q110 108 106 168 Z" fill={col.b} stroke={col.d} strokeWidth="3" />
      <path d="M58 124 L70 134 L82 124" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* 얼굴 사진 */}
      <circle cx="70" cy="58" r="54" fill="#fff" stroke={col.d} strokeWidth="4" />
      <image href={url} x="20" y="8" width="100" height="100" clipPath={`url(#fb-${kid})`} preserveAspectRatio="xMidYMid slice" />
    </svg>
  )
}
