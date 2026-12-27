import { describe, expect, it } from 'vitest'
import {
  balloonQ, CVC, distractors, errand, EXTRA_LIST, level2Open, letterCards, LOWER, nextLevel, pickWords, platform, SCENES, starsOf,
  thatIs, traceStep, TRAIN_ORDER, trainCars, trainLetter, UPPER, word, WORD_LIST, zoneOf, type Stats,
} from './logic'
import { migrateProgress } from './progress'
import PH from './data/phonics.json'
import { addOpen, addSec, recentOpens, type Usage } from '../../parent/usage'

/* 시드 고정 난수 */
const seeded = (s = 1) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }

describe('단어 데이터', () => {
  it('약 70개, id 겹침 없음, 분류·레벨·그림이 있음', () => {
    expect(WORD_LIST.length).toBeGreaterThanOrEqual(70)
    const ids = [...WORD_LIST, ...EXTRA_LIST].map((w) => w.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const w of WORD_LIST) { expect(w.pic).toBeTruthy(); expect([1, 2]).toContain(w.level); expect(w.letters).toBe(w.en.length) }
  })
  it('알파벳 기차: 26글자 모두 있고, 낱말이 실제로 그 소리로 시작(x 는 끝)', () => {
    expect(new Set(TRAIN_ORDER).size).toBe(26)
    for (const l of TRAIN_ORDER) {
      const t = trainLetter(l)
      expect(t.words.length, l).toBeGreaterThanOrEqual(2)
      for (const w of t.words) expect(t.end ? w.en.endsWith(l) : w.en[0] === l, w.en).toBe(true)
    }
    expect(Object.keys(PH.letters).length).toBe(26)
  })
  it('대문자·소문자 획이 26개씩', () => {
    expect(Object.keys(UPPER).length).toBe(26)
    expect(Object.keys(LOWER).length).toBe(26)
  })
  it('문장 다듬기: a / an / 없음', () => {
    expect(thatIs(word('bear'))).toBe("That's a bear.")
    expect(thatIs(word('apple'))).toBe("That's an apple.")
    expect(thatIs(word('milk'))).toBe("That's milk.")
    expect(thatIs(word('color-red'))).toBe("That's red.")
  })
})

describe('반복 학습: 단어 고르기', () => {
  const pool = WORD_LIST.filter((w) => w.category === 'animal')
  it('별이 적은 단어가 더 자주 나옴', () => {
    const st: Stats = {}
    for (const w of pool.filter((x) => x.level === 1)) st[w.id] = { s: 3, seen: 5, miss: 0 }
    st.cat = { s: 0, seen: 3, miss: 3 }
    st.dog = { s: 1, seen: 3, miss: 2 }
    const rng = seeded(7)
    let weak = 0, strong = 0
    for (let i = 0; i < 200; i++) {
      const got = pickWords(pool.filter((w) => w.level === 1), st, 4, rng)
      weak += got.filter((w) => w.id === 'cat' || w.id === 'dog').length
      strong += got.filter((w) => w.id === 'lion').length
    }
    expect(weak / 2).toBeGreaterThan(strong * 2)
  })
  it('쉬운 단어가 별 2개 이상이 되기 전에는 새 단어(level 2)가 안 나옴, 된 뒤에는 한 판에 하나씩', () => {
    const rng = seeded(3)
    expect(level2Open(pool, {})).toBe(false)
    for (let i = 0; i < 30; i++) expect(pickWords(pool, {}, 8, rng).every((w) => w.level === 1)).toBe(true)
    const st: Stats = Object.fromEntries(pool.filter((w) => w.level === 1).map((w) => [w.id, { s: 2, seen: 4, miss: 0 }]))
    expect(level2Open(pool, st)).toBe(true)
    for (let i = 0; i < 30; i++) expect(pickWords(pool, st, 8, rng).filter((w) => w.level === 2).length).toBeLessThanOrEqual(1)
  })
  it('단어가 모자라도 n 개를 채움', () => {
    expect(pickWords(pool.slice(0, 2), {}, 8).length).toBe(8)
  })
  it('오답은 정답과 다름', () => {
    const t = word('lion')
    const d = distractors(t, WORD_LIST, 3, seeded(2))
    expect(d).toHaveLength(3)
    expect(d.some((w) => w.id === 'lion')).toBe(false)
  })
})

describe('놀이 문제', () => {
  it('풍선: 단계별 풍선 수·정답 포함', () => {
    const t = word('lion')
    expect(balloonQ(t, WORD_LIST, 1, false, seeded(1)).options).toHaveLength(3)
    expect(balloonQ(t, WORD_LIST, 2, false, seeded(1)).ask).toMatch(/lion/)
    expect(balloonQ(t, WORD_LIST, 1, true, seeded(1)).options).toHaveLength(2)
    for (let i = 0; i < 20; i++) {
      const q = balloonQ(t, WORD_LIST, 3, false, seeded(i + 1), 1)
      expect(q.options.some((o) => o.key === q.answer)).toBe(true)
      expect(['color', 'count']).toContain(q.kind)
    }
  })
  it('단계 올리고 내리기', () => {
    expect(nextLevel(1, 8, 8, 3)).toBe(2)
    expect(nextLevel(3, 8, 8, 3)).toBe(3)
    expect(nextLevel(2, 1, 8, 3)).toBe(1)
    expect(nextLevel(2, 5, 8, 3)).toBe(2)
  })
  it('기차 승강장: 맞는 그림 1~2장 + 다른 소리(헷갈리는 c/k 는 안 섞음)', () => {
    for (const l of TRAIN_ORDER) {
      const t = trainLetter(l)
      for (let i = 0; i < 5; i++) {
        const p = platform(t, [], seeded(i + 2))
        expect(p.length).toBe(4) // 19차 3-4: 보기 4개
        const right = p.filter((w) => t.words.some((x) => x.id === w.id))
        expect(right.length).toBeGreaterThanOrEqual(1)
        if (!t.end && (l === 'c' || l === 'k')) expect(p.filter((w) => !right.includes(w)).every((w) => !'ckq'.includes(w.en[0]))).toBe(true)
      }
      expect(trainCars(t)).toBeLessThanOrEqual(3)
    }
  })
  it('심부름: 단계별 문장', () => {
    const sc = SCENES[0]
    expect(errand(1, sc, seeded(1)).text).toMatch(/^[A-Z][a-z]+!$/)
    expect(errand(2, sc, seeded(1)).text).toMatch(/^Give the \w+ to the \w+\.$/)
    expect(errand(3, sc, seeded(1)).text).toMatch(/^Put the \w+ (in|on|under) the \w+\.$/)
    expect(errand(4, sc, seeded(1)).text).toMatch(/^Give the (red|blue|yellow|green) (balloon|block) to the \w+\.$/)
    expect(errand(2, sc, seeded(1), true).items).toHaveLength(2)
    expect(zoneOf('table', 0.2)).toBe('on')
    expect(zoneOf('table', 0.8)).toBe('under')
    expect(zoneOf('box', 0.7)).toBe('in')
  })
})

describe('별 잇기 통과 판정', () => {
  const stars = starsOf(UPPER.L[0])
  it('별 간격이 일정하고 첫 별·끝 별이 획의 처음·끝', () => {
    expect(stars[0]).toEqual([28, 14])
    expect(stars[stars.length - 1]).toEqual([76, 86])
    expect(stars.length).toBeGreaterThan(5)
  })
  it('경로를 조금 벗어나도 통과, 많이 벗어나면 그대로', () => {
    let lit = 0
    for (const [x, y] of stars) lit = traceStep(stars, lit, [x + 9, y - 6])
    expect(lit).toBe(stars.length)
    expect(traceStep(stars, 0, [70, 20])).toBe(0)
  })
  it('별을 하나 건너뛰어도 이어짐', () => {
    expect(traceStep(stars, 0, stars[1] as [number, number])).toBe(2)
  })
  it('3글자 낱말 + 첫 글자 카드 4장 (18차 9번)(정답 포함, 헷갈리는 글자 없음)', () => {
    expect(CVC.length).toBeGreaterThanOrEqual(8)
    for (const w of CVC) {
      const c = letterCards(w, seeded(5))
      expect(c).toHaveLength(4)
      expect(c).toContain(w.en[0].toUpperCase())
      if (w.en[0] === 'c') expect(c.filter((x) => 'KQS'.includes(x))).toHaveLength(0)
    }
  })
})

describe('진행 기록 저장·옮기기', () => {
  it('옛 구조(아이 구분 없음)는 형 기록으로 옮김', () => {
    const m = migrateProgress({ version: 1, words: { cat: { s: 2, seen: 3, miss: 1 } }, plays: { balloon: 2 }, rounds: 2 }, 1)
    expect(m.kids?.hyeong.words.cat.s).toBe(2)
    expect(m.kids?.hyeong.plays.balloon).toBe(2)
    expect(m.kids?.hyeong.balloonLevel).toBe(1)
    expect(m.kids?.dong.words).toEqual({})
  })
  it('빠진 칸은 기본값으로 채움', () => {
    const m = migrateProgress({ version: 2, kids: { hyeong: { words: {} }, dong: {} } }, 2)
    expect(m.kids?.dong.errandLevel).toBe(1)
    expect(m.kids?.hyeong.traced).toEqual({})
  })
})

describe('게임방 놀이 기록 (usage)', () => {
  const u0: Usage = { version: 1, since: '2026-12-01', games: {} }
  it('연 횟수·최근 7일·논 시간', () => {
    let u = addOpen(u0, 'dino', new Date('2026-12-01T10:00:00'))
    u = addOpen(u, 'dino', new Date('2026-12-07T10:00:00'))
    u = addSec(u, 'dino', 90, new Date('2026-12-07T10:05:00'))
    expect(u.games.dino.opens).toBe(2)
    expect(u.games.dino.sec).toBe(90)
    expect(recentOpens(u.games.dino, 7, new Date('2026-12-07T12:00:00'))).toBe(2)
    expect(recentOpens(u.games.dino, 3, new Date('2026-12-07T12:00:00'))).toBe(1)
    expect(recentOpens(undefined)).toBe(0)
  })
  it('31일 지난 날짜별 기록은 지움 (전체 횟수는 그대로)', () => {
    let u = addOpen(u0, 'trace', new Date('2026-10-01T10:00:00'))
    u = addOpen(u, 'trace', new Date('2026-12-07T10:00:00'))
    expect(Object.keys(u.games.trace.days)).toEqual(['2026-12-07'])
    expect(u.games.trace.opens).toBe(2)
  })
})
