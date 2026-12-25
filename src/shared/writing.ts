import { createStore, todayKey } from './storage'
import type { Settings } from './settings'
import { ROOM } from './room'

/* 쓰기 먼저 (8차, 2026-12-03) — dundeuni:writing
   - 교육용 앱이라 쓰기가 먼저: 오늘 처음엔 따라 쓰기(한글·알파벳·숫자)를 goal 개(기본 5) 다 써야 다른 놀이가 열림
   - 다른 놀이를 everyMin 분(기본 10) 하면 다시 쓰기 차례 (goal 개 더)
   - 따라 쓰기(1단계 복사본)는 글자 하나를 다 쓰면 window.parent.ddWrote() 를 부름 → 남은 개수를 돌려줌
   - 부모 설정에서 끄거나 개수·시간을 바꿀 수 있음. 따라 쓰기를 꺼 두면 이 규칙도 쉼 */

export const WRITE_GAME = 'trace'

export type Writing = {
  version: 1
  day: string
  need: number // 다른 놀이가 열리기까지 남은 글자 수 (0 = 열림)
  otherSec: number // 열린 뒤 다른 놀이를 한 시간(초)
  today: number // 오늘 쓴 글자 수
}

export const freshWriting = (day: string, goal: number): Writing => ({ version: 1, day, need: goal, otherSec: 0, today: 0 })

/** 날짜가 바뀌면 처음부터 */
export const current = (w: Writing, goal: number, now = new Date()) => (w.day === todayKey(now) ? w : freshWriting(todayKey(now), goal))

/** 13차: 형 방은 「쓰기 미션」(src/shared/mission.ts)이 대신함 → 예전 쓰기 먼저는 동생 방(과 방 고르기 전)만 */
export const gateOn = (s: Pick<Settings, 'writeFirst' | 'gamesOff'>) => s.writeFirst && !s.gamesOff.includes(WRITE_GAME) && !ROOM /* 17차: 동생 방은 쓰기가 저절로 열리지 않음 */

/** 글자 하나 다 씀 */
export function wrote(w: Writing, goal: number, now = new Date()): Writing {
  const c = current(w, goal, now)
  const need = Math.max(0, c.need - 1)
  return { ...c, need, today: c.today + 1, otherSec: need === 0 && c.need > 0 ? 0 : c.otherSec }
}

/** 다른 놀이 화면에서 dt초 지남 → everyMin 분이 되면 다시 쓰기 차례 */
export function tickOther(w: Writing, goal: number, everyMin: number, now = new Date(), dt = 1): Writing {
  const c = current(w, goal, now)
  if (c.need > 0) return c
  const otherSec = c.otherSec + dt
  return otherSec >= everyMin * 60 ? { ...c, need: goal, otherSec: 0 } : { ...c, otherSec }
}

export const needLeft = (w: Writing, s: Pick<Settings, 'writeFirst' | 'gamesOff' | 'writeGoal'>, now = new Date()) =>
  gateOn(s) ? current(w, s.writeGoal, now).need : 0

export const writingStore = createStore<Writing>('writing', freshWriting(todayKey(), 5))
