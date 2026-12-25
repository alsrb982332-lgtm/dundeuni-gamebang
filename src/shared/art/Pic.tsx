import type { CSSProperties, ReactNode } from 'react'
import { picURL } from './pics'

/* 14차 E-3: 공통 그림 부품 — <Pic e="🥛" /> = Fluent Emoji 3D 그림 (없으면 fallback 또는 글자) */
export function Pic({ e, className, style, fallback }: { e: string; className?: string; style?: CSSProperties; fallback?: ReactNode }) {
  const u = picURL(e)
  if (u) return <img src={u} alt="" draggable={false} className={className} style={{ objectFit: 'contain', ...style }} />
  return <>{fallback ?? <span className={className} style={style}>{e}</span>}</>
}
