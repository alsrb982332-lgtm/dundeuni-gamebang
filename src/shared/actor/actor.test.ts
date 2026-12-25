import { beforeEach, describe, expect, it } from 'vitest'
import { ALL_WHO, FRIENDS, actsOf, habitat, lengthOf, moveOf, roarOf, sheetOf, toneFor, type Who } from './moves'
import { resetCounts, stepOf, takeTap, TAP_LIMIT } from './react'
import { actorLines, introOf } from './cast'
import { CLAY_DINOS } from '../art/clay'

describe('배우 동작 표', () => {
  it('캐릭터 35종 (든든이·친구 5·공룡 29)', () => {
    expect(ALL_WHO.length).toBe(35)
    expect(ALL_WHO.filter((w) => w.startsWith('dino:')).map((w) => Number(w.slice(5))).sort((a, b) => a - b)).toEqual([...CLAY_DINOS].sort((a, b) => a - b))
    for (const f of FRIENDS) expect(ALL_WHO).toContain(f)
  })
  it('모든 동작이 그림에 있는 칸만 쓰고 끝이 있음', () => {
    for (const w of ALL_WHO) for (const a of actsOf(w)) {
      const m = moveOf(w, a)!
      for (const [c, ms] of m.f) { expect(c).toBeLessThan(sheetOf(w)!.n); expect(ms).toBeGreaterThan(0) }
      expect(lengthOf(m)).toBeLessThan(2600)
    }
  })
  it('목소리·포효 나누기', () => {
    expect(toneFor('dino:50')).toBe('low'); expect(toneFor('dino:71')).toBe('mid'); expect(toneFor('dino:98')).toBe('high'); expect(toneFor('dundun')).toBeUndefined()
    expect(roarOf('dino:26')).toEqual({ cry: 'longneck', word: '쿠오오!' })
    expect(roarOf('dino:92')!.word).toBeUndefined()
    expect([...ALL_WHO].filter((w) => habitat(w) === 'meat').length).toBe(8)
  })
  it('이름 말: 받침 있으면 「이야」', () => {
    expect(introOf('dino:50')).toBe('나는 티라노사우루스야!')
    expect(introOf('dino:98')).toBe('나는 프테라노돈이야!')
    for (const l of actorLines()) expect(l.text.length).toBeLessThan(22)
  })
})

describe('누르면 반응 — 한 화면에서 두 번까지', () => {
  beforeEach(() => resetCounts())
  it('열 번 눌러도 두 번, 화면이 바뀌면 다시 두 번', () => {
    const hit = (s: string, w: Who) => Array.from({ length: 10 }, () => takeTap(s, w)).filter(Boolean)
    expect(hit('#/a', 'dundun')).toEqual([1, 2])
    expect(hit('#/a', 'bear')).toEqual([1, 2]) /* 캐릭터마다 따로 */
    expect(hit('#/a', 'dundun')).toEqual([])
    resetCounts()
    expect(hit('#/a', 'dundun')).toEqual([1, 2])
    expect(TAP_LIMIT).toBe(2)
  })
  it('첫 번째와 두 번째는 서로 다른 반응', () => {
    for (const w of ALL_WHO) expect(stepOf(w, 1).act).not.toBe(stepOf(w, 2).act)
    expect(stepOf('dino:50', 1).act).toBe('roar'); expect(stepOf('dino:98', 1).act).toBe('flap'); expect(stepOf('dino:92', 1).act).toBe('swim'); expect(stepOf('dino:71', 1).act).toBe('laugh')
    expect(stepOf('dundun', 2).act).toBe('clap')
  })
})
