import { BOAST, partOf, PARTS, parseRecipe, SLOTS, TONE, type Recipe, type Slot } from './recipe'
import { orderPieces, type Cond, type Order } from './orders'

/* 25번 3장: 괴물 연구소의 짧은 영어 (화면 없이 — 시험·scripts/collect-lines.mjs 도 불러 씀)
   낱말은 data/monster-parts.json 의 en 만 (수 + 이름, 동물 + 이름, 색 + 이름) */
export const cap1 = (t: string) => t[0].toUpperCase() + t.slice(1)
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
export const enOfPart = (s: Slot, id: string | null | undefined) => partOf(s, id)?.en ?? ''
/** 부품을 누르면 「Two horns!」 */
export const enSay = (s: Slot, id: string) => cap(enOfPart(s, id)) + '!'
export const WHITE = 'white', TADA = 'Ta-da!', TICKLE = 'That tickles!', PLEASE = 'Please!'
export const THANKS = ['Wow! Thank you!', 'I love it!']
/* a 를 붙이는 하나짜리 (여럿·「one horn」은 안 붙임) */
const ONE = new Set(['smile', 'tongue', 'round mouth', 'cat mouth', 'beak', 'pig nose', 'mustache', 'leaf', 'crown', 'flower', 'dino tail', 'fox tail', 'star tail', 'cape'])
const an = (w: string) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w
export const imColor = (id: string) => `I'm ${enOfPart('color', id)}!`
export const imBody = (id: string) => { const w = enOfPart('body', id); return `I'm ${id === 'fluff' ? w : an(w)}!` }
export const iHave = (s: Slot, id: string) => { const w = enOfPart(s, id); return `I have ${ONE.has(w) ? an(w) : w}!` }
/** 자기소개: 「I'm red!」 「I'm a star!」 「I have two horns!」 (동생 방은 앞의 두 개) */
export function introEn(r: Recipe, baby = false, rnd: () => number = Math.random): string[] {
  const can = BOAST.filter((s) => r[s]), s = can[Math.floor(rnd() * can.length)] ?? 'eye'
  return [imColor(r.color), imBody(r.body), ...(baby ? [] : [iHave(s, r[s]!)])]
}
/** 도화지 이름표 「red star」 */
export const monsterLabel = (id: string) => { const r = parseRecipe(id); return r ? `${enOfPart('color', r.color)} ${enOfPart('body', r.body)}` : '' }

/* ---------- 손님 주문: 짧은 낱말 카드 하나씩 ---------- */
const NUM = ['', 'one', 'two', 'three', 'four', 'five']
export function condEn(c: Cond): string {
  const n = (w: string) => `${NUM[(c as { n: number }).n]} ${(c as { n: number }).n === 1 ? w : w + 's'}`
  switch (c.k) {
    case 'color': case 'body': return enOfPart(c.k, c.v)
    case 'eye': return n('eye')
    case 'horn': return n('horn')
    case 'dot': return n('dot')
    case 'button': return n('button')
    case 'wing': return 'wings'
    case 'tail': return 'tail'
    case 'nohorn': return 'no horns'
    case 'nowing': return 'no wings'
    case 'notail': return 'no tail'
    default: return ''
  }
}
export type OrderCard = { /** ord.conds 의 몇 번째 */ i: number; t: string; say: string }
const RANK: Record<string, number> = { nohorn: 0, nowing: 0, notail: 0, color: 1, body: 1, wing: 2, tail: 2 }
/** 「Star!」 「Wings!」 「Three horns!」 (더하기 주문은 우리말이라 카드 없음) */
export const orderCards = (o: Order): OrderCard[] => o.conds.map((c, i) => ({ i, c, t: condEn(c) })).filter((x) => x.t)
  .sort((a, b) => (RANK[a.c.k] ?? 3) - (RANK[b.c.k] ?? 3) || a.i - b.i).map(({ i, t }) => ({ i, t, say: cap(t) + '!' }))
export const inKorean = (o: Order) => o.conds.some((c) => c.k === 'sum')
export type Piece = { t: string; lang: string }
export const koPieces = (o: Order): Piece[] => orderPieces(o).map((t) => ({ t, lang: 'ko-KR' }))

export function talkLines(): { text: string; lang: 'en-US'; tone?: 'low' | 'mid' | 'high' }[] {
  const out: { text: string; lang: 'en-US'; tone?: 'low' | 'mid' | 'high' }[] = []
  const E = (text: string, tone?: 'low' | 'mid' | 'high') => out.push({ text, lang: 'en-US', tone })
  for (const s of SLOTS) for (const p of PARTS[s]) E(enSay(s, p.id))
  const conds: Cond[] = [{ k: 'eye', n: 1 }, { k: 'eye', n: 2 }, ...[1, 2, 3].map((n): Cond => ({ k: 'horn', n })), { k: 'dot', n: 3 }, { k: 'dot', n: 5 }, { k: 'button', n: 2 }, { k: 'wing' }, { k: 'tail' }, { k: 'nohorn' }, { k: 'nowing' }, { k: 'notail' }]
  for (const c of conds) E(cap(condEn(c)) + '!')
  for (const t of [cap(WHITE) + '!', TADA, PLEASE, ...THANKS]) E(t)
  for (const tone of ['low', 'mid', 'high'] as const) {
    E(TICKLE, tone)
    for (const c of PARTS.color) E(imColor(c.id), tone)
    for (const b of PARTS.body) if (TONE[b.id] === tone) E(imBody(b.id), tone)
    for (const s of BOAST) for (const p of PARTS[s]) E(iHave(s, p.id), tone)
  }
  return out
}
