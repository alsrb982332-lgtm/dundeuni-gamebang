import { describe, expect, it } from 'vitest'
import { confusable, FOODS, ITEMS, id, item, lines, makeRound, nextLevel, nextScene, replyKey, sceneGroup, sceneOptions, scenes, WORDS } from './logic'
import { textKey } from '../../shared/useVoice'

/* 9차: 알파벳 몬스터 규칙 */
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('알파벳 몬스터', () => {
  it('문제마다 정답은 하나: 오답은 다른 글자 + 헷갈리는 소리 아님, 오답끼리도 다른 글자', () => {
    for (const [pool, n] of [[FOODS, 6], [WORDS, 4], [WORDS, 6]] as const) {
      for (let i = 0; i < 300; i++) {
        const r = makeRound(pool, [], rnd, n)
        expect(r.options).toHaveLength(n)
        expect(r.options.filter((w) => w.l === r.target.l)).toHaveLength(1)
        const wrong = r.options.filter((w) => w !== r.target)
        for (const w of wrong) expect(confusable(w.l, r.target.l)).toBe(false)
        expect(new Set(wrong.map((w) => w.l)).size).toBe(n - 1)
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

  it('영어 문장: a/an/some, 여럿, 소리, 녹음 이름표', () => {
    const L = lines()
    expect(L.am_f1_ant).toBe("Let's find the ant!")
    expect(L.am_f1b_grapes).toBe('Where are the grapes?')
    expect(L.am_yum_banana).toBe('Banana! buh, buh, banana!')
    expect(L.am_want0_apple).toBe('I want an apple, please!')
    expect(L.am_want1_bread).toBe('Can I have some bread?')
    expect(L.am_yuck_grapes).toBe('Oops! Those are grapes.')
    expect(L.am_no_umbrella).toBe("Hmm, that's an umbrella. Try again!")
    expect(L.am_feed_B).toBe('Feed me something that starts with B!')
    expect(L.am_feed_Q).toBeUndefined()
    for (const w of WORDS) expect(L['am_yes_' + id(w)]).toBeTruthy()
    /* 첫소리가 글자 소리와 다른 낱말은 소리 놀이에서 뺌 */
    for (const k of ['cheese', 'giraffe', 'icecream', 'owl', 'sunglasses']) expect(WORDS.some((w) => id(w) === k)).toBe(false)
    /* 낱말 id 는 겹치지 않음 (과일 Orange · 색 Orange 도 따로) */
    expect(new Set(ITEMS.map(id)).size).toBe(ITEMS.length)
    expect(WORDS.length).toBeGreaterThan(130)
  })

  it('같이 놀기: 모든 장면의 문장·보기가 있고, 고르는 장면은 정답이 꼭 하나', () => {
    const L = lines()
    const all = scenes()
    expect(all.length).toBeGreaterThan(50)
    for (const s of all) {
      expect(L[s.ask], s.ask).toBeTruthy()
      for (let i = 0; i < 20; i++) {
        const o = sceneOptions(s, rnd)
        expect(o).toHaveLength(4)
        expect(new Set(o.map(id)).size).toBe(4)
        if (s.kind === 'pick') {
          expect(o.filter((w) => id(w) === s.target)).toHaveLength(1)
          expect(L[replyKey(s, item(s.target!))]).toBeTruthy()
          for (const w of o) if (id(w) !== s.target) expect(L['am_no_' + id(w)], id(w)).toBeTruthy()
        } else for (const w of o) expect(L[replyKey(s, w)], s.id + ' ' + id(w)).toBeTruthy()
      }
    }
    /* 같은 묶음이 바로 이어 나오지 않음 */
    let recent: string[] = []
    for (let i = 0; i < 50; i++) {
      const s = nextScene(all, recent, rnd)
      expect(recent).not.toContain(sceneGroup(s))
      recent = [...recent, sceneGroup(s)].slice(-4)
    }
    expect(L.am_ta_rabbit).toBe('The rabbit is hungry. What does the rabbit eat?')
    expect(L.am_tq_cow).toBe('Who says "Moo"?')
  })
})

describe('부모 녹음: 문장 이름표', () => {
  it('그림 글자·물결·느낌표 여러 개는 빼고 같은 이름표', () => {
    expect(textKey('최고야!! 🎉 기역~')).toBe(textKey('최고야! 기역'))
    expect(textKey('Apple', 'en-US')).toBe('t:en:Apple')
    expect(textKey('Apple', 'en-US')).not.toBe(textKey('Apple'))
  })
})
