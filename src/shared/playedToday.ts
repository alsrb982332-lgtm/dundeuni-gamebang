import { createStore, todayKey } from './storage'

/* 18차 7번: 오늘 한 놀이 = 메인 카드에 부드러운 노란 별 (숫자·연속 기록 없음, 회색으로 바꾸지 않음)
   한 판을 끝냄(큰 축하) 또는 열린 놀이를 3분 · 저장은 방마다 dundeuni:<방>:playedToday, 자정이 지나면 메인을 볼 때 비어 보임 */
export const playedStore = createStore<{ version: 1; day: string; games: string[] }>('playedToday', { version: 1, day: '', games: [] })
export const curGame = () => { const m = location.hash.match(/^#\/play\/([^/?#]+)/); return m ? decodeURIComponent(m[1]) : null }
export function markPlayed(id: string | null = curGame()) {
  if (!id) return
  const d = todayKey(), s = playedStore.get()
  const games = s.day === d ? s.games : []
  if (games.includes(id)) return
  playedStore.set({ version: 1, day: d, games: [...games, id] })
}
export const playedToday = (): string[] => { const s = playedStore.get(); return s.day === todayKey() ? s.games : [] }
/** 열린 놀이 3분 (자리에 있는 시간만 — PlayClock 이 1초마다) */
const secs = new Map<string, number>()
export function tickPlayed(id: string | null, step = 1) {
  if (!id) return
  const n = (secs.get(id) ?? 0) + step
  secs.set(id, n)
  if (n >= 180) markPlayed(id)
}
