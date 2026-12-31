import { countWord, NATIVE_COUNT } from '../../shared/numerals'
import { josa } from '../../shared/useVoice'
import { BOAST, boastText, nameSay, PARTS, SLOTS, TONE } from './recipe'
import { babyLabLines } from './baby'
import { orderLines } from './orders'
import { talkLines } from './talk'

/* 형 방 괴물 연구소가 말하는 조각 모두 (scripts/collect-lines.mjs — voice.json 은 registerLines 로 따로) */
type Tone = 'low' | 'mid' | 'high'
export const countEnd = (n: number) => `모두 ${countWord(n, '개')}!`
export const dotsSay = (n: number) => `점 ${NATIVE_COUNT[n]},`
export const hornsSay = (n: number) => `뿔 ${NATIVE_COUNT[n]},`
export const WORDS = { mon: '괴물이', is: '있어요', dance: '춤을 춰요' }
/** 상상도화지 「파란 괴물이 왔어!」 (sentName) */
export const paintingLines = (): string[] => PARTS.color.flatMap((c) => { const n = c.adj + ' 괴물'; return [`${josa(n, '이')} 왔어!`, `그리고 ${josa(n, '이')} 놀러 왔어요!`, `이건 ${josa(n, '이야')}.`] })
export function allLines(): { text: string; lang: 'ko-KR' | 'en-US'; tone?: Tone }[] {
  const out: { text: string; lang: 'ko-KR' | 'en-US'; tone?: Tone }[] = []
  const K = (text: string, tone?: Tone) => out.push({ text, lang: 'ko-KR', tone })
  for (const s of SLOTS) for (const p of PARTS[s]) K(nameSay(s, p.id))
  for (const [t, lang] of orderLines()) out.push({ text: t, lang })
  /* 자기소개: 몸마다 정해진 목소리 하나 */
  for (const tone of ['low', 'mid', 'high'] as Tone[]) {
    for (const c of PARTS.color) K(`나는 ${c.adj}`, tone)
    for (const b of PARTS.body) if (TONE[b.id] === tone) K(`${b.adj} 괴물이야!`, tone)
    for (const s of BOAST) for (const p of PARTS[s]) K(boastText(s, p.id), tone)
  }
  for (const c of PARTS.color) K(c.adj)
  for (const w of Object.values(WORDS)) K(w)
  K('괴물이 있어요!')
  for (let n = 2; n <= 10; n++) K(countEnd(n))
  for (const n of [3, 5]) K(dotsSay(n))
  for (let n = 1; n <= 3; n++) K(hornsSay(n))
  for (const t of paintingLines()) K(t)
  for (const t of babyLabLines()) K(t) /* 17차 아기 손님 주문 */
  out.push(...talkLines()) /* 25번 3장 */
  return out
}
