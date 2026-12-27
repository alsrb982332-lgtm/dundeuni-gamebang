/* 든든 영어 마을 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/09_든든이영어마을_통합앱개발서.md (2026-12-07 새로 만듦)
   - 단어 하나(words.json)를 놀이 5개가 같이 씀. 그림은 오래된 태블릿에서도 나오는 이모지 (색깔·숫자·탁자는 직접 그림)
   - 반복 학습: 단어 별 0~3 (첫 번에 맞히면 +1, 틀려도 깎지 않음), 별이 적은 단어가 한 판의 절반 */
import WORDS from './data/words.json'
import PH from './data/phonics.json'
import SEN from './data/sentences.json'
import SW from './data/sight-words.json'

export type Category = 'animal' | 'food' | 'home' | 'body' | 'color' | 'number' | 'thing' | 'extra' | 'sight'
/** pic: 이모지 · 'color:#hex' 물감 · 'num:3' 숫자 · 'svg:table' 그림 · 'txt:see' 글자 카드(사이트 워드) */
export type Word = { id: string; en: string; ko: string; category: Category; level: number; firstSound: string; letters: number; pic: string; ph?: boolean; cvc?: boolean; audio?: string }
export type Stat = { s: number; seen: number; miss: number }
export type Stats = Record<string, Stat>

export const WORD_LIST = WORDS.words as Word[]
/** 알파벳 기차에만 쓰는 낱말 (phonics.json 의 extra) */
export const EXTRA_LIST: Word[] = PH.extra.map((w) => ({ ...w, category: 'extra' as const, level: 2, firstSound: w.en[0], letters: w.en.length }))
/** 과정 D 자주 보는 단어 (그림 대신 글자 카드, 별 기록은 sw-<단어>) */
export const SIGHT_LIST: (Word & { sentence: string; scene: string })[] = SW.words.map((w) => ({ id: 'sw-' + w.en.toLowerCase(), en: w.en, ko: '', category: 'sight' as const, level: 1, firstSound: w.en[0].toLowerCase(), letters: w.en.length, pic: 'txt:' + w.en, ph: false, sentence: w.sentence, scene: w.pic }))
const BY = new Map([...EXTRA_LIST, ...SIGHT_LIST, ...WORD_LIST].map((w) => [w.id, w]))
export const word = (id: string) => {
  const w = BY.get(id)
  if (!w) throw new Error('없는 낱말: ' + id)
  return w
}
export const hasWord = (id: string) => BY.has(id)

export const CATEGORY_NAME: Record<Category, string> = { animal: '동물', food: '음식', home: '집', body: '몸', color: '색깔', number: '숫자', thing: '탈것·자연', extra: '기차 낱말', sight: '자주 보는 단어' }

/* ---------- 영어 문장 다듬기 ---------- */
export const up = (s: string) => s[0].toUpperCase() + s.slice(1)
const vowel = (s: string) => /^[aeio]/i.test(s) || /^u(?!ni|se)/i.test(s)
export const a = (w: Word) => (['color', 'number'].includes(w.category) || ['water', 'milk', 'bread', 'juice', 'hair', 'rice', 'honey', 'cheese', 'popcorn', 'corn', 'candy'].includes(w.id) ? '' : vowel(w.en) ? 'an ' : 'a ')
/** That's a bear. · That's an apple. · That's red. · That's milk. */
export const thatIs = (w: Word) => `That's ${a(w)}${w.en}.`
export const plural = (en: string, n: number) => (n === 1 || ['fish', 'sheep'].includes(en) ? en : en + 's')
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five']

/* ---------- 반복 학습: 단어 고르기 ---------- */
const rndPick = <T,>(arr: readonly T[], rng: () => number) => arr[Math.floor(rng() * arr.length)]
export function shuffleR<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const r = [...arr]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}
export const starOf = (st: Stats, id: string) => st[id]?.s ?? 0

/** 새 단어(level 2)가 들어오기 시작: 쉬운 단어(level 1)의 70% 이상이 별 2개 이상 */
export function level2Open(pool: Word[], st: Stats) {
  const l1 = pool.filter((w) => w.level === 1)
  if (!l1.length) return true
  return l1.filter((w) => starOf(st, w.id) >= 2).length >= Math.ceil(l1.length * 0.7)
}

/** 한 판에 나올 단어 n 개: 절반은 별 0~1개(어려운) 단어, 절반은 익숙한 단어. 새 단어는 한 판에 하나씩만 새로 들어옴 */
export function pickWords(pool: Word[], st: Stats, n: number, rng: () => number = Math.random): Word[] {
  const open = level2Open(pool, st)
  const elig = pool.filter((w) => w.level === 1 || (open && (st[w.id]?.seen ?? 0) > 0))
  if (open) {
    const fresh = pool.filter((w) => w.level > 1 && !(st[w.id]?.seen))
    if (fresh.length) elig.push(rndPick(fresh, rng))
  }
  const base = elig.length ? elig : pool
  const weak = shuffleR(base.filter((w) => starOf(st, w.id) <= 1), rng).sort((x, y) => starOf(st, x.id) - starOf(st, y.id))
  const strong = shuffleR(base.filter((w) => starOf(st, w.id) > 1), rng)
  const half = Math.ceil(n / 2)
  const out = [...weak.slice(0, half), ...strong.slice(0, n - Math.min(half, weak.length))]
  for (const w of [...weak.slice(half), ...strong]) if (out.length < n && !out.includes(w)) out.push(w)
  /* 단어가 모자라면 다시 씀 */
  while (out.length < n && base.length) out.push(rndPick(base, rng))
  return shuffleR(out.slice(0, n), rng)
}

/** 보기(오답) 고르기: 정답과 다른 그림, 같은 분류를 먼저 */
export function distractors(target: Word, pool: Word[], k: number, rng: () => number = Math.random): Word[] {
  const others = pool.filter((w) => w.id !== target.id && w.pic !== target.pic && w.en !== target.en)
  const same = shuffleR(others.filter((w) => w.category === target.category), rng)
  const diff = shuffleR(others.filter((w) => w.category !== target.category), rng)
  return [...same, ...diff].slice(0, k)
}

/* ---------- 놀이 1: 동물 풍선 팡 ---------- */
export type BalloonOpt = { key: string; word: Word; pic: string; label: string; color: string; count?: number }
export type BalloonQ = { kind: 'word' | 'color' | 'count'; ask: string; answer: string; options: BalloonOpt[]; word: Word; wrong: (o: BalloonOpt) => string }
export const BALLOON_COLORS = ['#FFB3B8', '#FFE08A', '#B5E3F7', '#C8EBB5', '#E2CCF5', '#FFD0A8']
const COUNTABLE = ['apple', 'banana', 'cookie', 'carrot', 'egg', 'star', 'ball', 'duck', 'cat', 'fish']
const PAINT = ['color-red', 'color-blue', 'color-yellow', 'color-green', 'color-pink', 'color-white']
const ASK2 = ['Where is the {w}?', 'Find the {w}!', 'Can you find the {w}?']

/** level 1: Lion! (풍선 3) · 2: Where is the lion? (4) · 3: The red balloon! / Three apples! (4) · baby: 동물 2개 */
export function balloonQ(target: Word, pool: Word[], level: number, baby: boolean, rng: () => number = Math.random, i = 0): BalloonQ {
  const n = baby ? 2 : level === 1 ? 3 : 4
  if (!baby && level >= 3 && i % 2 === 1) {
    /* 색깔 풍선 또는 숫자 */
    if (rng() < 0.5) {
      const cols = shuffleR(PAINT, rng).slice(0, n).map(word)
      const t = cols[0]
      return {
        kind: 'color', word: t, ask: `The ${t.en} balloon!`, answer: t.id,
        options: shuffleR(cols.map((c) => ({ key: c.id, word: c, pic: '', label: c.en, color: c.pic.slice(6) })), rng),
        wrong: (o) => `That's the ${o.word.en} balloon.`,
      }
    }
    const thing = word(rndPick(COUNTABLE, rng))
    const nums = shuffleR([1, 2, 3, 4, 5], rng).slice(0, n)
    const t = nums[0]
    const say = (k: number) => `${up(NUM[k])} ${plural(thing.en, k)}`
    return {
      kind: 'count', word: thing, ask: say(t) + '!', answer: 'n' + t,
      options: shuffleR(nums.map((k, j) => ({ key: 'n' + k, word: thing, pic: thing.pic, label: `${NUM[k]} ${plural(thing.en, k)}`, color: BALLOON_COLORS[j % BALLOON_COLORS.length], count: k })), rng),
      wrong: (o) => `That's ${NUM[o.count ?? 1]} ${plural(thing.en, o.count ?? 1)}.`,
    }
  }
  const opts = shuffleR([target, ...distractors(target, pool, n - 1, rng)], rng)
  const cols = shuffleR(BALLOON_COLORS, rng)
  return {
    kind: 'word', word: target, answer: target.id,
    ask: baby || level === 1 ? up(target.en) + '!' : rndPick(ASK2, rng).replace('{w}', target.en),
    /* 색깔 낱말은 풍선 자체가 그 색 (안에 다른 색을 그리면 헷갈림) */
    options: opts.map((w, j) => (w.category === 'color' ? { key: w.id, word: w, pic: '', label: w.en, color: w.pic.slice(6) } : { key: w.id, word: w, pic: w.pic, label: w.en, color: cols[j % cols.length] })),
    wrong: (o) => thatIs(o.word),
  }
}

/** 다음 단계: 한 판(8문제)에서 처음에 맞힌 수로 */
export function nextLevel(level: number, firstTry: number, total: number, max: number) {
  if (firstTry >= total - 1) return Math.min(max, level + 1)
  if (firstTry <= Math.floor(total / 3)) return Math.max(1, level - 1)
  return level
}

/* ---------- 놀이 2: 알파벳 기차 ---------- */
export type TrainLetter = { l: string; sound: string; words: Word[]; end: boolean }
export const TRAIN_ORDER = PH.order
export function trainLetter(l: string): TrainLetter {
  const d = (PH.letters as Record<string, { sound: string; words: string[]; end?: boolean }>)[l]
  return { l, sound: d.sound, words: d.words.filter(hasWord).map(word), end: !!d.end }
}
/** 칸 수: 그 소리 낱말이 3개보다 적으면 그만큼 */
export const trainCars = (t: TrainLetter) => Math.min(3, t.words.length)
/** 승강장 그림 3장 (맞는 것 1~2 + 다른 소리) */
export function platform(t: TrainLetter, boarded: string[], rng: () => number = Math.random): Word[] {
  const left = shuffleR(t.words.filter((w) => !boarded.includes(w.id)), rng)
  const right = left.slice(0, rng() < 0.5 && left.length > 1 ? 2 : 1)
  const others = shuffleR([...WORD_LIST, ...EXTRA_LIST].filter((w) => !t.words.some((x) => x.id === w.id) && w.ph !== false && !sameSound(w, t)), rng)
  const out: Word[] = [...right]
  for (const w of others) { if (out.length >= 4) break; /* 19차 3-4: 보기 4개 */ if (!out.some((x) => x.pic === w.pic || x.en[0] === w.en[0])) out.push(w) }
  return shuffleR(out, rng)
}
/* c/k 처럼 소리가 같거나 헷갈리는 글자는 오답으로 같이 내지 않음 */
const CONFUSE = [['c', 'k', 'q'], ['c', 's'], ['g', 'j'], ['a', 'e', 'i'], ['m', 'n']]
export const confusable = (x: string, y: string) => x === y || CONFUSE.some((g) => g.includes(x) && g.includes(y))
function sameSound(w: Word, t: TrainLetter) {
  if (t.end) return w.en.endsWith(t.l)
  return confusable(w.en[0].toLowerCase(), t.l)
}
export const fitsTrain = (w: Word, t: TrainLetter) => t.words.some((x) => x.id === w.id)

/* ---------- 놀이 3: 든든이 심부름 ---------- */
export type Scene = (typeof SEN.scenes)[number]
export const SCENES = SEN.scenes
export const PLACES = SEN.places
export type Prep = 'in' | 'on' | 'under'
/** item: 옮길 것 (낱말 id 또는 「balloon:red」) · to: 받는 친구 id 또는 「table:on」 */
export type ErrandItem = { key: string; pic: string; label: string; color?: string; shape?: string }
export type Errand = { level: number; text: string; item: string; to: string; items: ErrandItem[]; whos: Word[]; place?: { id: string; en: string } }
const itemOf = (id: string): ErrandItem => { const w = word(id); return { key: w.id, pic: w.pic, label: w.en } }

export function errand(level: number, scene: Scene, rng: () => number = Math.random, baby = false): Errand {
  if (baby || level <= 1) {
    const pool = baby ? SEN.baby : scene.gifts
    const ids = shuffleR(pool, rng).slice(0, baby ? 2 : 4) /* 19차 3-4: 보기 4개 */
    const t = word(ids[0])
    const who = word(rndPick(scene.who, rng))
    return { level: 1, text: up(t.en) + '!', item: t.id, to: who.id, items: shuffleR(ids.map(itemOf), rng), whos: [who] }
  }
  if (level === 3) {
    const pl = rndPick(PLACES, rng)
    const prep = rndPick(pl.preps, rng) as Prep
    const ids = shuffleR(SEN.placeThings, rng).slice(0, 4)
    const t = word(ids[0])
    return { level, text: `Put the ${t.en} ${prep} the ${pl.en}.`, item: t.id, to: pl.id + ':' + prep, items: shuffleR(ids.map(itemOf), rng), whos: [], place: { id: pl.id, en: pl.en } }
  }
  const whos = shuffleR(scene.who, rng).slice(0, 2).map(word)
  const who = whos[0]
  if (level >= 4) {
    const th = rndPick(SEN.colorThings, rng)
    const cols = shuffleR(th.colors, rng).slice(0, 4)
    const items = cols.map((c) => ({ key: th.id + ':' + c, pic: '', label: `${c} ${th.en}`, color: word('color-' + c).pic.slice(6), shape: th.id }))
    return { level, text: `Give the ${cols[0]} ${th.en} to the ${who.en}.`, item: items[0].key, to: who.id, items: shuffleR(items, rng), whos: shuffleR(whos, rng) }
  }
  const ids = shuffleR(scene.gifts, rng).slice(0, 4)
  const t = word(ids[0])
  return { level, text: `Give the ${t.en} to the ${who.en}.`, item: t.id, to: who.id, items: shuffleR(ids.map(itemOf), rng), whos: shuffleR(whos, rng) }
}
export const thanks = (rng: () => number = Math.random) => rndPick(SEN.thanks, rng)
/** 놓은 곳이 위치말(in/on/under) 중 어디인지: 물건 그림 안에서의 높이(0 위 ~ 1 아래)로. 상자·바구니는 위쪽 띠 = on, 나머지 = in. 탁자·의자는 윗면 = on, 다리 사이 = under */
export function zoneOf(place: string, fy: number): Prep {
  if (place === 'box' || place === 'basket') return fy < 0.3 ? 'on' : 'in'
  return fy < 0.42 ? 'on' : 'under'
}

/* ---------- 놀이 4: 별 잇기 ---------- */
type Pt = [number, number]
const L = (...n: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o }
function E(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Pt[] {
  const o: Pt[] = [], k = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 5))
  for (let i = 0; i <= k; i++) { const t = ((a0 + ((a1 - a0) * i) / k) * Math.PI) / 180; o.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]) }
  return o
}
const A = (cx: number, cy: number, r: number, a0: number, a1: number) => E(cx, cy, r, r, a0, a1)
const S = (...p: Pt[][]): Pt[] => ([] as Pt[]).concat(...p)
/* 대문자 획: 따라 쓰기 복사본(public/legacy/trace)과 같은 모양 · 소문자는 새로 그림 (밑줄 80, 허리 44) */
export const UPPER: Record<string, Pt[][]> = {
  A: [L(50, 14, 20, 86), L(50, 14, 80, 86), L(31.7, 58, 68.3, 58)],
  B: [L(26, 14, 26, 86), S(L(26, 14, 54, 14), A(54, 32, 18, -90, 90), L(54, 50, 26, 50, 56, 50), A(56, 68, 18, -90, 90), L(56, 86, 26, 86))],
  C: [A(52, 50, 34, -40, -320)],
  D: [L(28, 14, 28, 86), S(L(28, 14, 48, 14), A(48, 50, 36, -90, 90), L(48, 86, 28, 86))],
  E: [L(28, 14, 28, 86), L(28, 14, 76, 14), L(28, 50, 68, 50), L(28, 86, 76, 86)],
  F: [L(28, 14, 28, 86), L(28, 14, 76, 14), L(28, 50, 68, 50)],
  G: [S(A(52, 50, 34, -40, -360), L(86, 50, 60, 50))],
  H: [L(24, 14, 24, 86), L(76, 14, 76, 86), L(24, 50, 76, 50)],
  I: [L(50, 14, 50, 86), L(32, 14, 68, 14), L(32, 86, 68, 86)],
  J: [S(L(64, 14, 64, 66), A(44, 66, 20, 0, 180))],
  K: [L(28, 14, 28, 86), L(76, 14, 28, 54), L(42, 43, 78, 86)],
  L: [L(28, 14, 28, 86, 76, 86)],
  M: [L(20, 14, 20, 86), L(20, 14, 50, 64, 80, 14, 80, 86)],
  N: [L(24, 14, 24, 86), L(24, 14, 76, 86, 76, 14)],
  O: [A(50, 50, 34, -90, -450)],
  P: [L(28, 14, 28, 86), S(L(28, 14, 52, 14), A(52, 33, 19, -90, 90), L(52, 52, 28, 52))],
  Q: [A(50, 48, 32, -90, -450), L(56, 64, 82, 90)],
  R: [L(28, 14, 28, 86), S(L(28, 14, 52, 14), A(52, 33, 19, -90, 90), L(52, 52, 28, 52)), L(48, 52, 78, 86)],
  S: [S(A(50, 32, 18, -20, -270), A(50, 68, 18, -90, 160))],
  T: [L(20, 14, 80, 14), L(50, 14, 50, 86)],
  U: [S(L(24, 14, 24, 60), A(50, 60, 26, 180, 0), L(76, 60, 76, 14))],
  V: [L(20, 14, 50, 86, 80, 14)],
  W: [L(14, 14, 32, 86, 50, 30, 68, 86, 86, 14)],
  X: [L(24, 14, 76, 86), L(76, 14, 24, 86)],
  Y: [L(22, 14, 50, 50), L(78, 14, 50, 50, 50, 86)],
  Z: [L(22, 14, 78, 14, 22, 86, 78, 86)],
}
export const LOWER: Record<string, Pt[][]> = {
  a: [A(48, 62, 18, -10, -370), L(66, 44, 66, 80)],
  b: [L(32, 12, 32, 80), A(50, 62, 18, 180, 540)],
  c: [A(52, 62, 19, -40, -320)],
  d: [A(48, 62, 18, 0, -360), L(66, 12, 66, 80)],
  e: [S(L(31, 62, 69, 62), A(50, 62, 19, 0, -320))],
  f: [S(A(62, 26, 13, -10, -180), L(49, 26, 49, 80)), L(34, 46, 66, 46)],
  g: [A(48, 60, 17, 0, -360), S(L(65, 43, 65, 84), A(48, 84, 17, 0, 160))],
  h: [L(32, 12, 32, 80), S(A(49, 60, 17, 180, 360), L(66, 60, 66, 80))],
  i: [L(50, 44, 50, 80), L(50, 25, 50, 29)],
  j: [S(L(56, 44, 56, 86), A(42, 86, 14, 0, 160)), L(56, 25, 56, 29)],
  k: [L(32, 12, 32, 80), L(64, 42, 32, 66), L(42, 59, 66, 80)],
  l: [L(50, 12, 50, 80)],
  m: [L(22, 44, 22, 80), S(A(34, 58, 12, 180, 360), L(46, 58, 46, 80)), S(A(58, 58, 12, 180, 360), L(70, 58, 70, 80))],
  n: [L(32, 44, 32, 80), S(A(49, 60, 17, 180, 360), L(66, 60, 66, 80))],
  o: [A(50, 62, 18, -90, -450)],
  p: [L(32, 44, 32, 98), A(50, 62, 18, 180, 540)],
  q: [A(48, 62, 18, 0, -360), L(66, 44, 66, 98)],
  r: [L(36, 44, 36, 80), A(52, 60, 16, 180, 300)],
  s: [S(A(50, 53, 9, -20, -270), A(50, 71, 9, -90, 160))],
  t: [L(48, 26, 48, 80), L(34, 46, 64, 46)],
  u: [S(L(32, 44, 32, 62), A(49, 62, 17, 180, 0)), L(66, 44, 66, 80)],
  v: [L(30, 44, 50, 80, 70, 44)],
  w: [L(20, 44, 32, 80, 50, 52, 68, 80, 80, 44)],
  x: [L(32, 44, 68, 80), L(68, 44, 32, 80)],
  y: [L(32, 44, 50, 78), L(68, 44, 40, 98)],
  z: [L(32, 44, 68, 44, 32, 80, 68, 80)],
}
/** 획을 일정한 간격의 별로 (첫 별·끝 별은 꼭 들어감) */
export function starsOf(stroke: Pt[], step = 13): Pt[] {
  const out: Pt[] = [stroke[0]]
  let carry = 0
  for (let i = 1; i < stroke.length; i++) {
    const [x0, y0] = stroke[i - 1], [x1, y1] = stroke[i]
    const seg = Math.hypot(x1 - x0, y1 - y0)
    if (!seg) continue
    let d = step - carry
    while (d <= seg) { const t = d / seg; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); d += step }
    carry = seg - (d - step)
  }
  const last = stroke[stroke.length - 1]
  const tail = out[out.length - 1]
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > step * 0.45) out.push(last)
  else out[out.length - 1] = last
  return out
}
/** 손가락이 p 에 있을 때 다음 별까지 몇 개 켜졌는지 (허용 폭 넉넉하게: 다음 별 또는 그다음 별 근처면 통과) */
export function traceStep(stars: Pt[], lit: number, p: Pt, tol = 12): number {
  const near = (s?: Pt) => !!s && Math.hypot(s[0] - p[0], s[1] - p[1]) <= tol
  let n = lit
  while (n < stars.length) {
    if (near(stars[n])) n++
    else if (near(stars[n + 1])) n += 2
    else break
  }
  return n
}
export const CVC = WORD_LIST.filter((w) => w.cvc && !['color'].includes(w.category))
/** 첫 글자 카드 4장 (정답 + 헷갈리지 않는 다른 글자 3개) */
export function letterCards(w: Word, rng: () => number = Math.random): string[] {
  const t = w.en[0].toUpperCase()
  const pool = 'ABCDEFGHIJKLMNOPRSTUVWYZ'.split('').filter((l) => !confusable(l.toLowerCase(), t.toLowerCase()))
  return shuffleR([t, ...shuffleR(pool, rng).slice(0, 3)], rng) /* 18차 9번: 보기 4개 */
}
