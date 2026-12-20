import { describe, expect, it } from 'vitest'
import { BABY_EFFECTS, cameraErrorKind, detectMode, EFFECTS, GROUPS, magicEdges, MISSIONS, NO_MAGIC, prunePhotos, sortByUse, type Expr } from './logic'

const E = (o: Partial<Expr> = {}): Expr => ({ jawOpen: 0, smile: 0, blink: 0, cheekPuff: 0, browUp: 0, ...o })

describe('매직미러 규칙', () => {
  it('사진은 최근 30장만 남김', () => {
    const list = Array.from({ length: 33 }, (_, i) => ({ id: 'p' + i, at: i }))
    const { keep, drop } = prunePhotos(list)
    expect(keep).toHaveLength(30)
    expect(drop.map((p) => p.id)).toEqual(['p2', 'p1', 'p0'])
    expect(keep[0].id).toBe('p32')
  })

  it('표정 마법은 넘는 순간 한 번만, 충분히 내려가야 다시', () => {
    let s = magicEdges(NO_MAGIC, E({ jawOpen: 0.5 }))
    expect(s.fired).toEqual(['mouth'])
    s = magicEdges(s.now, E({ jawOpen: 0.5 }))
    expect(s.fired).toEqual([])
    s = magicEdges(s.now, E({ jawOpen: 0.35 })) /* 0.42 × 0.7 보다 큼 → 아직 켜진 채 */
    s = magicEdges(s.now, E({ jawOpen: 0.5 }))
    expect(s.fired).toEqual([])
    s = magicEdges(s.now, E({ jawOpen: 0.1 }))
    s = magicEdges(s.now, E({ jawOpen: 0.5 }))
    expect(s.fired).toEqual(['mouth'])
    expect(magicEdges(NO_MAGIC, E({ smile: 0.6, blink: 0.6 })).fired.sort()).toEqual(['blink', 'smile'])
  })

  it('느린 태블릿이면 가면 고정 모드', () => {
    expect(detectMode([30, 30])).toBe('measuring')
    expect(detectMode(Array(8).fill(30))).toBe('track')
    expect(detectMode(Array(8).fill(150))).toBe('fixed')
  })

  it('카메라 오류 나누기', () => {
    expect(cameraErrorKind({ name: 'NotAllowedError' })).toBe('denied')
    expect(cameraErrorKind({ name: 'NotFoundError' })).toBe('nocamera')
    expect(cameraErrorKind(new Error('x'))).toBe('other')
  })

  it('많이 쓴 효과가 앞으로', () => {
    expect(sortByUse(['bunny', 'bear', 'cat'], { cat: 3, bear: 1 })).toEqual(['cat', 'bear', 'bunny'])
  })

  it('효과·미션 데이터', () => {
    for (const g of GROUPS) expect(EFFECTS.some((e) => e.group === g.id)).toBe(true)
    for (const id of BABY_EFFECTS) expect(EFFECTS.some((e) => e.id === id)).toBe(true)
    expect(new Set(EFFECTS.map((e) => e.id)).size).toBe(EFFECTS.length)
    expect(MISSIONS.length).toBeGreaterThanOrEqual(4)
    /* 외모 보정 효과 없음 */
    expect(EFFECTS.some((e) => /갸름|뽀샤시|피부|날씬/.test(e.name + e.line))).toBe(false)
  })
})
