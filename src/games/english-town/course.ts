/* 영어 마을 확장 과정 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/10_든든이영어마을_확장과정_개발서.md (2026-12-07)
   과정 A 노래방 · B 소리 합치기 공장 · C 그림책 도서관 · D 자주 보는 단어 · E 전화 놀이 · F 파닉스 2단계 + 오늘의 학습·우체통·활동지 */
import BOOKS from './data/books.json'
import SW from './data/sight-words.json'
import BLEND from './data/blending.json'
import TALKS from './data/talks.json'
import PLAN from './data/daily-plan.json'
import ITEMS from './data/town-items.json'
import SONGS from './data/songs.json'
import { hasWord, shuffleR, SIGHT_LIST, starOf, word, WORD_LIST, type Stats, type Word } from './logic'

/** 🎤 노래방(과정 A): 16차(2026-12-08) 켬 — 영어 동요(오르골 가락 + 고급 목소리로 한 줄씩) + 챈트.
    노래하는 목소리 AI 를 붙이면 engine.ts 의 setSongVoice / public/audio/en/songs 파일이 먼저 */
export const SONG_ROOM = false /* 16차 뒤 부모 요청: 아이에게 아직 어려워서 다시 닫음 (동요 11곡은 만들어 둠) */

/** 🦜 앵무새 따라쟁이: 23번 의뢰서(2026-12-31)로 숨김 — 자기 목소리를 다시 들려주는 놀이를 뺌 (코드·기록·스티커는 남김) */
export const PARROT_ROOM = false

export type CourseId = 'library' | 'sight' | 'blend' | 'talk' | 'song' | 'plus' | 'sentrain'
export const COURSES: CourseId[] = ['library', 'sight', 'blend', 'talk', 'song', 'plus', 'sentrain']

const rnd = <T,>(a: readonly T[], rng: () => number) => a[Math.floor(rng() * a.length)]

/* ---------- 그림 ---------- */
/** 그림 이름표 → WordPic 이 그릴 수 있는 것 (낱말 id 면 그 낱말 그림, 아니면 이모지 그대로). dun = 든든이 */
export const picOf = (tok: string) => (tok === 'dun' || tok === 'me' ? tok : hasWord(tok) ? word(tok).pic : tok)

/** 영어 낱말(복수·색깔·숫자 포함) → 낱말 (없으면 undefined) */
export function wordByEn(en: string): Word | undefined {
  const k = en.toLowerCase().replace(/[^a-z-]/g, '')
  const all = [...WORD_LIST, ...SIGHT_LIST]
  return all.find((w) => w.en.toLowerCase() === k && w.category !== 'sight')
    ?? (k.endsWith('s') ? WORD_LIST.find((w) => w.en === k.slice(0, -1)) : undefined)
    ?? SIGHT_LIST.find((w) => w.en.toLowerCase() === k)
}

/* ---------- 과정 C: 그림책 ---------- */
/** 18차 「살아 있는 그림책」: 쪽마다 배경(scene)·우리말(ko)·만지기 놀이(do) — data/books.json 맨 위 설명 참고 */
export type BookDo = 'count' | 'feed' | 'give' | 'act' | 'magic' | 'sleep' | 'zoom'
export type Page = {
  t: string; art: string[]; blank: string; big?: boolean
  ko?: string; scene?: string
  /** 넘기기 전 질문 + 덮개(flap): 덮개를 열면 t 가 나옴 */
  q?: string; qko?: string; flap?: string
  do?: BookDo; act?: string; doKo?: string; into?: string[]; gray?: boolean; no?: boolean
}
export type Book = { id: string; level: number; title: string; ko?: string; cover: string; color: string; scene?: string; pages: Page[] }
export const BOOK_LIST = BOOKS.books as Book[]
export const BOOK_EXTRA = BOOKS.extra
export const bookById = (id: string) => BOOK_LIST.find((b) => b.id === id)

/** 문장을 낱말로 나눔 — 화면에 보일 글자(w, 문장부호 포함)와 읽을 낱말(key) */
export type Tok = { w: string; key: string }
export const tokens = (t: string): Tok[] => t.split(/\s+/).filter(Boolean).map((w) => ({ w, key: w.toLowerCase().replace(/[^a-z']/g, '') }))

/** 책에 써도 되는 낱말: words.json + 사이트 워드 + books.json extra (복수형 s 포함) */
export function bookWordOk(key: string) {
  const k = key.replace(/'s$/, '')
  if (!k) return true
  const ens = new Set([...WORD_LIST.map((w) => w.en.toLowerCase()), ...SIGHT_LIST.map((w) => w.en.toLowerCase()), ...BOOK_EXTRA])
  return ens.has(k) || (k.endsWith('s') && ens.has(k.slice(0, -1)))
}
/** 「같이 읽자」: 빈칸 앞(앱이 읽는 부분) · 빈칸 · 뒤 */
export function splitBlank(p: Page): { before: string; blank: string; after: string } {
  const toks = tokens(p.t)
  const i = toks.findIndex((x) => x.key === p.blank.toLowerCase())
  if (i < 0) return { before: p.t, blank: '', after: '' }
  return { before: toks.slice(0, i).map((x) => x.w).join(' '), blank: toks[i].w, after: toks.slice(i + 1).map((x) => x.w).join(' ') }
}
/** 빈칸 낱말의 그림 이름표 (낱말이면 그 낱말, 아니면 그 쪽 마지막 그림 — 든든이·아바타일 수도 있음) */
export function blankTok(p: Page) {
  const w = wordByEn(p.blank)
  if (w && w.category !== 'sight') return w.id
  const art = p.into ?? p.art
  return art[art.length - 1]
}
export const blankPic = (p: Page) => picOf(blankTok(p))
/** 책 한 권에서 읽는 모든 문장 (질문 → 본문) */
export const bookTexts = (b: Book) => b.pages.flatMap((p) => (p.q ? [p.q, p.t] : [p.t]))
/** 책 끝 「책 속 단어 찾기」 3문제: 책에 나온 그림 있는 낱말 중에서 */
export function bookQuiz(b: Book, rng: () => number = Math.random): { answer: Word; options: Word[] }[] {
  const inBook: Word[] = []
  const add = (w?: Word) => { if (w && w.category !== 'sight' && !inBook.some((x) => x.id === w.id)) inBook.push(w) }
  for (const p of b.pages) add(wordByEn(p.blank))
  /* 빈칸 말고 그림에 나온 낱말도 (날씨 책처럼 빈칸이 대부분 그림 없는 낱말일 때) */
  for (const p of b.pages) for (const a of [...p.art, ...(p.into ?? [])]) if (hasWord(a)) add(word(a))
  const pool = inBook.length >= 4 ? inBook : [...inBook, ...WORD_LIST.filter((w) => w.category === 'animal')]
  return shuffleR(inBook, rng).slice(0, 3).map((answer) => {
    const others = shuffleR(pool.filter((w) => w.id !== answer.id && w.pic !== answer.pic), rng).slice(0, 3) /* 18차 9번: 보기 4개 */
    return { answer, options: shuffleR([answer, ...others], rng) }
  })
}
/** 도서관 책장: 레벨별로 (아기 모드·처음엔 레벨 1만 — 레벨 n 은 레벨 n-1 책을 2권 이상 읽으면 열림) */
export function shelf(read: Record<string, number>) {
  const readAt = (lv: number) => BOOK_LIST.filter((b) => b.level === lv && (read[b.id] ?? 0) > 0).length
  return [1, 2, 3].map((lv) => ({ level: lv, open: lv === 1 || readAt(lv - 1) >= 2, books: BOOK_LIST.filter((b) => b.level === lv) }))
}

/* ---------- 과정 D: 자주 보는 단어 ---------- */
export type SightGame = 'fish' | 'frame' | 'flash'
export const SIGHT_GAMES: SightGame[] = ['fish', 'frame', 'flash']
export type Frame = { text: string; answer: string; pic: string; others: string[] }
export const FRAMES = SW.frames as Frame[]
export type SightQ = { target: Word & { sentence?: string; scene?: string }; options: Word[]; frame?: Frame }

/** 한 판 5문제: 별 적은 단어 먼저, 같은 단어 연달아 안 나옴 */
export function sightRound(game: SightGame, st: Stats, rng: () => number = Math.random, n = 5): SightQ[] {
  const pool = game === 'frame' ? SIGHT_LIST.filter((w) => FRAMES.some((f) => f.answer === w.en)) : SIGHT_LIST
  const order = shuffleR(pool, rng).sort((x, y) => starOf(st, x.id) - starOf(st, y.id))
  const picks = order.slice(0, n)
  const k = game === 'fish' ? 4 : 3
  return shuffleR(picks, rng).map((target) => {
    if (game === 'frame') {
      const frame = rnd(FRAMES.filter((f) => f.answer === target.en), rng)
      const opts = [target, ...frame.others.map((o) => SIGHT_LIST.find((w) => w.en === o)!).filter(Boolean)]
      return { target, frame, options: shuffleR(opts, rng) }
    }
    const others = shuffleR(SIGHT_LIST.filter((w) => w.id !== target.id), rng).slice(0, k - 1)
    return { target, options: shuffleR([target, ...others], rng) }
  })
}
/** 빈칸 문장 채우기: 「I ___ a cat.」 → 「I see a cat.」 */
export const fillFrame = (f: Frame, w = f.answer) => {
  const s = f.text.replace('___', w)
  return s[0].toUpperCase() + s.slice(1)
}

/* ---------- 과정 B·F: 소리 합치기 공장 ---------- */
export const VOWELS = BLEND.vowels
const PICS = BLEND.pics as Record<string, string>
export const blendPic = (w: string) => picOf(PICS[w] ?? w)
export type BlendQ = { word: string; parts: string[]; pic: string; stage: number; rime?: string; swapFrom?: string; options?: string[] }
export type Family = { rime: string; v: string; words: string[] }
export const FAMILIES = BLEND.families as Family[]
const CONS = 'bcdfghjklmnprstvwz'.split('')

/** 단계 1 듣고 합치기 · 2 같은 끝 가족 · 3 첫 글자 바꾸기 · 4 그림 보고 블록 고르기 (vowels = 열린 모음 수 1~5) */
export function blendRound(stage: number, vowels: number, rng: () => number = Math.random, n = 5): BlendQ[] {
  const open = VOWELS.slice(0, Math.max(1, Math.min(5, vowels)))
  const newest = open[open.length - 1]
  const singles = BLEND.singles as Record<string, string[]>
  if (stage === 2 || stage === 3) {
    const fams = FAMILIES.filter((f) => open.includes(f.v))
    const pref = fams.filter((f) => f.v === newest)
    const out: BlendQ[] = []
    let prev: string | undefined
    while (out.length < n) {
      const f = rnd(out.length === 0 && pref.length ? pref : fams, rng)
      for (const w of f.words) {
        if (out.length >= n) break
        const onset = w.slice(0, w.length - f.rime.length)
        const q: BlendQ = { word: w, parts: [onset, f.rime], pic: blendPic(w), stage, rime: f.rime }
        if (stage === 3) {
          if (prev && prev.endsWith(f.rime) && prev !== w) {
            q.swapFrom = prev
            q.options = shuffleR([onset, ...shuffleR(CONS.filter((c) => c !== onset && c !== prev![0]), rng).slice(0, 3)], rng) /* 18차 9번 */
          }
          q.parts = w.split('')
        }
        out.push(q)
        prev = w
      }
      prev = undefined
    }
    return out
  }
  /* 단계 1·4: 가장 새로 열린 모음 낱말 절반 + 나머지 */
  const fresh = shuffleR(singles[newest] ?? [], rng)
  const rest = shuffleR(open.flatMap((v) => singles[v] ?? []).filter((w) => !fresh.includes(w)), rng)
  const words = [...fresh.slice(0, Math.ceil(n / 2)), ...rest, ...fresh.slice(Math.ceil(n / 2))].slice(0, n)
  while (words.length < n) words.push(rnd(fresh.length ? fresh : ['cat'], rng))
  return shuffleR(words, rng).map((w) => {
    const q: BlendQ = { word: w, parts: w.split(''), pic: blendPic(w), stage }
    if (stage === 4) q.options = shuffleR([...q.parts, ...shuffleR(CONS.filter((c) => !q.parts.includes(c)), rng).slice(0, 2)], rng)
    return q
  })
}
/** 한 판 뒤 다음 자리: 첫 번에 4개 이상 → 모음 하나 더, 모음 5개가 다 열렸으면 다음 단계 */
export function blendNext(stage: number, vowels: number, firstTry: number, total = 5): { stage: number; vowels: number } {
  if (firstTry < total - 1) return { stage, vowels }
  if (vowels < 5) return { stage, vowels: vowels + 1 }
  if (stage < 4) return { stage: stage + 1, vowels: 1 }
  return { stage, vowels }
}
/* 과정 F (파닉스 2단계, 잠금): 이중자음 블록 sh·ch·th·ck */
export type PlusGroup = { id: string; kind: string; hint: string; words: { w: string; parts: string[]; pic: string }[] }
export const PLUS = BLEND.plus.groups as PlusGroup[]
export const PLUS_LATER = BLEND.plus.later
export function plusRound(at: number, rng: () => number = Math.random): BlendQ[] {
  const g = PLUS[at % PLUS.length]
  const other = PLUS.filter((x) => x.id !== g.id)
  const list = [...g.words, ...shuffleR(other.flatMap((x) => x.words), rng).slice(0, 2)]
  return list.map((w) => ({ word: w.w, parts: w.parts, pic: picOf(w.pic), stage: 1 }))
}
/** 이 블록의 소리 이름표 (녹음 etp_<블록>) */
export const isDigraph = (p: string) => p.length === 2 && PLUS.some((g) => g.id === p)
export const plusHint = (p: string) => PLUS.find((g) => g.id === p)?.hint

/* ---------- 과정 E: 전화 놀이 ---------- */
export type Answer = { t: string; pic: string; r?: string; no?: boolean }
export type Turn = { q: string; a: Answer[]; r: string; show?: string }
export type Topic = { id: string; title: string; friend: string; order: number; turns: Turn[] }
export const TOPICS = (TALKS.topics as Topic[]).slice().sort((x, y) => x.order - y.order)
/** 다음 통화 주제: 가장 적게 한 주제 (같으면 순서대로) */
export function nextTopic(done: Record<string, number>, rng: () => number = Math.random): Topic {
  const min = Math.min(...TOPICS.map((t) => done[t.id] ?? 0))
  const fresh = TOPICS.filter((t) => (done[t.id] ?? 0) === min)
  return min === 0 ? fresh[0] : rnd(fresh, rng)
}
export const withName = (t: string, name: string) => t.replace(/\{name\}/g, name).replace(/,\s*!/g, '!').replace(/\s+([.!?])/g, '$1')

/* ---------- 과정 A: 노래방 ---------- */
export type SongLine = { t: number; text: string; words: string[]; phonics?: string }
export type Song = { id: string; kind: 'abc' | 'theme'; title: string; bpm: number; letter?: string; lines: SongLine[] }
export const SONG_LIST = SONGS.songs as Song[]
export const songById = (id: string) => SONG_LIST.find((s) => s.id === id)
export const barMs = (bpm: number) => Math.round(4 * 60000 / bpm)
export const songLength = (s: Song) => (s.lines[s.lines.length - 1]?.t ?? 0) + barMs(s.bpm)
/** 지금 몇 번째 줄인지 (ms → 줄 번호, 시작 전 -1) */
export const lineAt = (s: Song, ms: number) => { let i = -1; s.lines.forEach((l, j) => { if (ms >= l.t) i = j }); return i }

/* ---------- 오늘의 학습 (Daily Path) ---------- */
export type DayPlan = Record<string, CourseId | ''>
export const DEFAULT_WEEK = PLAN.week as DayPlan
export const REVIEW_PLAYS = PLAN.review as ('balloon' | 'train' | 'errand' | 'star')[]
type ReviewPlay = (typeof REVIEW_PLAYS)[number]
/** 놀이마다 쓰는 낱말 (복습 고르기용) */
const REVIEW_POOL: Record<ReviewPlay, (w: Word) => boolean> = {
  balloon: (w) => w.category === 'animal' || w.category === 'food' || w.category === 'color' || w.category === 'number',
  train: (w) => w.ph !== false,
  errand: (w) => w.category === 'home' || w.category === 'food',
  star: (w) => !!w.cvc,
}
/** 복습: 별 0~1개 낱말이 가장 많은 놀이 (같으면 날짜로 돌아가며) */
export function reviewPlay(st: Stats, day: number): ReviewPlay {
  const weak = (p: ReviewPlay) => WORD_LIST.filter((w) => REVIEW_POOL[p](w) && starOf(st, w.id) <= 1).length / Math.max(1, WORD_LIST.filter(REVIEW_POOL[p]).length)
  const sc = REVIEW_PLAYS.map((p, i) => ({ p, s: weak(p), i: (i + day) % REVIEW_PLAYS.length }))
  sc.sort((x, y) => y.s - x.s || x.i - y.i)
  return sc[0].p
}
/** 오늘 갈 길 (주말·요일표 빈칸이면 빈 배열 = 자유 놀이). 노래방이 꺼져 있으면 노래는 빼고 2개 */
export function todayPath(date: Date, week: DayPlan, st: Stats, o: { song?: boolean; plusOpen?: boolean } = {}): string[] {
  let learn = week[String(date.getDay())] as CourseId | '' | undefined
  if (!learn) return []
  if (learn === 'song' && !o.song) learn = 'library'
  if (learn === 'plus' && !o.plusOpen) learn = 'blend'
  const day = Math.floor(date.getTime() / 86400000)
  return [...(o.song && learn !== 'song' ? ['song'] : []), learn, reviewPlay(st, day)]
}

/* ---------- 우체통 · 마을 꾸미기 ---------- */
export type TownItem = { id: string; ko: string; en: string }
export const TOWN_ITEMS = ITEMS.items as TownItem[]
export const LETTERS_PER_ITEM = ITEMS.per
/** 편지 n 통으로 받은 아이템 (5통마다 하나, 다 받으면 처음부터 한 번 더) */
export const itemsFor = (letters: number) => Array.from({ length: Math.floor(letters / LETTERS_PER_ITEM) }, (_, i) => TOWN_ITEMS[i % TOWN_ITEMS.length])
export const lettersToNext = (letters: number) => LETTERS_PER_ITEM - (letters % LETTERS_PER_ITEM)
const PRAISE = ['Great job, {name}!', 'You did it, {name}!', 'Super, {name}!', 'Wow, {name}! Good job!', 'I am happy, {name}!']
export const letterText = (n: number, name: string) => withName(PRAISE[n % PRAISE.length], name)

/* ---------- 이번 주 (활동지·부모 리포트) ---------- */
export const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
/** 최근 7일 안에 만난 낱말 id (최근 순) */
export function weekWords(seenDay: Record<string, number>, today = dayNum()): string[] {
  return Object.entries(seenDay).filter(([, d]) => today - d < 7).sort((x, y) => y[1] - x[1]).map(([id]) => id)
}
/** 「이번 주 집에서 해 볼 말」: 이번 주에 한 통화 주제·그림책에서 문장 3개 */
export function homePhrases(talksWeek: string[], booksWeek: string[], rng: () => number = Math.random): string[] {
  const fromTalk = TOPICS.filter((t) => talksWeek.includes(t.id)).flatMap((t) => t.turns.map((x) => x.q)).filter((q) => q.includes('?'))
  const fromBook = BOOK_LIST.filter((b) => booksWeek.includes(b.id)).map((b) => b.pages[0].t)
  const all = [...new Set([...fromTalk, ...fromBook])]
  const base = all.length ? all : ['What color is it?', 'How are you?', 'I see a cat.']
  return shuffleR(base, rng).slice(0, 3)
}
