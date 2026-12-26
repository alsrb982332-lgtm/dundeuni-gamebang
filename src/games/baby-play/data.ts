import { WORDS, type Word } from '../hangul-town/data'
import { josa } from '../../shared/useVoice'
import type { Act, Who } from '../../shared/actor/moves'

/* 17차 D-2·D-3 아기 말놀이 · 아기 수·모양 놀이 자료 (React 없이 — scripts/collect-lines.mjs 도 불러 씀)
   낱말은 한글 마을 words.json 에서 48개만 (목소리·그림이 이미 있음). 영어는 듣기만 */
const PICK: Record<string, string> = {
  아빠: 'dad', 엄마: 'mom', 아기: 'baby', 할머니: 'grandma', 할아버지: 'grandpa', 눈: 'eye', 코: 'nose', 입: 'mouth', 귀: 'ear', 손: 'hand', 발: 'foot', 머리: 'hair',
  밥: 'rice', 빵: 'bread', 우유: 'milk', 달걀: 'egg', 과자: 'cookie', 사과: 'apple', 바나나: 'banana', 포도: 'grapes', 딸기: 'strawberry', 수박: 'watermelon', 귤: 'orange', 당근: 'carrot',
  토끼: 'rabbit', 강아지: 'dog', 고양이: 'cat', 곰: 'bear', 사자: 'lion', 코끼리: 'elephant', 돼지: 'pig', 소: 'cow', 오리: 'duck', 병아리: 'chick', 개구리: 'frog', 물고기: 'fish',
  자동차: 'car', 버스: 'bus', 기차: 'train', 비행기: 'airplane', 소방차: 'fire truck', 공: 'ball', 풍선: 'balloon', 모자: 'hat', 신발: 'shoes', 양말: 'socks', 컵: 'cup', 책: 'book',
}
export type BWord = Word & { en: string }
/** 48개 (신체 「눈」처럼 같은 글자가 둘이면 먼저 나온 것) */
export const BWORDS: BWord[] = Object.entries(PICK).map(([w, en]) => ({ ...WORDS.find((x) => x.w === w)!, en }))
export const bword = (w: string) => BWORDS.find((x) => x.w === w)!
export const enSay = (en: string) => en[0].toUpperCase() + en.slice(1) + '!'
/** 처음부터 아는 낱말로 침 (첫날에도 아는 낱말이 섞이게) */
export const KNOWN = ['엄마', '아빠', '밥', '우유', '사과', '강아지', '고양이', '자동차', '공', '손', '코', '빵']

/** 흉내말 톡톡: [낱말, 움직임] — 그림을 누르면 소리와 움직임 (맞고 틀림 없음) */
export type Mv = 'hop' | 'shake' | 'drive' | 'float' | 'stomp' | 'fall' | 'pulse'
export const MIM: [string, Mv][] = [
  ['토끼', 'hop'], ['비', 'fall'], ['자동차', 'drive'], ['코끼리', 'stomp'], ['공', 'hop'], ['풍선', 'float'], ['기차', 'drive'], ['강아지', 'shake'],
  ['개구리', 'hop'], ['소방차', 'shake'], ['오리', 'drive'], ['별', 'pulse'], ['돼지', 'shake'], ['병아리', 'hop'], ['고양이', 'float'], ['소', 'stomp'],
]
export const mimWord = (w: string) => WORDS.find((x) => x.w === w)!

/** 둘이 붙어요: 누구 + 무엇 한다 */
export const WHOS: { w: string; who: Who }[] = [{ w: '토끼', who: 'rabbit' }, { w: '곰', who: 'bear' }, { w: '병아리', who: 'chick' }, { w: '든든이', who: 'dundun' }, { w: '티라노', who: 'dino:50' }]
export const DOES: { w: string; e: string; act: Act; prop?: string; sleep?: boolean }[] = [
  { w: '뛰어', e: '👟', act: 'cheer' }, { w: '먹어', e: '🍎', act: 'eat', prop: '🍎' }, { w: '자', e: '🌙', act: 'nod', sleep: true }, { w: '웃어', e: '😄', act: 'laugh' }, { w: '춤춰', e: '🎵', act: 'clap' },
]
/** 심부름: 물건 · 받는 친구 */
export const THINGS = ['컵', '공', '책', '사과', '모자', '빵', '우유', '바나나']
export const TAKERS: { w: string; who: Who }[] = [{ w: '곰', who: 'bear' }, { w: '토끼', who: 'rabbit' }]

export const COLORS = [{ id: 'red', w: '빨간', ball: '🔴', mark: '❤️' }, { id: 'yellow', w: '노란', ball: '🟡', mark: '⭐' }, { id: 'blue', w: '파란', ball: '🔵', mark: '💧' }]
export const SHAPES = [{ id: 'circle', w: '동그라미', e: '🟡' }, { id: 'square', w: '네모', e: '🟦' }, { id: 'tri', w: '세모', e: '🔺' }]
/** 똑같은 것 */
export const TWINS = ['양말', '신발', '모자', '컵', '공', '책', '풍선', '사과', '바나나', '자동차']
export const MANY = ['🍎', '🍪', '🎈', '🍓', '⚽']
export const ONE = ['하나!', '둘!', '셋!']

/* ---------- 말 (화면도 이 함수로 말함) ---------- */
export const T = {
  find: (w: string) => josa(w, '은') + ' 어디 있을까?',
  word: (w: string) => w + '!',
  adj: (w: string) => bword(w).adj + '!',
  two: (a: string, b: string) => `${a} ${b}!`,
  give: (w: string) => w + ' 주세요!',
  giveTo: (w: string, to: string) => `${josa(w, '을')} ${to}한테 주세요!`,
  who: '누가 할까?', does: '뭐 할까?', plate: '접시에 놓아 줘!',
  many: '많은 쪽은 어디?', few: '적은 쪽은 어디?', manyName: '많아', fewName: '적어', same: '똑같은 거 어디 있지?',
  ball: (c: string) => `${c} 공 넣어 줘!`, basket: (c: string) => `${c} 바구니`,
  shape: (s: string) => `${s} 넣어 줘!`,
}
export function allLines(): { text: string; lang: string }[] {
  const out: { text: string; lang: string }[] = []
  const KO = (...l: string[]) => l.forEach((text) => out.push({ text, lang: 'ko-KR' }))
  for (const x of BWORDS) { KO(T.word(x.w), T.find(x.w), T.adj(x.w)); out.push({ text: enSay(x.en), lang: 'en-US' }) }
  for (const [w] of MIM) KO(mimWord(w).mim + '!')
  for (const a of WHOS) { KO(T.word(a.w)); for (const d of DOES) KO(T.two(a.w, d.w)) }
  for (const d of DOES) KO(T.word(d.w))
  for (const t of THINGS) { KO(T.give(t)); for (const k of TAKERS) KO(T.giveTo(t, k.w)) }
  KO(T.who, T.does, T.plate, T.many, T.few, T.manyName + '!', T.fewName + '!', T.same, ...ONE, '하나, 둘!', '하나, 둘, 셋!')
  for (const c of COLORS) KO(T.ball(c.w), T.basket(c.w) + '!')
  for (const s of SHAPES) KO(T.shape(s.w), T.word(s.w))
  return out
}
