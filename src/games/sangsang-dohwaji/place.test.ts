import { describe, expect, it } from 'vitest'
import { autoPlace, crowdK, newScene, ownCount, sameOf, SAME_MAX, STICKERS, stickerById, type LandId, type Placed, type Scene } from './logic'
import { BABY_ART, BABY_WORLDS, babyScale, babySpot } from './baby'
import { adds, canAsk, sameLimit, begin, ASKS } from './asks'

/* 25번 1-5: 60개까지 붙여도 서로 가리지 않음 */
const box = (p: Placed, h: number) => ({ x: p.x, y: p.y, w: h * 0.9, h })
const cover = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => Math.max(0, Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)) * Math.max(0, Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h)) / (a.w * a.h)
/** 절반 넘게 가려진 것의 비율 (앞에 있는 것 하나가 가리는 넓이) */
function hidden(sc: Scene, hOf: (p: Placed) => number) {
  const l = sc.stickers.filter((p) => !p.a).map((p) => ({ p, b: box(p, hOf(p)) }))
  return l.filter((a) => l.some((b) => b !== a && (b.p.y > a.p.y || (b.p.y === a.p.y && b.p.u > a.p.u)) && cover(a.b, b.b) > 0.5)).length / l.length
}
const rng = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
const animals = STICKERS.filter((s) => s.drawer === 'animal')
const mix = STICKERS.filter((s) => !s.hidden && !s.flat && !s.road && !['monster', 'myfish', 'family'].includes(s.drawer) && s.id !== 'pond')

describe('60개 붙이기', () => {
  for (const land of ['field', 'mountain', 'sea', 'volcano', 'ice', 'forest'] as LandId[]) it(land + ': 절반 넘게 가려진 것 5% 이하', () => {
    const r = rng(land.length * 77 + land.charCodeAt(0))
    let sum = 0, minX = 1600, maxX = 0; const N = 12
    for (let k = 0; k < N; k++) {
      const sc = newScene({ season: 'spring', land, sky: 'day' }), pool = k % 2 ? animals : mix
      while (ownCount(sc) < 60) {
        const def = pool[Math.floor(r() * pool.length)]
        if (sameOf(sc, { id: def.id }).length >= SAME_MAX) continue
        const s = crowdK(sc.stickers.length, def.h), a = autoPlace(def, sc, r, s)
        if (a.extra) sc.stickers.push({ u: sc.stickers.length + 1, ...a.extra, s: 1, f: false, a: true })
        sc.stickers.push({ u: sc.stickers.length + 1, id: def.id, x: a.x, y: a.y, s: 1, f: false, k: s })
        minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x)
      }
      sum += hidden(sc, (p) => stickerById(p.id)!.h * (p.k ?? 1))
    }
    expect(sum / N).toBeLessThanOrEqual(0.05)
    expect(minX).toBeLessThan(120); expect(maxX).toBeGreaterThan(1480)
  })
  for (const w of BABY_WORLDS) it('동생 방 ' + w.id, () => {
    const r = rng(w.id.length * 31 + 5); let sum = 0; const N = 12, ids = w.pages.flat()
    for (let k = 0; k < N; k++) {
      const sc = newScene({ season: 'spring', land: w.land, sky: 'day' })
      while (ownCount(sc) < 60) {
        const id = ids[Math.floor(r() * ids.length)]
        if (sameOf(sc, { id }).length >= SAME_MAX) continue
        const s = babyScale(sc.stickers.length), p = babySpot(id, BABY_ART[id].h * s, sc, r)
        sc.stickers.push({ u: sc.stickers.length + 1, id, ...p, s: 1, f: false, b: true, k: s })
      }
      sum += hidden(sc, (p) => BABY_ART[p.id].h * (p.k ?? 1))
    }
    expect(sum / N).toBeLessThanOrEqual(0.05)
  })
})
describe('같은 것은 5개까지', () => {
  const P = (u: number, id: string, o = {}): Placed => ({ u, id, x: 100 * u, y: 800, s: 1, f: false, ...o })
  it('영어 낱말이 같으면 같은 것 · 부탁이 놓은 것은 안 셈 · 괴물은 모습이 같은 것', () => {
    const sc = { ...newScene({ season: 'spring', land: 'field', sky: 'day' }), stickers: [P(1, 'mom'), P(2, 'fam-mom'), P(3, 'mom', { a: true }), P(4, 'monster', { m: { id: 'a' } }), P(5, 'monster', { m: { id: 'b' } })] } as Scene
    expect(sameOf(sc, { id: 'mom' })).toHaveLength(2); expect(sameOf(sc, { id: 'monster', m: { id: 'a' } })).toHaveLength(1)
  })
  it('이미 다섯이라 못 하는 부탁은 안 냄', () => {
    const sc = { ...newScene({ season: 'spring', land: 'field', sky: 'day' }), stickers: [1, 2, 3, 4, 5].map((u) => P(u, 'cat')) } as Scene
    const o = { sc, log: {}, day: '2026-12-31', stage: () => 4, now: new Set<string>(), avail: () => true, room: 40 }
    for (const a of ASKS) if (adds(a.rule).some(([id]) => id === 'cat')) expect(canAsk(a, o), a.id).toBe(false)
    const six = ASKS.find((a) => a.id === 'nu-flower-6')!
    expect(canAsk(six, o)).toBe(true); expect(sameLimit(begin(six, sc), 'flower')).toBe(6); expect(sameLimit(null, 'flower')).toBe(5)
  })
})
