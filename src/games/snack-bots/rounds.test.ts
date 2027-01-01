import { beforeEach, describe, expect, it } from 'vitest'
import D from './data.json'
import { botLines } from './lines'
import { dragOf, isOk, catchBalls, makeRound, pickThree, picOf, SENTENCES, type Item, type Mission, type Play, type Stage } from './rounds'
import { learnState } from '../../shared/learn/engine'
import { skillById } from '../../shared/learn/engine'
import type { BotId } from '../../shared/art/characters/snackbots/snackbots.js'

/* 26번 6장: 놀이 4개 × 단계 4개 · 임무 10개 × 단계 5개(아기 포함)를 여러 판 — 정답 없는 문제 0, 보기 중복 0, 말이 모두 있음 */
const LINES = new Set(botLines().map(([t, l]) => l.slice(0, 2) + ':' + t))
for (const l of 'abcdefghijklmnopqrstuvwxyz') LINES.add('en:' + l.toUpperCase() + '.')
const WORDS = new Set<string>()
const IDS = D.bots.map((b) => b.id as BotId)
const miss = new Set<string>()
const has = (t: string, l: string) => { if (!LINES.has(l + ':' + t) && !WORDS.has(l + ':' + t)) miss.add(l + ':' + t) }
const look = (i: Item) => JSON.stringify(i.look)
beforeEach(async () => { const { WORD_LIST } = await import('../english-town/logic'); for (const w of WORD_LIST) { WORDS.add('en:' + w.en[0].toUpperCase() + w.en.slice(1) + '!'); WORDS.add('ko:' + w.ko + '!') } })
function check(ms: Mission[], name: string) {
  for (const m of ms) {
    expect(m.phases.length, name).toBeGreaterThan(0)
    for (const p of m.phases) {
      expect(p.items.length, name).toBeGreaterThan(0)
      const pool = p.items.map((i) => i.v)
      for (const s of p.steps) { if (s === '*' || p.keep) { if (s !== '*') expect(pool, name).toContain(s); continue } const at = pool.indexOf(s); expect(at, name + ' 정답 없음 ' + s + ' ' + JSON.stringify(p.items)).toBeGreaterThanOrEqual(0); pool.splice(at, 1) }
      if (p.steps.every((s) => s === '*') && !p.keep) expect(p.items.length, name).toBeGreaterThanOrEqual(p.steps.length)
      /* 하나만 고르는 문제: 보기 중복 없음, 정답 하나 */
      if (p.steps.length === 1 && p.steps[0] !== '*' && !p.fill) {
        expect(p.items.filter((i) => i.v === p.steps[0]).length, name).toBe(1)
        if (p.rec && p.items[0].look.t !== 'ball') expect(new Set(p.items.map(look)).size, name + JSON.stringify(p.items)).toBe(p.items.length)
      }
      if (!/아기|0$/.test(name) && p.steps.length === 1 && p.steps[0] !== '*' && !p.keep && !p.fill && !p.merge) expect(p.items.length, name + ' 보기 4개').toBe(4)
      if (p.items[0].look.t === 'num' && p.steps.length === 1) for (const i of p.items) expect(Math.abs(+i.v - +p.steps[0]), name).toBeLessThanOrEqual(3)
      for (const [t, l] of [...p.ask, ...(p.after ?? [])]) has(t, l)
      if (p.help) has(p.help, 'ko')
      for (const i of p.items) has(i.say, 'en')
      if (p.rec) expect(skillById(p.rec.skill), name + p.rec.skill).toBeTruthy()
    }
    const b = m.panel?.pins; if (b) { expect(b.down).toBeLessThanOrEqual(b.total); const q = m.phases[m.phases.length - 1]; if (!q.roll) expect([b.down, b.total - b.down]).toContain(+q.steps[0]) }
    if (m.panel?.add !== undefined) expect(m.panel.have! + m.panel.add).toBeLessThanOrEqual(10)
  }
}
const setStage = (n: number) => learnState.set((s) => ({ ...s, parent: { ...s.parent, en: n as 1, num: n as 1 } }))
describe('간식 로봇단 문제', () => {
  for (const play of ['goal', 'basket', 'bowling'] as Play[]) for (const st of [1, 2, 3, 4] as Stage[]) it(`${play} ${st}단계 30판`, () => { setStage(st); for (let i = 0; i < 30; i++) { const r = makeRound('mango', play, st); expect(r.length).toBe(play === 'bowling' ? 6 : 5); check(r, play + st) } })
  for (const id of IDS) it(`구조대 ${id}`, () => { for (const st of [0, 1, 2, 3, 4] as Stage[]) { setStage(Math.max(1, st)); for (let i = 0; i < 20; i++) { const r = makeRound(id, 'rescue', st); expect(r.length).toBe(3); check(r, id + st); if (st === 0) for (const m of r) for (const p of m.phases) { expect(p.items.length).toBeLessThanOrEqual(3); expect(p.rec && !['kiwi', 'berry', 'melon'].includes(id)).toBeFalsy(); for (const i of p.items) if (i.ko) has(i.ko, 'ko') } } } })
  it('어떤 차례로 눌러도 끝까지 풀림 (색 섞기를 거꾸로 눌러도)', () => { for (const id of IDS) for (const st of [0, 1, 2, 3, 4] as Stage[]) for (let i = 0; i < 20; i++) for (const m of makeRound(id, 'rescue', st)) for (const p of m.phases) { const used: string[] = [], gone = new Set<number>(); for (let k = 0; k < p.steps.length; k++) { const ok = p.items.filter((x) => !gone.has(x.k) && isOk(p, used, x.v)); expect(ok.length, id + st).toBeGreaterThan(0); const x = ok[Math.floor(Math.random() * ok.length)]; used.push(x.v); if (!p.keep) gone.add(x.k) } } })
  it('끌기로 하는 차례', () => {
    const k = (ms: Mission[], play: Play) => ms.map((m) => m.phases.map((p) => dragOf(p, play) ?? '-').join()).filter((x, i, a) => a.indexOf(x) === i)
    setStage(4)
    expect(k(makeRound('melon', 'goal', 1), 'goal')).toEqual(['aim'])
    expect(k(makeRound('waffle', 'basket', 1), 'basket')).toEqual(['to']); expect(k(makeRound('waffle', 'basket', 2), 'basket')).toEqual(['-,to']); expect(k(makeRound('waffle', 'basket', 4), 'basket')).toEqual(['to,-'])
    expect(k(makeRound('mango', 'bowling', 1), 'bowling')).toEqual(['up,-', 'up'])
    const R: Record<string, string> = { mango: 'to', kiwi: 'to', berry: 'to', waffle: '-,-', cherry: 'up', cookie: 'to', melon: 'to', grape: '-', mint: 'away,-', pudding: 'aim,-' }
    for (const id of IDS) expect(k(makeRound(id, 'rescue', 2), 'rescue'), id).toEqual([R[id]])
  })
  it('아기 바구니·주고받기', () => { for (let i = 0; i < 30; i++) { check(makeRound('waffle', 'basket', 0), '아기 바구니'); const c = catchBalls(0); expect(c.length).toBe(5); c.forEach((x) => { has(x.say, 'en'); has(x.ko!, 'ko') }) } })
  it('주고받기 수: 1·2단계 5번, 3·4단계 10번', () => { for (const st of [1, 2, 3, 4] as Stage[]) { setStage(st); const c = catchBalls(st); expect(c.length).toBe(st <= 2 ? 5 : 10); c.forEach((x) => has(x.say, 'en')) } })
  it('로봇 3대는 서로 다른 놀이', () => { for (let i = 0; i < 50; i++) for (const b of [true, false]) { const t = pickThree(b); expect(new Set(t.map((x) => x.play)).size).toBe(3); expect(new Set(t.map((x) => x.id)).size).toBe(3) } })
  it('그림 없는 낱말 없음 · 문장 보기', () => { for (const w of [...D.goal.stage2.map((x) => x.word), ...D.goal.stage3.map((x) => x.word)]) if (w !== 'star') expect(JSON.stringify(picOf(w))).not.toContain('⭐'); expect(D.goal.stage4.every((x) => SENTENCES[x.pic]?.say === x.say)).toBe(true) })
  it('말이 모두 목소리 목록에 있음', () => { expect([...miss]).toEqual([]) })
})
