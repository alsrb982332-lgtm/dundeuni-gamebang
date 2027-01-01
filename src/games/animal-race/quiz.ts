import D from './data.json'
import { ANIMALS, animal, CAN, howMany, many, N, NUM, theyDo, up, type Say } from './lines'
import { addDays, nextItems, recordAnswer, withNewCap, areaStage } from '../../shared/learn/engine'
import { heardStore } from '../../shared/heardWords'
import { createStore, shuffle, todayKey } from '../../shared/storage'

/* 27번 의뢰서 3·4장: 문 앞 문제. 보기는 늘 4개 (부모 요청 2027-01-01: 3개는 너무 쉬움). 규칙만 — 화면은 Panel.tsx */
export type Look = { t: 'pal'; id: string } | { t: 'pic'; e: string } | { t: 'txt'; s: string } | { t: 'many'; id: string; n: number } | { t: 'front'; a: string; b: string }
export type Ask = { t: 'ear' } | { t: 'word'; look: Look; before: string; after: string } | { t: 'text'; s: string } | { t: 'food'; e: string; a: number; b?: number; make?: number } | { t: 'seq'; l: (number | null)[] }
export type Q = { skill?: string; item: string; ask: Ask; say: Say[]; ko: string; opts: { v: string; say: string; look: Look }[]; ok: number; /** 맞힌 뒤 말 */ yes: string; /** 맞힌 뒤 달리는 동안 남는 글자 */ done: string; pic?: Look; word?: string }

const rnd = (n: number) => Math.floor(Math.random() * n)
const EMO: Record<string, string> = { apple: '🍎', banana: '🍌', car: '🚗', bus: '🚌', ball: '⚽', star: '⭐', egg: '🥚', cake: '🍰', milk: '🥛', hat: '🎩', book: '📕', flower: '🌷', cat: '🐱', dog: '🐶', pig: '🐷', sun: '☀️', cup: '☕', bed: '🛏️' }
export const FOOD = [['🍎', 'apples'], ['🍌', 'bananas'], ['🥕', 'carrots'], ['🍓', 'strawberries']] as const
const pal = (w: string) => ANIMALS.some((a) => a.id === w)
export const lookOf = (w: string): Look => (pal(w) ? { t: 'pal', id: w } : { t: 'pic', e: EMO[w] })
const PAIRS = D.english.stage1.avoidPairs
export const clash = (a: string, b: string) => a === b || PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
const AVOID = D.english.stage2.avoidLetters as Record<string, string[]>
export const sameSound = (a: string, b: string) => a === b || !!AVOID[a]?.includes(b) || !!AVOID[b]?.includes(a)
/** 정답 말고 셋을 더 (서로도 헷갈리지 않게) */
function others<T>(ok: T, from: T[], bad: (a: T, b: T) => boolean, n = 3): T[] { const out = [ok]; for (const x of shuffle(from)) { if (out.length > n) break; if (!out.some((o) => bad(o, x))) out.push(x) } return shuffle(out) }
const choose = (v: string[], ans: string, f: (x: string) => { say: string; look: Look }) => ({ opts: v.map((x) => ({ v: x, ...f(x) })), ok: v.indexOf(ans) })

/* ---------- 기억 (dundeuni:<방>:animalrace) ---------- */
export const raceStore = createStore<{ version: 1; n: number; add: number; addOk: number; last: string }>('animalrace', { version: 1, n: 0, add: 1, addOk: 0, last: '' })
const recent: string[] = []
/** 방금 낸 것은 다시 안 냄 */
function one<T extends { skill: string; item: string }>(area: 'en' | 'num', pool: T[]): T {
  const fresh = pool.filter((c) => !recent.includes(c.item)), use = fresh.length ? fresh : pool
  const c = nextItems(area, 1, { pool: use, game: 'animal-race', noReview: true })[0] ?? use[rnd(use.length)]
  recent.push(c.item); if (recent.length > 8) recent.shift()
  return c
}

/* ---------- 영어 ---------- */
export function english(stage: number, now = new Date()): Q {
  if (stage <= 1) {
    const all = D.english.stage1.words, h = heardStore.get().words, y = addDays(todayKey(now), -1)
    const pool = [...all.filter((w) => h[w]?.last === y), ...shuffle(all)].filter((w, i, a) => a.indexOf(w) === i).map((item) => ({ skill: 'en.word.listen', item }))
    const cap = withNewCap('en', pool, now), w = one('en', cap.length >= 5 ? cap : pool.slice(0, 8)).item
    const t = `Find the ${w}!`
    return { skill: 'en.word.listen', item: w, ask: { t: 'ear' }, say: [[t, 'en']], ko: '어떤 그림일까?', ...choose(others(w, all, clash), w, (x) => ({ say: up(x) + '!', look: lookOf(x) })), yes: up(w) + '!', done: w, pic: lookOf(w), word: w }
  }
  if (stage === 2) {
    const q = one('en', D.english.stage2.items.map((x) => ({ ...x, skill: 'en.letter.sound', item: x.letter })))
    return { skill: q.skill, item: q.item, ask: { t: 'word', look: lookOf(q.word), before: '', after: q.word.slice(1) }, say: [[up(q.word) + '!', 'en']], ko: '첫 글자가 무엇일까?', ...choose(others(q.letter, [...'abcdfghklmprstz'], sameSound), q.letter, (x) => ({ say: x.toUpperCase() + '!', look: { t: 'txt', s: x } })), yes: up(q.word) + '!', done: q.word, pic: lookOf(q.word), word: q.word }
  }
  if (stage === 3) {
    const q = one('en', D.english.stage3.items.map((x) => ({ ...x, skill: 'en.spell.blank', item: x.word })))
    return { skill: q.skill, item: q.item, ask: { t: 'word', look: lookOf(q.word), before: q.word[0], after: q.word[2] }, say: [[up(q.word) + '!', 'en']], ko: '가운데 글자가 무엇일까?', ...choose(others(q.answer, [...'aeiou'], (a, b) => a === b), q.answer, (x) => ({ say: x.toUpperCase() + '!', look: { t: 'txt', s: x } })), yes: up(q.word) + '!', done: q.word, pic: lookOf(q.word), word: q.word }
  }
  const [a, b, c] = shuffle(D.english.stage4.animals).reduce<string[]>((o, x) => (o.some((y) => clash(x, y)) ? o : [...o, x]), [])
  if (Math.random() < 0.5) {
    const n = 2 + rnd(2), m = 5 - n, t = `I see ${NUM[n]} ${many(a)}.`, V = [[a, n], [a, m], [b, n], [c, n]] as [string, number][], k = shuffle(V)
    return { skill: 'en.sentence', item: `race ${n} ${a}`, ask: { t: 'text', s: t }, say: [[t, 'en']], ko: '잘 듣고 그림을 찾아보자!', opts: k.map(([i, x]) => ({ v: i + x, say: `${N(x)} ${many(i)}!`, look: { t: 'many', id: i, n: x } })), ok: k.indexOf(V[0]), yes: t, done: t }
  }
  const t = `The ${a} is first.`, V = [[a, b], [b, a], [c, a], [b, c]], k = shuffle(V)
  return { skill: 'en.sentence', item: `race first ${a}`, ask: { t: 'text', s: t }, say: [[t, 'en']], ko: '누가 맨 앞에 있는 그림일까?', opts: k.map(([x, y]) => ({ v: x + '>' + y, say: `The ${x} is first.`, look: { t: 'front', a: x, b: y } })), ok: k.indexOf(V[0]), yes: t, done: t }
}

/* ---------- 수 ---------- */
/** 정답과 가까운 수 셋 (1~2 차이 먼저, 모자라면 3·4) */
export function near(n: number, lo: number, hi: number): number[] { return shuffle([n, ...[1, 2, 3, 4, 5].flatMap((d) => shuffle([n - d, n + d])).filter((x) => x >= lo && x <= hi).slice(0, 3)]) }
const nums = (n: number, lo: number, hi: number) => choose(near(n, lo, hi).map(String), String(n), (x) => ({ say: N(+x) + '!', look: { t: 'txt', s: x } }))
export function number(stage: number): Q {
  const f = rnd(4), [e, en] = FOOD[f]
  if (stage <= 1) {
    const { n, item } = one('num', [1, 2, 3, 4, 5].map((n) => ({ skill: 'num.read10', item: 'race' + n, n })))
    return { skill: 'num.read10', item, ask: { t: 'food', e, a: n }, say: [[howMany(f), 'ko'], [`How many ${en}?`, 'en']], ko: howMany(f), ...nums(n, 1, 5), yes: N(n) + '!', done: String(n) }
  }
  const seq = (lo: number, hi: number, skill: string): Q => {
    const c = one('num', Array.from({ length: hi - lo - 1 }, (_, i) => lo + i).flatMap((a) => [0, 1, 2].map((h) => ({ skill, item: `race${a}-${h}`, a, h }))))
    const l = [0, 1, 2].map((i) => (i === c.h ? null : c.a + i))
    return { skill, item: c.item, ask: { t: 'seq', l }, say: [['빈칸에 어떤 수가 올까?', 'ko'], ['What number?', 'en']], ko: '빈칸에 어떤 수가 올까?', ...nums(c.a + c.h, lo, hi), yes: [0, 1, 2].map((i) => N(c.a + i)).join(', ') + '!', done: [0, 1, 2].map((i) => c.a + i).join(' ') }
  }
  if (stage === 2) return seq(1, 10, 'num.read10')
  if (stage === 3) {
    if (Math.random() < 0.5) return seq(11, 30, 'num.to30')
    const T = Math.random() < 0.6 ? 5 : 10, skill = T === 5 ? 'num.split' : 'num.make10'
    const c = one('num', D.number.stage3.make.filter((m) => m.total === T).map((m) => ({ ...m, skill, item: `race${T}-${m.have}` }))), ko = `몇 개 더 있으면 ${T === 5 ? '다섯' : '열'}일까?`
    return { skill, item: c.item, ask: { t: 'food', e, a: c.have, make: T }, say: [[ko, 'ko'], [`Make ${NUM[T]}!`, 'en']], ko, ...nums(c.need, 1, T === 5 ? 5 : 9), yes: `${N(c.have)} and ${NUM[c.need]} make ${NUM[T]}!`, done: `${c.have} + ${c.need} = ${T}` }
  }
  /* 4단계: +1 → +2 → +3 → 섞기 (앞의 것을 해내야 다음) */
  const lv = raceStore.get().add
  const c = one('num', D.number.stage4.sums.filter((s) => lv >= 4 || s.b === lv).map((s) => ({ ...s, skill: 'num.add10', item: `race${s.a}+${s.b}` })))
  return { skill: 'num.add10', item: c.item, ask: { t: 'food', e, a: c.a, b: c.b }, say: [['모두 몇 개지?', 'ko'], [`${N(c.a)} and ${NUM[c.b]}! How many?`, 'en']], ko: '모두 몇 개지?', ...nums(c.sum, 1, 10), yes: `${N(c.a)} and ${NUM[c.b]} make ${NUM[c.sum]}!`, done: `${c.a} + ${c.b} = ${c.sum}` }
}
/** 이어달리기 마지막 문: Who can fly? — 내가 고른 세 친구 + 하나 */
export function whoCan(team: string[]): Q {
  const V = ['run', 'swim', 'fly'] as const, verb = V[rnd(3)]
  const easy = ANIMALS.filter((a) => a.easy && (V as readonly string[]).includes(a.verb))
  const mine = team.filter((id) => easy.some((a) => a.id === id))
  const ans = mine.find((id) => animal(id).verb === verb) ?? shuffle(easy.filter((a) => a.verb === verb))[0].id
  const no = [...mine.filter((id) => id !== ans && animal(id).verb !== verb), ...shuffle(easy.filter((a) => a.verb !== verb && !mine.includes(a.id))).map((a) => a.id)].reduce<string[]>((o, x) => (o.length < 3 && !clash(x, ans) && !o.some((y) => clash(x, y)) ? [...o, x] : o), [])
  const yes = theyDo(animal(ans))
  return { item: 'can-' + verb, ask: { t: 'text', s: `Who can ${verb}?` }, say: [[`Who can ${verb}?`, 'en']], ko: CAN[verb], ...choose(shuffle([ans, ...no]), ans, (x) => ({ say: up(animal(x).en) + '!', look: { t: 'pal', id: x } })), yes, done: yes, pic: { t: 'pal', id: ans } }
}
/** i 번째 문의 문제: 영어와 수를 번갈아, 시작은 판마다 바꿈 */
export const stageOf = (a: 'en' | 'num') => (import.meta.env.MODE === 'check' && +(localStorage.getItem('dundeuni:test:race') ?? 0)) || areaStage(a) /* 검사는 단계를 골라 봄 */
export const question = (i: number, round: number) => ((i + round) % 2 ? english(stageOf('en')) : number(stageOf('num')))
export function note(q: Q, firstTry: boolean, quick: boolean) {
  if (!q.skill) return
  recordAnswer({ skill: q.skill, item: q.item, firstTry, game: 'animal-race', quick: quick || undefined })
  if (q.skill === 'num.add10' && firstTry) { const s = raceStore.get(); if (s.add < 4 && +q.item.split('+')[1] === s.add) raceStore.set(s.addOk + 1 >= 4 ? { ...s, add: s.add + 1, addOk: 0 } : { ...s, addOk: s.addOk + 1 }) }
}

/* ---------- 선수 ---------- */
const TWIN: Record<string, string> = Object.fromEntries(D.notTogether.flatMap(([a, b]) => [[a, b], [b, a]]))
/** 같이 달릴 친구 (어제 들은 동물 먼저) */
export function friends(id: string, n: number, now = new Date()): string[] {
  const y = addDays(todayKey(now), -1), h = heardStore.get().words
  const l = shuffle(ANIMALS.filter((a) => a.track === animal(id).track && a.id !== id)).sort((a, b) => Number(h[b.en]?.last === y) - Number(h[a.en]?.last === y)).map((a) => a.id)
  return l.reduce<string[]>((o, x) => (o.length < n && TWIN[x] !== id && !o.includes(TWIN[x]) ? [...o, x] : o), [])
}
export const FRIEND_WINS = D.race.hyeong.friendWinsEvery
/** 세 판에 한 번은 친구가 일등 */
export const winnerOf = (ids: string[], round: number) => (FRIEND_WINS > 0 && round % FRIEND_WINS === 0 && ids.length > 1 ? ids[1] : ids[0])
