import { describe, expect, it } from 'vitest'
import { SP_WORDS, SPELL_ORDER, VOWELS, advance, availableAt, learned, letterOpts, minL, pickRound, sentenceOf, spellStore, blankAt, curL } from './spell'
import W from '../../data/words.json'

describe('13번 D 스펠링 가게', () => {
  it('짧은 모음 세 글자 낱말 30개 이상 · 소문자 · 모음 순서 a → i → o → u → e', () => {
    const cvc = SP_WORDS.filter((x) => /^[a-z]{3}$/.test(x.w) && VOWELS.includes(x.w[1]))
    expect(cvc.length).toBeGreaterThanOrEqual(30)
    expect(SPELL_ORDER.slice(0, 6)).toEqual(['s', 'a', 't', 'p', 'i', 'n'])
    expect(SPELL_ORDER.filter((l) => VOWELS.includes(l))).toEqual(VOWELS)
    expect(new Set(SPELL_ORDER).size).toBe(26)
  })
  it('기본 낱말 120개 이상', () => {
    expect(W.words.length).toBeGreaterThanOrEqual(120)
  })
  it('안 배운 글자는 낱말에도 보기에도 안 나옴', () => {
    for (let L = minL(); L <= 26; L += 2) {
      const set = learned(L)
      for (const x of availableAt(L)) {
        expect([...x.w].every((c) => set.has(c))).toBe(true)
        for (const o of letterOpts(x.w[0], L, 2)) expect(set.has(o)).toBe(true)
      }
    }
  })
  it('문장 틀: I see a ~ / I like ~ / It is ~', () => {
    for (const x of SP_WORDS) expect(sentenceOf(x)).toMatch(/^(I see|I like|It is) .*\b/)
    expect(sentenceOf(SP_WORDS.find((x) => x.w === 'hot')!)).toBe('It is hot.')
  })
  it('모든 낱말이 1~6 걸음을 지나 다 함 (3 빈칸은 첫·끝·가운데)', () => {
    expect([0, 1, 2].map(blankAt)).toEqual([0, 2, 1])
    for (const x of SP_WORDS) {
      for (let g = 0; g < 20 && (spellStore.get().words[x.w]?.step ?? 1) < 7; g++) advance(x.w, true, spellStore.get().words[x.w]?.step ?? 1)
      expect(spellStore.get().words[x.w].step).toBe(7)
    }
    /* 틀리면 그 걸음 그대로 */
    spellStore.set((s) => ({ ...s, words: { ...s.words, cat: { step: 4, sub: 0, first: '' } } }))
    advance('cat', false, 4)
    expect(spellStore.get().words.cat.step).toBe(4)
  })
  it('한 판 5낱말 · 같은 낱말 두 번 안 나옴', () => {
    spellStore.set(() => ({ version: 1, L: 0, words: {}, newDay: { day: '', n: 0 } }))
    const r = pickRound(5)
    expect(r.length).toBeGreaterThanOrEqual(3)
    expect(new Set(r.map((x) => x.x.w)).size).toBe(r.length)
    const set = learned(curL())
    for (const it of r) expect([...it.x.w].every((c) => set.has(c))).toBe(true)
  })
})
