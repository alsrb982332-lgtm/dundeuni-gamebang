import { beforeEach, describe, expect, it } from 'vitest'
import { BW, clampAspect, COUNTS, LAYOUTS, makePieces, nextLevel, rulesOf, seeded, snaps, trayLayout, GAP } from './logic'
import { kidRec, recordDone } from './progress'
import { GAMES } from '../registry'

/* 쏙쏙 퍼즐 규칙 시험 (2026-11-30) */
beforeEach(() => localStorage.clear())

describe('쏙쏙 퍼즐', () => {
  it('형아랑 같이 안에 들어가는 게임', () => {
    expect(GAMES.find((g) => g.id === 'puzzle')?.host).toBe('hyeonga-rang')
  })

  it('5·6·8·9·10조각으로 나누고, 조각들이 그림판을 빈틈없이 덮음', () => {
    for (const c of COUNTS) {
      const bh = 750
      const ps = makePieces(c, bh, { jigsaw: false, seed: 'x' })
      expect(ps).toHaveLength(c)
      expect(LAYOUTS[c].reduce((a, b) => a + b, 0)).toBe(c)
      const area = ps.reduce((a, p) => a + p.w * p.h, 0)
      expect(Math.round(area)).toBe(BW * bh)
    }
  })

  it('직소 꼭지는 이웃 조각과 맞물림 (한쪽 볼록이면 다른 쪽 오목), 바깥 테두리는 평평', () => {
    const ps = makePieces(9, 900, { jigsaw: true, seed: 'giraffe' })
    for (const p of ps) {
      const right = ps.find((q) => q.row === p.row && q.col === p.col + 1)
      if (right) expect(p.pad.r > 0).not.toBe(right.pad.l > 0)
      else expect(p.pad.r).toBe(0)
      const below = ps.find((q) => q.row === p.row + 1 && q.col === p.col)
      if (below) expect(p.pad.b > 0).not.toBe(below.pad.t > 0)
      else expect(p.pad.b).toBe(0)
      if (p.row === 0) expect(p.pad.t).toBe(0)
      if (p.col === 0) expect(p.pad.l).toBe(0)
    }
    /* 같은 퍼즐은 늘 같은 모양 */
    expect(makePieces(9, 900, { jigsaw: true, seed: 'giraffe' }).map((p) => p.d)).toEqual(ps.map((p) => p.d))
    /* 10차: 줄마다 조각 수가 다른 5조각(2+3)도 물결 꼭지가 있음, 위아래 맞물림은 오목·볼록 짝 */
    const five = makePieces(5, 750, { jigsaw: true, seed: 'a' })
    expect(five.every((p) => p.d.includes('C'))).toBe(true)
    const conv = (p: { d: string }) => (p.d.match(/C/g) || []).length
    expect(five.reduce((a, p) => a + conv(p), 0) % 4).toBe(0)
    for (const p of five) { if (p.row === 0) expect(p.pad.t).toBe(0); if (p.row === 1) expect(p.pad.b).toBe(0) }
  })

  it('넉넉한 판정: 조각 크기의 40% 안이면 쏙', () => {
    const p = makePieces(6, 750, { jigsaw: false, seed: 'x' })[0]
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2
    expect(snaps(p, cx + Math.min(p.w, p.h) * 0.35, cy)).toBe(true)
    expect(snaps(p, cx + Math.min(p.w, p.h) * 0.45, cy)).toBe(false)
  })

  it('흩어 놓을 때 그림판 아래에 겹치지 않게, 조각 크기보다 작게', () => {
    for (const c of COUNTS) {
      const bh = 625
      const ps = makePieces(c, bh, { jigsaw: true, seed: 's' })
      const sp = trayLayout(ps, bh, seeded('t'))
      for (const s of sp) { expect(s.cy).toBeGreaterThan(bh + GAP); expect(s.s).toBeLessThanOrEqual(0.82) }
      for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) {
        const a = ps[i], b = ps[j]
        const ox = Math.abs(sp[i].cx - sp[j].cx) * 2 < a.w * sp[i].s + b.w * sp[j].s - 40
        const oy = Math.abs(sp[i].cy - sp[j].cy) * 2 < a.h * sp[i].s + b.h * sp[j].s - 40
        expect(ox && oy).toBe(false)
      }
    }
  })

  it('세로 사진은 정사각형, 넓은 그림은 16:10 까지', () => {
    expect(clampAspect(1133 / 1700)).toBe(1)
    expect(clampAspect(4 / 3)).toBeCloseTo(4 / 3)
    expect(clampAspect(3)).toBe(1.6)
  })

  it('난이도: 동생 5조각 네모·탭→탭, 형 레벨 따라 조각·직소·그림자', () => {
    expect(rulesOf('dong', 5)).toMatchObject({ count: 5, jigsaw: true, tapTap: true })
    expect(rulesOf('hyeong', 1)).toMatchObject({ count: 5, jigsaw: true })
    expect(rulesOf('hyeong', 3)).toMatchObject({ count: 6, jigsaw: true })
    expect(rulesOf('hyeong', 5)).toMatchObject({ count: 9, shadow: 0, peek: true })
  })

  it('레벨: 도와줘 없이 3번이면 위로, 도와줘 3번 이상인 판이 2번 이어지면 아래로', () => {
    let r = { level: 2, clean: 0, hard: 0 }
    r = nextLevel(r, 0); r = nextLevel(r, 0)
    expect(r.level).toBe(2)
    r = nextLevel(r, 0)
    expect(r.level).toBe(3)
    r = nextLevel(r, 4)
    expect(r.level).toBe(3)
    r = nextLevel(r, 3)
    expect(r.level).toBe(2)
    expect(nextLevel({ level: 1, clean: 0, hard: 1 }, 5).level).toBe(1)
  })

  it('앨범은 아이별 (동생이 해도 형 기록은 그대로)', () => {
    recordDone('dong', 'pic-lion', 5, 0)
    recordDone('dong', 'pic-lion', 6, 1)
    recordDone('dong', 'pic-lion', 5, 0)
    expect(kidRec('dong').done['pic-lion']).toEqual([5, 6])
    expect(kidRec('hyeong').done['pic-lion']).toBeUndefined()
  })
})
