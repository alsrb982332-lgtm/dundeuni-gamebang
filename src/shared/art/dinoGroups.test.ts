import { describe, expect, it } from 'vitest'
import { CLAY_DINOS } from './clay'
import { alike, apart, dinoGroup } from './dinoGroups'
import G from './dino-groups.json'
import { ORD_DINOS } from '../../games/num-think/Num'
import { RIDERS } from '../../games/num-think/BusArt'
import { makeBridges } from '../../games/num-think/bridge'
import { FIRST_PICKS } from '../myDino'

const one = (l: number[]) => new Set(l.map(dinoGroup)).size === l.length
describe('21차 2-2 닮은 공룡 떼어 놓기', () => {
  it('표: 아홉 무리, 모두 점토 그림이 있고 한 공룡은 한 무리에만', () => {
    const all = G.groups.flatMap((g) => g.no)
    expect(G.groups.length).toBe(9)
    expect(all.every((n) => CLAY_DINOS.includes(n))).toBe(true)
    expect(new Set(all).size).toBe(all.length)
    expect(alike(50, 23)).toBe(true)
    expect(alike(20, 57)).toBe(false)
  })
  it('몇 번째 줄 5마리 · 버스 · 다리 놓기 · 처음 고르는 공룡은 서로 닮지 않음', () => {
    for (let i = 0; i < 200; i++) {
      const row = apart([...ORD_DINOS].sort(() => Math.random() - 0.5), 5)
      expect(row.length).toBe(5)
      expect(one(row)).toBe(true)
      expect(one(makeBridges(i % 4).map((b) => b.dino))).toBe(true)
    }
    expect(one(RIDERS.map((u) => /dino\/(\d+)/.exec(u)?.[1]).filter(Boolean).map(Number))).toBe(true)
    expect(one(FIRST_PICKS)).toBe(true)
  })
})
