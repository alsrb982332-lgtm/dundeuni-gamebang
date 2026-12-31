import { describe, expect, it } from 'vitest'
import {
  BOOK_EXTRA, BOOK_LIST, blendNext, blendRound, bookQuiz, bookWordOk, FRAMES, fillFrame, itemsFor, lettersToNext, lineAt, nextTopic, picOf,
  plusRound, reviewPlay, shelf, sightRound, SONG_LIST, SONG_ROOM, PARROT_ROOM, splitBlank, todayPath, tokens, TOPICS, TOWN_ITEMS, weekWords, withName, wordByEn, DEFAULT_WEEK,
} from './course'
import { hasWord, SIGHT_LIST, word } from './logic'
import { dailyOf, freshKid, migrateProgress } from './progress'

/* 10번 개발서: 영어 마을 확장 과정 규칙 시험 */
const seeded = (s = 7) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
const sentences = (t: string) => t.match(/[^.!?]+[.!?]*/g)!.map((x) => x.trim())

describe('과정 C 그림책', () => {
  it('12권 = 레벨별 4권, 한 권 6~8쪽', () => {
    expect(BOOK_LIST).toHaveLength(12)
    for (const lv of [1, 2, 3]) expect(BOOK_LIST.filter((b) => b.level === lv)).toHaveLength(4)
    for (const b of BOOK_LIST) { expect(b.pages.length).toBeGreaterThanOrEqual(6); expect(b.pages.length).toBeLessThanOrEqual(8) }
    expect(new Set(BOOK_LIST.map((b) => b.id)).size).toBe(12)
  })
  it('한 문장 6단어 이내, 낱말은 words.json + 사이트 워드 + extra 안에서만 (질문 q 도)', () => {
    for (const b of BOOK_LIST) for (const p of b.pages) for (const line of [p.t, p.q ?? '']) {
      if (!line) continue
      for (const s of sentences(line)) expect(tokens(s).length, `${b.id}: ${s}`).toBeLessThanOrEqual(6)
      for (const t of tokens(line)) expect(bookWordOk(t.key), `${b.id}: ${t.key}`).toBe(true)
    }
    expect(BOOK_EXTRA.length).toBeLessThanOrEqual(100)
  })
  it('살아 있는 그림책: 쪽마다 우리말, 덮개 쪽엔 질문, 놀이에 필요한 칸', () => {
    for (const b of BOOK_LIST) for (const p of b.pages) {
      expect(p.ko, `${b.id}: ${p.t}`).toBeTruthy()
      if (p.flap) { expect(p.q).toBeTruthy(); expect(p.qko).toBeTruthy() }
      if (p.q) expect(p.flap).toBeTruthy()
      if (p.do === 'act') { expect(p.act).toBeTruthy(); expect(p.doKo).toBeTruthy() }
      if (p.do === 'feed' || p.do === 'give') { expect(p.art[0]).toBe('dun'); expect(p.art.length).toBeGreaterThan(1) }
      if (p.do === 'magic') expect(!!p.into || !!p.gray).toBe(true)
      for (const a of p.into ?? []) expect(picOf(a)).toBeTruthy()
    }
  })
  it('빈칸 낱말이 문장에 있고, 그림 이름표가 모두 그릴 수 있는 것', () => {
    for (const b of BOOK_LIST) for (const p of b.pages) {
      expect(splitBlank(p).blank, `${b.id}: ${p.t}`).not.toBe('')
      for (const a of p.art) expect(picOf(a)).toBeTruthy()
    }
  })
  it('책 끝 퀴즈 3문제: 정답이 보기 안에, 보기 그림이 겹치지 않음', () => {
    for (const b of BOOK_LIST) {
      const qs = bookQuiz(b, seeded())
      expect(qs.length).toBeGreaterThanOrEqual(2)
      for (const q of qs) { expect(q.options.map((o) => o.id)).toContain(q.answer.id); expect(new Set(q.options.map((o) => o.pic)).size).toBe(q.options.length) }
    }
  })
  it('책장: 처음엔 레벨 1만, 레벨 1 책 2권을 읽으면 레벨 2', () => {
    expect(shelf({}).map((r) => r.open)).toEqual([true, false, false])
    expect(shelf({ peekaboo: 1, yum: 2 }).map((r) => r.open)).toEqual([true, true, false])
  })
  it('wordByEn: 복수·색깔·사이트 워드', () => {
    expect(wordByEn('apples')?.id).toBe('apple')
    expect(wordByEn('red')?.id).toBe('color-red')
    expect(wordByEn('see')?.id).toBe('sw-see')
    expect(wordByEn('orange')?.category).not.toBe('sight')
  })
})

describe('과정 D 자주 보는 단어', () => {
  it('20개, 문장에 그 단어가 들어 있음', () => {
    expect(SIGHT_LIST).toHaveLength(20)
    for (const w of SIGHT_LIST) expect(tokens(w.sentence).some((t) => t.key === w.en.toLowerCase()), w.en).toBe(true)
  })
  it('문장 칸 채우기: 정답·보기가 모두 사이트 워드, 채우면 자연스러운 문장', () => {
    for (const f of FRAMES) {
      for (const x of [f.answer, ...f.others]) expect(SIGHT_LIST.some((w) => w.en === x), x).toBe(true)
      expect(fillFrame(f)).not.toContain('___')
      expect(tokens(fillFrame(f)).length).toBeLessThanOrEqual(6)
    }
  })
  it('한 판 5문제, 같은 단어 안 겹침, 별 적은 단어 먼저', () => {
    for (const g of ['fish', 'frame', 'flash'] as const) {
      const qs = sightRound(g, { 'sw-i': { s: 3, seen: 5, miss: 0 } }, seeded())
      expect(qs).toHaveLength(5)
      expect(new Set(qs.map((q) => q.target.id)).size).toBe(5)
      expect(qs.some((q) => q.target.id === 'sw-i')).toBe(false)
      for (const q of qs) expect(q.options.map((o) => o.id)).toContain(q.target.id)
    }
  })
})

describe('과정 B 소리 합치기 · F 파닉스 2단계', () => {
  it('단계 1~4 모두 5문제, 블록을 이으면 낱말', () => {
    for (const st of [1, 2, 3, 4]) for (const v of [1, 3, 5]) {
      const qs = blendRound(st, v, seeded(st * 10 + v))
      expect(qs).toHaveLength(5)
      for (const q of qs) {
        expect(q.parts.join('')).toBe(q.word)
        expect(q.pic).toBeTruthy()
        if (st === 4) for (const p of q.parts) expect(q.options).toContain(p)
        if (q.swapFrom) { expect(q.options).toContain(q.parts[0]); expect(q.swapFrom.slice(1)).toBe(q.word.slice(1)) }
      }
    }
  })
  it('처음엔 모음 a 낱말만', () => {
    for (const q of blendRound(1, 1, seeded())) expect(q.word).toContain('a')
  })
  it('한 판 잘하면 모음 하나 더 → 다 열리면 다음 단계, 어려우면 그대로', () => {
    expect(blendNext(1, 1, 5)).toEqual({ stage: 1, vowels: 2 })
    expect(blendNext(1, 5, 4)).toEqual({ stage: 2, vowels: 1 })
    expect(blendNext(2, 3, 2)).toEqual({ stage: 2, vowels: 3 })
    expect(blendNext(4, 5, 5)).toEqual({ stage: 4, vowels: 5 })
  })
  it('파닉스 2단계: 두 글자 블록(sh ch th ck)', () => {
    const qs = plusRound(0, seeded())
    expect(qs.length).toBeGreaterThanOrEqual(3)
    for (const q of qs) expect(q.parts.join('')).toBe(q.word)
    expect(qs[0].parts).toContain('sh')
  })
})

describe('과정 E 전화 놀이', () => {
  it('주제 8개 × 4턴, 대답마다 그림', () => {
    expect(TOPICS).toHaveLength(8)
    for (const t of TOPICS) {
      expect(t.turns).toHaveLength(4)
      expect(hasWord(t.friend)).toBe(true)
      for (const x of t.turns) { expect(x.a.length).toBeGreaterThanOrEqual(1); for (const a of x.a) expect(a.pic).toBeTruthy(); expect(x.a.some((a) => !a.no)).toBe(true) }
    }
  })
  it('다음 주제: 안 한 주제부터 순서대로', () => {
    expect(nextTopic({}).id).toBe('hello')
    expect(nextTopic({ hello: 1 }).id).toBe('name')
  })
  it('이름 넣기', () => {
    expect(withName('My name is {name}.', 'Haru')).toBe('My name is Haru.')
    expect(withName('See you, {name}!', 'Haru')).toBe('See you, Haru!')
  })
})

describe('과정 A 노래방 (꺼 둠)', () => {
  it('지금은 닫아 둠 (부모 요청 — 아직 어려움)', () => expect(SONG_ROOM).toBe(false))
  it('23번: 앵무새 따라쟁이도 닫아 둠', () => expect(PARROT_ROOM).toBe(false))
  it('32곡 = 알파벳 26 + 주제 6, 줄 시작 시각이 늘어남, 낱말 id 가 있음', () => {
    expect(SONG_LIST.filter((s) => s.kind === 'abc')).toHaveLength(26)
    expect(SONG_LIST.filter((s) => s.kind === 'theme')).toHaveLength(6)
    for (const s of SONG_LIST) {
      s.lines.forEach((l, i) => { if (i) expect(l.t).toBeGreaterThan(s.lines[i - 1].t) })
      for (const l of s.lines) for (const id of l.words) expect(hasWord(id), `${s.id}: ${id}`).toBe(true)
    }
    const a = SONG_LIST.find((s) => s.id === 'chant-a')!
    expect(lineAt(a, -1)).toBe(-1)
    expect(lineAt(a, a.lines[2].t + 10)).toBe(2)
  })
})

describe('오늘의 학습 · 우체통', () => {
  const mon = new Date(2026, 11, 7) // 월요일
  it('요일표대로: 월 = 그림책 + 복습, 주말 = 길 없음, 노래방이 꺼져 있으면 노래 없음', () => {
    const p = todayPath(mon, DEFAULT_WEEK, {})
    expect(p[0]).toBe('library')
    expect(p).toHaveLength(2)
    expect(['balloon', 'train', 'errand', 'star']).toContain(p[1])
    expect(todayPath(new Date(2026, 11, 12), DEFAULT_WEEK, {})).toEqual([])
    expect(todayPath(mon, DEFAULT_WEEK, {}, { song: true })[0]).toBe('song')
  })
  it('잠긴 파닉스 2단계가 요일표에 있으면 소리 합치기로', () => {
    expect(todayPath(mon, { ...DEFAULT_WEEK, 1: 'plus' }, {})[0]).toBe('blend')
  })
  it('복습: 별 적은 낱말이 많은 놀이', () => {
    const st = Object.fromEntries(['cat', 'dog', 'pig', 'bed', 'hat', 'sun', 'bus', 'cup', 'box'].map((id) => [id, { s: 3, seen: 3, miss: 0 }]))
    expect(reviewPlay(st, 1)).not.toBe('star')
  })
  it('날이 바뀌면 오늘의 학습은 새로 (밀린 숙제 없음)', () => {
    const k = { ...freshKid(), daily: { day: '2026-12-06', done: ['library'], got: true } }
    expect(dailyOf(k, '2026-12-07')).toEqual({ day: '2026-12-07', done: [], got: false })
    expect(dailyOf(k, '2026-12-06').got).toBe(true)
  })
  it('편지 5통마다 아이템 하나', () => {
    expect(itemsFor(4)).toHaveLength(0)
    expect(itemsFor(5)).toEqual([TOWN_ITEMS[0]])
    expect(itemsFor(12)).toHaveLength(2)
    expect(lettersToNext(7)).toBe(3)
  })
  it('이번 주 낱말: 7일 안에 만난 것만, 최근 순', () => {
    expect(weekWords({ cat: 100, dog: 105, pig: 90 }, 106)).toEqual(['dog', 'cat'])
  })
})

describe('진행 기록 version 3', () => {
  it('09번 기록(version 2)이 그대로 남고 새 칸은 기본값', () => {
    const m = migrateProgress({ version: 2, kids: { hyeong: { words: { cat: { s: 2, seen: 4, miss: 1 } }, plays: { balloon: 3 }, rounds: 3, balloonLevel: 2 }, dong: {} } }, 2)
    const h = m.kids!.hyeong
    expect(h.words.cat.s).toBe(2)
    expect(h.plays.balloon).toBe(3)
    expect(h.balloonLevel).toBe(2)
    expect(h.books).toEqual({})
    expect(h.blendStage).toBe(1)
    expect(h.letters).toBe(0)
    expect(m.kids!.dong.town).toEqual([])
  })
  it('사이트 워드도 word() 로 찾음', () => expect(word('sw-see').en).toBe('see'))
})
