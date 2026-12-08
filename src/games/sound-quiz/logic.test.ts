import { describe, expect, it } from 'vitest'
import { CRITTERS } from '../../shared/critters'
import { checkSeq, makeMemory, makeQuiz, poolOf, quizLines, rightEn, rightKo } from './logic'

const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }

describe('누구 소리일까? (16차)', () => {
  it('문제 5개 · 정답 겹치지 않음 · 보기 3개 안에 정답', () => {
    const qs = makeQuiz('animal', seeded(7))
    expect(qs).toHaveLength(5)
    expect(new Set(qs.map((q) => q.answer.id)).size).toBe(5)
    for (const q of qs) { expect(q.options).toHaveLength(3); expect(q.options.some((o) => o.id === q.answer.id)).toBe(true); expect(new Set(q.options.map((o) => o.id)).size).toBe(3) }
  })
  it('공룡·괴물 문제는 공룡 2 + 괴물 머리 4', () => {
    const p = poolOf('dino')
    expect(p.filter((c) => c.kind === 'dino').map((c) => c.id).sort()).toEqual(['longneck', 'trex'])
    expect(p.filter((c) => c.kind === 'monster')).toHaveLength(4)
  })
  it('기억 놀이: 순서 + 한 마리 더, 순서 확인', () => {
    const m = makeMemory(3, seeded(3))
    expect(m.seq).toHaveLength(3)
    expect(m.options).toHaveLength(4)
    for (const s of m.seq) expect(m.options).toContain(s)
    const ids = m.seq.map((c) => c.id)
    expect(checkSeq(m.seq, ids.slice(0, 1))).toBe('go')
    expect(checkSeq(m.seq, ids)).toBe('ok')
    expect(checkSeq(m.seq, [ids[1]])).toBe('no')
  })
  it('말: 조사·영어', () => {
    const cow = CRITTERS.find((c) => c.id === 'cow')!
    expect(rightKo(cow)).toBe('맞아! 소가 음매~ 하고 울어!')
    expect(rightEn(cow)).toBe('Cow! Moo!')
    expect(rightKo(CRITTERS.find((c) => c.id === 'lion')!)).toBe('맞아! 사자가 어흥! 하고 울어!')
    expect(quizLines().every((l) => !/undefined/.test(l.text))).toBe(true)
  })
  it('흉내말이 모두 있고, 동물·공룡 울음소리는 만든 소리가 있음', () => {
    for (const c of CRITTERS) { expect(c.cry).toBeTruthy(); if (c.kind !== 'monster') { expect(c.synth).toBeTruthy(); expect(c.cryEn).toBeTruthy() } }
  })
})
