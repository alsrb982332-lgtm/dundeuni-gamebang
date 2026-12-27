/* 18차 6번: 다리 놓기 규칙 — 강 칸 수와 판자 묶음 (단계: 3칸 / 4~5칸 / 6~8칸 / 10칸), 모든 문제는 풀 수 있음(bridge.test.ts) */
import { apart } from '../../shared/art/dinoGroups'

export type Bridge = { gap: number; sizes: number[]; fruit: string; dino: number }
export const LEVELS: { gaps: number[]; sets: number[][] }[] = [
  { gaps: [3], sets: [[1, 2]] },
  { gaps: [4, 5], sets: [[1, 2, 3], [2, 3]] },
  { gaps: [6, 7, 8], sets: [[1, 2, 3, 4], [2, 3, 4]] },
  { gaps: [10], sets: [[1, 2, 3, 4], [2, 3, 4]] },
]
export const FRUITS = ['🍎', '🍌', '🍓', '🍇', '🍑', '🍐', '🍊', '🍉']
export const BRIDGE_DINOS = [71, 14, 50, 23, 85, 102]
/* (다리마다 공룡이 다름 — 닮은 무리끼리는 한 판에 같이 안 나옴) */
/** 배움 단계(0~) → 다리 단계(0~3) */
export const levelOf = (stage: number) => (stage <= 1 ? 0 : stage === 2 ? 1 : stage === 3 ? 2 : 3)
/** 판자로 꼭 맞게 채울 수 있나 (같은 판자 여러 번) */
export function solvable(gap: number, sizes: number[]) {
  const ok = [true]
  for (let n = 1; n <= gap; n++) ok[n] = sizes.some((s) => s <= n && ok[n - s])
  return !!ok[gap]
}
/** 한 판 3개 — 같은 강·판자 묶음이 겹치지 않게(가짓수가 모자라면 과일·공룡만 다름) */
export function makeBridges(level: number, rnd = Math.random): Bridge[] {
  const L = LEVELS[Math.max(0, Math.min(3, level))]
  const all: Bridge[] = []
  for (const gap of L.gaps) for (const sizes of L.sets) if (solvable(gap, sizes)) all.push({ gap, sizes, fruit: '', dino: 0 })
  const mix = <T,>(a: T[]) => a.map((x) => [rnd(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1])
  const pick = mix(all), fruits = mix(FRUITS), dinos = apart(mix(BRIDGE_DINOS), 3)
  return [0, 1, 2].map((k) => ({ ...pick[k % pick.length], fruit: fruits[k], dino: dinos[k] }))
}
/** gap 을 판자(1~4)로 만드는 모든 묶음 — 작은 수부터 (말 모으기·시험용) */
export function waysOf(gap: number, max = 4): number[][] {
  const out: number[][] = []
  const go = (left: number, from: number, acc: number[]) => { if (!left) { out.push(acc); return } for (let s = from; s <= Math.min(max, left); s++) go(left - s, s, [...acc, s]) }
  go(gap, 1, [])
  return out
}
export const allGaps = () => [...new Set(LEVELS.flatMap((l) => l.gaps))]
