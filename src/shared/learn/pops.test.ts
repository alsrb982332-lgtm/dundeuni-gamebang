import { describe, expect, it } from 'vitest'
import { MAKERS, POP_KINDS, popLines } from './pops'
import { skillById } from './engine'

describe('13번 E 원래 게임 안 배움 질문', () => {
  it('게임 7개(괴물은 16차에서 손님 주문으로, 상상도화지는 21차에서 든든이 부탁으로) · 질문마다 정답이 보기 안에 · 말은 모두 미리 만들어 둠', () => {
    expect(Object.keys(POP_KINDS).length).toBeGreaterThanOrEqual(7)
    const lines = new Set(popLines())
    for (const kinds of Object.values(POP_KINDS)) for (const k of kinds) {
      for (let s = 0; s < 40; s++) {
        let x = s / 40 + 0.001
        const q = MAKERS[k](() => { x = (x * 9301 + 0.49297) % 1; return x })
        expect(skillById(q.skill), q.skill).toBeTruthy()
        const ids = q.opts.map((o) => o.id)
        for (const a of Array.isArray(q.ans) ? q.ans : [q.ans]) expect(ids, k).toContain(a)
        expect(new Set(ids).size).toBe(ids.length)
        for (const t of q.ask) expect(lines.has(t), t).toBe(true)
        if (q.kind !== 'ladder') for (const t of q.after ?? []) expect(lines.has(t), t).toBe(true)
      }
    }
  })
})
