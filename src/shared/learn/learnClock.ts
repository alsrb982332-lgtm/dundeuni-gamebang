/* 19차 4-5 「하루 양」: 학습 놀이(한글 마을·수·생각 놀이터·영어 마을·오늘 하면 재밌는 놀이)를 한 시간을 하루 단위로 셈.
   15분이 넘으면 한 판이 끝날 때 든든이가 하품하며 「오늘 배움은 충분해!」 — 하루 한 번, 막지는 않음. 연속 며칠·밀린 개수는 보여 주지 않음 */
import { useEffect } from 'react'
import { createStore, todayKey } from '../storage'

export const LEARN_ENOUGH_MS = 15 * 60 * 1000
const clock = createStore<{ version: 1; day: string; ms: number; yawned: boolean }>('learnClock', { version: 1, day: '', ms: 0, yawned: false })
const today = () => { const c = clock.get(); return c.day === todayKey() ? c : { version: 1 as const, day: todayKey(), ms: 0, yawned: false } }

/** 학습 놀이 화면에 한 번 — 화면이 보이는 동안 15초마다 더함 */
export function useLearnClock() {
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') clock.set(() => { const c = today(); return { ...c, ms: c.ms + 15000 } }) }, 15000)
    return () => clearInterval(t)
  }, [])
}
/** 이번에 하품할 차례인가 (하루 한 번) — 부르면 그날은 끝 */
export function takeYawn(): boolean {
  const c = today()
  if (c.yawned || c.ms < LEARN_ENOUGH_MS) return false
  clock.set(() => ({ ...c, yawned: true }))
  return true
}
