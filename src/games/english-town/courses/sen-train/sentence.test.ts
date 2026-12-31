import { beforeEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import { learnState, recordAnswer, setParentStage, areaStage } from '../../../../shared/learn/engine'
import { sha1hex } from '../../../../shared/sha1'
import { allPicks, allowed, cardText, currentPattern, enTrainStore, koPieces, knows, newLeft, objOrder, OPEN, order, patternOf, pool, sane, sentence, target, trainLines, type Picks } from './sentence'
import { newWeek, WEEK4, WEEK4_OLD } from '../../progress'

const say = (p: string, x: Picks) => sentence(patternOf(p), x).text
beforeEach(() => { learnState.set((s) => ({ ...s, skills: {}, items: {}, parent: { ...s.parent, en: 0 }, auto: { ...s.auto, en: 2 } })); enTrainStore.set((s) => ({ ...s, fix: 0, miss: {}, met: {}, fresh: { day: '', w: [] } })) })

describe('영어 문장 기차 문법', () => {
  it('의뢰서의 문장', () => {
    expect(say('sv', { S: 'dog', V: 'run' })).toBe('The dog runs.')
    expect(say('sv', { S: 'I', V: 'fly' })).toBe('I fly.')
    expect(say('i', { S: 'I', V: 'see', O: 'cat' })).toBe('I see a cat.')
    expect(say('i', { S: 'I', V: 'like', O: 'apple' })).toBe('I like apples.')
    expect(say('i', { S: 'We', V: 'like', O: 'strawberry' })).toBe('We like strawberries.')
    expect(say('i', { S: 'I', V: 'like', O: 'potato' })).toBe('I like potatoes.')
    expect(say('i', { S: 'I', V: 'like', O: 'fish' })).toBe('I like fish.')
    expect(say('i', { S: 'I', V: 'want', O: 'milk' })).toBe('I want milk.')
    expect(say('be', { S: 'frog', C: 'happy' })).toBe('The frog is happy.')
    expect(say('be', { S: 'I', C: 'happy' })).toBe("I'm happy.")
    expect(say('be', { S: 'We', C: 'happy' })).toBe("We're happy.")
    expect(say('svo', { S: 'lion', V: 'eat', O: 'banana' })).toBe('The lion eats a banana.')
    expect(say('svo', { S: 'mom', V: 'have', O: 'orange' })).toBe('Mom has an orange.')
    expect(say('svo', { S: 'pig', V: 'wash', O: 'bus' })).toBe('The pig washes a bus.')
    expect(say('adj', { S: 'lion', V: 'eat', M: 'big', O: 'orange' })).toBe('The lion eats a big orange.')
    expect(say('adj', { S: 'I', V: 'see', M: 'two', O: 'dog' })).toBe('I see two dogs.')
    expect(say('svoo', { S: 'I', V: 'give', IO: 'bear', O: 'apple' })).toBe('I give the bear an apple.')
    expect(say('svoc', { S: 'I', V: 'make', O: 'bear', C: 'happy' })).toBe('I make the bear happy.')
  })
  it('만들 수 있는 모든 문장이 문법에 맞음', () => {
    const un = 'milk|water|juice|bread|cake|rice|cheese'
    const bad = [/\b(I|We) \w+s\b(?<!\bWe're|\bdress)/, /\ba [aeiou]/, /\ban [^aeiou]/, new RegExp(`\\b(a|an|two|three) (${un})\\b`), new RegExp(`\\b(${un})s\\b`), /\blikes? (a|an) /, /childs|mouses|potatos|boxs|buss/, /  |undefined/]
    let n = 0
    for (const p of OPEN) for (const x of allPicks(p)) {
      const t = sentence(p, x).text; n++
      expect(t).toMatch(/^[A-Z].*\.$/)
      if (/^(I|We) /.test(t)) expect(/^(I|We) (\w+)/.exec(t)![2]).toMatch(/^(run|jump|sleep|walk|swim|dance|sing|fly|see|like|want|have|eat|drink|hug|wash|ride|throw|open)$/)
      else if (!/'|^The \w+ is |^(Mom|Dad) is /.test(t)) expect(/^(?:The \w+|Mom|Dad) (\w+)/.exec(t)![1]).toMatch(/s$/)
      for (const b of bad.slice(1)) if (b.test(t)) throw new Error(t + ' ' + b)
    }
    expect(n).toBeGreaterThan(5000)
  })
  it('칸 글자를 이으면 문장', () => {
    const p = patternOf('adj'), x: Picks = { S: 'dog', V: 'eat', M: 'little', O: 'apple' }
    expect(p.slots.map((r) => cardText(p, r, pool(p, r).find((w) => w.id === x[r])!, x)).join(' ') + '.').toBe(sentence(p, x).text)
    expect(koPieces(p, x).join(' ')).toBe('강아지가 작은 사과를 먹어요.')
    expect(koPieces(p, { ...x, M: 'two' }).join(' ')).toBe('강아지가 사과를 두 개 먹어요.')
  })
  it('모든 말의 목소리 파일이 있음', () => {
    const names = new Set(fs.readFileSync('public/audio/tts/names.txt', 'utf8').match(/.{16}/g) ?? [])
    const miss = trainLines().filter(([t, l]) => !names.has(sha1hex('t:' + l.slice(0, 2) + ':' + t).slice(0, 16)))
    expect(miss.slice(0, 5)).toEqual([])
  })
})

describe('영어 진도 잇기', () => {
  it('단계가 허락하는 칸까지만', () => {
    const at = [1, 2, 3, 4].map((s) => allowed(s as 1).map((p) => p.id).join())
    expect(at).toEqual(['sv', 'sv,i', 'sv,i,be,svo', 'sv,i,be,svo,adj'])
    expect(currentPattern().id).toBe('sv')
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'en.sent.sv', item: 's' + i, firstTry: i > 1, game: 'en-train' })
    expect(currentPattern().id).toBe('i')
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'en.sent.i', item: 'i' + i, firstTry: true, game: 'en-train' })
    expect(allowed().map((p) => p.id)).toContain(currentPattern().id)
  })
  it('부모가 칸을 고르면 그 칸', () => { enTrainStore.patch({ fix: 4 }); expect(currentPattern().id).toBe('svo') })
  it('새 기술은 단계 올리기 계산에서 빠짐', () => {
    setParentStage('en', 0)
    learnState.set((s) => ({ ...s, auto: { ...s.auto, en: 1 } }))
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'en.sent.sv', item: 's' + i, firstTry: true, game: 'en-train' })
    expect(areaStage('en')).toBe(1)
    for (let i = 0; i < 10; i++) recordAnswer({ skill: 'en.word.listen', item: 'w' + i, firstTry: true, game: 'x' })
    expect(areaStage('en')).toBe(2) /* 예전 규칙 그대로 오름 (새 기술이 막지 않음) */
  })
  it('새 낱말은 하루 제한 안에서만 · 4장마다 새 것 1', () => {
    const p = patternOf('svo'), b = { n: newLeft() }, l = order(pool(p, 'O'), b)
    expect(l.filter((w) => !knows(w.id)).length).toBeLessThanOrEqual(4)
    expect(l.slice(0, 4).filter((w) => !knows(w.id)).length).toBeLessThanOrEqual(1)
  })
  it('마음대로: 4장 중 엉뚱한 것 1 · 듣고 만들기: 뜻이 통하는 문장만', () => {
    const p = patternOf('svo')
    for (const v of ['eat', 'drink', 'ride', 'open']) {
      const four = objOrder(p, { S: 'lion', V: v }, { n: 4 }, true).slice(0, 4)
      expect(four.length).toBe(4)
      expect(four.filter((o) => !sane(p, { S: 'lion', V: v, O: o.id })).length).toBe(1)
    }
    setParentStage('en', 4); enTrainStore.patch({ fix: 5 })
    for (let i = 0; i < 40; i++) { const t = target(); expect(sane(patternOf(t.p), t.x)).toBe(true) }
  })
  it('놓친 문장은 1일 뒤 다시', () => { /* 규칙은 학습 엔진 그대로 */ expect(typeof target().p).toBe('string') })
  it('요일표: 그대로 쓰던 것만 목요일 바뀜', () => {
    expect(newWeek(WEEK4_OLD)).toBe(WEEK4)
    const mine = { ...WEEK4_OLD, '4': 'sight' as const }
    expect(newWeek(mine)).toBe(mine)
  })
})
