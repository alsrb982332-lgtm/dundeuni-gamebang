/* 18차 5번: 창은 앱 전체에서 한 번에 하나만 (배움 질문 · 쓰기 미션 · 쉬는 시간 · 잘 시간 …)
   - 창은 role="dialog" 로 그림 → 이미 떠 있으면 새 창(나중에 떠도 되는 것)은 열지 않고 버림
   - 「나중에」로 닫은 배움 질문은 그날 그 놀이에서 다시 묻지 않음 */
import { createStore, todayKey } from './storage'

/** 지금 다른 창이 떠 있나 */
export const dialogOpen = () => typeof document !== 'undefined' && !!document.querySelector('[role=dialog],[aria-modal=true]')

const skipStore = createStore<{ version: 1; day: string; games: string[] }>('popSkip', { version: 1, day: '', games: [] })
export const popSkipped = (game: string) => { const s = skipStore.get(); return s.day === todayKey() && s.games.includes(game) }
export function skipPopToday(game: string) {
  const day = todayKey()
  skipStore.set((s) => ({ version: 1, day, games: [...(s.day === day ? s.games : []), game] }))
}
