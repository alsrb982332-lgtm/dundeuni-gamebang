import { BWORDS } from '../baby-play/data'

/* 18차 4번: 동생 방에만 있던 놀이를 형 방에 「형 수준」으로 — 3단계 (1 그림+소리 → 2 한글 낱말 → 3 영어 듣고 고르기 + 철자)
   색깔 바구니 · 모양 쏙 · 똑같은 것 (수·생각 놀이터) · 심부름 (한글 마을). 동물 합창단·표정 놀이는 형 방에 이미 있음(18_진행상황.md 비교표).
   React 없이 — scripts/collect-lines.mjs 가 plusLines() 로 고급 목소리를 만듦 */
export type PlusGame = 'color' | 'shape' | 'same' | 'errand'
export type Item = { id: string; ko: string; en: string; e: string; mark?: string; adj?: string }
export const COLORS4: Item[] = [
  { id: 'red', ko: '빨강', adj: '빨간', en: 'red', e: '🔴', mark: '❤️' },
  { id: 'yellow', ko: '노랑', adj: '노란', en: 'yellow', e: '🟡', mark: '⭐' },
  { id: 'blue', ko: '파랑', adj: '파란', en: 'blue', e: '🔵', mark: '💧' },
  { id: 'green', ko: '초록', adj: '초록', en: 'green', e: '🟢', mark: '🍀' },
]
export const SHAPES4: Item[] = [
  { id: 'circle', ko: '동그라미', en: 'circle', e: '🟠' },
  { id: 'square', ko: '네모', en: 'square', e: '🟦' },
  { id: 'triangle', ko: '세모', en: 'triangle', e: '🔺' },
  { id: 'star', ko: '별', en: 'star', e: '⭐' },
  { id: 'heart', ko: '하트', en: 'heart', e: '💜' },
]
const bw = (w: string): Item => { const b = BWORDS.find((x) => x.w === w)!; return { id: w, ko: w, en: b.en, e: b.e } }
export const TWINS4: Item[] = ['양말', '신발', '모자', '컵', '공', '책', '풍선', '사과', '바나나', '자동차', '기차', '우유'].map(bw)
export const THINGS4: Item[] = ['컵', '공', '책', '사과', '모자', '빵', '우유', '바나나', '풍선', '자동차'].map(bw)
export const TAKERS4 = [{ w: '곰', who: 'bear' }, { w: '토끼', who: 'rabbit' }, { w: '병아리', who: 'chick' }, { w: '든든이', who: 'dundun' }] as const
export const ITEMS: Record<PlusGame, Item[]> = { color: COLORS4, shape: SHAPES4, same: TWINS4, errand: THINGS4 }

const cap = (w: string) => w[0].toUpperCase() + w.slice(1)
/** 철자: 「R, E, D. Red!」 (띄어 쓴 낱말은 붙여서 읽지 않고 낱말만) */
export const spell = (en: string) => (/^[a-z]+$/.test(en) ? `${en.toUpperCase().split('').join(', ')}. ${cap(en)}!` : `${cap(en)}!`)
export const enWord = (en: string) => cap(en) + '!'
export const P = {
  stage: ['그림 보고 찾기', '한글 낱말 읽기', '영어 듣고 고르기'],
  color: (it: Item, s: number) => (s === 1 ? `${it.adj} 공을 바구니에 쏙!` : s === 2 ? `공 색깔 이름을 찾아 줘!` : enWord(it.en)),
  shape: (it: Item, s: number) => (s === 1 ? `${it.ko} 구멍은 어디?` : s === 2 ? `이 모양 이름을 찾아 줘!` : enWord(it.en)),
  same: (it: Item, s: number) => (s === 1 ? `똑같은 ${it.ko} 어디 있지?` : s === 2 ? `이 그림 이름을 찾아 줘!` : enWord(it.en)),
  errand: (it: Item, s: number, to: string) => (s === 3 ? `${cap(it.en)}, please!` : s === 2 ? `${to}한테 줄 ${it.ko}, 글자를 찾아 줘!` : `${to}한테 ${it.ko} 주세요!`),
  right: (it: Item) => it.ko + '!',
  pick: '몇 단계로 할까?',
}
export function plusLines(): [string, string][] {
  const out: [string, string][] = []
  const KO = (t: string) => out.push([t, 'ko-KR']), EN = (t: string) => out.push([t, 'en-US'])
  P.stage.forEach(KO); KO(P.pick)
  for (const g of ['color', 'shape', 'same', 'errand'] as PlusGame[]) for (const it of ITEMS[g]) {
    KO(P.right(it)); EN(spell(it.en)); EN(enWord(it.en))
    if (g === 'errand') { for (const t of TAKERS4) { KO(P.errand(it, 1, t.w)); KO(P.errand(it, 2, t.w)) } EN(P.errand(it, 3, '')) }
    else { KO((P[g] as (i: Item, s: number) => string)(it, 1)); KO((P[g] as (i: Item, s: number) => string)(it, 2)) }
  }
  return out
}
