import { beforeEach, describe, expect, it } from 'vitest'
import { clash, english, friends, number, raceStore, sameSound, whoCan, winnerOf, type Q } from './quiz'
import { ANIMALS, animal, raceLines } from './lines'

const KEY = (o: Q['opts'][number]) => JSON.stringify(o.look)
const pos = [0, 0, 0, 0]
function check(q: Q) {
  expect(q.opts).toHaveLength(4)
  expect(new Set(q.opts.map((o) => o.v)).size).toBe(4)
  expect(new Set(q.opts.map(KEY)).size).toBe(4)
  expect(q.ok).toBeGreaterThanOrEqual(0)
  expect(q.say.length && q.ko && q.yes && q.done).toBeTruthy()
  for (const o of q.opts) if (o.look.t === 'pic') expect(o.look.e).toBeTruthy()
  pos[q.ok]++
}
const word = (q: Q) => (q.pic?.t === 'pal' ? q.pic.id : '')
describe('27번 문 앞 문제', () => {
  beforeEach(() => localStorage.clear())
  for (const st of [1, 2, 3, 4]) it(`영어 ${st}단계 2500문제: 보기 4개·정답 하나·헷갈리는 짝 없음`, () => {
    for (let k = 0; k < 2500; k++) {
      const q = english(st); check(q)
      const v = q.opts.map((o) => o.v), ok = v[q.ok]
      if (st === 1) v.forEach((a, i) => v.forEach((b, j) => { if (i < j) expect(clash(a, b)).toBe(false) }))
      if (st === 2) { expect(ok).toBe(q.word![0]); v.forEach((a) => { if (a !== ok) expect(sameSound(a, ok)).toBe(false) }) }
      if (st === 3) { expect(q.word![1]).toBe(ok); expect(q.word).toHaveLength(3) }
      const w = word(q); if (w) expect(animal(w).easy).toBe(true)
      for (const o of q.opts) if (o.look.t === 'pal') expect(animal(o.look.id).easy).toBe(true)
    }
  }, 60000)
  for (const st of [1, 2, 3, 4]) it(`수 ${st}단계 2500문제: 보기 4개·정답이 맞음·합 10 이하`, () => {
    for (let k = 0; k < 2500; k++) {
      if (st === 4) raceStore.set((s) => ({ ...s, add: 1 + (k % 4) }))
      const q = number(st); check(q)
      const ans = +q.opts[q.ok].v, a = q.ask
      if (a.t === 'food') { if (a.make) expect(a.a + ans).toBe(a.make); else expect(a.a + (a.b ?? 0)).toBe(ans); expect(ans).toBeLessThanOrEqual(10); if (st === 4 && k % 4 < 3) expect(a.b).toBe(1 + (k % 4)) }
      if (a.t === 'seq') { const l = a.l.map((n) => n ?? ans); expect([l[1] - l[0], l[2] - l[1]]).toEqual([1, 1]) }
    }
  }, 60000)
  it('이어달리기 마지막 문: 할 수 있는 동물은 하나뿐', () => {
    const by = (t: string) => ANIMALS.filter((a) => a.track === t)
    for (let k = 0; k < 2500; k++) {
      const q = whoCan(['land', 'sea', 'sky'].map((t) => by(t)[k % 10].id)); check(q)
      const verb = q.item.slice(4); expect(q.opts.filter((o) => animal(o.v).verb === verb)).toHaveLength(1)
    }
  })
  it('정답 자리가 고르게', () => { const n = pos.reduce((a, b) => a + b, 0); for (const p of pos) expect(Math.abs(p / n - 0.25)).toBeLessThan(0.02) })
  it('같이 달리는 친구: 같은 곳·나와 다름·세 판에 한 번 일등', () => {
    for (const a of ANIMALS) for (let k = 0; k < 20; k++) { const f = friends(a.id, 2); expect(new Set([a.id, ...f]).size).toBe(3); for (const x of f) expect(animal(x).track).toBe(a.track) }
    expect([1, 2, 3, 4, 5, 6].map((r) => winnerOf(['a', 'b', 'c'], r))).toEqual(['a', 'a', 'b', 'a', 'a', 'b'])
  })
  it('화면이 하는 말은 모두 목소리 목록에 있음', () => {
    const have = new Set(raceLines().map(([t, l]) => l.slice(0, 2) + t)), miss = new Set<string>()
    const see = (t: string, l: string) => { if (!have.has(l + t)) miss.add(l + ':' + t) }
    for (const st of [1, 2, 3, 4]) for (let k = 0; k < 800; k++) { if (st === 4) raceStore.set((s) => ({ ...s, add: 4 })); for (const q of [english(st), number(st)]) { q.say.forEach(([t, l]) => see(t, l)); see(q.ko, 'ko'); see(q.yes, 'en'); q.opts.forEach((o) => see(o.say, 'en')) } }
    expect([...miss]).toEqual([])
  })
})
