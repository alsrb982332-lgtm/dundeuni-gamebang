import { beforeEach, describe, expect, it } from 'vitest'
import B from './bugs.json'
import { bugClash, bugListen, bugMates, bugPass, bugRound, bugStage, bugStore, bugTeam, bugWho, bugWords, noteBug } from './bugs'
import { bugGame } from './easy'
import { animal, ANIMALS, BUGS, isBug } from './lines'
import { pickable } from './medals'
import type { Q } from './quiz'

const check = (q: Q) => {
  const v = q.opts.map((o) => o.v)
  expect(v).toHaveLength(4); expect(new Set(v).size).toBe(4)
  for (const a of v) { expect(animal(a)).toBeTruthy(); expect(isBug(a) || a === 'bee' || a === 'butterfly').toBe(true); for (const b of v) if (a !== b) expect(bugClash(a, b), a + b).toBe(false) }
}
describe('34번 곤충 팀', () => {
  beforeEach(() => localStorage.clear())
  it('동물 30마리에 안 섞이고, 팀은 7·6·7', () => { expect(BUGS).toHaveLength(18); expect(ANIMALS).toHaveLength(30); for (const b of BUGS) expect(ANIMALS.some((a) => a.id === b.id)).toBe(false); expect((['land', 'sea', 'sky'] as const).map((t) => bugTeam(t).length)).toEqual([7, 6, 7]) })
  it('우리말 문제: 답은 하나, 헷갈리는 것 없음', () => { for (let k = 0; k < 2000; k++) { const q = bugWho(['ant', 'frog', 'bee']); check(q); const w = B.who.find((x) => 'who-' + x.id === q.item)!; expect(q.opts.filter((o) => w.yes.includes(o.v))).toHaveLength(1); for (const o of q.opts) expect(w.maybe as string[]).not.toContain(o.v) } })
  it('영어 낱말은 조금씩 열리고 어려운 이름은 안 나옴', () => {
    const ask = (n: number) => { for (let k = 0; k < n; k++) { const q = bugListen(); check(q); for (const o of q.opts) expect(bugWords()).toContain(o.v) } }
    expect(bugStage()).toBe(1); ask(300)
    for (const id of ['ant', 'mantis', 'frog', 'fly', 'bee']) for (let k = 0; k < 3; k++) noteBug(id, true)
    expect(bugStage()).toBe(2); ask(300)
    for (const id of ['ladybug', 'dragonfly', 'beetle']) for (let k = 0; k < 3; k++) noteBug(id, true)
    expect(bugStage()).toBe(3); ask(300); expect(bugWords().some((id) => !animal(id).easy)).toBe(false); expect(bugStore.get().hit.ant).toBe(3)
  })
  it('비슷한 친구는 같은 경주에 없음', () => { for (let k = 0; k < 300; k++) for (const a of bugTeam('sea')) { const l = [a.id, ...bugMates(a.id, 'sea')]; expect(l).toHaveLength(3); expect(l.includes('frog') && l.includes('toad')).toBe(false); expect(l.includes('salamander') && l.includes('axolotl')).toBe(false) } })
  it('한 판 여섯 문제: 셈 둘, 낱말 셋, 우리말 하나', () => { for (let r = 0; r < 60; r++) { const l = bugGame(r, ['ant', 'frog', 'fly']); expect(l.filter((q) => q.ask.t === 'sum')).toHaveLength(2); expect(l.filter((q) => q.bug)).toHaveLength(3); expect(new Set(l.filter((q) => q.ask.t !== 'sum').map((q) => q.item)).size).toBe(4) } check(bugPass()); void bugRound })
  it('동생 방 땅 12 · 하늘 8', () => { expect(pickable('land', true)).toHaveLength(12); expect(pickable('sky', true)).toHaveLength(8) })
})
