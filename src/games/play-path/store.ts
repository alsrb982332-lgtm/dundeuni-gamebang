import { createStore, todayKey } from '../../shared/storage'
import { growMyDino } from '../../shared/myDino'
import { isBabyRoom } from '../../shared/room'

/* 17차 C-2 「오늘의 놀이 길」 (동생 방 — dundeuni:dong:playPath): 말 → 수·모양 → 공룡, 5분쯤. 안 해도 아무것도 막지 않음, 연속 기록 없음 */
export type PathState = { version: 1; day: string; step: number }
export const PATH_PICS = ['🐶', '🍪', '🦕']
/** 24차: 메인 띠에서 그림 아래 이름 (말놀이 · 수 놀이 · 공룡 놀이) */
export const PATH_LABELS = ['말놀이', '숫자 놀이', '공룡 놀이']
export const pathStore = createStore<PathState>('playPath', { version: 1, day: '', step: 0 })
export const pathStep = (s = pathStore.get(), now = new Date()) => (s.day === todayKey(now) ? s.step : 0)
export const pathDone = (s = pathStore.get(), now = new Date()) => pathStep(s, now) >= PATH_PICS.length
/** 한 칸 끝. 세 칸을 다 하면 내 공룡이 자람 (하루 한 번) */
export function pathNext(from: number) {
  if (pathStep() !== from) return
  pathStore.set({ version: 1, day: todayKey(), step: from + 1 })
  if (from + 1 >= PATH_PICS.length) growMyDino('learn')
}
/* 셋째 칸은 공룡나라에서 한 판 — 복사본이 한 판을 끝내면 window.parent.ddGrow('dino') 를 부름 */
if (typeof window !== 'undefined' && isBabyRoom()) {
  const w = window as unknown as { ddGrow?: (s: string) => number }
  const old = w.ddGrow
  w.ddGrow = (s) => { const n = old?.(s) ?? 0; if (s === 'dino') pathNext(2); return n }
}
