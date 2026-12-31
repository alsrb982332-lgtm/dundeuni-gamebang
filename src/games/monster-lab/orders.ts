import { areaStage, nextItems, type Stage } from '../../shared/learn/engine'
import { adjOf, buttonCount, dotCount, eyeCount, hasTail, hasWing, hornCount, partOf, PARTS, randomRecipe, type Owned, type Recipe, type Slot } from './recipe'

/* D-1 손님 주문: 조건 만들기 · 조각 말 · 맞았는지 보기 (화면과 분리 — Vitest·check:monster 로 시험)
   - 1단계 한 가지 · 2단계 두 가지 · 3단계 세 가지(날개·꼬리) · 4단계 「없는」·「더해서」
   - 받은 부품으로 풀 수 있고, 지금 모습으로는 아직 하나도 안 맞은 주문만 냄 */
export type Cond =
  | { k: 'color'; v: string } | { k: 'body'; v: string }
  | { k: 'eye'; n: number } | { k: 'horn'; n: number } | { k: 'dot'; n: number } | { k: 'button'; n: number }
  | { k: 'wing' } | { k: 'tail' } | { k: 'nohorn' } | { k: 'nowing' } | { k: 'notail' }
  | { k: 'sum'; n: number }
export type Order = { level: Stage; conds: Cond[]; lang?: 'en' }

export const fits = (r: Recipe, c: Cond): boolean => {
  switch (c.k) {
    case 'color': return r.color === c.v
    case 'body': return r.body === c.v
    case 'eye': return eyeCount(r) === c.n
    case 'horn': return hornCount(r) === c.n
    case 'dot': return dotCount(r) === c.n
    case 'button': return buttonCount(r) === c.n
    case 'wing': return hasWing(r)
    case 'tail': return hasTail(r)
    case 'nohorn': return hornCount(r) === 0
    case 'nowing': return !hasWing(r)
    case 'notail': return !hasTail(r)
    case 'sum': return hornCount(r) > 0 && dotCount(r) > 0 && hornCount(r) + dotCount(r) === c.n
  }
}
export const allFit = (r: Recipe, o: Order) => o.conds.every((c) => fits(r, c))
/** 이 조건을 맞추려면 만질 부위들 */
export const slotsOf = (c: Cond): Slot[] =>
  c.k === 'color' ? ['color'] : c.k === 'body' ? ['body'] : c.k === 'eye' ? ['eye'] : c.k === 'horn' || c.k === 'nohorn' ? ['head'] : c.k === 'dot' || c.k === 'button' ? ['deco'] : c.k === 'sum' ? ['head', 'deco'] : ['back']
/** 조건에 맞는 부품 (카드 2장으로 줄일 때·풀 수 있는지 볼 때) */
export const answers = (r: Recipe, c: Cond, slot: Slot, o: Owned) => o[slot].filter((id) => fits({ ...r, [slot]: id }, c))
/** 받은 부품으로 풀 수 있나 — 풀이 하나를 돌려줌 */
export function solve(start: Recipe, ord: Order, o: Owned): Recipe | null {
  let r = start
  for (const c of ord.conds) {
    if (fits(r, c)) continue
    if (c.k === 'sum') {
      let got: Recipe | null = null
      for (const h of o.head) for (const d of o.deco) { const t = { ...r, head: h, deco: d }; if (!got && fits(t, c)) got = t }
      if (!got) return null
      r = got
      continue
    }
    const s = slotsOf(c)[0], a = answers(r, c, s, o)
    if (!a.length) return null
    r = { ...r, [s]: a[0] }
  }
  return allFit(r, ord) ? r : null
}

/* ---------- 학습 기술과 문제 이름 ---------- */
export const skillOf = (c: Cond, level: Stage): { skill: string; item: string } => {
  switch (c.k) {
    case 'eye': case 'horn': case 'dot': case 'button': return { skill: 'num.count5', item: String(c.n) }
    case 'color': return level === 1 ? { skill: 'ko.word.picture', item: partOf('color', c.v)!.ko } : { skill: 'ko.adj', item: adjOf('color', c.v) }
    case 'body': return level === 1 ? { skill: 'ko.word.picture', item: partOf('body', c.v)!.ko } : { skill: 'ko.adj', item: adjOf('body', c.v) }
    case 'wing': return { skill: 'ko.sentence.3', item: '날개가 있는' }
    case 'tail': return { skill: 'ko.sentence.3', item: '꼬리가 있는' }
    case 'nohorn': return { skill: 'think.clue2', item: '뿔이 없는' }
    case 'nowing': return { skill: 'think.clue2', item: '날개가 없는' }
    case 'notail': return { skill: 'think.clue2', item: '꼬리가 없는' }
    case 'sum': return { skill: 'num.add10', item: String(c.n) }
  }
}
export const skillEn = (c: Cond, level: Stage): { skill: string; item: string } => ({ skill: level >= 4 ? 'en.sentence' : 'en.word.listen', item: c.k === 'color' || c.k === 'body' ? partOf(c.k, c.v)!.en : c.k === 'horn' ? NUM_EN[c.n] : c.k === 'dot' ? NUM_EN[c.n] + ' dots' : c.k === 'button' ? 'button' : c.k === 'wing' || c.k === 'nowing' ? 'wings' : c.k === 'tail' || c.k === 'notail' ? 'tail' : c.k === 'eye' ? 'eye' : 'horn' })

/* ---------- 말 조각 ---------- */
const N = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟']
export const NUM_EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const be = (n: number, tail: '이고' | '인') => N[n] + (tail === '이고' ? (n === 1 ? '고' : '이고') : n === 1 ? '인' : '인')
export function condText(c: Cond, link: boolean): string {
  switch (c.k) {
    case 'eye': return `눈이 ${be(c.n, link ? '이고' : '인')}`
    case 'horn': return `뿔이 ${be(c.n, link ? '이고' : '인')}`
    case 'dot': return `점이 ${be(c.n, link ? '이고' : '인')}`
    case 'button': return `단추가 ${be(c.n, link ? '이고' : '인')}`
    case 'wing': return link ? '날개가 있고' : '날개가 있는'
    case 'tail': return link ? '꼬리가 있고' : '꼬리가 있는'
    case 'nohorn': return link ? '뿔이 없고' : '뿔이 없는'
    case 'nowing': return link ? '날개가 없고' : '날개가 없는'
    case 'notail': return link ? '꼬리가 없고' : '꼬리가 없는'
    case 'sum': return `뿔이랑 점을 더해서 ${be(c.n, '인')}`
    default: return adjOf(c.k, c.v)
  }
}
/** 주문 말 조각들: 「날개가 있고」 「뿔이 셋인」 「별 모양 괴물!」
    한 가지만 있는 주문은 통째로 만든 한 문장 (「점이 셋인 괴물!」) */
export function orderPieces(o: Order): string[] {
  if (o.lang === 'en') return orderEn(o)
  const rel = o.conds.filter((c) => c.k !== 'color' && c.k !== 'body')
  const color = o.conds.find((c) => c.k === 'color'), body = o.conds.find((c) => c.k === 'body')
  const noun = body ? condText(body, false) + ' 괴물!' : color ? condText(color, false) + ' 괴물!' : ''
  if (!noun) {
    const last = condText(rel[rel.length - 1], false) + ' 괴물!'
    return [...rel.slice(0, -1).map((c) => condText(c, true)), last]
  }
  return [...rel.map((c, i) => condText(c, i < rel.length - 1)), ...(body && color ? [condText(color, false)] : []), noun]
}
export const orderText = (o: Order) => orderPieces(o).join(' ')
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
/** 영어 주문: 1~2단계 「Two horns!」「A blue monster!」 · 3단계 「A blue monster」+「with three horns!」 · 4단계 「I see three horns.」 (21차: 눈 대신 뿔) */
export function orderEn(o: Order): string[] {
  const horns = o.conds.find((c) => c.k === 'horn') as { n: number } | undefined
  const color = o.conds.find((c) => c.k === 'color') as { v: string } | undefined
  const hornT = horns ? `${NUM_EN[horns.n]} ${horns.n === 1 ? 'horn' : 'horns'}` : ''
  const colT = color ? `${/^[aeiou]/.test(partOf('color', color.v)!.en) ? 'an' : 'a'} ${partOf('color', color.v)!.en} monster` : ''
  if (o.level >= 4) return [...(color ? [`I see ${colT}.`] : []), ...(horns ? [`I see ${hornT}.`] : [])]
  if (color && horns) return [cap(colT), `with ${hornT}!`]
  return [cap(color ? colT : hornT) + '!']
}

/* ---------- 주문 만들기 ---------- */
type Cand = { skill: string; item: string; c: Cond }
const uniq = (a: number[]) => [...new Set(a)].sort()
/** 받은 부품으로 낼 수 있는 조건 모두 */
export function condPool(o: Owned): { num: Cond[]; look: Cond[]; back: Cond[] } {
  const horns = uniq(o.head.map((id) => { const p = partOf('head', id)!; return p.tag === 'horn' ? p.count! : 0 })).filter(Boolean)
  const tag = (t: string) => o.back.some((id) => partOf('back', id)!.tag === t)
  return {
    num: [...horns.map((n): Cond => ({ k: 'horn', n })), ...[3, 5].filter((n) => o.deco.includes('dot' + n)).map((n): Cond => ({ k: 'dot', n })), ...(o.deco.includes('button') ? [{ k: 'button', n: 2 } as Cond] : [])],
    look: [...o.color.map((v): Cond => ({ k: 'color', v })), ...o.body.map((v): Cond => ({ k: 'body', v }))],
    back: [...(tag('wing') ? [{ k: 'wing' } as Cond] : []), ...(tag('tail') ? [{ k: 'tail' } as Cond] : [])],
  }
}
/** 두 조건이 같은 부위를 두고 다투지 않나 */
const apart = (list: Cond[], c: Cond) => !list.some((x) => slotsOf(x).some((s) => slotsOf(c).includes(s)))
type Picker = (area: 'num' | 'ko', list: Cond[], level: Stage) => Cond[]
/** 학습 엔진이 고른 차례 (틀렸던 수·색·모양이 다음 날 다시) */
export const learnPick: Picker = (area, list, level) => nextItems<Cand>(area, Math.min(4, list.length), { pool: list.map((c) => ({ ...skillOf(c, level), c })), game: 'monster-lab' }).map((x) => x.c)
export const randPick = (rnd: () => number): Picker => (_a, list) => list.map((c) => ({ c, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.c)

export function makeOrder(level: Stage, start: Recipe, o: Owned, pick: Picker = learnPick, rnd: () => number = Math.random, avoid: string[] = []): Order {
  const pool = condPool(o)
  const open = (l: Cond[]) => l.filter((c) => !fits(start, c))
  for (let t = 0; t < 40; t++) {
    const P = t < 6 ? pick : randPick(rnd)
    const conds: Cond[] = []
    const add = (l: Cond[]) => { const c = l.find((x) => apart(conds, x)); if (c) conds.push(c) }
    const num = open(pool.num), look = open(pool.look)
    if (level === 1) add(rnd() < 0.5 ? P('num', num, 1) : P('ko', look, 1))
    else if (level === 2) { add(P('num', num, 2)); add(P('ko', look, 2)) }
    else if (level === 3) { add(open(pool.back).sort(() => rnd() - 0.5)); add(P('num', num, 3)); add(P('ko', look, 3)) }
    else if (rnd() < 0.5) {
      const no = open(([{ k: 'nohorn' }, { k: 'nowing' }, { k: 'notail' }] as Cond[])).sort(() => rnd() - 0.5)
      add(no); add(P('ko', look, 4))
      if (!no.length) continue
    } else {
      const sums = new Set<number>()
      for (const h of o.head) for (const d of o.deco) { const x = { ...start, head: h, deco: d }; if (hornCount(x) && dotCount(x)) sums.add(hornCount(x) + dotCount(x)) }
      const s = [...sums].filter((n) => n >= 3 && !fits(start, { k: 'sum', n }))
      if (!s.length) continue
      conds.push({ k: 'sum', n: s[Math.floor(rnd() * s.length)] })
    }
    const ord: Order = { level, conds }
    const want = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : 1
    if (conds.length < want || allFit(start, ord) || !solve(start, ord, o)) continue
    if (t < 20 && avoid.includes(orderText(ord))) continue
    return ord
  }
  /* 거의 없는 일: 개수 하나 */
  return { level, conds: [open(pool.num)[0] ?? open(pool.look)[0]] }
}
export function makeOrderEn(stage: Stage, start: Recipe, o: Owned, rnd: () => number = Math.random): Order {
  const p = condPool(o), open = (l: Cond[]) => l.filter((c) => !fits(start, c)).sort(() => rnd() - 0.5)
  const horn = open(p.num.filter((c) => c.k === 'horn'))[0], col = open(p.look.filter((c) => c.k === 'color'))[0]
  const conds = stage >= 3 ? [col, horn] : [(rnd() < 0.5 ? horn : col) ?? col ?? horn]
  const got = conds.filter(Boolean)
  return { level: stage, lang: 'en', conds: got.length ? got : [{ k: 'color', v: o.color.find((v) => v !== start.color) ?? start.color }] }
}
/** 주문 단계: 한글·수 단계 가운데 낮은 쪽 (4단계는 생각도) */
export const orderLevel = (): Stage => (globalThis as { __mlLevel?: Stage }).__mlLevel /* 점검용 */ ?? (Math.min(areaStage('ko'), areaStage('num')) as Stage)
/** 한 판 4개: 첫 주문은 한 단계 쉽게 */
export const levelAt = (i: number, lv: Stage): Stage => (i === 0 && lv > 1 ? lv - 1 : lv) as Stage
/** 주문을 받을 때 서 있는 괴물 */
export const startFor = (o: Owned, rnd: () => number = Math.random) => randomRecipe(o, rnd)

/* ---------- 미리 만들 말 (scripts/collect-lines.mjs) ---------- */
export function orderLines(): [string, 'ko-KR' | 'en-US'][] {
  const out: [string, 'ko-KR' | 'en-US'][] = []
  const K = (t: string) => out.push([t, 'ko-KR']), E = (t: string) => out.push([t, 'en-US'])
  const rel: Cond[] = [...[1, 2].map((n): Cond => ({ k: 'eye', n })), ...[1, 2, 3].map((n): Cond => ({ k: 'horn', n })), ...[3, 5].map((n): Cond => ({ k: 'dot', n })), { k: 'button', n: 2 }, { k: 'wing' }, { k: 'tail' }, { k: 'nohorn' }, { k: 'nowing' }, { k: 'notail' }]
  for (const c of rel) { K(condText(c, false)); if (['wing', 'tail'].includes(c.k)) K(condText(c, true)); K(condText(c, false) + ' 괴물!') }
  for (let n = 4; n <= 8; n++) K(condText({ k: 'sum', n }, false) + ' 괴물!')
  for (const p of PARTS.color) K(p.adj + ' 괴물!')
  for (const p of PARTS.body) K(p.adj + ' 괴물!')
  for (let n = 1; n <= 3; n++) { const t = `${NUM_EN[n]} ${n === 1 ? 'horn' : 'horns'}`; E(cap(t) + '!'); E(`I see ${t}.`); E(`with ${t}!`) }
  for (const p of PARTS.color) { const a = `${/^[aeiou]/.test(p.en) ? 'an' : 'a'} ${p.en} monster`; E(cap(a) + '!'); E(`I see ${a}.`); E(cap(a)) }
  return out
}
