import { beforeEach, describe, expect, it } from 'vitest'
import { areaStage, currentSkills, dueItems, easyEn, restartAll, learnState, mastered, nextItems, placeFrom, recordAnswer, REVIEW_MAX, setParentStage } from './engine'

const D = (s: string) => new Date(s + 'T10:00:00')
const reset = () => learnState.set({ version: 1, parent: { ko: 0, num: 0, en: 0, think: 0 }, auto: { ko: 0, num: 0, en: 0, think: 0 }, skills: {}, items: {}, review: { day: '', shown: [] }, log: {} })

describe('학습 엔진 (13번 A)', () => {
  beforeEach(reset)

  it('최근 10문제 중 8개 이상 첫 시도에 맞히면 해냄', () => {
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'num.count5', item: String(i % 5 + 1), firstTry: i !== 3 && i !== 7, game: 't' }, D('2026-12-25'))
    expect(mastered('num.count5')).toBe(true)
  })
  it('7개면 아직', () => {
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'num.count5', item: 'x' + i, firstTry: i > 2, game: 't' }, D('2026-12-25'))
    expect(mastered('num.count5')).toBe(false)
  })
  it('틀린 것은 다음 날 복습 (1·3·7일)', () => {
    recordAnswer({ skill: 'en.word.listen', item: 'cat', firstTry: false, game: 'alpha' }, D('2026-12-25'))
    expect(dueItems('en', D('2026-12-25')).length).toBe(0)
    expect(dueItems('en', D('2026-12-26')).map((d) => d.key)).toEqual(['en:cat'])
    recordAnswer({ skill: 'en.word.listen', item: 'cat', firstTry: true, game: 'spell' }, D('2026-12-26'))
    expect(dueItems('en', D('2026-12-28')).length).toBe(0)
    expect(dueItems('en', D('2026-12-29')).length).toBe(1)
  })
  it('다음 날 다른 놀이에서 복습 문제가 나옴 (하루 최대 5개)', () => {
    for (const w of ['cat', 'dog', 'pig', 'hen', 'fox', 'cow', 'bee']) recordAnswer({ skill: 'en.word.listen', item: w, firstTry: false, game: 'alpha' }, D('2026-12-25'))
    const pool = ['cat', 'dog', 'pig', 'hen', 'fox', 'cow', 'bee', 'sun', 'cup', 'hat', 'bus', 'map'].map((item) => ({ skill: 'en.word.listen', item }))
    const a = nextItems('en', 10, { pool, game: 'spell', now: D('2026-12-26') })
    const due = new Set(['cat', 'dog', 'pig', 'hen', 'fox', 'cow', 'bee'])
    expect(a.filter((c) => due.has(c.item)).length).toBeGreaterThanOrEqual(3)
    nextItems('en', 10, { pool, game: 'spell', now: D('2026-12-26') })
    nextItems('en', 10, { pool, game: 'spell', now: D('2026-12-26') })
    expect(learnState.get().review.shown.length).toBeLessThanOrEqual(REVIEW_MAX)
  })
  it('한글과 영어는 같이 오름: 먼저 해낸 쪽은 기다림', () => {
    restartAll(); expect([areaStage('ko'), areaStage('en'), easyEn()]).toEqual([1, 1, true])
    const ten = (skill: string) => { for (let i = 0; i < 10; i++) recordAnswer({ skill, item: 'x' + i, firstTry: true, game: 't' }) }
    ten('en.word.listen'); expect(areaStage('en')).toBe(1)
    ten('ko.word.picture'); expect([areaStage('ko'), areaStage('en')]).toEqual([1, 1])
    ten('ko.onomat'); expect([areaStage('ko'), areaStage('en')]).toEqual([2, 2]); expect(easyEn()).toBe(true)
    ten('ko.word.whole'); ten('ko.adj'); expect([areaStage('ko'), areaStage('en')]).toEqual([2, 2])
    ten('en.letter.name'); ten('en.letter.sound'); expect([areaStage('ko'), areaStage('en')]).toEqual([3, 3]); expect(easyEn()).toBe(false)
  })
  it('부모가 단계를 바꾸면 내는 문제가 달라짐', () => {
    const pool = [{ skill: 'num.count5', item: '3' }, { skill: 'num.to30', item: '23' }, { skill: 'num.to50', item: '43' }]
    setParentStage('num', 1)
    expect(nextItems('num', 3, { pool }).map((c) => c.item)).toEqual(['3'])
    setParentStage('num', 4)
    expect(areaStage('num')).toBe(4)
    expect(nextItems('num', 3, { pool }).length).toBe(3)
  })
  it('시작 놀이: 처음 틀린 곳 바로 앞 단계', () => {
    expect(placeFrom([{ stage: 1, ok: true }, { stage: 2, ok: true }, { stage: 3, ok: false }, { stage: 4, ok: true }])).toBe(2)
    expect(placeFrom([{ stage: 1, ok: false }])).toBe(1)
  })
  it('앞 기술을 해내면 다음 기술이 열림', () => {
    setParentStage('ko', 3)
    expect(currentSkills('ko').some((s) => s.id === 'ko.syllable.eo')).toBe(false)
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'ko.syllable.a', item: '가' + i, firstTry: true, game: 't' })
    expect(currentSkills('ko').some((s) => s.id === 'ko.syllable.eo')).toBe(true)
  })
})
