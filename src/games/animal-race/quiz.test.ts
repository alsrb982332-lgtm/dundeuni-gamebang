import { beforeEach, describe, expect, it } from 'vitest'
import { eats, friends, letter, note, number, question, sameSound, size, starts, story, trait, who, winnerOf, type Q } from './quiz'
import { EATS, FOODS, ME, traitLines, WHOS } from './traits'
import { ANIMALS, animal, imA, raceLines } from './lines'

const KEY = (o: Q['opts'][number]) => JSON.stringify(o.look)
const pos = [0, 0, 0, 0]
function check(q: Q) {
  expect(q.opts).toHaveLength(4)
  expect(new Set(q.opts.map((o) => o.v)).size).toBe(4)
  expect(new Set(q.opts.map(KEY)).size).toBe(4)
  expect(q.ok).toBeGreaterThanOrEqual(0)
  expect(q.say.length && q.help && q.yes.length && q.done).toBeTruthy()
  for (const o of q.opts) if (o.look.t === 'pic') expect(o.look.e).toBeTruthy()
  pos[q.ok]++
}
describe('27번 문 앞 문제', () => {
  beforeEach(() => localStorage.clear())
  it('첫 글자: 30마리 모두 자기 이름 첫 글자, 비슷한 소리 없음', () => {
    for (let k = 0; k < 3000; k++) { const a = ANIMALS[k % 30], q = letter(a.id); check(q); const ok = q.opts[q.ok].v; expect(ok).toBe(a.en[0]); for (const o of q.opts) if (o.v !== ok) expect(sameSound(o.v, ok)).toBe(false) }
  })
  it('누가 ~할까: 43가지마다 맞는 동물은 하나뿐, 헷갈리는 동물 없음', () => {
    const ids = new Set(ANIMALS.map((a) => a.id))
    for (const w of WHOS) { for (const x of [...w.yes, ...w.maybe]) expect(ids.has(x), w.id + ' ' + x).toBe(true); for (const x of w.yes) expect(w.maybe).not.toContain(x)
      for (let k = 0; k < 120; k++) { const q = who(w, ANIMALS.slice(k % 28, (k % 28) + 3).map((a) => a.id)); check(q); expect(q.opts.filter((o) => w.yes.includes(o.v))).toHaveLength(1); for (const o of q.opts) { expect(w.maybe).not.toContain(o.v); expect(animal(o.v).easy).toBe(true) } } }
  })
  it('무엇을 먹을까: 답은 하나, 다른 보기는 그 동물이 안 먹는 것', () => { for (const id of Object.keys(EATS)) for (let k = 0; k < 60; k++) { const q = eats(id); check(q); expect(q.opts[q.ok].v).toBe(EATS[id]); expect(q.opts.filter((o) => FOODS[o.v].kind === 'snack')).toHaveLength(2) } })
  it('글자 → 동물: 그 글자로 시작하는 동물은 하나뿐 · 크기: 제일 큰(작은) 것 · 이야기 셈', () => {
    for (let k = 0; k < 2000; k++) {
      const a = ANIMALS.filter((x) => x.easy)[k % ANIMALS.filter((x) => x.easy).length], q = starts(a.id); check(q); expect(q.opts.filter((o) => animal(o.v).en[0] === a.en[0]).map((o) => o.v)).toEqual([a.id])
      const z = size(k % 2 ? 'big' : 'small'); check(z); expect((k % 2 ? ['elephant', 'whale'] : ['bee', 'butterfly']).includes(z.opts[z.ok].v)).toBe(true)
      const s = story(); check(s); if (s.ask.t === 'sum') expect(+s.opts[s.ok].v).toBe(s.ask.op === '+' ? s.ask.a + s.ask.b : s.ask.a - s.ask.b)
    }
  })
  it('스무 판(100문제)에 같은 문제가 거의 안 겹침', () => {
    const l: string[] = []; for (let r = 1; r <= 20; r++) { const mine = ['rabbit', 'giraffe', 'koala']; for (let i = 0; i < 5; i++) { const q = question(i, r, mine), a = q.ask; l.push(a.t === 'sum' ? `${a.story}${a.a}${a.op}${a.b}` : a.t + (a.t === 'text' ? a.s : q.word)) } }
    expect(new Set(l).size).toBeGreaterThan(55); for (let i = 5; i < l.length; i++) expect(l.slice(i - 5, i)).not.toContain(l[i])
  })
  it('한 판에 글자·셈·특징이 다 나오고, 첫 글자 문제는 내 동물', () => {
    for (let r = 1; r < 60; r++) { const mine = [ANIMALS[r % 30].id, ...friends(ANIMALS[r % 30].id, 2)], qs = [0, 1, 2, 3, 4].map((i) => question(i, r, mine)); expect(qs.some((q) => q.skill === 'en.letter.sound') && qs.some((q) => q.ask.t === 'sum') && qs.some((q) => !q.skill && q.ask.t === 'text')).toBe(true); for (const q of qs) if (q.ask.t === 'word') expect(q.word).toBe(animal(mine[0]).en) }
  })
  it('수 5000문제: 더하기는 합 5~12, 빼기는 한 자리, 보기 4개·정답이 맞음', () => {
    const ops = { '+': 0, '-': 0 }
    for (let k = 0; k < 5000; k++) {
      const q = number(); check(q); note(q, k % 5 > 0, false)
      const ans = +q.opts[q.ok].v, a = q.ask
      if (a.t !== 'sum') throw new Error('식이 아님')
      ops[a.op]++; expect(a.op === '+' ? a.a + a.b : a.a - a.b).toBe(ans); expect(a.a).toBeLessThanOrEqual(9); expect(a.b).toBeLessThanOrEqual(9)
      if (a.op === '+') { expect(ans).toBeGreaterThanOrEqual(5); expect(ans).toBeLessThanOrEqual(12) } else expect(ans).toBeGreaterThanOrEqual(1)
    }
    expect(Math.abs(ops['+'] - ops['-'])).toBeLessThan(2500)
  }, 60000)
  it('정답 자리가 고르게', () => { const n = pos.reduce((a, b) => a + b, 0); for (const p of pos) expect(Math.abs(p / n - 0.25)).toBeLessThan(0.02) })
  it('같이 달리는 친구: 같은 곳·나와 다름·세 판에 한 번 일등', () => {
    for (const a of ANIMALS) for (let k = 0; k < 20; k++) { const f = friends(a.id, 2); expect(new Set([a.id, ...f]).size).toBe(3); for (const x of f) expect(animal(x).track).toBe(a.track) }
    expect([1, 2, 3, 4, 5, 6].map((r) => winnerOf(['a', 'b', 'c'], r))).toEqual(['a', 'a', 'b', 'a', 'a', 'b'])
  })
  it('화면이 하는 말은 모두 목소리 목록에 있음', () => {
    const have = new Set([...raceLines(), ...traitLines()].map(([t, l]) => l.slice(0, 2) + t)), miss = new Set<string>()
    const see = (t: string, l: string) => { if (!have.has(l + t)) miss.add(l + ':' + t) }
    for (const a of ANIMALS) { see(imA(a), 'en'); see(ME[a.id], 'en') }
    for (let k = 0; k < 6000; k++) { const m = [ANIMALS[k % 30].id]; for (const q of [letter(m[0]), trait(m), number(), story(), size('big'), size('small'), ...(animal(m[0]).easy ? [starts(m[0])] : [])]) { q.say.forEach(([t, l]) => see(t, l)); see(...q.help); q.yes.forEach(([t, l]) => see(t, l)); q.opts.forEach((o) => see(o.say, 'en')) } }
    expect([...miss]).toEqual([])
  })
})

describe('33번 메달 동물원', () => {
  it('처음엔 쉬운 동물만, 메달 4마리마다 새 동물 하나 · 동생 방은 늘 쉬운 동물만', async () => {
    const { LATER, opened, pickable } = await import('./medals'), { ANIMALS: all } = await import('./lines')
    expect([...LATER].sort()).toEqual(all.filter((a) => !a.easy).map((a) => a.id).sort())
    const got = all.filter((a) => a.easy).map((a) => a.id)
    expect(pickable('sea', false, []).every((a) => a.easy)).toBe(true)
    expect(opened(got.slice(0, 3))).toHaveLength(0); expect(opened(got.slice(0, 8))).toEqual(LATER.slice(0, 2))
    expect(pickable('sky', false, got.slice(0, 4)).some((a) => a.id === 'crow')).toBe(true)
    expect(pickable('sky', true, got).every((a) => a.easy)).toBe(true)
  })
})
