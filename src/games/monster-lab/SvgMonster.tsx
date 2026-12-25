import { useEffect, useState } from 'react'
import { thumb, thumbNow } from './draw'
import { fromOld, parseRecipe, type Recipe } from './recipe'
import { sentName } from './store'
import { ROOM } from '../../shared/room'

/* 상상도화지 스티커 자리에 새 괴물 (그림 파일 하나로 — 그림 내보내기·퍼즐에서도 그대로 보이게 data: 주소) */
const SIZE = 420
export function SvgMonster({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  const r = parseRecipe(id)
  const [u, setU] = useState(() => (r ? thumbNow(r, SIZE) : ''))
  useEffect(() => { if (!r || u) return; let on = true; void thumb(r, SIZE).then((v) => { if (on) setU(v) }); return () => { on = false } }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  return u ? <image href={u} x={x} y={y} width={size} height={size} data-monster="" /> : null
}
/** 그림 퍼즐처럼 한 번에 그려야 하는 곳: 미리 준비 */
export const warmMonsters = (ids: string[]) => Promise.all(ids.map((id) => { const r = parseRecipe(id); return r ? thumb(r, SIZE) : '' }))
export { sentName }

/** 누구 소리일까의 괴물 네 가지(머리로 나눔) → 새 모습 (형 방) */
const HEADS: Record<string, Recipe> = Object.fromEntries((['dk', 'cy', 'dn', 'li'] as const).map((head, i) => [head, { ...fromOld({ head, body: String(i + 1), leg: 'hu', arm: 'hu', wing: 'bug', horn: { dk: 'dk', cy: 'ant', dn: 'rb', li: 'deer' }[head] }, ['#FFC4AE', '#F9CFE0', '#BFE6A6', '#FFE3A3'][i]), back: null }]))
export const headRecipe = (head: string): Recipe | undefined => (ROOM === 'hyeong' ? HEADS[head] : undefined)
