import type { Stage } from '../../shared/learn/engine'
import { hasTail, hasWing, hornCount, eyeCount, dotCount, adjOf, randomRecipe, type Owned, type Recipe } from './recipe'
import { condText, fits, type Cond } from './orders'
import { WORDS } from './lines'

/* D-2 만든 뒤 한 가지 — 요일마다 돌아가며 하나 (단계가 안 맞으면 그다음 것) */
export type ActId = 'think' | 'sent' | 'count' | 'name' | 'en' | 'clue' | 'turn'
export const ACT_ORDER: ActId[] = ['think', 'sent', 'count', 'name', 'en', 'clue', 'turn'] /* 일·월·화·수·목·금·토 */
/* ko 0 = 아직 글자를 읽지 않음 → 낱말 카드를 차례로 놓는 「소개 문장」도 쉼 */
export const actFits = (a: ActId, st: { ko: Stage | 0; think: Stage }) => (a === 'sent' ? st.ko >= 1 : a === 'name' ? st.ko >= 2 : a === 'clue' ? st.think >= 3 : a === 'turn' ? st.think >= 2 : true)
export function pickAct(weekday: number, nth: number, st: { ko: Stage | 0; think: Stage }): ActId {
  const ok = Array.from({ length: 7 }, (_, k) => ACT_ORDER[(weekday + k) % 7]).filter((a) => actFits(a, st))
  return ok[nth % ok.length]
}

/* ---------- 소개 문장 ---------- */
export type Word = { t: string; kind: 'feat' | 'color' | 'mon' | 'verb'; id?: string }
export const featOf = (r: Recipe): Cond => (hasWing(r) ? { k: 'wing' } : hasTail(r) ? { k: 'tail' } : hornCount(r) >= 1 && hornCount(r) <= 3 ? { k: 'horn', n: hornCount(r) } : { k: 'eye', n: eyeCount(r) })
export function sentence(r: Recipe, st: Stage): { words: Word[]; extra: Word[] } {
  const color: Word = { t: adjOf('color', r.color), kind: 'color', id: r.color }, mon: Word = { t: WORDS.mon, kind: 'mon' }
  if (st === 1) return { words: [mon, { t: WORDS.is, kind: 'verb' }], extra: [] }
  if (st === 2) return { words: [color, mon, { t: WORDS.is, kind: 'verb' }], extra: [] }
  const other = ['red', 'blue', 'yellow'].find((c) => c !== r.color)!
  return { words: [{ t: condText(featOf(r), false), kind: 'feat' }, color, mon, { t: WORDS.dance, kind: 'verb' }], extra: st === 4 ? [{ t: adjOf('color', other), kind: 'color', id: other }] : [] }
}

/* ---------- 이름 짓기 ---------- */
export const SYL = ['보', '리', '두', '모', '코', '토', '미', '루', '나', '비', '뿌', '꾸', '방', '울', '별', '콩']
export const CONS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅎ'], VOWS = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅣ', 'ㅐ']
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
export const joinJamo = (c: string, v: string) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28)

/* ---------- 괴물 친구 세기 ---------- */
/** 21차: 눈 대신 뿔을 셈 — 둘 다 뿔이 하나는 있게 (내 괴물에 뿔이 없거나 사슴뿔이면 뿔 난 친구 둘). 1단계는 모두 5개까지 */
export function hornPair(r: Recipe, o: Owned, st: Stage, rnd: () => number = Math.random): [Recipe, Recipe] {
  const horned = (max: number): Recipe => ({ ...randomRecipe(o, rnd), head: 'horn' + (1 + Math.floor(rnd() * max)) })
  const a = /^horn\d$/.test(r.head ?? '') ? r : horned(3), max = Math.min(3, (st === 1 ? 5 : 6) - hornCount(a))
  let b = horned(max)
  for (let k = 0; k < 20 && b.body === a.body && b.color === a.color; k++) b = horned(max)
  return [a, b]
}

/* ---------- 단서 탐정: 네 마리 가운데 두 단서에 모두 맞는 하나 ---------- */
export function clueSet(o: Owned, rnd: () => number = Math.random): { list: Recipe[]; ans: number; conds: Cond[] } {
  for (let k = 0; k < 400; k++) {
    const list = Array.from({ length: 4 }, () => randomRecipe(o, rnd))
    const ans = Math.floor(rnd() * 4), t = list[ans]
    const a: Cond | null = hasWing(t) ? { k: 'wing' } : hasTail(t) ? { k: 'tail' } : null
    if (!a) continue
    const h = hornCount(t), bs: Cond[] = [...(h === 0 ? [{ k: 'nohorn' } as Cond] : h <= 3 ? [{ k: 'horn', n: h } as Cond] : []), ...(dotCount(t) ? [{ k: 'dot', n: dotCount(t) } as Cond] : [])]
    const conds = [a, bs[Math.floor(rnd() * bs.length)]]
    /* 21차 3장: 보기끼리 색·몸 모양이 모두 달라야 또렷함 */
    if (new Set(list.map((r) => r.body)).size < Math.min(4, o.body?.length ?? 4) || new Set(list.map((r) => r.color)).size < 3) continue
    const hit = list.map((r) => conds.filter((c) => fits(r, c)).length)
    /* 답은 하나, 첫 단서만 맞는 친구도 하나 있어야 두 번째 단서를 듣게 됨 */
    if (hit.filter((n) => n === 2).length === 1 && list.some((r, i) => i !== ans && fits(r, a))) return { list, ans, conds }
  }
  const w = randomRecipe(o, rnd)
  const mk = (back: string, head: string) => ({ ...w, back, head })
  return { list: [mk('fly', 'horn1'), mk('fly', 'bunny'), mk('dinotail', 'horn2'), mk('dinotail', 'bunny')], ans: 1, conds: [{ k: 'wing' }, { k: 'nohorn' }] }
}

/* ---------- 다음은 누구? (ABAB·AAB) ---------- */
export function turnSet(o: Owned, st: Stage, rnd: () => number = Math.random): { row: Recipe[]; opts: Recipe[]; ans: number } {
  const base = { ...randomRecipe(o, rnd), back: null, deco: 'belly' } as Recipe
  const slot = (['head', 'deco', 'color'] as const)[Math.floor(rnd() * 3)]
  const ids = (slot === 'head' ? ['horn1', 'horn2', 'horn3'] : slot === 'deco' ? ['belly', 'dot5', 'stripe'] : ['red', 'yellow', 'blue']).map((v) => ({ v, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.v)
  const mk = (v: string) => ({ ...base, [slot]: v }) as Recipe
  const [A, B, C] = ids.map(mk)
  const row = st >= 3 && rnd() < 0.5 ? [A, A, B, A, A] : [A, B, A, B]
  const good = row.length === 5 ? B : A
  const opts = [A, B, C].map((r) => ({ r, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.r)
  return { row, opts, ans: opts.indexOf(good) }
}
