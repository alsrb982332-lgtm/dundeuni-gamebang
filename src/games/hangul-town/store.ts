import { createStore, todayKey } from '../../shared/storage'

/* 13번 B 한글 마을 기록 (dundeuni:<방>:hangulTown) — 글자 공장·받침 다리 판 수, 문장 사다리 칸, 오늘 다녀온 집 */
export type HouseId = 'write' | 'market' | 'expr' | 'factory' | 'bridge' | 'train' | 'pond' | 'errand'
export type HTState = { version: 1; factory: number; bridge: number; trainLv: number; trainOk: number; today: { day: string; done: HouseId[] } }
export const htStore = createStore<HTState>('hangulTown', { version: 1, factory: 0, bridge: 0, trainLv: 1, trainOk: 0, today: { day: '', done: [] } })
export const doneToday = (s = htStore.get()) => (s.today.day === todayKey() ? s.today.done : [])
export function markHouse(h: HouseId) {
  const day = todayKey()
  htStore.set((s) => { const d = s.today.day === day ? s.today.done : []; return { ...s, today: { day, done: d.includes(h) ? d : [...d, h] } } })
}
