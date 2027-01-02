import { ANIMALS, animal, isBug, type Animal } from '../animal-race/lines'
import { PG } from '../animal-race/bugs'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import { shuffle } from '../../shared/storage'

/* 28번 6장 동물 행진대 규칙 (React 없이) — 줄은 6자리, 빈자리의 답은 언제나 하나 */
export const LEN = 6
export type Row = { /** gap 빈자리 · odd 잘못 선 친구 (32번) */ k?: 'gap' | 'odd'; /** odd: 그 자리에 서야 할 친구 */ right?: string; track: Track; pat: string; unit: string[]; seq: string[]; hole: number; ans: string; opts: string[] }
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
/** 34번: 곤충 줄 (동물과 섞지 않음, 땅 배경) */
export const bugWalkers = () => PG.march.map(animal)
const isBugRow = (r: Row) => isBug(r.seq[0])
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
export function makeRow(stage: number, track: Track = (['land', 'sea', 'sky'] as const)[rnd(3)], from = walkers(track)): Row {
  for (;;) {
    const four = apart(from, 4), list = PATS[Math.min(4, Math.max(1, stage))], [pat, mid] = list[rnd(list.length)]
    const unit = [...pat].map((c) => four['abc'.indexOf(c)]), seq = Array.from({ length: LEN }, (_, i) => unit[i % unit.length])
    const hole = mid ? 1 + rnd(LEN - 2) : LEN - 1, ans = seq[hole]
    if (four.length < 4 || readings(seq, hole).join() !== ans) continue
    return { track, pat, unit, seq, hole, ans, opts: shuffle(four) }
  }
}
/** 32번 2-5: 한 자리만 고치면 규칙이 되는 자리 모두 (되풀이 2~3마리, 같은 동물만 있는 줄은 아님) — 하나여야 낼 수 있음 */
export function fixes(seq: string[]): number[] {
  const out = new Set<number>(), all = [...new Set(seq)]
  for (let i = 0; i < seq.length; i++) for (const x of all) {
    if (x === seq[i]) continue
    const t = seq.map((y, k) => (k === i ? x : y))
    if (new Set(t).size > 1 && [2, 3].some((p) => t.every((y, k) => y === t[k % p]))) out.add(i)
  }
  return [...out]
}
/** 잘못 선 친구: 둘이 되풀이되는 줄에서 한 자리만 다름. 1·2단계는 줄에 없던 동물, 3·4단계는 줄에 있는 동물 */
export function makeOdd(stage: number, track: Track = (['land', 'sea', 'sky'] as const)[rnd(3)], from = walkers(track)): Row {
  for (;;) {
    const four = apart(from, 4)
    if (four.length < 4) continue
    const unit = four.slice(0, 2), good = Array.from({ length: LEN }, (_, i) => unit[i % 2]), hole = 1 + rnd(LEN - 1), ans = stage <= 2 ? four[2] : unit[(hole + 1) % 2]
    const seq = good.map((x, k) => (k === hole ? ans : x))
    if (fixes(seq).join() !== String(hole)) continue
    return { k: 'odd', right: good[hole], track, pat: 'ab', unit: [...unit, ...(stage <= 2 ? [ans] : [])], seq, hole, ans, opts: [] }
  }
}
/** 한 판 (네 문제): 빈자리 2 + 잘못 선 친구 2 를 번갈아. carry = 지난 판에 못 맞힌 줄부터. size 3 = 두 판 이어 진 뒤 */
export const MARCH_N = 4
export function makeMarch(stage: number, { carry = [] as Row[], size = 4 } = {}): Row[] {
  const out = carry.slice(0, MARCH_N), tracks = shuffle<Track>(['land', 'sea', 'sky'])
  /* 34번: 네 문제 가운데 하나는 곤충 줄 */
  const bugAt = out.some(isBugRow) ? -1 : out.length + rnd(MARCH_N - out.length)
  for (let n = 0; out.length < MARCH_N; n++) {
    const odd = out.filter((r) => r.k === 'odd').length, gap = out.length - odd, bug = out.length === bugAt, t = bug ? 'land' : tracks[out.length % 3], from = bug ? bugWalkers() : undefined
    const r: Row = odd < 2 && (gap >= 2 || out[out.length - 1]?.k === 'gap') ? makeOdd(stage, t, from) : { ...makeRow(stage, t, from), k: 'gap' }
    if (n < 200 && out.some((x) => x.seq.join() === r.seq.join())) continue
    out.push(r)
  }
  return out.map((r) => (r.k === 'gap' ? { ...r, opts: shuffle([r.ans, ...shuffle(r.opts.filter((o) => o !== r.ans)).slice(0, size - 1)]) } : r))
}
