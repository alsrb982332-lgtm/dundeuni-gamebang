import { beforeEach, describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import * as R from './recipe'
import * as O from './orders'
import * as A from './after'
import { babyOwned } from './baby'
import { allLines } from './lines'
import { limitOf } from './offline'
import { addMonster, ALBUM_MAX, canvasMonsters, labStore, moveOldDex, pickGift, recipeOfSent, sentName, trimAlbum, type Mon } from './store'
import { monsterStore } from '../monster-maker/progress'
import { parseId, comboId, allCombos } from '../monster-maker/logic'

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
beforeEach(() => { labStore.set({ version: 1, got: {}, all: false, album: [], moved: false, rounds: 0, orders: 0, act: { day: '', n: 0 } }) })

describe('레시피', () => {
  it('부품 68개 · 색 8개, 그림이 모두 있음', () => {
    expect(R.SLOTS.filter((s) => s !== 'color').reduce((n, s) => n + R.PARTS[s].length, 0)).toBe(68)
    expect(R.PARTS.color).toHaveLength(8)
    const f = R.allFiles()
    expect(f.filter((x) => !existsSync('public/art/clay/monster-parts/' + x))).toEqual([])
  })
  it('몸 10개 × 모든 부품: 자리가 모두 숫자이고 몸 뒤·앞 차례가 맞음', () => {
    for (const b of R.PARTS.body) for (const s of R.SLOTS) for (const p of R.PARTS[s]) {
      const r = { ...R.FIRST, body: b.id, ...(s === 'body' ? {} : { [s]: p.id }) }
      const L = R.layers(r)
      expect(L.every((l) => [l.x, l.z, l.a, l.s].every(Number.isFinite))).toBe(true)
      const at = L.findIndex((l) => l.n === r.body)
      expect(L.findIndex((l) => l.t === 'eye')).toBeGreaterThan(at)
      expect(L.findIndex((l) => l.t === 'mouth')).toBeGreaterThan(at)
    }
  })
  it('이름표 왕복, 빈 부위, 옛 이름표와 안 섞임', () => {
    const r = R.randomRecipe(R.ALL_OWNED, rng(3))
    expect(R.parseRecipe(R.recipeId(r))).toEqual(r)
    expect(R.parseRecipe(R.recipeId({ ...r, back: null }))).toEqual({ ...r, back: null })
    expect(R.parseRecipe('dk-1-sp-hu-bd-rb')).toBeNull(); expect(parseId(R.recipeId(r))).toBeNull()
  })
  it('누른 자리 → 부위 (눈·머리·발·입)', () => {
    for (const b of R.PARTS.body) {
      const m = { ...R.FIRST, body: b.id }, f = R.ANCHORS[b.id].face, at = (z: number) => 410 - z * R.UNIT * R.VIEW
      expect(R.slotAt(m, 400, at(f.eyeY))).toBe('eye')
      expect(R.slotAt(m, 400, at(f.mouthY))).toBe('mouth')
      expect(R.slotAt(m, 400, at(R.ANCHORS[b.id].c[1] + 0.25))).toBe('head')
      expect(R.slotAt(m, 400, at(R.ANCHORS[b.id].bz))).toBe('foot')
    }
  })
  it('물감 섞기', () => {
    expect([R.mixOf('red', 'yellow'), R.mixOf('blue', 'yellow'), R.mixOf('red', 'blue'), R.mixOf('white', 'red'), R.mixOf('blue', 'white')]).toEqual(['orange', 'green', 'purple', 'pink', 'sky'])
    expect(R.mixOf('yellow', 'white')).toBeNull(); expect(R.mixOf('white', 'white')).toBeNull()
  })
  it('뿔 자리 개수 = 뿔 개수, 자리가 그림 안', () => { for (const b of R.PARTS.body) for (const n of [1, 2, 3]) { const s = R.hornSpots({ ...R.FIRST, body: b.id, head: 'horn' + n }); expect(s).toHaveLength(n); expect(s.flat().every((x) => x > 0 && x < 1)).toBe(true) } })
  it('21차: 괴물 10,000마리에 눈이 3개 이상인 것이 없음 (모든 부품·처음 부품·아기 방·선물)', () => {
    const rnd = rng(77), sets = [R.ALL_OWNED, R.ownedOf({}), babyOwned({}, true), babyOwned({ eye: ['three', 'four'] }, false), R.ownedOf({ eye: ['three', 'five', 'odd'], arm: ['four'], mouth: ['grin'] })]
    for (let i = 0; i < 10000; i++) { const r = R.randomRecipe(sets[i % 5], rnd); expect(R.eyeCount(r) <= 2 && !['three', 'four', 'five', 'odd'].includes(r.eye) && r.arm !== 'four' && r.mouth !== 'grin').toBe(true) }
    expect(R.starterOf('eye')).toEqual(['two', 'smile', 'sleepy', 'lash'])
  })
  it('21차: 저장된 옛 괴물은 그대로 읽고, 그릴 때만 눈 둘·통통 팔·활짝 입', () => {
    const old = { ...R.FIRST, eye: 'four', arm: 'four', mouth: 'grin' }
    expect(R.parseRecipe('v2:ball.yellow.four.grin.horn2.four.two.dinotail.belly')).toEqual({ ...R.FIRST })
    expect(R.filesOf(old)).toEqual(R.filesOf(R.FIRST)); expect(R.recipeId(old)).toBe(R.recipeId(R.FIRST)); expect(R.eyeCount(old)).toBe(2)
    expect(R.adjOf('eye', 'three')).toBe(R.adjOf('eye', 'two'))
  })
})

describe('옛 기록 옮기기', () => {
  const OLD = ['A', 'B', 'C', 'D'].flatMap((h) => ['1', '2', '3'].flatMap((b) => ['s', 'd'].flatMap((l) => ['r', 'b'].map((e) => [h, b, l, e].join('-')))))
  it('48가지가 모두 다른 모습, 표대로', () => {
    const rs = OLD.map((id) => recipeOfSent(id)!)
    expect(new Set(rs.map((r) => R.recipeId({ ...r, color: 'red' }))).size).toBe(48)
    expect(recipeOfSent('A-1-s-r')).toMatchObject({ eye: 'one', body: 'ball', foot: 'boot', head: 'horn2', back: null, arm: 'stub', deco: 'belly', mouth: 'smile' })
    expect(recipeOfSent('B-2-d-b')).toMatchObject({ mouth: 'teeth', body: 'fluff', foot: 'duck', head: 'ant', back: 'fly', eye: 'two' })
    expect(recipeOfSent('C-3-s-b')).toMatchObject({ eye: 'two', body: 'egg' }); expect(recipeOfSent('D-1-s-b')).toMatchObject({ deco: 'star' })
  })
  it('7차 뒤 5,120가지도 모두 새 레시피로, 서로 다름', () => {
    const all = allCombos().map((id) => R.recipeId(R.fromOld(parseId(id)!, '#ff0000')))
    expect(all.every((x) => R.parseRecipe(x))).toBe(true); expect(new Set(all).size).toBe(all.length)
  })
  it('도감 → 앨범: 이름·날짜 그대로, 옛 기록은 남음, 한 번만', () => {
    const id = comboId(parseId('A-1-s-r')!)
    monsterStore.set((s) => ({ ...s, kids: { ...s.kids, hyeong: { made: 1, copyOk: 0, fed: 0, dex: { [id]: { first: '2026-12-01', times: 2, color: '#C9EBA6' } } } } }))
    moveOldDex(); moveOldDex()
    const a = labStore.get().album
    expect(a).toHaveLength(1); expect(a[0]).toMatchObject({ day: '2026-12-01', old: id }); expect(a[0].r.color).toBe('green')
    expect(Object.keys(monsterStore.get().kids.hyeong.dex)).toEqual([id])
    expect(sentName(R.recipeId(a[0].r))).toBe(a[0].name)
  })
  it('가까운 색', () => { expect(['#F9C6DA', '#B9E0F7', '#C9EBA6', '#FFE58F', '#D9C7F5', '#FFCBA0'].map(R.nearestColor)).toEqual(['pink', 'sky', 'green', 'yellow', 'purple', 'orange']) })
  it('앨범 60마리: 오래된 것부터, 하트·옮겨 온 괴물은 남김', () => {
    const mk = (i: number, x: Partial<Mon> = {}): Mon => ({ id: 'm' + i, r: R.FIRST, name: '', at: i, day: '', ...x })
    const a = trimAlbum([mk(0, { old: 'x' }), mk(1, { heart: true }), ...Array.from({ length: 70 }, (_, i) => mk(i + 2))])
    expect(a.filter((m) => !m.old)).toHaveLength(ALBUM_MAX); expect(a[0].id).toBe('m0'); expect(a[1].id).toBe('m1'); expect(a.at(-1)!.id).toBe('m71')
    addMonster(R.FIRST); expect(labStore.get().album).toHaveLength(1)
  })
})

describe('손님 주문', () => {
  it('2,000개 모두 받은 부품으로 풀 수 있고, 처음엔 안 맞아 있음', () => {
    const rnd = rng(11)
    for (let i = 0; i < 2000; i++) {
      const got: Partial<Record<R.Slot, string[]>> = {}
      for (const s of R.SLOTS) got[s] = R.PARTS[s].filter(() => rnd() < (i % 4) / 3).map((p) => p.id)
      const o = R.ownedOf(got), start = O.startFor(o, rnd), lv = ((i % 4) + 1) as 1 | 2 | 3 | 4
      const ord = O.makeOrder(lv, start, o, O.randPick(rnd), rnd)
      expect(O.allFit(start, ord)).toBe(false)
      const s = O.solve(start, ord, o)
      expect(s && O.allFit(s, ord)).toBe(true)
      expect(R.SLOTS.every((k) => o[k].includes(s![k]!))).toBe(true)
      expect(ord.conds.length).toBe(lv === 4 ? ord.conds.length : lv)
      const en = O.makeOrderEn(lv, start, o, rnd)
      expect(en.conds.length).toBeGreaterThan(0); expect(O.solve(start, en, o)).toBeTruthy()
    }
  })
  it('말 조각', () => {
    expect(O.orderText({ level: 1, conds: [{ k: 'dot', n: 3 }] })).toBe('점이 셋인 괴물!')
    expect(O.orderText({ level: 1, conds: [{ k: 'body', v: 'tri' }] })).toBe('세모난 괴물!')
    expect(O.orderText({ level: 2, conds: [{ k: 'horn', n: 2 }, { k: 'color', v: 'blue' }] })).toBe('뿔이 둘인 파란 괴물!')
    expect(O.orderPieces({ level: 3, conds: [{ k: 'wing' }, { k: 'horn', n: 3 }, { k: 'body', v: 'star' }] })).toEqual(['날개가 있고', '뿔이 셋인', '별 모양 괴물!'])
    expect(O.orderText({ level: 4, conds: [{ k: 'sum', n: 5 }] })).toBe('뿔이랑 점을 더해서 다섯인 괴물!')
    expect(O.orderEn({ level: 1, lang: 'en', conds: [{ k: 'horn', n: 2 }] })).toEqual(['Two horns!'])
    expect(O.orderEn({ level: 1, lang: 'en', conds: [{ k: 'color', v: 'blue' }] })).toEqual(['A blue monster!'])
  })
  it('사슴뿔은 「뿔이 없는」이 아님', () => { expect(O.fits({ ...R.FIRST, head: 'antler' }, { k: 'nohorn' })).toBe(false); expect(O.fits({ ...R.FIRST, head: 'bunny' }, { k: 'nohorn' })).toBe(true) })
  it('선물: 없는 부품만, 다 받으면 없음', () => {
    const rnd = rng(5), got: Partial<Record<R.Slot, string[]>> = {}
    let n = 0
    for (;;) { const o = R.ownedOf(got), g = pickGift(o, rnd); if (!g) break; expect(o[g.slot]).not.toContain(g.id); got[g.slot] = [...(got[g.slot] ?? []), g.id]; n++ }
    expect(n).toBe(68 - 32)
  })
})

describe('만든 뒤 한 가지', () => {
  it('요일마다 돌아가고 단계에 맞는 것만', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((d) => A.pickAct(d, 0, { ko: 4, think: 4 }))).toEqual(A.ACT_ORDER)
    for (let d = 0; d < 7; d++) for (let k = 0; k < 7; k++) expect(['name', 'clue', 'turn']).not.toContain(A.pickAct(d, k, { ko: 1, think: 1 }))
  })
  it('단서는 답이 하나, 다음 차례 답이 맞음, 자모 합치기', () => {
    const rnd = rng(9), o = R.ownedOf({})
    for (let i = 0; i < 100; i++) {
      const c = A.clueSet(o, rnd); expect(c.list.map((r) => c.conds.every((x) => O.fits(r, x))).filter(Boolean)).toHaveLength(1); expect(c.conds.every((x) => O.fits(c.list[c.ans], x))).toBe(true)
      const t = A.turnSet(o, 3, rnd); expect(R.recipeId(t.opts[t.ans])).toBe(R.recipeId(t.row.length === 5 ? t.row[2] : t.row[0]))
    }
    expect(A.joinJamo('ㅂ', 'ㅗ')).toBe('보')
  })
})

it('비행기 모드: 받아 둔 그림만으로 주문이 모두 풀림', () => {
  const rnd = rng(33)
  expect(limitOf(new Set())).toBeNull()
  for (let k = 0; k < 20; k++) {
    /* 파랑은 거의 다, 빨강은 다, 노랑은 반만 받아 둔 상태 */
    const have = new Set([...R.filesOfColor('red'), ...R.filesOfColor('blue').filter(() => rnd() > 0.03), ...R.filesOfColor('yellow').filter(() => rnd() > 0.5)])
    const o = limitOf(have)!
    expect(o.color).toContain('red'); expect(o.color).not.toContain('yellow')
    for (let i = 0; i < 40; i++) {
      const s = R.randomRecipe(o, rnd), ord = O.makeOrder(((i % 4) + 1) as 1 | 2 | 3 | 4, s, o, O.randPick(rnd), rnd), done = O.solve(s, ord, o)
      expect(done).toBeTruthy()
      for (const r of [s, done!]) for (const f of R.filesOf(r)) expect(have.has(f), f).toBe(true)
    }
    /* 한 색뿐이고 몇 개만 받은 때 */
    const few = limitOf(new Set(R.filesOfColor('green').filter(() => rnd() > 0.3)))
    if (few) for (let i = 0; i < 20; i++) { const s = R.randomRecipe(few, rnd), ord = O.makeOrder(4, s, few, O.randPick(rnd), rnd); expect(O.solve(s, ord, few)).toBeTruthy(); A.clueSet(few, rnd); A.turnSet(few, 3, rnd) }
  }
})

it('말 조각은 모두 만들 목록에 있음', () => {
  const have = new Set(allLines().map((l) => (l.tone ?? '') + l.text))
  const rnd = rng(21)
  for (let i = 0; i < 400; i++) {
    const r = R.randomRecipe(R.ALL_OWNED, rnd)
    for (const t of R.introPieces(r, rnd)) expect(have.has(R.TONE[r.body] + t), t).toBe(true)
    const lv = ((i % 4) + 1) as 1 | 2 | 3 | 4
    for (const t of O.orderPieces(O.makeOrder(lv, r, R.ALL_OWNED, O.randPick(rnd), rnd))) expect(have.has(t), t).toBe(true)
    for (const t of O.orderEn(O.makeOrderEn(lv, r, R.ALL_OWNED, rnd))) expect(have.has(t), t).toBe(true)
    for (const w of A.sentence(r, lv).words) expect(have.has(w.t), w.t).toBe(true)
  }
  expect(JSON.parse(readFileSync('src/games/monster-lab/voice.json', 'utf8')).ml_hi).toBeTruthy()
})

describe('21차 1-5 도화지의 내 괴물', () => {
  it('만든 괴물이 저절로 — 하트 먼저, 최근 순, max 마리 + 예전에 보낸 괴물', () => {
    const mk = (i: number, x: Partial<Mon> = {}): Mon => ({ id: 'm' + i, r: { ...R.FIRST, body: R.PARTS.body[i % 10].id, color: R.PARTS.color[i % 8].id }, name: '', at: i + 1, day: '', ...x })
    const a = Array.from({ length: 15 }, (_, i) => mk(i, i === 2 ? { heart: true } : {}))
    const l = canvasMonsters(12, a, [{ id: 'A-1-s-r', at: 0 }])
    expect(l).toHaveLength(13); expect(l[0].id).toBe(R.recipeId(a[2].r)); expect(l[1].id).toBe(R.recipeId(a[14].r))
    expect(l.at(-1)!.id).toBe(R.recipeId(recipeOfSent('A-1-s-r')!))
    expect(canvasMonsters(6, [], [])).toEqual([])
  })
})
