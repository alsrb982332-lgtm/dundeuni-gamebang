import type { Rest } from '../../shared/actor/engine'
import type { Act, Who } from '../../shared/actor/moves'
import { pick, shuffle } from '../../shared/storage'

/* 17차 D-7 아기 마음 날씨 자료·규칙 (React 없이): 기뻐요·슬퍼요로 시작, 잘 고르면(6번) 무서워요·화나요도 */
export type Feel = 'happy' | 'sad' | 'scared' | 'angry'
export const FEELS: Record<Feel, { name: string; face: string; rest: Rest; act: Act; right: string }> = {
  happy: { name: '기뻐요', face: '😄', rest: 'smile', act: 'laugh', right: '기뻐, 신난다!' },
  sad: { name: '슬퍼요', face: '😢', rest: 'cry', act: 'cry', right: '슬퍼, 엉엉!' },
  scared: { name: '무서워요', face: '😨', rest: 'surprise', act: 'surprise', right: '무서워, 덜덜!' },
  angry: { name: '화나요', face: '😠', rest: 'basic', act: 'no', right: '화나, 씩씩!' },
}
export type Scn = { feel: Feel; prop: string; say: string }
export const SCNS: Scn[] = [
  { feel: 'happy', prop: '🎁', say: '와, 선물이다!' }, { feel: 'happy', prop: '🎈', say: '와, 풍선이다!' }, { feel: 'happy', prop: '🍓', say: '딸기 맛있어!' },
  { feel: 'sad', prop: '🧸', say: '인형이 없어!' }, { feel: 'sad', prop: '🍦', say: '아이스크림이 쏟아졌어!' }, { feel: 'sad', prop: '🩹', say: '쿵, 아파!' },
  { feel: 'scared', prop: '⛈️', say: '우르르 쾅쾅!' }, { feel: 'scared', prop: '🌑', say: '너무 깜깜해!' },
  { feel: 'angry', prop: '🚗', say: '내 자동차야!' }, { feel: 'angry', prop: '🧱', say: '블록이 무너졌어!' },
]
export const CAST: Who[] = ['rabbit', 'bear', 'chick']
export const FAMILIAR = 6
export type Item = { scn: Scn; who: Who; opts: Feel[] }
/** 한 판 3문제: 처음엔 기뻐요·슬퍼요만. 익숙해지면 무서워요·화나요가 하나씩 섞임. 보기는 늘 2장 */
export function heartRound(good: number): Item[] {
  const two: Feel[] = ['happy', 'sad']
  const more: Feel[] = good >= FAMILIAR * 2 ? ['scared', 'angry'] : good >= FAMILIAR ? ['scared'] : []
  const feels = shuffle([...two, more.length ? pick(more) : pick(two)])
  const cast = shuffle(CAST), used = new Set<Scn>()
  return feels.map((feel, i) => {
    const scn = pick(SCNS.filter((s) => s.feel === feel && !used.has(s))); used.add(scn)
    return { scn, who: cast[i], opts: shuffle([feel, feel === 'happy' ? pick<Feel>(['sad', ...more]) : 'happy']) }
  })
}
export const babyHeartLines = () => [...SCNS.map((s) => s.say), ...Object.values(FEELS).flatMap((f) => [f.right, f.name + '!'])].map((text) => ({ text, lang: 'ko-KR' }))
