import { describe, expect, it } from 'vitest'
import { CAP, judgeRun, makeParticles, MAX_LIFE, qualityOf, spawnCount, stepParticle, type FxType } from './core'

/* 앱개선 개발서 A: 공통 이펙트 규칙 */
let seed = 3
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const TYPES: FxType[] = ['confetti', 'stars', 'hearts', 'bubbles', 'sparkle', 'splash', 'snow', 'petals', 'leaves']

describe('공통 이펙트', () => {
  it('파티클 상한: 많이 40 · 보통 24 · 조금 10, 이미 있는 것까지 합쳐 넘지 않음', () => {
    expect(CAP).toEqual({ high: 40, mid: 24, low: 10 })
    expect(spawnCount('high', true, 0)).toBe(40)
    expect(spawnCount('high', false, 0)).toBe(24)
    expect(spawnCount('mid', true, 20)).toBe(4)
    expect(spawnCount('low', true, 10)).toBe(0)
    /* 여러 번 연달아 불러도 총합은 상한 */
    let alive = 0
    for (let i = 0; i < 10; i++) alive += spawnCount('high', true, alive)
    expect(alive).toBe(40)
  })

  it('모든 종류가 1.2초 안에 끝남', () => {
    for (const t of TYPES) {
      const ps = makeParticles(t, 30, { x: 400, y: 500 }, 800, 1200, t === 'confetti', rnd)
      expect(ps).toHaveLength(30)
      for (const p of ps) expect(p.life).toBeLessThanOrEqual(MAX_LIFE)
      let alive = ps
      for (let f = 0; f < 80; f++) alive = alive.filter((p) => stepParticle(p, 1 / 60))
      expect(alive.length, t).toBe(0) // 80프레임(1.33초) 뒤엔 하나도 없음
    }
  })

  it('품질: 움직임 줄이기면 조금, 부모가 고르면 그대로, 자동이면 기기에 저장된 값', () => {
    expect(qualityOf('auto', 'high', true)).toBe('low')
    expect(qualityOf('mid', 'high', false)).toBe('mid')
    expect(qualityOf('auto', 'mid', false)).toBe('mid')
  })

  it('자동 품질: 느린 프레임(평균 25ms 넘음)이 2초 넘게 쌓이면 한 단계 낮춤, 빠르면 줄어듦', () => {
    let st = { slowMs: 0, q: 'high' as const as 'high' | 'mid' | 'low' }
    let r = judgeRun(st, 30, 1200)
    expect(r).toMatchObject({ q: 'high', changed: false, slowMs: 1200 })
    st = { slowMs: r.slowMs, q: r.q }
    r = judgeRun(st, 30, 1200)
    expect(r).toMatchObject({ q: 'mid', changed: true, slowMs: 0 })
    expect(judgeRun({ slowMs: 1000, q: 'mid' }, 16, 1200).slowMs).toBe(400)
    expect(judgeRun({ slowMs: 5000, q: 'low' }, 40, 1200).q).toBe('low')
  })
})
