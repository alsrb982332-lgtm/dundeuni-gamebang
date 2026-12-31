import { describe, expect, it } from 'vitest'
import { askLines, ASKS, askParts, begin, betweenOk, canAsk, goodParts, judge, needs, pickAsk, records, relOk, spotFor, stageFor, zoneOf, type DunAsk, type Rel } from './asks'
import { newScene, PROJECTS, stickerById, STICKERS, type Placed, type Scene } from './logic'
import { STICKER_PIC } from './stickerPic'
import { canBe, canPlace, tellLevel, tellLines, whereOf, wherePiece, whoPiece } from './tell'
import { addLine, BABY_WORLDS, todayFirst } from './baby'
import { facingOf } from '../../shared/art/facing'
import { areaOf } from '../../shared/learn/engine'

const field = () => newScene({ season: 'spring', land: 'field', sky: 'day' })
const P = (id: string, x: number, y: number, u = 99, s: 0 | 1 | 2 = 1): Placed => ({ u, id, x, y, s, f: false })
/* 나무 = 키 280, (800, 800). 토끼를 놓는 자리 — 위치마다 맞는 곳 20 · 틀린 곳 20 */
const T = P('tree', 800, 800, 1)
const grid = (xs: number[], ys: number[]) => xs.flatMap((x) => ys.map((y) => [x, y] as [number, number]))
const SPOTS: Record<Exclude<Rel, 'between'>, { yes: [number, number][]; no: [number, number][] }> = {
  side: { yes: grid([560, 620, 980, 1060, 1180], [700, 780, 830, 920]), no: [...grid([760, 800, 840], [560, 780, 860, 960]), ...grid([200, 1500], [700, 800, 900, 980])] },
  up: { yes: grid([720, 760, 800, 840, 880], [380, 460, 540, 620]), no: [...grid([760, 800, 840], [760, 840, 900]), ...grid([400, 560, 1050, 1300], [780, 860]), ...grid([200, 1400, 1550], [500])] },
  down: { yes: grid([720, 760, 800, 840, 880], [790, 840, 900, 980]), no: [...grid([720, 800, 880], [400, 500, 600]), ...grid([500, 600, 1000, 1100], [800, 900]), ...grid([100, 1400, 1500], [860])] },
  front: { yes: grid([720, 760, 800, 840, 880], [830, 870, 930, 990]), no: [...grid([720, 800, 880], [500, 640, 740]), ...grid([500, 600, 1000, 1100], [840, 900]), ...grid([100, 1400, 1500], [900])] },
  back: { yes: grid([720, 760, 800, 840, 880], [630, 680, 730, 770]), no: [...grid([720, 800, 880], [840, 900, 980]), ...grid([500, 600, 1000, 1100], [700, 760]), ...grid([100, 1400, 800], [420])] },
}
describe('위치 판정', () => {
  for (const r of Object.keys(SPOTS) as Exclude<Rel, 'between'>[]) it(`${r}: 맞는 자리 20 · 틀린 자리 20`, () => {
    const { yes, no } = SPOTS[r]
    expect(yes.length).toBe(20); expect(no.length).toBe(20)
    expect(yes.filter(([x, y]) => !relOk(r, P('rabbit', x, y), T))).toEqual([])
    expect(no.filter(([x, y]) => relOk(r, P('rabbit', x, y), T))).toEqual([])
  })
  it('between: 맞는 자리 20 · 틀린 자리 20', () => {
    const a = P('house', 420, 800, 1), b = P('tree', 1180, 800, 2)
    const yes = grid([520, 660, 800, 940, 1080], [660, 760, 820, 940]), no = [...grid([100, 250, 400, 1250, 1500], [700, 800, 900]), ...grid([600, 700, 800, 900, 1000], [500])]
    expect([yes.length, no.length]).toEqual([20, 20])
    expect(yes.every(([x, y]) => betweenOk(P('rabbit', x, y), a, b))).toBe(true)
    expect(no.some(([x, y]) => betweenOk(P('rabbit', x, y), a, b))).toBe(false)
  })
  it('빗나간 자리를 바르게 말함', () => {
    expect(zoneOf(P('rabbit', 800, 500), T)).toBe('up'); expect(zoneOf(P('rabbit', 1000, 800), T)).toBe('side')
    expect(zoneOf(P('rabbit', 100, 300), T)).toBe('far'); expect(zoneOf(P('bird', 800, 600), P('cloud', 800, 330))).toBe('down')
  })
})

/** 부탁을 정해진 자리에 놓아 끝까지 풀어 봄 */
function solve(a: DunAsk, sc0: Scene): string {
  const st = stageFor(a.rule, sc0, 1000)
  let sc: Scene = { ...sc0, stickers: [...sc0.stickers, ...st.add] }
  let d = begin(a, sc), u = 5000
  const r = a.rule
  for (let i = 0; i < 24; i++) {
    let p: Placed | null = null, moved: number | null = null
    if (r.k === 'rel') { const at = spotFor(d, sc); if (!at) return '자리 없음'; p = P(r.m, at.x, at.y, u++) }
    else if (r.k === 'num') p = P(r.m, 200 + i * 90, 800, u++)
    else if (r.k === 'pair' || r.k === 'grow' || r.k === 'cause' || r.k === 'pattern') { const id = r.k === 'cause' ? r.ok[0] : r.k === 'pattern' ? r.p[r.show % r.p.length] : r.m; const at = spotFor(d, sc, id); if (!at) return '자리 없음'; p = P(id, at.x, at.y, u++) }
    else if (r.k === 'adj') p = i === 0 ? P(r.big, 400, 800, u++, 2) : P(r.small, 1000, 800, u++, 0)
    else if (r.k === 'sort') { const by = d.step && r.then ? r.then : r.by; const id = { sky: 'cloud', wheel: 'car', animal: 'dog', water: 'boat', plant: 'flower', person: 'mom' }[by]; p = P(id, 200 + i * 200, 700, u++) }
    else if (r.k === 'split') { const s = sc.stickers.filter((x) => r.items.includes(x.id))[i]; if (!s) return '못 풂'; moved = s.u; const x = r.by === 'size' ? (['cow', 'elephant', 'whale'].includes(s.id) ? 250 : 1350) : s.x, y = r.by === 'water' ? (stickerById(s.id)!.place === 'water' ? 800 : 540) : s.y; sc = { ...sc, stickers: sc.stickers.map((q) => (q.u === s.u ? { ...q, x, y } : q)) } }
    else return 'ok'
    if (p) sc = { ...sc, stickers: [...sc.stickers, p] }
    const got = judge(d, sc, p ? p.u : moved!)
    if (got.ok) {
      if ((r.k === 'num' && r.more && !d.step) || (r.k === 'sort' && r.then && !d.step)) { d = r.k === 'num' ? { ...d, step: 1 } : { ...d, step: 1, base: sc.stickers.map((s) => s.u) }; continue }
      return 'ok'
    }
  }
  return '못 풂'
}
describe('든든이 부탁', () => {
  it('부탁 50개 이상 · 개념 9가지 · 개념마다 6개 이상 · 이름표가 겹치지 않음', () => {
    expect(ASKS.length).toBeGreaterThanOrEqual(50)
    const by: Record<string, number> = {}
    for (const a of ASKS) by[a.c] = (by[a.c] ?? 0) + 1
    expect(Object.keys(by).sort()).toEqual(['adj', 'cause', 'en', 'label', 'num', 'pair', 'pattern', 'sort', 'space'])
    expect(Object.values(by).every((n) => n >= 6)).toBe(true)
    expect(new Set(ASKS.map((a) => a.id)).size).toBe(ASKS.length)
    for (const a of ASKS) for (const id of needs(a.rule)) expect(stickerById(id), a.id).toBeTruthy()
  })
  it('모든 부탁이 풀림 (들판·바다·얼음나라)', () => {
    const bad: string[] = []
    for (const land of ['field', 'sea', 'ice'] as const) for (const a of ASKS) { const r = solve(a, newScene({ season: 'spring', land, sky: 'day' })); if (r !== 'ok') bad.push(land + ' ' + a.id + ' ' + r) }
    expect(bad).toEqual([])
  })
  it('만들기 놀이 여섯 가지에 배움 부탁이 하나씩 이상 · 모두 풀림', () => {
    for (const p of PROJECTS) {
      const l = p.asks.filter((a) => a.rule)
      expect(l.length, p.id).toBeGreaterThan(0)
      for (const a of l) { const sc = newScene(p.world); if (p.id === 'zoo') sc.stickers = [P('lion', 500, 800, 1), P('panda', 1100, 800, 2)]; expect(solve({ c: 'space', ...a.rule! }, sc), p.id + a.line).toBe('ok') }
    }
  })
  const opts = (stage: number, o = {}) => ({ sc: field(), log: {} as Record<string, string>, day: '2026-12-27', stage: () => stage, now: new Set<string>(), avail: () => true, room: 20, ...o })
  it('단계가 바뀌면 나오는 부탁도 바뀜 — 낮은 단계에도 옆·위·아래는 놀이로 (기록은 안 함)', () => {
    const list = (s: number) => new Set(ASKS.filter((a) => canAsk(a, opts(s))).map((a) => a.c))
    expect([...list(1)].sort()).toEqual(['num', 'pair', 'sort', 'space'])
    expect(list(2).has('adj') && list(2).has('pattern') && list(2).has('label')).toBe(true)
    expect(list(2).has('cause')).toBe(false); expect(list(3).has('cause')).toBe(true)
    expect(records({ skill: 'think.space' }, () => 1)).toBe(false); expect(records({ skill: 'think.space' }, () => 3)).toBe(true)
  })
  it('같은 부탁은 사흘 안에 안 나옴 · 영어는 우리말로 해낸 뒤에', () => {
    const a = ASKS.find((x) => x.id === 'sp-cat-down-tree')!, en = ASKS.find((x) => x.id === 'en-sp-cat-down-tree')!
    expect(canAsk(a, opts(3, { log: { [a.id]: '2026-12-25' } }))).toBe(false)
    expect(canAsk(a, opts(3, { log: { [a.id]: '2026-12-24' } }))).toBe(true)
    expect(canAsk(en, opts(4))).toBe(false); expect(canAsk(en, opts(4, { log: { [a.id]: '2026-12-26' } }))).toBe(true)
    expect(askParts(en)[0]).toEqual(['Put the cat under the tree.', 'en-US'])
  })
  it('앞·뒤는 옆·위·아래를 세 번 해낸 뒤 · 어제 틀린 낱말이 먼저', () => {
    const f = ASKS.find((x) => x.id === 'sp-dog-front-house')!
    expect(canAsk(f, opts(3))).toBe(false)
    expect(canAsk(f, opts(3, { log: { 'sp-cat-down-tree': '2026-12-01', 'sp-dog-side-house': '2026-12-01', 'sp-duck-up-rock': '2026-12-01' } }))).toBe(true)
    for (let i = 0; i < 20; i++) expect(needs(pickAsk(opts(1, { missed: ['오리'] }))!.rule)).toContain('duck')
  })
  it('말이 모두 있음 · 기술은 있는 것만', () => {
    for (const a of ASKS) { expect(askParts(a).every(([t]) => t.length > 1), a.id).toBe(true); expect(goodParts(a).length, a.id).toBeGreaterThan(0); expect(['ko', 'num', 'think', 'en']).toContain(areaOf(a.skill)) }
    expect(askLines().every(([t]) => !/undefined|[{}]/.test(t))).toBe(true)
  })
})
describe('이야기 만들기', () => {
  it('마디 말', () => {
    expect([whoPiece('rabbit'), wherePiece('tree', 'side'), whoPiece('elephant', 2)]).toEqual(['토끼가', '나무 옆에서', '커다란 코끼리가'])
    expect([tellLevel(1, false), tellLevel(3, false), tellLevel(3, true)]).toEqual([2, 3, 4])
    expect(whereOf(P('rabbit', 820, 860), T)).toBe('down')
  })
  it('나올 수 있는 말은 모두 목소리 목록에 있음', () => {
    const l = new Set(tellLines())
    for (const m of STICKERS.filter((s) => canBe(s.id))) for (const s of [0, 1, 2]) expect(l.has(whoPiece(m.id, s))).toBe(true)
    for (const a of STICKERS.filter((s) => canPlace(s.id))) for (const [x, y] of grid([300, 500, 600, 700, 800, 900, 1000, 1200], [100, 300, 450, 600, 750, 790, 850, 950])) expect(l.has(wherePiece(a.id, whereOf(P('rabbit', x, y), P(a.id, 800, stickerById(a.id)!.place === 'sky' ? 330 : 800)))), a.id).toBe(true)
  })
})
it('움직이는 스티커 그림은 보는 쪽을 앎 (뒷걸음 금지) — 앞을 보는 그림은 따로 적음', () => {
  const FRONT = ['bear', 'koala', 'sloth', 'crocodile', 'crab', 'peacock', 'fox', 'butterfly', 'ladybug', 'lion', 'panda', 'polarbear', 'penguin', 'baby', 'kid-a', 'kid-b', 'mom', 'dad', 'grandma', 'grandpa', 'firefighter', 'doctor', 'police', 'chef', 'zookeeper']
  const bad = Object.entries(STICKER_PIC).filter(([id, e]) => ['drive', 'fly', 'swim', 'walk', 'wander'].includes(stickerById(id)!.motion) && !facingOf(e) && !FRONT.includes(id)).map(([id]) => id)
  expect(bad).toEqual([])
})
it('스티커 그림 이름표는 모두 있는 스티커', () => { for (const id of Object.keys(STICKER_PIC)) expect(stickerById(id), id).toBeTruthy() })
it('아기 도화지: 말이 길어짐', () => {
  expect([1, 2, 3, 5].map((n) => addLine('dog', n, false))).toEqual(['강아지!', '강아지 둘!', '강아지가 많다!', '강아지가 많다!'])
  expect([addLine('bird', 1, false), addLine('boat', 1, true)]).toEqual(['새가 하늘에!', '배가 물에!'])
})

it('6-3 오늘의 낱말 2개가 아기 도화지 첫 쪽에', () => {
  const field = BABY_WORLDS[0], sea = BABY_WORLDS.find((w) => w.id === 'sea')!
  expect(todayFirst(field, ['버스', '사자']).slice(0, 6)).toEqual(expect.arrayContaining(['bus', 'lion']))
  expect(todayFirst(field, ['물고기'])).not.toContain('fish')
  expect(todayFirst(sea, ['물고기'])[0]).toBe('fish')
  expect(todayFirst(field, [])).toEqual(field.pages.flat())
})
