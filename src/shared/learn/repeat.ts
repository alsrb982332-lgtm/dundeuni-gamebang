/* 19차 4-5 「같은 기술은 다른 놀이로」: 놀이터에서 같은 놀이를 이어서 두 판 했으면, 세 번째로 고를 때 막지 않고
   같은 묶음(같은 기술 영역)의 다른 놀이 카드를 옆에서 반짝여 권함 */
import { createStore, todayKey } from '../storage'

const rec = createStore<{ version: 1; day: string; last: string[] }>('playRepeat', { version: 1, day: '', last: [] })
export function notePlay(id: string) {
  const d = todayKey()
  rec.set((r) => ({ version: 1, day: d, last: [...(r.day === d ? r.last : []), id].slice(-3) }))
}
/** 이어서 두 판 한 놀이가 있으면 → 같은 묶음 안에서 권할 다른 놀이 */
export function suggestOther(group: string[]): string | undefined {
  const r = rec.get()
  if (r.day !== todayKey() || r.last.length < 2) return undefined
  const a = r.last[r.last.length - 1], b = r.last[r.last.length - 2]
  if (a !== b || !group.includes(a)) return undefined
  return group[(group.indexOf(a) + 1) % group.length]
}
