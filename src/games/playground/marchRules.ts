import { ANIMALS, type Animal } from '../animal-race/lines'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import { shuffle } from '../../shared/storage'

/* 28번 6장 동물 행진대 규칙 (React 없이) — 줄은 6자리, 빈자리의 답은 언제나 하나 */
export const LEN = 6
export type Row = { track: Track; pat: string; unit: string[]; seq: string[]; hole: number; ans: string; opts: string[] }
/** 생김새·색이 비슷해 한 줄(과 보기)에 같이 세우지 않는 동물 */
const ALIKE = [['lion', 'tiger'], ['shark', 'dolphin', 'whale', 'mackerel', 'hairtail'], ['crow', 'magpie'], ['eagle', 'owl', 'sparrow']]
export const alike = (a: string, b: string) => a !== b && ALIKE.some((g) => g.includes(a) && g.includes(b))
export function apart(list: Animal[], n: number): string[] {
  const out: string[] = []
  for (const a of shuffle([...list])) if (out.length < n && !out.some((x) => alike(x, a.id))) out.push(a.id)
  return out
}
/** 행진할 수 있는 친구 (산호는 못 걷고, 어려운 이름은 뺌) */
export const walkers = (t: Track) => ANIMALS.filter((a) => a.track === t && a.easy && a.id !== 'coral')
const PATS: Record<number, [pat: string, mid: boolean][]> = { 1: [['ab', false]], 2: [['ab', false], ['aab', false]], 3: [['abc', false]], 4: [['abb', false], ['abb', true], ['abc', true], ['aab', true]] }
/** 보이는 것만으로 읽히는 규칙의 답 모두 (되풀이 1~3마리) — 하나여야 낼 수 있음 */
export function readings(seq: string[], hole: number): string[] {
  const out = new Set<string>()
  for (let p = 1; p <= LEN / 2; p++) {
    const u: (string | undefined)[] = Array(p).fill(undefined)
    let ok = true
    seq.forEach((x, i) => { if (i === hole) return; if (u[i % p] === undefined) u[i % p] = x; else if (u[i % p] !== x) ok = false })
    if (ok && u[hole % p]) out.add(u[hole % p]!)
  }
  return [...out]
}
const rnd = (n: number) => Math.floor(Math.random() * n)
export function makeRow(stage: number, track: Track = (['land', 'sea', 'sky'] as const)[rnd(3)]): Row {
  for (;;) {
    const four = apart(walkers(track), 4), list = PATS[Math.min(4, Math.max(1, stage))], [pat, mid] = list[rnd(list.length)]
    const unit = [...pat].map((c) => four['abc'.indexOf(c)]), seq = Array.from({ length: LEN }, (_, i) => unit[i % unit.length])
    const hole = mid ? 1 + rnd(LEN - 2) : LEN - 1, ans = seq[hole]
    if (four.length < 4 || readings(seq, hole).join() !== ans) continue
    return { track, pat, unit, seq, hole, ans, opts: shuffle(four) }
  }
}
/** 한 판: 같은 줄이 두 번 나오지 않게 */
export function makeMarch(stage: number, n: number): Row[] {
  const out: Row[] = [], tracks = shuffle<Track>(['land', 'sea', 'sky'])
  for (let k = 0; out.length < n; k++) { const r = makeRow(stage, tracks[out.length % 3]); if (k > 200 || !out.some((x) => x.seq.join() === r.seq.join())) out.push(r) }
  return out
}
