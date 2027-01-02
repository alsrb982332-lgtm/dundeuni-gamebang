import { drawWords, FIRST, firstMeet, nameLine, newLine, optsFor, type FirstWord } from '../../shared/learn/firstWords'
import { learnState, mastered, nextItems, type LearnState } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { BASIC_CONS, BRIDGE, EASY_WORDS, join, ROWS, split, WORDS } from '../hangul-town/data'
import { ofWord, SYL_WORDS, type Say } from './lines'
import type { BotId } from '../../shared/art/characters/snackbots/snackbots.js'

/* 28번 3장 로봇 충전소(32번, 예전 변신! 글자 로봇) 규칙 (React 없이) — 글자 공장·받침 다리의 차례와 낱말을 이어받음 */
export type LetterQ =
  | { k: 'word'; w: string; e: string; pics: boolean; opts: { w: string; e: string }[]; skill: string; item: string; say: Say[]; done: Say[] }
  | { k: 'syl'; w: string; e: string; syl: string; parts: string[]; miss: number; opts: string[]; skill: string; item: string; say: Say[]; done: Say[] }
  /** 영어 (2027-01-02 부모 요청: 한글·영어 번갈아) — e 가 없으면 동물 그림(w). first = 첫 글자 고르기 */
  | { k: 'en'; w: string; e?: string; ko: string; pics: boolean; first: boolean; opts: { w: string; e?: string }[]; skill: string; item: string; say: Say[]; done: Say[] }
  | { k: 'swap'; base: string; js: [jong: string, w: string, e: string][] }
/** 받침 바꾸기: 같은 글자에 받침만 */
export const SWAPS: { base: string; js: [string, string, string][] }[] = [
  { base: '부', js: [['ㄹ', '불', '🔥'], ['ㅅ', '붓', '🖌️'], ['ㄱ', '북', '🥁']] }, { base: '고', js: [['ㅁ', '곰', '🐻'], ['ㅇ', '공', '⚽']] }, { base: '무', js: [['ㄴ', '문', '🚪'], ['ㄹ', '물', '💧']] },
]
const SYL = SYL_WORDS.map(([w, e]) => ({ w, e, syl: w[0], ...split(w[0])! }))
/** 지금까지 배운 것: 모음 줄(해낸 줄 + 지금 줄)과 자음(첫 줄은 다섯 개씩 열림) */
export function opened(st: LearnState = learnState.get()) {
  const i = ROWS.findIndex((r) => !mastered(r.skill, st)), row = i < 0 ? ROWS.length - 1 : i
  const seen = (from: number, to: number) => BASIC_CONS.slice(from, to).filter((c) => { const s = SYL.find((x) => x.cho === c && x.jung === 'ㅏ'); return s && (st.items['ko:' + s.syl]?.n ?? 0) > 0 }).length
  const cons = row > 0 ? 14 : seen(0, 5) < 3 ? 5 : seen(5, 10) < 3 ? 10 : 14
  return { rows: ROWS.slice(0, row + 1), cons: BASIC_CONS.slice(0, cons) }
}
export function openedJong(st: LearnState = learnState.get()) { const gi = BRIDGE.groups.findIndex((g) => g.some((j) => !mastered(BRIDGE.skill[j], st))); return BRIDGE.groups.slice(0, (gi < 0 ? BRIDGE.groups.length - 1 : gi) + 1).flat() }
/* 32번 2-4: 보기는 4개. 배우지 않은 글자는 넣지 않으므로 모자라면 3개 */
const some = (ans: string, all: string[], n: number) => shuffle([ans, ...shuffle(all.filter((x) => x !== ans)).slice(0, n - 1)])

function sylQ(syl: string, o = opened(), n = 4): LetterQ {
  const x = SYL.find((s) => s.syl === syl)!, vows = o.rows.map((r) => r.v)
  const miss = vows.length >= 3 && Math.random() < 0.4 ? 1 : 0 /* 모음은 세 줄을 배운 뒤부터 빠짐 */
  return { k: 'syl', w: x.w, e: x.e, syl, parts: [x.cho, x.jung], miss, opts: some(miss ? x.jung : x.cho, miss ? vows : o.cons, n), skill: ROWS.find((r) => r.v === x.jung)!.skill, item: syl, say: [[ofWord(x.w), 'ko']], done: [[ofWord(x.w), 'ko']] }
}
function jongQ(w: string, allowed = openedJong(), n = 4): LetterQ {
  const b = BRIDGE.words.find((x) => x.w === w)!, s = split(w)!
  return { k: 'syl', w, e: b.e, syl: w, parts: [s.cho, s.jung, s.jong], miss: 2, opts: some(s.jong, allowed, n), skill: BRIDGE.skill[s.jong], item: w, say: [[w + '!', 'ko']], done: [[w + '!', 'ko']] }
}
/** 변신 뒤의 덤 (4단계): 받침 바꾸기 */
export const makeSwap = (): Extract<LetterQ, { k: 'swap' }> => ({ k: 'swap', ...SWAPS[Math.floor(Math.random() * SWAPS.length)] })
export type ChargeQ = Exclude<LetterQ, { k: 'swap' }>
/** 영어 한 문제: 1단계 듣고 그림 · 2단계 첫 글자 · 3단계 글자만 보고 낱말 · 4단계 첫 글자가 같은 낱말도 보기에 */
function enQ(w: FirstWord, stage: number, size: number): ChargeQ {
  const first = stage === 2, say: Say[] = [...(firstMeet(w) ? [newLine(w)] : []), nameLine(w)]
  const same = stage >= 4 ? shuffle(FIRST.filter((x) => x !== w && x.en[0] === w.en[0])).slice(0, 1) : []
  const opts = first ? some(w.en[0], [...new Set(FIRST.map((x) => x.en[0]))], size).map((c) => ({ w: c })) : same.length ? shuffle([w, ...same, ...shuffle(FIRST.filter((x) => x.en[0] !== w.en[0])).slice(0, size - 2)]) : optsFor(w, size)
  return { k: 'en', w: w.en, e: w.e, ko: w.ko, pics: stage <= 1, first, opts: opts.map((o) => ('en' in o ? { w: o.en, e: o.e } : o)), skill: stage <= 1 ? 'en.word.listen' : 'en.letter.sound', item: w.en, say, done: [nameLine(w), [w.ko + '!', 'ko']] }
}
let koFirst = Math.random() < 0.5
/** 한글과 영어를 번갈아 (한 판에 3:2, 먼저 나오는 쪽은 판마다 바뀜). carry = 지난 판에 못 맞힌 문제부터, size = 보기 수, en = 영어 단계 */
export function makeLetters(stage: number, { n = 5, size = 4, carry = [] as ChargeQ[], en = stage } = {}): ChargeQ[] {
  const out = carry.slice(0, n), names = () => out.flatMap((q) => (q.k === 'en' ? [q.w, q.ko] : [q.w])), ens = () => out.filter((q) => q.k === 'en').length
  koFirst = !koFirst
  for (let k = 0; out.length < n && k < 40; k++) {
    const e = ens(), ko = out.length - e === e ? koFirst : out.length - e < e
    if (ko) { const l = makeSome(stage, 3, size), q = l.find((x) => !names().includes(x.w)) ?? (k > 20 ? l[0] : undefined); if (q) out.push(q) }
    else out.push(enQ(drawWords(1, (w) => !names().includes(w.ko), names())[0], en, size))
  }
  return out
}
function makeSome(stage: number, n: number, size: number): ChargeQ[] {
  const game = 'pg-letter'
  if (stage <= 2) {
    const skill = stage <= 1 ? 'ko.word.picture' : 'ko.word.whole', list = (stage <= 1 ? EASY_WORDS : WORDS).filter((x) => x.w.length >= 2 && x.w.length <= 3 && !x.e.includes(':')) /* 점토 공룡 낱말(dino:번호)은 빼고 */
    return nextItems('ko', n, { pool: list.map((x) => ({ skill, item: x.w })), game }).map((c) => {
      const x = list.find((y) => y.w === c.item)!, others = shuffle(list.filter((y) => y.w !== x.w && y.e !== x.e && y.theme !== x.theme && y.w[0] !== x.w[0])).slice(0, size - 1)
      return { k: 'word', w: x.w, e: x.e, pics: stage <= 1, opts: shuffle([x, ...others]).map((y) => ({ w: y.w, e: y.e })), skill, item: x.w, say: [[x.w + '!', 'ko']], done: [[x.w + '!', 'ko']] }
    })
  }
  const o = opened(), syl = SYL.filter((x) => o.cons.includes(x.cho) && o.rows.some((r) => r.v === x.jung)).map((x) => ({ skill: ROWS.find((r) => r.v === x.jung)!.skill, item: x.syl }))
  if (stage === 3) return nextItems('ko', n, { pool: syl, game }).map((c) => sylQ(c.item, o, size) as ChargeQ)
  /* 4단계: 받침 낱말 + (아직 덜 배운 모음 줄이 있으면) 받침 없는 글자 하나 */
  const js = openedJong(), jong = BRIDGE.words.filter((w) => js.includes(w.jong)).map((w) => ({ skill: BRIDGE.skill[w.jong], item: w.w }))
  const a = ROWS.some((r) => !mastered(r.skill)) ? 1 : 0
  return [...nextItems('ko', a, { pool: a ? syl : [], game }).map((c) => sylQ(c.item, o, size)), ...nextItems('ko', n - a, { pool: jong, game }).map((c) => jongQ(c.item, js, size))] as ChargeQ[]
}
/** 모두 이어 붙이면 그 글자가 되나 (시험) */
export const glue = (p: string[]) => join(p[0], p[1], p[2] ?? '')
export const BOTS: BotId[] = ['mango', 'kiwi', 'berry', 'waffle', 'cherry', 'cookie', 'melon', 'grape', 'mint', 'pudding']
