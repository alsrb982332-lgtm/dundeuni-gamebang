import D from './data.json'
import { WORD_LIST, type Word } from '../english-town/logic'
import { areaStage, addDays, mastered, nextItems, withNewCap } from '../../shared/learn/engine'
import { heardStore } from '../../shared/heardWords'
import { createStore, shuffle, todayKey } from '../../shared/storage'
import type { BallColor, BotId } from '../../shared/art/characters/snackbots/snackbots.js'
import { BABY, CK, koBall, koBalls, KO_N, N, SIZED, up } from './lines'
import { countWord } from '../../shared/numerals'

/* 26번 의뢰서 3장: 놀이 다섯 가지의 문제 만들기 (화면과 분리 — rounds.test.ts 가 단계마다 여러 판을 만들어 봄)
   판 = Mission 여러 개, Mission = Phase(누를 차례) 여러 개. 규칙은 시범판(26_출동_공구조대.html)의 M 에서 가져옴 */
export type Play = 'catch' | 'goal' | 'basket' | 'bowling' | 'rescue'
/** 0 = 아기 방 */
export type Stage = 0 | 1 | 2 | 3 | 4
export type Look =
  | { t: 'ball'; c: BallColor; text?: string; s?: 'big' | 'little' } | { t: 'num'; n: number } | { t: 'pic'; e: string; word?: string } | { t: 'word'; w: string } | { t: 'btn'; e: string; w: string; lang: 'en' | 'ko' }
  | { t: 'frame'; n: number; c: BallColor } | /** 31번: 동물 */ { t: 'pal'; id: string }
  | { t: 'scene'; e?: string; c?: BallColor; s?: 'big' | 'little'; n?: number; mood?: 'happy' | 'sad' }
export type Say = [text: string, lang: 'en' | 'ko']
export type Item = { k: number; v: string; say: string; ko?: string; look: Look; /** 들은 낱말 기록 */ word?: string }
export type Phase = {
  /** 크게 보이는 글자 */
  title: string; sub: string
  ask: Say[]
  /** 우리말 도움 (두 번째 도움) — 없으면 문제를 다시 */
  help?: string
  items: Item[]; steps: string[]
  ordered?: boolean; keep?: boolean; count?: number /* 이 수 다음부터 셈 (0 = 하나부터) */
  /** 앞 단계 것을 남겨 둠 (쓸고 남은 공·친구들) */
  hold?: boolean
  give?: boolean; drop?: boolean; fill?: boolean; merge?: boolean; roll?: boolean
  rec?: { skill: string; item: string }
  /** 33번: 처음 낱말 20개 가운데 답 */
  first?: string
  /** 34번: 곤충 낱말의 답 */
  bug?: string
  /** 다 맞힌 뒤 크게 보이는 식·글자 + 말 */
  eq?: string; after?: Say[]
  /** 빈칸 낱말: 그림 + 글자 (맞히면 fill 로 채움) */
  blank?: { look: Look; text: string; full: string; fill: string }
}
export type Panel = { frame?: number; have?: number; add?: number; c?: BallColor; c2?: BallColor; pins?: { total: number; down: number; curtain?: boolean }; steps?: number; swatch?: BallColor; mix?: boolean }
export type Mission = { phases: Phase[]; panel?: Panel }

/** 지금 이것을 눌러도 되나 — used = 이 차례에서 이미 맞힌 것들 (차례가 없는 문제는 남은 답 아무거나) */
export function isOk(p: Pick<Phase, 'steps' | 'ordered' | 'keep'>, used: string[], v: string) {
  const at = used.length
  if (at >= p.steps.length) return false
  if (p.steps[at] === '*' || p.ordered || p.keep) return p.steps[at] === '*' || p.steps[at] === v
  const left = [...p.steps]
  for (const u of used) { const k = left.indexOf(u); if (k >= 0) left.splice(k, 1) }
  return left.includes(v)
}

/** 끌어서 하는 차례인가 — to: 위로 끌어다 넣기 · aim: 공 하나를 골대·친구에게 · up: 위로 밀기 · away: 쓸어 내기. 수 고르기·삽질은 누르기 */
export type Drag = 'to' | 'aim' | 'up' | 'away'
export function dragOf(p: Phase, play: Play): Drag | undefined {
  if (p.roll || p.steps[0] === 'up') return 'up'
  if (p.give || play === 'goal') return 'aim'
  if (p.fill || p.merge) return 'to'
  if (play !== 'rescue' || p.keep || p.items[0].look.t === 'num') return undefined
  return p.items[0].v === 'b' ? 'away' : 'to'
}

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const COLORS = D.basket.colors as BallColor[]
const mk = (l: Omit<Item, 'k'>[]): Item[] => l.map((x, k) => ({ ...x, k }))
const ball = (c: BallColor, o: Partial<Item> & { text?: string; s?: 'big' | 'little' } = {}): Omit<Item, 'k'> => ({ v: c, say: up(c) + '!', ko: CK[c]?.[0] + '!', word: c, ...o, look: { t: 'ball', c, text: o.text, s: o.s } })
const num = (n: number): Omit<Item, 'k'> => ({ v: String(n), say: N[n] + '!', ko: KO_N[n], look: { t: 'num', n } })
const wordOf = new Map(WORD_LIST.map((w) => [w.en, w]))
const PICS: Record<string, string> = { hat: '🎩', box: '📦', cup: '☕', sun: '☀️', monkey: '🐵', ball: '⚽', panda: '🐼', rabbit: '🐰', star: '⭐', bird: '🐦', car: '🚗', bus: '🚌' }
export const picOf = (w: string): Look => (w === 'red' ? { t: 'ball', c: 'red' } : { t: 'pic', e: PICS[w] ?? wordOf.get(w)?.pic ?? '⭐' })
const wItem = (w: string, o: { word?: boolean; pic?: boolean } = {}): Omit<Item, 'k'> => {
  const p = picOf(w)
  return { v: w, say: up(w) + '!', ko: (wordOf.get(w)?.ko ?? KOW[w] ?? '') + '!', word: w, look: o.pic === false ? { t: 'word', w } : p.t === 'pic' && o.word ? { ...p, word: w } : p }
}
const KOW: Record<string, string> = { bird: '새', star: '별', panda: '판다', rabbit: '토끼', car: '자동차' }

/** 숫자 보기: 정답과 1~2 차이 나는 수부터 (모자라면 3 차이) */
export function numChoices(ans: number, n: number, lo = 1, hi = 10): Item[] {
  const near = [1, 2, 3, 4, 5].flatMap((d) => shuffle([ans - d, ans + d])).filter((x) => x >= lo && x <= hi)
  return mk(shuffle([ans, ...near.slice(0, n - 1)]).map(num))
}

/* ---------- 기억 (방마다 dundeuni:<방>:snackbots) ---------- */
export const botStore = createStore<{ version: 1; day: string; today: BotId[]; ever: BotId[]; last: Play[]; add: number; /** 31번: 변신에 성공한 로봇 · 황금 변신을 한 로봇 · 지난 판의 문제 종류 */ won?: BotId[]; gold?: BotId[]; kinds?: string[] }>('snackbots', { version: 1, day: '', today: [], ever: [], last: [], add: 1 })
const state = () => { const s = botStore.get(); return s.day === todayKey() ? s : { ...s, day: todayKey(), today: [] as BotId[], last: [] as Play[] } }
export const metToday = () => state().today
/** 만남을 적음 → 오늘 처음이면 true */
export function meet(id: BotId, play: Play): boolean {
  const s = state(), fresh = !s.today.includes(id)
  botStore.set({ ...s, today: fresh ? [...s.today, id] : s.today, ever: s.ever.includes(id) ? s.ever : [...s.ever, id], last: [...s.last, play].slice(-3) })
  return fresh
}
/** 구조대만 이어서 세 판 → 로봇 놀이 쪽을 반짝 (19번 4-5) */
export const rescueOnly = () => { const l = state().last; return l.length >= 3 && l.every((x) => x === 'rescue') }
export const playOf = (id: BotId, baby = false): Play => (D.plays.find((p) => p.id !== 'rescue' && p.bots.includes(id) && (!baby || p.rooms.includes('dong')))?.id ?? 'rescue') as Play
/** 로봇 3대: 서로 다른 놀이에서, 오늘 안 만난 로봇 먼저. 아기 방은 주고받기·바구니·구조대 하나씩 */
export function pickThree(baby: boolean): { id: BotId; play: Play }[] {
  const met = metToday()
  const best = (l: string[]) => shuffle(l as BotId[]).sort((a, b) => Number(met.includes(a)) - Number(met.includes(b)))[0]
  const of = (p: string) => D.plays.find((x) => x.id === p)!.bots
  if (baby) {
    const a = best(of('catch')), b = best(of('basket'))
    return shuffle([{ id: a, play: 'catch' }, { id: b, play: 'basket' }, { id: best(of('rescue').filter((x) => x !== a && x !== b)), play: 'rescue' }])
  }
  const plays = shuffle(['catch', 'goal', 'basket', 'bowling']).map((p) => ({ id: best(of(p)), play: p as Play }))
  return plays.sort((a, b) => Number(met.includes(a.id)) - Number(met.includes(b.id))).slice(0, 3)
}

/* ---------- 낱말 고르기: 어제 들은 낱말 먼저, 하루 새 낱말 제한, 모자라면 자료의 낱말 ---------- */
const EASY = WORD_LIST.filter((w) => ['animal', 'food', 'home', 'thing'].includes(w.category) && !w.pic.includes(':'))
export function pickWords(n: number, now = new Date()): string[] {
  const y = addDays(todayKey(now), -1), heard = heardStore.get().words
  const from = (w: Word | undefined) => !!w && EASY.includes(w)
  const yest = shuffle(Object.keys(heard).filter((w) => heard[w].last === y && from(wordOf.get(w))))
  const base = D.goal.stage1.filter((w) => from(wordOf.get(w)))
  const all = [...new Set([...yest, ...base, ...EASY.map((w) => w.en)])].map((item) => ({ skill: 'en.word.listen', item }))
  const ok = withNewCap('en', all, now)
  const pool = [...ok, ...all.filter((c) => base.includes(c.item) && !ok.includes(c)).slice(0, Math.max(0, n + 1 - ok.length))]
  const lead = yest.filter((w) => pool.some((c) => c.item === w)).slice(0, 2)
  const rest = nextItems('en', n, { pool: pool.filter((c) => !lead.includes(c.item)), game: 'bot-goal' }).map((c) => c.item)
  return shuffle([...lead, ...rest].slice(0, n))
}

/* ---------- 3-1 주고받기 ---------- */
export function catchBalls(stage: Stage): Item[] {
  if (stage === 0) return mk(shuffle(['ball', 'red', 'yellow', 'blue', 'ball']).map((w) => w === 'ball' ? { ...ball('red'), v: 'ball', say: 'Ball!', ko: '공!', word: 'ball' } : ball(w as BallColor)))
  const n = stage <= 2 ? 5 : 10
  if (stage === 1) { const c = shuffle(COLORS); return mk(Array.from({ length: n }, (_, i) => ball(c[i % c.length]))) }
  const w = pickWords(n)
  return mk(Array.from({ length: n }, (_, i) => wItem(w[i % w.length], { word: stage >= 3 })))
}

/* ---------- 3-2 골대 슛 ---------- */
type Sen = { say: string; ko: string; ok: Omit<Item, 'k'>; no: Omit<Item, 'k'>[] }
const scn = (v: string, say: string, look: Omit<Extract<Look, { t: 'scene' }>, 't'>): Omit<Item, 'k'> => ({ v, say, look: { t: 'scene', ...look } })
const bc = (c: BallColor) => scn(c, up(c) + '!', { c })
const pet = (e: string, w: string, mood: 'happy' | 'sad') => scn(w + mood, w === 'dog' ? up(mood) + '!' : up(w) + '!', { e, mood })
const many = (e: string, w: string, n: number) => scn(w + n, w === 'cat' ? N[n] + '!' : up(w) + '!', { e, n })
export const SENTENCES: Record<string, Sen> = {
  red_ball: { say: 'The ball is red.', ko: '빨간 공!', ok: bc('red'), no: [bc('blue'), bc('yellow'), bc('green')] },
  blue_ball: { say: 'The ball is blue.', ko: '파란 공!', ok: bc('blue'), no: [bc('red'), bc('yellow'), bc('green')] },
  big_ball: { say: 'The ball is big.', ko: '큰 공!', ok: scn('big', 'Big!', { c: 'red', s: 'big' }), no: [scn('little', 'Little!', { c: 'red', s: 'little' }), scn('star', 'Star!', { e: '⭐', s: 'big' }), scn('apple', 'Apple!', { e: '🍎', s: 'big' })] },
  little_ball: { say: 'The ball is little.', ko: '작은 공!', ok: scn('little', 'Little!', { c: 'red', s: 'little' }), no: [scn('big', 'Big!', { c: 'red', s: 'big' }), scn('star', 'Star!', { e: '⭐', s: 'little' }), scn('apple', 'Apple!', { e: '🍎', s: 'little' })] },
  happy_dog: { say: 'The dog is happy.', ko: '강아지!', ok: pet('🐶', 'dog', 'happy'), no: [pet('🐶', 'dog', 'sad'), pet('🐱', 'cat', 'happy'), pet('🐻', 'bear', 'happy')] },
  sad_dog: { say: 'The dog is sad.', ko: '강아지!', ok: pet('🐶', 'dog', 'sad'), no: [pet('🐶', 'dog', 'happy'), pet('🐱', 'cat', 'sad'), pet('🐻', 'bear', 'sad')] },
  two_cats: { say: 'I see two cats.', ko: '고양이!', ok: many('🐱', 'cat', 2), no: [many('🐱', 'cat', 3), many('🐱', 'cat', 1), many('🐶', 'dog', 2)] },
  three_cats: { say: 'I see three cats.', ko: '고양이!', ok: many('🐱', 'cat', 3), no: [many('🐱', 'cat', 2), many('🐱', 'cat', 4), many('🐶', 'dog', 3)] },
}
const SUB_GOAL = '잘 듣고 골대를 골라 봐!'
export function goalRound(stage: Stage): Mission[] {
  const nOf = (_: number) => 4 /* 2027-01-01 부모: 보기 3개는 너무 쉬움 → 형 방은 늘 4개 */
  if (stage >= 4) {
    const c = nextItems('en', 5, { pool: D.goal.stage4.map((x) => ({ skill: 'en.sentence', item: x.pic })), game: 'bot-goal' })
    return c.map(({ item }, i) => { const s = SENTENCES[item]; return { phases: [{ title: s.say, sub: SUB_GOAL, ask: [[s.say, 'en']], help: s.ko, items: mk(shuffle([s.ok, ...s.no.slice(0, nOf(i) - 1)])), steps: [s.ok.v], rec: { skill: 'en.sentence', item }, after: [['Goal!', 'en'], [s.say, 'en']] }] } })
  }
  if (stage === 3) {
    const pool = D.goal.stage3.map((x) => ({ ...x, skill: 'en.spell.blank', item: x.word }))
    return nextItems('en', 5, { pool, game: 'bot-goal' }).map((q) => letterQ(q.word, q.show, q.answer, [...q.choices, ...shuffle(['a', 'e', 'i', 'o', 'u'].filter((v) => !q.choices.includes(v)))].slice(0, 4), { skill: q.skill, item: q.item }))
  }
  if (stage === 2) {
    const pool = D.goal.stage2.map((x) => ({ ...x, skill: 'en.letter.sound', item: x.letter }))
    return nextItems('en', 5, { pool, game: 'bot-goal' }).map((q, i) => letterQ(q.word, '_' + q.word.slice(1), q.letter, [q.letter, ...shuffle(pool.map((x) => x.letter).filter((l) => l !== q.letter)).slice(0, nOf(i) - 1)], { skill: q.skill, item: q.item }))
  }
  const ws = pickWords(5)
  return ws.map((w, i) => {
    const far = shuffle(D.goal.stage1.filter((x) => x !== w && picKey(x) !== picKey(w))).slice(0, nOf(i) - 1)
    return { phases: [{ title: up(w) + '!', sub: SUB_GOAL, ask: [[up(w) + '!', 'en']], help: wordOf.get(w)!.ko + '!', items: mk(shuffle([w, ...far]).map((x) => wItem(x))), steps: [w], rec: { skill: 'en.word.listen', item: w }, after: [['Goal!', 'en'], [up(w) + '!', 'en']] }] }
  })
}
const picKey = (w: string) => JSON.stringify(picOf(w))
const letterQ = (w: string, show: string, ans: string, letters: string[], rec: { skill: string; item: string }): Mission => ({
  phases: [{ title: '', sub: SUB_GOAL, ask: [[up(w) + '!', 'en']], help: (wordOf.get(w)?.ko ?? KO3[w]) + '!', blank: { look: picOf(w), text: show, full: w, fill: ans }, items: mk(shuffle(letters).map((l) => ({ v: l, say: l.toUpperCase() + '.', look: { t: 'word', w: l } as Look }))), steps: [ans], rec, after: [['Goal!', 'en'], [up(w) + '!', 'en']] }],
})
const KO3: Record<string, string> = { hat: '모자', box: '상자', cup: '컵', sun: '해', red: '빨강', monkey: '원숭이' }

/* ---------- 3-3 공 바구니 ---------- */
export function basketRound(stage: Stage): Mission[] {
  if (stage === 0) {
    const C = shuffle(D.basket.dong.colors as BallColor[])
    const cnt = (n: number, c: BallColor): Mission => ({ panel: { frame: 3, have: 0 }, phases: [{ title: n === 1 ? 'One ball!' : N[n] + ' balls!', sub: `공 ${countWord(n, '개')}!`, ask: [[n === 1 ? 'One ball!' : N[n] + ' balls!', 'en'], [`공 ${countWord(n, '개')}!`, 'ko']], items: mk(Array.from({ length: n }, () => ball(c))), steps: Array(n).fill('*'), count: 0, fill: true }] })
    /* 색 부탁: 다른 색을 담아도 받아 줌 */
    const col = (c: BallColor, o: BallColor): Mission => ({ panel: { frame: 1, have: 0 }, phases: [{ title: up(c) + ' ball!', sub: koBall(c), ask: [[up(c) + ' ball!', 'en'], [koBall(c), 'ko']], items: mk(shuffle([ball(c), ball(o)])), steps: ['*'], fill: true }] })
    return [cnt(rnd(1, 2), C[0]), col(C[1], C[2]), cnt(rnd(2, 3), C[2])]
  }
  const five = Array.from({ length: 5 }, (_, i) => i)
  if (stage === 1) {
    const q = nextItems('num', 5, { pool: shuffle(COLORS).slice(0, 5).flatMap((c) => [1, 2, 3, 4, 5].map((n) => ({ skill: 'num.match', item: c + n, c, n }))), game: 'bot-basket' })
    return distinctN(q, (x) => x.n).map(({ c, n, skill, item }) => {
      const o = shuffle(COLORS.filter((x) => x !== c)).slice(0, 2), t = n === 1 ? `One ${c} ball!` : `${N[n]} ${c} balls!`
      return { panel: { frame: 5, have: 0 }, phases: [{ title: t, sub: '바구니에 공을 담아 줘!', ask: [[t, 'en']], help: koBalls(c, n), items: mk(shuffle([...Array.from({ length: Math.min(5, n + 1) }, () => ball(c)), ...o.map((x) => ball(x)), ...(n < 4 ? [ball(o[0])] : [])])), steps: Array(n).fill(c), count: 0, fill: true, rec: { skill, item } }] }
    })
  }
  const nn = (_: number) => 4
  if (stage === 2) return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5).sort((a, b) => a - b).map((k, i) => {
    const c = COLORS[rnd(0, 6)], frame = k < 5 ? 5 : 10
    return { panel: { frame, have: k, c }, phases: [
      { title: '하나 더?', sub: '하나 더 있으면 몇 개일까?', ask: [['하나 더 있으면 몇 개일까?', 'ko']], items: numChoices(k + 1, nn(i)), steps: [String(k + 1)], rec: { skill: 'num.more1', item: 'bot' + k } },
      { title: 'One more!', sub: '공을 쏙 넣어 봐!', ask: [['One more!', 'en']], help: '공을 쏙 넣어 봐!', items: mk([ball(c)]), steps: ['*'], count: k, fill: true },
    ] }
  })
  if (stage === 3) {
    const ten = mastered('num.split') ? 4 : 2, of = (T: number, n: number) => nextItems('num', n, { pool: Array.from({ length: T - 1 }, (_, i) => ({ skill: T === 5 ? 'num.split' : 'num.make10', item: `bot${T}-${i + 1}`, T, k: i + 1 })), game: 'bot-basket', noReview: true })
    return [...of(5, 5 - ten), ...of(10, ten)].map(({ T, k, skill, item }, i) => {
      const c = COLORS[rnd(0, 6)], c2 = COLORS.find((x) => x !== c && x !== 'pink' && x !== 'orange')!
      return { panel: { frame: T, have: k, c }, phases: [
        { title: '몇 개 더?', sub: '몇 개 더 넣으면 될까?', ask: [['몇 개 더 넣으면 될까?', 'ko']], items: numChoices(T - k, nn(i), 1, T === 5 ? 5 : 10), steps: [String(T - k)], rec: { skill, item } },
        { title: N[T] + ' balls!', sub: '바구니에 공을 담아 줘!', ask: [['바구니에 공을 담아 줘!', 'ko']], items: mk(Array.from({ length: T - k }, () => ball(c2))), steps: Array(T - k).fill('*'), count: k, fill: true, after: [[N[T] + ' balls!', 'en']] },
      ] }
    })
  }
  /* 4단계: +1 → +2 → +3 → 섞기 (앞의 것을 해내야 다음) */
  const lv = Math.min(4, botStore.get().add), pool = D.basket.stage4.add.filter((x) => lv === 4 || x.b === lv).map((x) => ({ ...x, skill: 'num.add10', item: `bot${x.a}+${x.b}` }))
  return nextItems('num', 5, { pool, game: 'bot-basket' }).sort((a, b) => a.sum - b.sum).map((x, i) => five.includes(i) ? {
    panel: { frame: 10, have: x.a, add: x.b, c: 'red', c2: 'blue' }, phases: [
      { title: `${x.a} + ${x.b}`, sub: '합쳐 보자!', ask: [['합쳐 보자!', 'ko']], items: mk([{ v: 'go', say: 'Mix!', look: { t: 'frame', n: x.b, c: 'blue' } }]), steps: ['go'], merge: true },
      { title: '모두 몇 개?', sub: '모두 몇 개지?', ask: [['모두 몇 개지?', 'ko']], items: numChoices(x.sum, nn(i)), steps: [String(x.sum)], rec: { skill: x.skill, item: x.item }, eq: `${x.a} + ${x.b} = ${x.sum}`, after: [[N[x.sum] + ' balls!', 'en']] },
    ] } : { phases: [] })
}
/** 바구니 4단계를 한 판 잘하면(5문제 중 4개 첫 번에) 다음 더하기로 */
export function noteAdd(oks: boolean[]) { if (oks.length >= 5 && oks.filter(Boolean).length >= 4) botStore.set((s) => ({ ...s, add: Math.min(4, s.add + 1) })) }
/** 같은 수가 잇달아 나오지 않게 */
function distinctN<T>(l: T[], f: (x: T) => number): T[] {
  const out = [...l]
  for (let i = 1; i < out.length; i++) if (f(out[i]) === f(out[i - 1])) { const j = out.findIndex((x, k) => k > i && f(x) !== f(out[i - 1])); if (j > 0) [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/* ---------- 3-4 데굴 볼링 ---------- */
export const ROLL: Phase = { title: 'Roll!', sub: '공을 데굴데굴 굴려 봐!', ask: [['Ready? Go!', 'en']], help: '공을 데굴데굴 굴려 봐!', items: mk([ball('red', { v: 'roll', say: 'Roll!' })]), steps: ['*'], roll: true }
export function bowlingRound(stage: Stage): Mission[] {
  const nn = (_: number) => 4
  const both = (d: number, u: number): Say[] => [[N[d] + ' down!', 'en'], [N[u] + ' up!', 'en']]
  const qDown = (d: number, i: number, hi: number): Phase => ({ title: '몇 개 넘어졌지?', sub: '핀을 누르면 같이 세어 줄게', ask: [['몇 개 넘어졌지?', 'ko']], items: numChoices(d, nn(i), 1, hi), steps: [String(d)] })
  const qUp = (u: number, i: number, hi: number): Phase => ({ title: '몇 개 서 있지?', sub: '핀을 누르면 같이 세어 줄게', ask: [['몇 개 서 있지?', 'ko']], items: numChoices(u, nn(i), 1, hi), steps: [String(u)] })
  let ms: Mission[]
  if (stage <= 2) {
    const d = nextItems('num', 4, { pool: [1, 2, 3, 4].map((n) => ({ skill: 'num.read10', item: (stage === 1 ? 'botdown' : 'botup') + n, n })), game: 'bot-bowling' }).map((x) => x.n)
    const five = [...d, [1, 2, 3, 4].filter((x) => x !== d[d.length - 1])[rnd(0, 2)]]
    ms = five.map((n, i) => stage === 1
      ? { panel: { pins: { total: 5, down: n } }, phases: [ROLL, { ...qDown(n, i, 5), rec: { skill: 'num.read10', item: 'botdown' + n }, after: [[N[n] + ' down!', 'en']] }] }
      : { panel: { pins: { total: 5, down: 5 - n } }, phases: [ROLL, { ...qUp(n, i, 5), rec: { skill: 'num.read10', item: 'botup' + n }, after: [[N[n] + ' up!', 'en']] }] })
  } else {
    const pool = (stage === 3 ? D.bowling.stage3.splits : D.bowling.stage4.splits).map((x) => ({ ...x, skill: 'num.split', item: `bot${x.total}:${x.down}` }))
    const of = (T: number, n: number) => nextItems('num', n, { pool: pool.filter((x) => x.total === T), game: 'bot-bowling', noReview: true })
    const list = stage === 3 ? [...of(5, 3), ...of(10, 2)] : of(10, 5)
    ms = list.map((x, i) => ({
      panel: { pins: { total: x.total, down: x.down, curtain: stage === 4 } },
      phases: stage === 3
        ? [ROLL, qDown(x.down, i, x.total), { ...qUp(x.up, i, x.total), rec: { skill: x.skill, item: x.item }, after: both(x.down, x.up) }]
        : [ROLL, { ...qUp(x.up, i, 10), title: `10 = ${x.down} + ?`, sub: '커튼 뒤에 몇 개 서 있을까?', ask: [['커튼 뒤에 몇 개 서 있을까?', 'ko']] as Say[], rec: { skill: x.skill, item: x.item }, eq: `10 = ${x.down} + ${x.up}`, after: both(x.down, x.up) }],
    }))
  }
  /* 마지막 공은 늘 모두 넘어짐 */
  return [...ms, { panel: { pins: { total: stage >= 3 ? 10 : 5, down: stage >= 3 ? 10 : 5 } }, phases: [{ ...ROLL, after: [['Strike!', 'en']] }] }]
}

/* ---------- 3-5 출동! 공 구조대 ---------- */
const MIX: [BallColor, BallColor, BallColor][] = [['orange', 'red', 'yellow'], ['green', 'blue', 'yellow'], ['purple', 'red', 'blue']]
const FRIENDS = ['bear', 'rabbit', 'cat', 'dog', 'panda', 'pig', 'frog', 'duck']
const KOM = Object.fromEntries(D.bots.map((b, i) => [b.id, D.voice.ko[14 + i]])) as Record<BotId, string>
export const missionKo = (id: BotId) => KOM[id]
export const isEnBot = (id: BotId) => ['kiwi', 'berry', 'cookie', 'melon'].includes(id)
export const stageFor = (id: BotId, play: Play, baby: boolean): Stage => (baby ? 0 : areaStage(play === 'catch' || play === 'goal' || (play === 'rescue' && isEnBot(id)) ? 'en' : 'num') || 1) as Stage
export const sized = (stage: Stage, sub: string): Mission => {
  const [a, b] = shuffle(SIZED), s = (['big', 'little'] as const)[rnd(0, 1)], t = `Find the ${s} ${a} ball!`
  const l = shuffle((['big', 'little'] as const).flatMap((z) => [a, b].map((c) => ball(c, { v: z + c, say: up(z) + '!', s: z }))))
  return { phases: [{ title: t, sub, ask: [[t, 'en']], help: s === 'big' ? '큰 공!' : '작은 공!', items: mk(l), steps: [s + a], rec: { skill: stage >= 4 ? 'en.sentence' : 'en.word.listen', item: `bot-${s}-${a}` } }] }
}
export function rescueMission(id: BotId, stage: Stage): Mission {
  const sub = KOM[id], baby = stage === 0, K = (t: string): Say[] => (baby ? [[t, 'ko']] : [])
  switch (id) {
    case 'mango': {
      const n = baby ? 3 : stage === 1 ? 4 : 5, lo = baby || stage === 1 ? (stage === 1 ? rnd(1, 2) : 1) : stage === 2 ? rnd(1, 6) : rnd(11, 26)
      const a = stage === 4 ? shuffle(Array.from({ length: 20 }, (_, i) => 11 + i)).slice(0, 5).sort((x, y) => x - y) : Array.from({ length: n }, (_, i) => lo + i)
      return { phases: [{ title: stage >= 3 ? 'All aboard!' : `All aboard! ${N[a[0]]}!`, sub: baby ? BABY.order : sub, ask: [[stage >= 3 ? 'All aboard!' : `All aboard! ${N[a[0]]}!`, 'en'], ...K(BABY.order)], help: sub,
        items: mk(shuffle(a).map((x) => ({ ...ball(COLORS[x % 7], { text: String(x) }), v: String(x), say: N[x] + '!', ko: KO_N[x], word: undefined }))), steps: a.map(String), ordered: true, rec: baby ? undefined : { skill: stage >= 3 ? 'num.to30' : 'num.read10', item: 'bot-order' + a[0] } }] }
    }
    case 'kiwi': {
      if (stage === 4) return sized(4, sub)
      const W = D.voice.en.filter((t) => t.startsWith('Find the ')).map((t) => t.slice(9, -1))
      const a = shuffle(W).slice(0, baby ? 2 : 4), t = a[0], ko = (wordOf.get(t)?.ko ?? KOW[t]) + '!'
      return { phases: [{ title: `Find the ${t}!`, sub: baby ? ko : sub, ask: [[`Find the ${t}!`, 'en'], ...K(ko)], help: ko, items: mk(shuffle(a).map((w) => wItem(w, { word: stage === 2, pic: stage !== 3 }))), steps: [t], rec: { skill: 'en.word.listen', item: t } }] }
    }
    case 'berry': {
      if (stage === 4) return sized(4, sub)
      const a = shuffle(baby || stage === 1 ? COLORS.slice(0, 5).filter((c) => !baby || ['red', 'yellow', 'blue'].includes(c)) : COLORS).slice(0, baby ? 2 : 4)
      return { phases: [{ title: up(a[0]) + ' ball!', sub: baby ? koBall(a[0]) : sub, ask: [[up(a[0]) + ' ball!', 'en'], ...K(koBall(a[0]))], help: koBall(a[0]), items: mk(shuffle(a).map((c) => stage === 3 ? { ...ball(c), look: { t: 'word', w: c } } : ball(c))), steps: [a[0]], rec: { skill: 'en.word.listen', item: a[0] } }] }
    }
    case 'waffle': {
      const n = baby ? rnd(2, 3) : stage === 1 ? rnd(2, 5) : stage === 2 ? rnd(4, 8) : rnd(6, 10)
      const q: Phase[] = [{ title: 'Dig, dig!', sub: baby ? BABY.dig : sub, ask: [['Dig, dig!', 'en'], ...K(BABY.dig)], help: sub, items: mk([{ v: 'dig', say: 'Dig!', look: { t: 'btn', e: '⛏️', w: 'Dig!', lang: 'en' } }]), steps: Array(n).fill('dig'), keep: true, count: 0, drop: true }]
      if (!baby) q.push({ title: 'How many balls?', sub: '모두 몇 개지?', ask: [['How many balls?', 'en']], help: '모두 몇 개지?', items: numChoices(n, 4), steps: [String(n)], rec: { skill: n <= 5 ? 'num.count5' : 'num.count10', item: 'bot-dig' + n } })
      return { phases: q }
    }
    case 'cherry': {
      const n = baby ? rnd(2, 3) : stage === 1 ? rnd(2, 5) : stage === 2 ? rnd(4, 7) : rnd(6, 10), t = baby ? 'Up, up!' : N[n] + ' steps!'
      return { panel: { steps: n }, phases: [{ title: t, sub: baby ? BABY.up : sub, ask: [[t, 'en'], ...K(BABY.up)], help: '들은 수만큼 올려 보자!', items: mk([{ v: 'up', say: 'Up!', look: { t: 'btn', e: '⬆️', w: 'Up!', lang: 'en' } }]), steps: Array(n).fill('up'), keep: true, count: 0 }] }
    }
    case 'cookie': {
      if (baby) { const c = shuffle<BallColor>(['red', 'yellow', 'blue']).slice(0, 2); return { phases: [{ title: up(c[0]) + ' ball!', sub: koBall(c[0]), ask: [[up(c[0]) + ' ball!', 'en'], [koBall(c[0]), 'ko']], items: mk(shuffle(c).map((x) => ball(x))), steps: [c[0]] }] } }
      const r = MIX[rnd(0, 2)], t = `Make ${r[0]}!`
      return { panel: { mix: true, swatch: stage <= 3 ? r[0] : undefined }, phases: [{ title: t, sub, ask: [[t, 'en']], help: sub, items: mk(shuffle<BallColor>(['red', 'yellow', 'blue', 'pink']).map((c) => stage >= 3 ? { ...ball(c), look: { t: 'word', w: c } } : ball(c))), steps: [r[1], r[2]], after: [[up(r[0]) + '!', 'en']] }] }
    }
    case 'melon': {
      if (stage === 4) return sized(4, sub)
      const s = (['big', 'little'] as const)[rnd(0, 1)], n = baby ? 1 : stage === 1 ? 1 : stage === 2 ? 2 : 3, t = `${up(s)} ball${n > 1 ? 's' : ''}!`, ko = s === 'big' ? BABY.big : BABY.little
      const l = (['big', 'little'] as const).flatMap((z) => Array.from({ length: Math.max(n, baby ? 1 : n === 1 ? (z === s ? 1 : 3) : n) }, () => ball(COLORS[rnd(0, 6)], { v: z, say: up(z) + '!', ko: z === 'big' ? BABY.big : BABY.little, word: z, s: z })))
      return { phases: [{ title: t, sub: baby ? ko : sub, ask: [[t, 'en'], ...K(ko)], help: ko, items: mk(shuffle(l)), steps: Array(n).fill(s), rec: { skill: 'en.word.listen', item: s } }] }
    }
    case 'grape': {
      const n = baby ? 3 : stage === 1 ? rnd(3, 5) : stage === 2 ? rnd(5, 7) : stage === 3 ? rnd(7, 9) : 10, a = Array.from({ length: n }, (_, i) => n - i), t = `Count down! ${N[n]}!`
      return { phases: [{ title: t, sub: baby ? BABY.down : sub, ask: [[t, 'en'], ...K(BABY.down)], help: sub, items: mk(shuffle(a).map(num)), steps: a.map(String), ordered: true, rec: baby ? undefined : { skill: 'num.read10', item: 'bot-down' + n }, after: [['Blast off!', 'en']] }] }
    }
    case 'mint': {
      const t = baby ? 3 : stage === 1 ? rnd(3, 5) : stage === 2 ? rnd(5, 8) : stage === 3 ? 10 : rnd(6, 10), k = baby ? rnd(1, 2) : rnd(1, stage === 1 ? 2 : stage === 2 ? 3 : 5), left = t - k, say = `Sweep ${N[k].toLowerCase()}!`, ko = k === 1 ? BABY.sweep1 : BABY.sweep2
      const q: Phase[] = [{ title: say, sub: baby ? ko : sub, ask: [[say, 'en'], ...K(ko)], help: sub, items: mk(Array.from({ length: t }, (_, i) => ({ ...ball(COLORS[i % 7]), v: 'b' }))), steps: Array(k).fill('*'), count: 0 }]
      if (!baby) q.push({ title: 'How many now?', sub: '이제 몇 개 남았지?', ask: [['How many now?', 'en']], help: '이제 몇 개 남았지?', hold: true, items: numChoices(left, 4), steps: [String(left)], rec: { skill: stage >= 3 ? 'num.sub10' : 'num.count10', item: `bot${t}-${k}` }, ...(stage === 4 ? { eq: `${t} − ${k} = ${left}` } : {}) })
      return { phases: q }
    }
    case 'pudding': {
      const n = baby ? rnd(2, 3) : stage === 1 ? rnd(2, 4) : stage === 2 ? rnd(3, 6) : rnd(5, 8), f = shuffle(FRIENDS).slice(0, n)
      const q: Phase[] = [{ title: 'Here you are!', sub: baby ? BABY.give : sub, ask: [['Here you are!', 'en'], ...K(BABY.give)], help: sub, items: mk(f.map((w) => wItem(w))), steps: Array(n).fill('*'), give: true, count: 0 }]
      if (!baby) q.push({ title: 'How many friends?', sub: '친구가 모두 몇이지?', ask: [['How many friends?', 'en']], help: '친구가 모두 몇이지?', hold: true, items: numChoices(n, 4), steps: [String(n)], rec: { skill: 'num.match', item: 'bot-pal' + n } })
      return { phases: q }
    }
  }
}
/** 임무 3번 (같은 문제가 잇달아 나오지 않게) */
export function rescueRound(id: BotId, stage: Stage): Mission[] {
  const out: Mission[] = [], sig = (m: Mission) => m.phases.map((p) => p.title + p.steps.join()).join()
  for (let i = 0; out.length < 3 && i < 40; i++) { const m = rescueMission(id, stage); if (i > 30 || !out.some((x) => sig(x) === sig(m))) out.push(m) }
  return out
}
export function makeRound(id: BotId, play: Play, stage: Stage): Mission[] {
  return play === 'goal' ? goalRound(stage) : play === 'basket' ? basketRound(stage) : play === 'bowling' ? bowlingRound(stage) : rescueRound(id, stage)
}
