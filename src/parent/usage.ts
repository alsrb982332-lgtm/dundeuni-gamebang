import { createStore, todayKey } from '../shared/storage'

/* 놀이 기록 (dundeuni:usage) — 12차 (2026-12-07)
   부모 설정 맨 위 「어떤 놀이를 많이 했을까?」: 게임마다 연 횟수·논 시간·마지막으로 한 날·최근 7일
   (잘 안 하는 놀이를 찾아 아이에게 물어보고 고치거나 빼려고)
   - 게임을 열 때(/play/<id>) 1번 — 안에 들어간 게임에서 돌아올 때는 세지 않음 (PlayClock)
   - 논 시간은 그 게임 화면에 있던 시간 (화면이 꺼져 있으면 안 셈)
   - 게임 안의 놀이(영어 마을 풍선 팡 등)는 noteUse(게임, 놀이, 이름) 로 따로 셈 → id 「게임/놀이」 */

export type GameUse = { opens: number; sec: number; last: string; days: Record<string, number>; name?: string }
export type Usage = { version: 1; since: string; games: Record<string, GameUse> }

export const usageStore = createStore<Usage>('usage', { version: 1, since: todayKey(), games: {} })

const KEEP_DAYS = 31
const blank = (): GameUse => ({ opens: 0, sec: 0, last: '', days: {} })
const prune = (days: Record<string, number>, today: string) => {
  const cut = new Date(today + 'T00:00:00')
  cut.setDate(cut.getDate() - KEEP_DAYS)
  const c = todayKey(cut)
  return Object.fromEntries(Object.entries(days).filter(([d]) => d > c))
}

/** 열었을 때 (순수 함수 — 시험용) */
export function addOpen(u: Usage, id: string, now = new Date(), name?: string): Usage {
  const day = todayKey(now)
  const g = u.games[id] ?? blank()
  const days = prune({ ...g.days, [day]: (g.days[day] ?? 0) + 1 }, day)
  return { ...u, games: { ...u.games, [id]: { ...g, opens: g.opens + 1, last: day, days, ...(name ? { name } : {}) } } }
}
export function addSec(u: Usage, id: string, sec: number, now = new Date()): Usage {
  if (sec <= 0) return u
  const g = u.games[id] ?? blank()
  return { ...u, games: { ...u.games, [id]: { ...g, sec: g.sec + sec, last: todayKey(now) } } }
}
/** 최근 n일 동안 연 횟수 */
export function recentOpens(g: GameUse | undefined, n = 7, now = new Date()) {
  if (!g) return 0
  const cut = new Date(now)
  cut.setDate(cut.getDate() - (n - 1))
  const c = todayKey(cut)
  return Object.entries(g.days).reduce((a, [d, v]) => (d >= c ? a + v : a), 0)
}

export const noteOpen = (id: string) => usageStore.set((u) => addOpen(u, id))

/** 게임 안의 놀이 한 번 (예: noteUse('english-town', 'balloon', '동물 풍선 팡')) */
export const noteUse = (game: string, sub: string, name: string) => usageStore.set((u) => addOpen(u, game + '/' + sub, new Date(), name))

/* 논 시간은 1초마다 쓰지 않고 모아 두었다가 15초마다·게임이 바뀔 때·화면이 꺼질 때 저장 */
let pendId = ''
let pendSec = 0
export function tickUse(id: string | null) {
  if (id !== pendId) flushUse()
  pendId = id ?? ''
  if (!id) return
  pendSec++
  if (pendSec >= 15) flushUse()
}
export function flushUse() {
  if (pendId && pendSec > 0) { const id = pendId, s = pendSec; usageStore.set((u) => addSec(u, id, s)) }
  pendSec = 0
}
export const resetUsage = () => usageStore.set({ version: 1, since: todayKey(), games: {} })

/** 「12분」 「1시간 5분」 */
export function minutesText(sec: number) {
  const m = Math.round(sec / 60)
  if (m < 1) return sec > 0 ? '1분 안' : '0분'
  return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`
}
