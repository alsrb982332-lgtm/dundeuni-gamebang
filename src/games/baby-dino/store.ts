import { createStore, raw } from '../../shared/storage'
import { ART_DINOS, growMyDino } from '../../shared/myDino'
import { pathNext } from '../play-path/store'

/* 17차 D-1: 만난 공룡 (dundeuni:dong:babyDino). 예전 아기 공룡나라 기록(dong.dino.v1)은 읽기만 하고 지우거나 고치지 않음 */
export const metStore = createStore<{ version: 1; met: number[] }>('babyDino', { version: 1, met: [] })
type Old = { met?: Record<string, unknown>; woke?: Record<string, unknown>; home?: Record<string, unknown> }
export function oldMet(): number[] {
  try {
    const s = raw.get<Old>('dino.v1', {})
    const ids = Object.keys({ ...s.met, ...s.woke, ...s.home }).map((k) => Number(k.replace(/\D/g, '')))
    return ART_DINOS.map((d) => d.no).filter((n) => ids.includes(n))
  } catch { return [] }
}
export const meet = (no: number) => { if (!metStore.get().met.includes(no)) metStore.set((s) => ({ ...s, met: [...s.met, no] })) }
/** 박물관에 나오는 공룡: 만난 순서대로 (아직 없으면 티라노·트리케라) */
export const museum = () => { const l = [...new Set([...metStore.get().met, ...oldMet()])]; return l.length ? l : [50, 71] }
/** 한 판 끝: 내 공룡이 자라고, 놀이 길의 셋째 칸도 끝 */
export const roundDone = () => { growMyDino('dino'); pathNext(2) }
