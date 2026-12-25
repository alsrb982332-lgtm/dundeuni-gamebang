import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import { CLAY_DINOS } from './art/clay'
import { ART_DINOS, FIRST_PICKS, grow, stageOf, STAGES, stepFrac, type MyDino } from './myDino'

const S0: MyDino = { version: 1, xp: 0, no: 50, day: '', learnDay: '', dinoToday: 0, seen: 0 }
const d1 = new Date(2026, 11, 26, 10), d2 = new Date(2026, 11, 27, 10)

describe('13차 H 내 공룡 키우기', () => {
  it('오늘의 학습은 하루 한 번 3, 공룡 놀이는 하루 4판까지 1씩', () => {
    let s = grow(S0, 'learn', d1).s
    expect(s.xp).toBe(3)
    expect(grow(s, 'learn', d1).added).toBe(0)
    for (let i = 0; i < 6; i++) s = grow(s, 'dino', d1).s
    expect(s.xp).toBe(7)
    s = grow(s, 'dino', d2).s
    expect(s.xp).toBe(8)
    expect(grow(s, 'learn', d2).added).toBe(3)
  })
  it('줄어드는 일이 없음 — 며칠 안 와도 그대로', () => {
    const s = { ...S0, xp: 20, day: '2026-01-01' }
    const r = grow(s, 'dino', d2).s
    expect(r.xp).toBe(21)
    expect(stageOf(20).id).toBe('big')
  })
  it('단계·발자국', () => {
    expect(stageOf(0).id).toBe('egg')
    expect(stageOf(1).id).toBe('baby')
    expect(stageOf(99).id).toBe('king')
    expect(stepFrac(99)).toBe(1)
    expect(STAGES.map((x) => x.at)).toEqual([...STAGES.map((x) => x.at)].sort((a, b) => a - b))
  })
  it('14차: 고를 수 있는 공룡은 모두 점토 그림이 있는 29마리', () => {
    expect(ART_DINOS).toHaveLength(29)
    ART_DINOS.forEach((d) => expect(CLAY_DINOS).toContain(d.no))
    ART_DINOS.forEach((d) => expect(fs.existsSync(`public/art/clay/dino/${String(d.no).padStart(3, '0')}.webp`)).toBe(true))
    FIRST_PICKS.forEach((n) => expect(ART_DINOS.some((d) => d.no === n)).toBe(true))
  })
})
