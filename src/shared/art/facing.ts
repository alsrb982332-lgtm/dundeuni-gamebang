import DATA from './facing.json'
import { keyOf } from './pics'

/* 21차 1-3: 움직이는 쪽과 그림이 보는 쪽이 다르면 뒤집기 — 뒷걸음으로 가는 그림이 없게. 표는 facing.json 하나 */
export type Dir = 'left' | 'right'
const L = new Set(DATA.left.map(keyOf)), R = new Set(DATA.right.map(keyOf)), K = new Set(DATA.keep.map(keyOf))
export const facingOf = (e: string): Dir | null => { const k = keyOf(e); return L.has(k) ? 'left' : R.has(k) ? 'right' : null }
/** e 가 dir 쪽으로 갈 때 좌우로 뒤집어야 하나 */
export const flipFor = (e: string, dir: Dir) => { const f = facingOf(e); return !!f && f !== dir && !K.has(keyOf(e)) }
