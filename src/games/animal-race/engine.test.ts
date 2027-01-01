import { describe, expect, it } from 'vitest'
import { boostSec, fast, cruise, gap, Race, type RaceOn } from './engine'

const play = (o: { gates: number; baby?: boolean; last?: boolean; from?: number; sprint?: number; win?: string }) => {
  const log: string[] = [], legs: number[] = []
  let at = 0
  const on: RaceOn = { gate: (i) => { log.push('gate' + i); legs.push(r.me.x - at); at = r.me.x }, sprint: () => log.push('sprint'), finish: () => log.push('finish'), leg: () => log.push('leg'), star: () => {}, count: (n) => log.push('n' + n), whoosh: () => {} }
  const r: Race = new Race({ track: 'land', ids: o.last === false ? ['a'] : ['a', 'b', 'c'], gates: o.gates, from: o.from, sprint: o.sprint ?? 5, last: o.last, baby: o.baby, win: o.win, on })
  r.mode = 'run'
  let sec = 0
  const mode = (): string => r.mode
  for (let k = 0; k < 60 * 400 && !log.includes('finish') && !log.includes('leg'); k++) { r.step(1 / 60); if (mode() === 'ask') { if (k % 30 === 0) r.pass(true) } else sec += 1 / 60; if (k % 47 === 0) r.jump(); if (mode() === 'sprint' && k % 40 === 0) r.push() }
  return { r, log, legs, sec }
}
describe('27번 경주', () => {
  it('문마다 더 길게 달리고 부스터도 세짐', () => {
    for (const baby of [false, true]) for (let k = 1; k < 7; k++) expect(gap(k, baby)).toBeGreaterThan(gap(k - 1, baby))
    for (let k = 1; k < 7; k++) { expect(fast(k)).toBeGreaterThan(fast(k - 1)); expect(fast(k)).toBeGreaterThan(cruise(k)); expect(boostSec(k, true)).toBeGreaterThan(boostSec(k, false)) }
    const { legs } = play({ gates: 5 }); for (let k = 1; k < 5; k++) expect(legs[k]).toBeGreaterThan(legs[k - 1])
  })
  it('형 방 한 판: 문 5개 → 힘껏 달리기 → 결승선', () => {
    const { log, sec } = play({ gates: 5, sprint: 10 })
    expect(log).toEqual(['gate0', 'gate1', 'gate2', 'gate3', 'gate4', 'sprint', ...Array.from({ length: 10 }, (_, k) => 'n' + (k + 1)), 'finish'])
    expect(sec).toBeGreaterThan(35); expect(sec).toBeLessThan(110)
  })
  it('일등은 정한 친구, 아무것도 안 눌러도 끝남', () => {
    for (const win of ['a', 'b']) { const { r } = play({ gates: 2, win }); expect(r.order()[0]).toBe(win); if (win === 'b') expect(r.run[1].x).toBeGreaterThan(r.me.x); else expect(r.me.x).toBeGreaterThan(Math.max(r.run[1].x, r.run[2].x)) }
    const log: string[] = [], r = new Race({ track: 'sky', ids: ['a', 'b'], gates: 0, sprint: 3, baby: true, on: { gate() {}, sprint() {}, finish: () => log.push('f'), leg() {}, star() {}, count() {}, whoosh() {} } })
    r.mode = 'run'; for (let k = 0; k < 60 * 60; k++) r.step(1 / 60); expect(log).toEqual(['f'])
  })
  it('이어달리기: 한 나라 끝은 바통', () => { expect(play({ gates: 2, last: false }).log).toEqual(['gate0', 'gate1', 'leg']); expect(play({ gates: 2, from: 4 }).log.at(-1)).toBe('finish') })
})
