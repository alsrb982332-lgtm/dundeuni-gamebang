import { describe, expect, it } from 'vitest'
import { confusable, FOODS, lines, makeRound, nextLevel, WORDS } from './logic'
import { textKey } from '../../shared/useVoice'

/* 9차: 알파벳 몬스터 규칙 */
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('알파벳 몬스터', () => {
  it('문제마다 정답은 하나: 오답은 다른 글자 + 헷갈리는 소리 아님, 오답끼리도 다른 글자', () => {
    for (const pool of [FOODS, WORDS]) {
      for (let i = 0; i < 300; i++) {
        const r = makeRound(pool, [], rnd)
        expect(r.options).toHaveLength(4)
        expect(r.options.filter((w) => w.l === r.target.l)).toHaveLength(1)
        const wrong = r.options.filter((w) => w !== r.target)
        for (const w of wrong) expect(confusable(w.l, r.target.l)).toBe(false)
        expect(new Set(wrong.map((w) => w.l)).size).toBe(3)
      }
    }
  })

  it('계획서 예: B 문제에 Bread 는 오답으로 안 나옴, C 문제에 K·S 음식 안 나옴', () => {
    for (let i = 0; i < 200; i++) {
      const r = makeRound(FOODS.filter((f) => f.l !== 'B' || f.w === 'Banana' || f.w === 'Bread'), [], rnd)
      if (r.target.l === 'C') expect(r.options.some((w) => w.l === 'K' || w.l === 'S')).toBe(false)
    }
    expect(confusable('G', 'J')).toBe(true)
    expect(confusable('B', 'D')).toBe(false)
  })

  it('최근 글자는 되도록 피함', () => {
    const letters = [...new Set(FOODS.map((f) => f.l))]
    const recent = letters.slice(0, letters.length - 1)
    for (let i = 0; i < 20; i++) expect(makeRound(FOODS, recent, rnd).target.l).toBe(letters[letters.length - 1])
  })

  it('찾아 주기: 첫 번에 3번 맞히면 다음 단계, 최대 3, 부모 고정 우선', () => {
    expect(nextLevel(1, 2)).toEqual({ level: 1, streak: 2 })
    expect(nextLevel(1, 3)).toEqual({ level: 2, streak: 0 })
    expect(nextLevel(3, 5).level).toBe(3)
    expect(nextLevel(1, 0, 3).level).toBe(3)
  })

  it('영어 문장: an/a, 소리, 녹음 이름표', () => {
    const L = lines()
    expect(L.am_f1_ant).toBe("Let's find an Ant!")
    expect(L.am_f1_bear).toBe("Let's find a Bear!")
    expect(L.am_yum_banana).toBe('Yummy! Banana! buh, buh, Banana!')
    expect(L.am_feed_B).toBe('Feed me something that starts with B!')
    expect(L.am_feed_Q).toBeUndefined()
    for (const w of WORDS) expect(L['am_yes_' + w.w.toLowerCase().replace(/[^a-z]/g, '')]).toBeTruthy()
  })
})

describe('부모 녹음: 문장 이름표', () => {
  it('그림 글자·물결·느낌표 여러 개는 빼고 같은 이름표', () => {
    expect(textKey('최고야!! 🎉 기역~')).toBe(textKey('최고야! 기역'))
    expect(textKey('Apple', 'en-US')).toBe('t:en:Apple')
    expect(textKey('Apple', 'en-US')).not.toBe(textKey('Apple'))
  })
})
