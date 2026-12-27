import { describe, expect, it } from 'vitest'
import { LEVELS, makeBridges, solvable, waysOf } from './bridge'
import { T } from './lines'

describe('18차 6번 다리 놓기', () => {
  it('모든 단계·모든 강이 판자로 꼭 맞게 풀림', () => {
    for (const L of LEVELS) for (const g of L.gaps) for (const s of L.sets) expect(solvable(g, s), `${g} ${s}`).toBe(true)
  })
  it('단계별 강 길이: 3 / 4~5 / 6~8 / 10', () => {
    expect(LEVELS.map((l) => l.gaps)).toEqual([[3], [4, 5], [6, 7, 8], [10]])
  })
  it('한 판 문제 3개는 늘 풀 수 있고 과일·공룡이 다름', () => {
    for (let lv = 0; lv < 4; lv++) for (let t = 0; t < 50; t++) {
      const bs = makeBridges(lv)
      expect(bs.length).toBe(3)
      for (const b of bs) expect(solvable(b.gap, b.sizes)).toBe(true)
      expect(new Set(bs.map((b) => b.fruit)).size).toBe(3)
    }
  })
  it('맞춘 묶음마다 식 말이 있음', () => {
    expect(waysOf(3)).toEqual([[1, 1, 1], [1, 2], [3]])
    expect(T.bridgeEq([2, 3])).toBe('이 더하기 삼은 오!')
  })
})
