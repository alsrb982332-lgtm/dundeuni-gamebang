import { describe, expect, it } from 'vitest'
import { freshWriting, gateOn, needLeft, tickOther, wrote } from './writing'
import { todayKey } from './storage'

/* 8차: 쓰기 먼저 */
const S = { writeFirst: true, gamesOff: [] as string[], writeGoal: 5 }
const now = new Date(2026, 11, 3, 10)
const day = todayKey(now)

describe('쓰기 먼저', () => {
  it('처음엔 5개 남음, 하나 쓸 때마다 줄고 0 이면 열림', () => {
    let w = freshWriting(day, 5)
    expect(needLeft(w, S, now)).toBe(5)
    for (let i = 0; i < 4; i++) w = wrote(w, 5, now)
    expect(needLeft(w, S, now)).toBe(1)
    w = wrote(w, 5, now)
    expect(needLeft(w, S, now)).toBe(0)
    w = wrote(w, 5, now)
    expect(w.need).toBe(0)
    expect(w.today).toBe(6)
  })

  it('열린 뒤 다른 놀이 10분 → 다시 5개', () => {
    let w = { ...freshWriting(day, 5), need: 0 }
    w = tickOther(w, 5, 10, now, 599)
    expect(w.need).toBe(0)
    w = tickOther(w, 5, 10, now, 1)
    expect(w.need).toBe(5)
    expect(w.otherSec).toBe(0)
    /* 잠긴 동안은 시간을 안 셈 */
    expect(tickOther(w, 5, 10, now, 100).otherSec).toBe(0)
  })

  it('날짜가 바뀌면 처음부터, 끄거나 따라 쓰기를 숨기면 규칙도 쉼', () => {
    const old = { ...freshWriting('2026-12-01', 5), need: 0, today: 30 }
    expect(needLeft(old, S, now)).toBe(5)
    expect(gateOn({ ...S, writeFirst: false })).toBe(false)
    expect(needLeft(freshWriting(day, 5), { ...S, gamesOff: ['trace'] }, now)).toBe(0)
  })
})
