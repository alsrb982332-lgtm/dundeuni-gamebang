import { ART_DINOS } from '../../shared/myDino'
import { SHORT_DINO } from '../../shared/actor/cast'
import { toneFor, type ActorTone, type Who } from '../../shared/actor/moves'

/* 17차 D-1 아기 공룡나라 자료 (React 없이 — scripts/collect-lines.mjs 도 불러 씀)
   익숙한 8마리부터. 이름은 짧게(「티라노!」). 부모 설정에서 모든 점토 공룡 29마리를 열 수 있음 */
export const FAMILIAR = Object.keys(SHORT_DINO).map(Number)
export const whoOf = (no: number): Who => `dino:${no}`
export const nameOf = (no: number) => SHORT_DINO[no] ?? ART_DINOS.find((d) => d.no === no)?.name ?? '공룡'
export const dinosOf = (all: boolean) => (all ? ART_DINOS.map((d) => d.no) : FAMILIAR)
/** 먹이 나누기: 고기 / 풀 (바다 친구는 먹이 놀이에 안 나옴 — 물고기를 먹으니까) */
const MEAT = [50, 57, 56, 23, 2, 14, 60, 3], SEA = [44, 9, 46, 94, 92, 98, 42]
export const eats = (no: number): 'meat' | 'grass' | null => (SEA.includes(no) ? null : MEAT.includes(no) ? 'meat' : 'grass')
export const FOODS = { grass: { e: '🌿', w: '풀' }, meat: { e: '🍖', w: '고기' } }
/** 크기 놀이: 큰 공룡 · 작은 공룡 (그림 크기로 2배 넘게 차이) */
export const BIG = [26, 101, 31, 50], SMALL = [60, 3, 67, 71, 20, 82, 77]
/** 발자국: 뾰족한 세 발가락 / 크고 동그란 발 */
export const FOOT: Record<number, 'sharp' | 'round'> = { 50: 'sharp', 23: 'sharp', 56: 'sharp', 60: 'sharp', 26: 'round', 101: 'round', 31: 'round', 20: 'round', 71: 'round', 77: 'round' }
/** 공룡 도와주기: 우는 말 · 알맞은 도구 */
export const NEEDS = [
  { id: 'hungry', say: '배고파!', e: '🍎', w: '사과' }, { id: 'thirsty', say: '목말라!', e: '🥛', w: '우유' },
  { id: 'cold', say: '추워!', e: '🧣', w: '목도리' }, { id: 'hurt', say: '아파!', e: '🩹', w: '반창고' }, { id: 'sleepy', say: '졸려!', e: '🛏️', w: '침대' },
] as const
export const T = {
  eat: (f: 'meat' | 'grass') => FOODS[f].w + ' 먹어!', big: '큰 공룡 어디 있지?', small: '작은 공룡 어디 있지?', bigName: '큰 공룡', smallName: '작은 공룡',
  foot: '누구 발자국이지?', name: (no: number) => nameOf(no) + '!',
}
export function allLines(): { text: string; tone?: ActorTone }[] {
  const out: { text: string; tone?: ActorTone }[] = []
  const add = (...l: string[]) => l.forEach((text) => out.push({ text }))
  add(T.eat('meat'), T.eat('grass'), T.big, T.small, T.bigName + '!', T.smallName + '!', T.foot, '풀!', '고기!')
  for (const d of ART_DINOS) add(T.name(d.no))
  for (const n of NEEDS) add(n.w + '!')
  for (const tone of new Set(FAMILIAR.map((n) => toneFor(whoOf(n))))) for (const n of NEEDS) out.push({ text: n.say, tone })
  return out
}
