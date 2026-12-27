import { expect, it } from 'vitest'
import { Game, makeQuestion, TUNE, type Cfg, type EggItem, type Ev } from './engine'

/* 20번 9장: 아이 흉내 각 1,000판 */
const seed = (n: number) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296 }
const POOL: EggItem[] = Array.from({ length: 30 }, (_, i) => ({ id: 'w' + i, pic: 'p' + (i === 29 ? 0 : i), cat: 'c' + (i % 5), groups: i < 4 ? ['g' + (i >> 1)] : undefined }))
const CFG: Cfg = { lanes: 3, fall: TUNE.FALL, boss: true, helpAt: 2 }
type Kid = (g: Game<EggItem>, rnd: () => number, mem: { q?: unknown; at: number }) => void
function play(kid: Kid, n: number, cfg: Cfg = CFG, max = 1500) {
  const rnd = seed(n + 1), ev: Ev<EggItem>[] = [], mem = { at: 0 }
  const targets = [...POOL].slice(0, 29).sort(() => rnd() - 0.5).slice(0, 5)
  const g = new Game(targets, POOL, cfg, (e) => ev.push(e), rnd)
  let t = 0
  for (; t < max && g.phase !== 'end'; t += 1 / 30) { kid(g, rnd, mem); g.step(1 / 30) }
  return { g, ev, t, targets }
}
const at = (g: Game<EggItem>) => g.q.at
const open = (g: Game<EggItem>) => (g.phase === 'show' && g.t > 0.5) || g.phase === 'fall' || (g.phase === 'boss' && g.t > 0.5)
const right: Kid = (g) => { if (open(g) && !g.armed) g.pick(at(g)) }
const random: Kid = (g, r, m) => { m.at -= 1 / 30; if (open(g) && m.at <= 0) { g.pick(Math.floor(r() * g.cfg.lanes)); m.at = 0.9 } }
const twice: Kid = (g) => { if (open(g) && !g.armed) { const bad = g.eggs.findIndex((e, i) => i !== at(g) && !e.gray); g.pick(bad >= 0 ? bad : at(g)) } }
const some: Kid = (g, r, m) => { m.at -= 1 / 30; if (open(g) && m.at <= 0) { if (r() < 0.25) g.pick(Math.floor(r() * 3)); m.at = 4 } }
const stat = (k: Kid, cfg?: Cfg) => {
  let mx = 0, sum = 0
  for (let i = 0; i < 1000; i++) {
    const { g, ev, t, targets } = play(k, i, cfg)
    expect(g.phase).toBe('end')
    expect([...g.met, ...g.nest].map((w) => w.id).sort()).toEqual(targets.map((w) => w.id).sort())
    /* 알 하나는 꼭 세 발째에: 금 둘 다음에 깨짐 */
    for (const h of ev.filter((e) => e.type === 'hatch' || e.type === 'crack')) { const j = ev.indexOf(h); expect(ev.slice(0, j).reverse().filter((e) => e.type === 'tick').slice(0, 2).map((e) => (e as { n: number }).n)).toEqual([2, 1]) }
    mx = Math.max(mx, t); sum += t
  }
  return { avg: sum / 1000, mx }
}
it('늘 맞힘·아무 데나·두 번 틀림·가끔만: 1,000판씩 모두 끝나고 낱말을 다 만남', () => {
  const a = stat(right), b = stat(random), c = stat(twice), d = stat(some)
  console.log('알 팡팡 모의 실행(초)', Object.entries({ 맞힘: a, 아무데나: b, 두번틀림: c, 가끔: d }).map(([k, v]) => `${k} 평균 ${v.avg.toFixed(0)} 최대 ${v.mx.toFixed(0)}`).join(' · '))
  expect(a.avg).toBeLessThan(45); expect(b.mx).toBeLessThan(100); expect(c.avg).toBeLessThan(70)
})
it('한 번도 안 누르면: 별 0개, 두 번 지나간 뒤 멈춰 기다림', () => {
  const { g, ev } = play(() => {}, 3)
  expect(ev.some((e) => e.type === 'shoot')).toBe(false)
  expect(ev.filter((e) => e.type === 'pass').length).toBe(2)
  expect(ev.filter((e) => e.type === 'wait').length).toBe(1)
  expect(g.phase).toBe('fall'); expect(g.eggs[0].p).toBe(0)
})
it('한 번만 눌러도 별 3개가 저절로 나가서 세 번째에 깨짐', () => {
  for (const when of [0, 1.5, 4, 9.19]) {
    const ev: string[] = [], g = new Game([POOL[5]], POOL, { ...CFG, boss: false }, (e) => ev.push(e.type), seed(7))
    let t = 0, did = false
    while (g.phase !== 'end' && t < 20) { if (!did && t >= when) { did = true; g.pick(g.q.at) } g.step(1 / 60); t += 1 / 60 }
    expect(ev.filter((x) => x === 'move' || x === 'shoot' || x === 'tick' || x === 'hatch' || x === 'pass'), String(when)).toEqual(['move', 'shoot', ...ev.filter((x) => x === 'shoot' || x === 'tick').slice(1), 'hatch'])
    expect(ev.filter((x) => x === 'shoot').length).toBe(3)
  }
})
it('다른 알은 첫 발에 회색 — 그 알에는 더 쏘지 않음', () => {
  const ev: string[] = [], g = new Game([POOL[5]], POOL, CFG, (e) => ev.push(e.type), seed(9))
  while (g.phase !== 'show') g.step(1 / 60)
  const bad = (g.q.at + 1) % 3
  g.pick(bad); for (let i = 0; i < 120; i++) g.step(1 / 60)
  expect(ev.filter((x) => x === 'bonk').length).toBe(1)
  const n = ev.filter((x) => x === 'shoot').length
  g.pick(bad); for (let i = 0; i < 60; i++) g.step(1 / 60)
  expect(ev.filter((x) => x === 'shoot').length).toBe(n)
})
it('스펠링: 놓쳐도 순서가 바뀌지 않음', () => {
  const L = ['c', 'a', 't'].map((id) => ({ id, pic: id, cat: 'l' })), pool = ['c', 'a', 't', 's', 'p', 'n'].map((id) => ({ id, pic: id, cat: 'l' }))
  for (let i = 0; i < 300; i++) {
    const r = seed(i), g = new Game(L, pool, { ...CFG, boss: false, ordered: true }, () => {}, r), m = { at: 0 }
    for (let t = 0; t < 1500 && g.phase !== 'end'; t += 1 / 30) { some(g as Game<EggItem>, r, m); g.step(1 / 30) }
    expect(g.met.map((x) => x.id)).toEqual(['c', 'a', 't'])
  }
})
it('동생 방: 두 줄, 내려오지 않고 기다림, 대왕 알 없음', () => {
  const cfg: Cfg = { lanes: 2, fall: 0, boss: false, helpAt: 1 }
  stat(random, cfg)
  const { ev } = play(() => {}, 5, cfg, 60)
  expect(ev.map((e) => e.type)).toEqual(['ask'])
})
it('문제 30,000개: 정답 하나 · 닮은 그림 없음 · 같은 자리 3번 연속 없음 · 자리 고르게', () => {
  const rnd = seed(11), hist: number[] = [], n = [0, 0, 0]
  for (let i = 0; i < 30000; i++) {
    const t = POOL[Math.floor(rnd() * POOL.length)], q = makeQuestion(t, POOL, hist, 3, rnd, i % 2 === 0)
    if (q.words.filter((w) => w.id === t.id).length !== 1 || q.words[q.at] !== t) throw new Error('정답')
    if (new Set(q.words.map((w) => w.pic)).size !== 3) throw new Error('같은 그림')
    for (const a of q.words) for (const b of q.words) if (a !== b && a.groups?.some((g) => b.groups?.includes(g))) throw new Error('닮은 그림')
    n[q.at]++
    if (i > 1 && hist[i] === hist[i - 1] && hist[i] === hist[i - 2]) throw new Error('3번 연속')
  }
  for (const x of n) expect(Math.abs(x / 30000 - 1 / 3)).toBeLessThan(0.01)
})
