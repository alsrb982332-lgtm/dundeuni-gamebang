import { isBabyRoom } from '../../shared/room'
import D from './data.json'
import { ANIMALS, animal, N, sumSay, up, type Say } from './lines'
import { ABC_KO, askFood, askStart, SIZE_ASK, SIZES, sizeTell, STORIES, EATS, findLetter, FOODS, foodSay, tellWho, WHOS, type Who } from './traits'
import { noteBug } from './bugs'
import { addDays, recordAnswer, areaStage } from '../../shared/learn/engine'
import { heardStore } from '../../shared/heardWords'
import { noteFirst } from '../../shared/learn/firstWords'
import { createStore, shuffle, todayKey } from '../../shared/storage'

/* 27번 의뢰서 3·4장: 문 앞 문제. 보기는 늘 4개 (부모 요청 2027-01-01: 3개는 너무 쉬움). 규칙만 — 화면은 Panel.tsx */
export type Look = { t: 'pal'; id: string } | { t: 'pic'; e: string } | { t: 'txt'; s: string } | /** 낱글자: 큰 글자 + 작은 글자 */ { t: 'abc'; s: string }
export type Ask = /** 33번: 낱말 하나 (큰 글자 위, 작은 글자 아래) */ { t: 'name'; s: string; look?: Look } | { t: 'word'; look: Look; before: string; after: string } | { t: 'text'; s: string; look?: Look } | /** 식 (+ 도움이 필요할 때 보이는 그림) */ { t: 'sum'; op: '+' | '-'; e: string; a: number; b: number; /** 형 방: 세 마디 이야기 (있어 → 먹었어 → 몇 개 남았지) */ tale?: string[]; /** 이야기 셈: 그림을 처음부터 보여 줌 */ story?: boolean }
export type Q = { skill?: string; item: string; ask: Ask; say: Say[]; /** 도움으로 한 번 더 들려줄 말 */ help: Say; opts: { v: string; say: string; look: Look }[]; ok: number; /** 맞힌 뒤 말 */ yes: Say[]; /** 맞힌 뒤 달리는 동안 남는 글자 */ done: string; pic?: Look; /** 글자를 배우는 낱말 (큰·작은 글자로 남음) */ word?: string; /** 들은 낱말 */ heard?: string; /** 33번: 처음 낱말 20개 가운데 답 */ first?: string; /** 34번: 곤충 낱말의 답 */ bug?: string; /** 33번: 맞힌 뒤 달리면서 들려주는 한 칸 긴 말 */ more?: Say[] }

const rnd = (n: number) => Math.floor(Math.random() * n)
export const FOOD = ['🍎', '🍌', '🥕', '🍓']
const PAIRS = D.english.stage1.avoidPairs
export const clash = (a: string, b: string) => a === b || PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
const AVOID = D.english.stage2.avoidLetters as Record<string, string[]>
export const sameSound = (a: string, b: string) => a === b || !!AVOID[a]?.includes(b) || !!AVOID[b]?.includes(a)
/** 정답 말고 셋을 더 (서로도 헷갈리지 않게) */
function others<T>(ok: T, from: T[], bad: (a: T, b: T) => boolean, n = 3): T[] { const out = [ok]; for (const x of shuffle(from)) { if (out.length > n) break; if (!out.some((o) => bad(o, x))) out.push(x) } return shuffle(out) }
const choose = (v: string[], ans: string, f: (x: string) => { say: string; look: Look }) => ({ opts: v.map((x) => ({ v: x, ...f(x) })), ok: v.indexOf(ans) })

/* ---------- 기억 (dundeuni:<방>:animalrace) ---------- */
export const raceStore = createStore<{ version: 1; n: number; last: string }>('animalrace', { version: 1, n: 0, last: '' })
const recent: string[] = []

/* ---------- 영어 ---------- */
/** 고른 동물 이름의 첫 글자 (부모 요청: 자기 동물로, 맨 첫 글자만) */
export function letter(id: string): Q {
  const w = animal(id).en, c = w[0], told = areaStage('en') <= 1
  return { skill: 'en.letter.sound', item: c, ask: { t: 'word', look: { t: 'pal', id }, before: '', after: w.slice(1) }, say: [[up(w) + '!', 'en'], [ABC_KO, 'ko'], ...(told ? [[findLetter(c), 'en'] as Say] : [])], help: [findLetter(c), 'en'],
    ...choose(others(c, [...'abcdefghklmnoprstwz'], sameSound), c, (x) => ({ say: x.toUpperCase() + '!', look: { t: 'abc', s: x } })), yes: [[c.toUpperCase() + '!', 'en'], [up(w) + '!', 'en']], done: w, pic: { t: 'pal', id }, word: w }
}
/* 최근에 낸 문제 40개 (다음 날에도 기억 — 같은 것만 나오지 않게) */
const askedStore = createStore<{ version: 1; l: string[] }>('raceasked', { version: 1, l: [] })
const seen = (k: string) => askedStore.get().l.includes(k)
const mark = (k: string) => askedStore.set((s) => ({ version: 1, l: [...s.l.filter((x) => x !== k), k].slice(-40) }))
/** 안 낸 것 가운데 아무거나, 다 냈으면 가장 오래전에 낸 것들 가운데 */
const fresh = <T,>(l: T[], k: (x: T) => string): T => { const ok = l.filter((x) => !seen(k(x))), old = askedStore.get().l, from = ok.length ? ok : [...l].sort((x, y) => old.indexOf(k(x)) - old.indexOf(k(y))).slice(0, Math.max(1, Math.ceil(l.length / 4))), x = from[rnd(from.length)]; mark(k(x)); return x }
/** 글자를 듣고 동물 찾기: 「B로 시작하는 친구는?」 */
export function starts(id: string): Q {
  const w = animal(id).en, c = w[0], L = askStart(c)
  return { skill: 'en.letter.sound', item: c, ask: { t: 'text', s: L.en, look: { t: 'abc', s: c } }, say: [[L.en, 'en'], [L.ko, 'ko']], help: [L.ko, 'ko'],
    ...choose(others(id, ANIMALS.filter((a) => a.easy).map((a) => a.id), (a, b) => clash(a, b) || sameSound(animal(a).en[0], animal(b).en[0])), id, (x) => ({ say: up(animal(x).en) + '!', look: { t: 'pal', id: x } })), yes: [[c.toUpperCase() + '!', 'en'], [up(w) + '!', 'en']], done: w, pic: { t: 'pal', id }, word: w }
}
/** 누가 제일 클까·작을까 */
export function size(k: 'big' | 'small'): Q {
  const l = SIZES.map((g) => g[rnd(g.length)]), ans = l[k === 'big' ? 3 : 0], L = SIZE_ASK[k], t = sizeTell(k, ans)
  return { item: 'size-' + k, ask: { t: 'text', s: L.en }, say: [[L.en, 'en'], [L.ko, 'ko']], help: [L.ko, 'ko'], ...choose(shuffle(l), ans, (x) => ({ say: up(animal(x).en) + '!', look: { t: 'pal', id: x } })), yes: [[t, 'en']], done: t, pic: { t: 'pal', id: ans }, heard: animal(ans).en }
}
/** 누가 ~할까? — 되도록 지금 달리는 동물이 답 */
export function who(w: Who, mine: string[]): Q {
  const own = w.yes.filter((id) => mine.includes(id)), ans = own.length ? own[rnd(own.length)] : w.yes[rnd(w.yes.length)]
  const no = ANIMALS.filter((a) => a.easy && !w.yes.includes(a.id) && !w.maybe.includes(a.id)).map((a) => a.id)
  /* 보기에도 같이 달리는 동물을 먼저 */
  const pick = [...shuffle(no.filter((id) => mine.includes(id))), ...shuffle(no.filter((id) => !mine.includes(id)))].reduce<string[]>((o, x) => (o.length < 3 && ![ans, ...o].some((y) => clash(x, y)) ? [...o, x] : o), [])
  const t = tellWho(w, ans)
  return { item: 'who-' + w.id, ask: { t: 'text', s: w.en }, say: [[w.en, 'en'], [w.ko, 'ko']], help: [w.ko, 'ko'], ...choose(shuffle([ans, ...pick]), ans, (x) => ({ say: up(animal(x).en) + '!', look: { t: 'pal', id: x } })), yes: [[t, 'en']], done: t, pic: { t: 'pal', id: ans }, heard: animal(ans).en }
}
/** 무엇을 먹을까? */
export function eats(id: string): Q {
  const L = askFood(id), f = EATS[id], k = FOODS[f].kind, of = (kind: string) => shuffle(Object.keys(FOODS).filter((x) => FOODS[x].kind === kind))
  return { item: 'eat-' + id, ask: { t: 'text', s: L.en, look: { t: 'pal', id } }, say: [[L.en, 'en'], [L.ko, 'ko']], help: [L.ko, 'ko'], ...choose(shuffle([f, of(k === 'meat' ? 'plant' : 'meat')[0], ...of('snack').slice(0, 2)]), f, (x) => ({ say: foodSay(x), look: { t: 'pic', e: FOODS[x].e } })), yes: [[L.yes, 'en']], done: L.yes, pic: { t: 'pic', e: FOODS[f].e }, heard: animal(id).en }
}
/** 동물의 특징 문제: 지금 달리는 동물 것을 먼저 */
export function trait(mine: string[]): Q {
  const W = WHOS.filter((w) => w.yes.some((id) => mine.includes(id))).map((w) => ({ k: 'who-' + w.id, q: () => who(w, mine) })), F = mine.filter((id) => EATS[id]).map((id) => ({ k: 'eat-' + id, q: () => eats(id) }))
  const all = [...WHOS.map((w) => ({ k: 'who-' + w.id, q: () => who(w, mine) })), ...Object.keys(EATS).map((id) => ({ k: 'eat-' + id, q: () => eats(id) })), ...(['big', 'small'] as const).map((k) => ({ k: 'size-' + k, q: () => size(k) }))]
  const own = [...W, ...F].filter((x) => !seen(x.k))
  return fresh(own.length && Math.random() < 0.6 ? own : all, (x) => x.k).q()
}

/** 31번 로봇 슛 대결 「동물에게 패스」: 특징·크기·첫소리 (먹이 문제는 뺌) */
export function passQ(): Q {
  const r = Math.random()
  if (r < 0.62) return who(fresh(WHOS, (w) => 'who-' + w.id), [])
  if (r < 0.74) return size(Math.random() < 0.5 ? 'big' : 'small')
  return starts(fresh(ANIMALS.filter((a) => a.easy).map((a) => a.id), (x) => 'start-' + animal(x).en[0]))
}

/* ---------- 수 ---------- */
/** 정답과 가까운 수 셋 (1~2 차이 먼저, 모자라면 3·4) */
export function near(n: number, lo: number, hi: number): number[] { return shuffle([n, ...[1, 2, 3, 4, 5].flatMap((d) => shuffle([n - d, n + d])).filter((x) => x >= lo && x <= hi).slice(0, 3)]) }
const nums = (n: number, lo: number, hi: number) => choose(near(n, lo, hi).map(String), String(n), (x) => ({ say: N(+x) + '!', look: { t: 'txt', s: x } }))
/* 부모 요청(2027-01-01): 빈칸 수·세기는 너무 쉬움 → 더하기(합 5~12)와 한 자리 빼기만 */
export const SUMS = Array.from({ length: 9 }, (_, i) => i + 1).flatMap((a) => Array.from({ length: 9 }, (_, i) => ({ op: '+' as '+' | '-', a, b: i + 1 }))).filter((x) => x.a + x.b >= 5 && x.a + x.b <= 12)
export const SUBS = Array.from({ length: 7 }, (_, i) => i + 3).flatMap((a) => Array.from({ length: a - 1 }, (_, i) => ({ op: '-' as '+' | '-', a, b: i + 1 })))
const key = (x: { op: string; a: number; b: number }) => `race${x.a}${x.op}${x.b}`
/** 처음에 틀린 식은 조금 뒤에 한 번 더 나옴 */
const missed: string[] = []
let lastOp = ''
export function number(): Q {
  const again = missed.find((k) => !recent.includes(k))
  const pool = (lastOp === '+' ? SUBS : lastOp === '-' ? SUMS : Math.random() < 0.5 ? SUMS : SUBS).filter((x) => !recent.includes(key(x)))
  const c = (again && Math.random() < 0.6 && [...SUMS, ...SUBS].find((x) => key(x) === again)) || pool[rnd(pool.length)], item = key(c)
  if (item === again) missed.splice(missed.indexOf(item), 1)
  lastOp = c.op; recent.push(item); if (recent.length > 8) recent.shift()
  const { op, a, b } = c, ans = op === '+' ? a + b : a - b, L = sumSay(op, a, b)
  /* 11·12 가 되는 더하기는 맞는 기술이 없어 적지 않음 */
  return { skill: op === '-' ? 'num.sub10' : ans <= 10 ? 'num.add10' : undefined, item, ask: { t: 'sum', op, e: FOOD[rnd(4)], a, b }, say: [[L.ko, 'ko'], [L.en, 'en']], help: [L.ko, 'ko'], ...nums(ans, 1, op === '+' ? 12 : 9), yes: [[L.yes, 'en']], done: `${a} ${op === '+' ? '+' : '−'} ${b} = ${ans}` }
}
/** 이야기 셈: 「사과가 다섯 개 있어. 두 개를 먹으면 몇 개 남을까?」 */
export function story(): Q {
  const c = fresh(STORIES, (x) => 'st' + x.e + key(x)), { op, a, b } = c, ans = op === '+' ? a + b : a - b, L = sumSay(op, a, b)
  lastOp = op
  return { skill: op === '-' ? 'num.sub10' : ans <= 10 ? 'num.add10' : undefined, item: key(c), ask: { t: 'sum', op, e: c.e, a, b, story: true }, say: [[c.ko, 'ko'], [L.en, 'en']], help: [c.ko, 'ko'], ...nums(ans, 1, op === '+' ? 12 : 9), yes: [[L.yes, 'en']], done: `${a} ${op === '+' ? '+' : '−'} ${b} = ${ans}` }
}
export const stageOf = (a: 'en' | 'num') => (import.meta.env.MODE === 'check' && +(localStorage.getItem('dundeuni:test:race') ?? 0)) || areaStage(a) /* 검사는 단계를 골라 봄 */
/** 33번: 징검다리 시작 수 — 부모가 높게 정해 둔 때만 큰 수 */
export const startStage = (hard: boolean) => (hard ? stageOf('num') : 1)
/** i 번째 문의 문제: 첫 글자 · 셈 · 동물 특징을 번갈아, 시작은 판마다 바꿈. mine[0] = 아이 동물, 나머지 = 같이 달리는 친구 */
export function question(i: number, round: number, mine: string[], from = 0): Q {
  const kind = (i + round) % 3
  if (kind === 1) return Math.random() < 0.35 ? story() : number()
  if (kind === 2) return trait(mine)
  /* 내 동물의 첫 글자를 먼저. 한 판에 두 번째이거나 최근에 이미 풀었으면 글자를 듣고 동물 찾기 */
  const k = 'abc-' + mine[0]
  if (i - from < 3 && !seen(k)) { mark(k); return letter(mine[0]) }
  return starts(fresh(ANIMALS.filter((a) => a.easy && a.id !== mine[0]).map((a) => a.id), (x) => 'start-' + animal(x).en[0]))
}
export function note(q: Q, firstTry: boolean, quick: boolean) {
  if (q.ask.t === 'sum' && !firstTry && !missed.includes(q.item)) missed.push(q.item)
  if (q.first) noteFirst(q.first, firstTry && !quick)
  if (q.bug) noteBug(q.bug, firstTry && !quick)
  if (!q.skill) return
  recordAnswer({ skill: q.skill, item: q.item, firstTry, game: 'animal-race', quick: quick || undefined })
}

/* ---------- 선수 ---------- */
const TWIN: Record<string, string> = Object.fromEntries(D.notTogether.flatMap(([a, b]) => [[a, b], [b, a]]))
/** 같이 달릴 친구 (어제 들은 동물 먼저) */
export function friends(id: string, n: number, now = new Date()): string[] {
  const y = addDays(todayKey(now), -1), h = heardStore.get().words
  const l = shuffle(ANIMALS.filter((a) => a.track === animal(id).track && a.id !== id && (a.easy || !isBabyRoom()) /* 33번: 동생 방은 쉬운 동물만 */)).sort((a, b) => Number(h[b.en]?.last === y) - Number(h[a.en]?.last === y)).map((a) => a.id)
  return l.reduce<string[]>((o, x) => (o.length < n && TWIN[x] !== id && !o.includes(TWIN[x]) ? [...o, x] : o), [])
}
/** 31번 (형 방): 이기는 점수 (14점 가운데). 너무 자주 지면 data.json 에서 8로 */
export const WIN_AT = D.race.hyeong.winAt
export const FRIEND_WINS = D.race.hyeong.friendWinsEvery
/** 세 판에 한 번은 친구가 일등 */
export const winnerOf = (ids: string[], round: number) => (FRIEND_WINS > 0 && round % FRIEND_WINS === 0 && ids.length > 1 ? ids[1] : ids[0])
