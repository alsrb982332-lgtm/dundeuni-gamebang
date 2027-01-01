import { beforeEach, describe, expect, it } from 'vitest'
import { issued } from '../../shared/learn/issued'
import { skillById } from '../../shared/learn/engine'
import D from './data.json'
import { dvLines, has, P, toneOfPair, type PairId } from './lines'
import * as R from './rules'
import { PRINT } from './art'
import { lastHeroes, markHelped, metDinos, setLast, villageStore } from './store'

/* 29번 의뢰서 8장 「문제」: 단계마다 1,000개 */
const N = 1000
const uniq = (l: unknown[]) => new Set(l).size === l.length
beforeEach(() => localStorage.clear())
const many = <T,>(f: () => T[]): T[] => { const out: T[] = []; while (out.length < N) out.push(...f()); return out }

describe('29번 공룡 마을', () => {
  it('짝 192개가 모두 영어·우리말, 만들 목소리에 빠짐없이', () => {
    const ids = Object.keys(P) as PairId[]
    expect(ids).toHaveLength(192)
    for (const id of ids) { expect(P[id][0]).toMatch(/^[A-Za-z]/); expect(P[id][0]).not.toMatch(/[가-힣]/); expect(P[id][1]).toMatch(/[가-힣]/) }
    const L = dvLines(); expect(L).toHaveLength(192 * 2 + 6)
    for (const id of ['h.cold', 'f.me', 'm.sad', 'thanks'] as PairId[]) expect(toneOfPair(id)).toBe('high')
    for (const id of ['water', 'c.first', 'm.a.hug', 'm.how'] as PairId[]) expect(toneOfPair(id)).toBeUndefined()
  })
  for (const stage of [1, 2, 3, 4]) {
    it(`뒤죽박죽 공룡 병원 ${stage}단계`, () => {
      const foods = D.hospital.foods as string[]
      for (let n = 0; n < 500; n++) {
        const l = R.makeHospital(stage, { carry: n % 2 ? ['fish', 'bed'] : [] }), all = l.flatMap((w) => w.who)
        expect(l.map((w) => w.who.length)).toEqual([1, 2, 2]); expect(uniq(all.map((p) => p.ans))).toBe(true); expect(uniq(all.map((p) => p.dino))).toBe(true)
        if (n % 2) for (const t of ['fish', 'bed']) expect(all.some((p) => p.ans === t)).toBe(true)
        for (const w of l) {
          expect(w.tools).toHaveLength(4); expect(uniq(w.tools)).toBe(true); expect(w.tools.filter((t) => foods.includes(t)).length).toBeLessThan(2) /* 배고픈 공룡의 답은 하나 */
          for (const p of w.who) { expect(w.tools).toContain(p.ans); expect(has(p.say)).toBe(true); expect(issued(p.skill)).toBe(true); const c = R.CASES.find((x) => x.tool === p.ans)!; if (c.dinos !== 'any') expect(c.dinos.map(Number)).toContain(p.dino) }
          for (const t of w.tools) if (!w.who.some((p) => p.ans === t)) for (const p of w.who) expect(R.fits(t, p.dino)).toBe(true)
        }
      }
    })
    it(`공룡 탐정 ${stage}단계`, () => {
      for (let n = 0; n < 300; n++) {
        const l = R.makeFoot(stage, { carry: n % 2 ? [26] : [] }); expect(l).toHaveLength(3); expect(uniq(l.map((c) => c.no))).toBe(true); if (n % 2) expect(l[0].no).toBe(26)
        expect(new Set(l.map((c) => R.mates(c.no))).size).toBe(2)
        for (const c of l) { expect(c.line.slice().sort()).toEqual(R.FOOT.map((d) => d.no).sort()); expect(has(c.say)).toBe(true); expect(c.say.endsWith(R.footOf(c.no).key)).toBe(true); expect(skillById(c.skill)).toBeTruthy(); for (const x of R.FOOT) expect(PRINT[x.no] === PRINT[c.no]).toBe(R.mates(c.no).includes(x.no)) }
      }
    })
    it(`파라, 와플! ${stage}단계`, () => {
      const seen = new Set<string>()
      for (let n = 0; n < 500; n++) {
        const m = R.makeDig(stage, { carry: n % 2 ? ['b', 'r'] : [] })
        expect(m.signs).toHaveLength(9); expect(uniq(m.signs)).toBe(true); expect(m.signs.slice().sort()).toEqual(m.order.map((o) => o.l).sort()); if (n % 2) expect(m.order.slice(0, 2).map((o) => o.l).sort()).toEqual(['b', 'r'])
        expect(m.signs.filter((l) => 'bdpq'.includes(l)).length).toBeLessThan(2)
        for (const o of m.order) { seen.add(o.l); expect(skillById(o.skill)).toBeTruthy(); if (stage > 2) { expect(has(o.id!)).toBe(true); expect(P[o.id!][0][0].toLowerCase()).toBe(o.l) } else if (stage === 2) expect('cqx').not.toContain(o.l) }
      }
      expect(seen.size).toBe([26, 23, 10, 10][stage - 1])
    })
    it(`엄마한테 가는 지도 ${stage}단계`, () => {
      for (let n = 0; n < 300; n++) {
        const m = R.makeHome(stage); expect(m.legs).toHaveLength([6, 3, 3, 2][stage - 1])
        let c: R.Cell = [0, 0]; for (const d of m.legs.flat()) { c = R.go(c, d); expect(R.inMap(c)).toBe(true); expect(has(d)).toBe(true) }
        expect(c).toEqual([3, 3])
      }
    })
    it(`공룡 마음 날씨 ${stage}단계`, () => {
      for (const q of many(() => { const l = R.makeHeart(stage); expect(l).toHaveLength(3); expect(uniq(l.map((x) => x.scene.say))).toBe(true); return l })) {
        expect(uniq(q.feels)).toBe(true); expect(q.feels).toContain(q.scene.feel); expect(q.feels.includes('m.angry') && q.feels.includes('m.surprised')).toBe(false)
        expect(uniq(q.deeds)).toBe(true); expect(q.deeds).toContain(q.scene.good); expect(q.deeds).toHaveLength([2, 3, 3, 4][stage - 1])
        for (const d of q.deeds) if (d !== q.scene.good) expect(R.alsoGood(q.scene.say)).not.toContain(d)
        if (stage === 1) expect(q.feels.slice().sort()).toEqual(['m.happy', 'm.sad'])
        if (stage === 4) expect(q.feels).toHaveLength(4)
      }
    })
  }
  it('반짝반짝 아기 공룡: 습관 6개 × 단계 4개, 네 칸, 그림이 모두 있음', () => {
    expect(R.HABITS).toHaveLength(6)
    for (const h of R.HABITS) { expect(R.OLD_ID[h.id]).toBeTruthy(); for (const s of [1, 2, 3, 4]) { const l = R.makeClean(h, s); expect(l.map((q) => q.ans)).toEqual(h.steps); l.forEach((q, k) => { expect(q.opts).toHaveLength(4 - k); expect(q.opts).toContain(q.ans); expect(uniq(q.opts)).toBe(true); expect(R.STEP_PIC[q.ans]).toBeTruthy(); expect(has(q.say)).toBe(true) }); expect(l[0].say).toBe(s < 3 ? h.steps[0] : 'c.first') } }
  })
  it('같은 공룡이 두 판 이어서 주인공이 되지 않음', () => {
    for (let i = 0; i < 300; i++) { const a = R.heroes(3); expect(R.heroes(3, a).some((d) => a.includes(d))).toBe(false); expect(R.makeFoot(2, { last: [50] }).some((c) => c.no === 50)).toBe(false) }
    setLast('home', [71]); expect(lastHeroes('home')).toEqual([71])
  })
  it('박물관: 옛 기록은 읽기만 하고 도와준 공룡을 더함', () => {
    localStorage.setItem('dino.v1', JSON.stringify({ stars: 3, woke: { d050: 1, d071: 1, d999: 1 } }))
    const was = localStorage.getItem('dino.v1')
    markHelped(26); expect(metDinos(villageStore.get()).sort((a, b) => a - b)).toEqual([26, 50, 71]); expect(localStorage.getItem('dino.v1')).toBe(was)
  })
})
