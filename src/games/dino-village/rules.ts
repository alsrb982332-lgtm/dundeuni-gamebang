import { alike } from '../../shared/art/dinoGroups'
import { ART_DINOS } from '../../shared/myDino'
import { pick, shuffle } from '../../shared/storage'
import type { Cand } from '../../shared/learn/engine'
import D from './data.json'
import type { PairId } from './lines'

/* 29번 의뢰서: 공룡 마을 여섯 놀이의 문제 만들기 (React·소리 없이 — dino-village.test.ts 가 단계마다 1,000개씩 봄) */
export const ROUND = 5
export const clampStage = (n: number) => Math.min(4, Math.max(1, Math.round(n || 1)))
/** 앞의 두 문제는 우리말 먼저 */
export const koFirst = (k: number, n: number = D.timing.koFirstQuestions) => k < n
/** 후보에서 n 개 고르기 (학습 엔진 nextItems 를 넘겨받음). 모자라면 되풀이하되 바로 앞과 같은 것은 피함 */
export type Picker = <T extends Cand>(pool: T[], n: number) => T[]
export const byLuck: Picker = (pool, n) => shuffle(pool).slice(0, n)

/* ---------- 주인공 공룡 ---------- */
/** 물속 공룡은 걷지 못하니 주인공에서 뺌 */
const SEA = [44, 9, 46, 94, 92]
export const WALKERS = ART_DINOS.map((d) => d.no).filter((n) => !SEA.includes(n))
/** 주인공 n 마리 — 지난 판의 주인공(last)은 빼고, 닮은 공룡도 한 판에 한 마리만 */
export function heroes(n: number, last: number[] = [], from: number[] = WALKERS): number[] {
  const out: number[] = []
  for (const d of shuffle(from)) if (out.length < n && !last.includes(d) && !out.some((x) => alike(x, d))) out.push(d)
  for (const d of shuffle(from)) { if (out.length >= n) break; if (!out.includes(d)) out.push(d) }
  return out
}

/* ---------- 공룡 병원 ---------- */
export type Tool = keyof typeof D.hospital.tools
export const TOOL_PIC = D.hospital.tools as Record<Tool, string>
const FOODS = D.hospital.foods as Tool[]
type Case = { tool: Tool; need: PairId; want: PairId; both: PairId; dinos: 'any' | string[] }
export const CASES = D.hospital.cases as unknown as Case[]
const eats = (food: Tool) => (CASES.find((c) => c.tool === food)!.dinos as string[]).map(Number)
const EATERS = CASES.flatMap((c) => (c.dinos === 'any' ? [] : c.dinos.map(Number)))
/** 이 공룡에게 보여도 되는 것 (먹을 것은 그 공룡이 먹는 것만) */
export const fits = (tool: Tool, dino: number) => !FOODS.includes(tool) || eats(tool).includes(dino)
/** 32번 2-8 뒤죽박죽 공룡 병원: 환자 1마리 → 2마리 → 2마리. 한 번에 먹을 것은 하나, 같은 것은 겹치지 않음 */
export const WARDS = [1, 2, 2], HEAL = 3
export type Patient = Cand & { dino: number; say: PairId; ans: Tool }
export type Ward = { who: Patient[]; /** 아래 물건 4개 */ tools: Tool[] }
export function makeHospital(stage: number, { last = [] as number[], carry = [] as Tool[], take = byLuck as Picker } = {}): Ward[] {
  const key = (['tool', 'need', 'want', 'both'] as const)[stage - 1], skill = ['en.word.listen', 'en.word.listen', 'en.sent.i', 'en.sentence'][stage - 1], used: number[] = []
  const all = CASES.map((c) => ({ ...c, skill, item: c.tool as string })), first = take(all, all.length), food = (t: Tool) => FOODS.includes(t)
  /* 지난 판에 못 고친 것 → 배움 엔진이 고른 것. 여덟 가지 가운데 다섯 */
  const line = [...carry.flatMap((t) => all.filter((c) => c.tool === t)), ...first.filter((c) => !carry.includes(c.tool)), ...shuffle(all.filter((c) => !carry.includes(c.tool) && !first.some((x) => x.tool === c.tool)))]
  return WARDS.map((n) => {
    const mine: typeof line = []
    while (mine.length < n) mine.push(line.splice(line.findIndex((c) => !(food(c.tool) && mine.some((m) => food(m.tool)))), 1)[0])
    const who = mine.map((c): Patient => {
      const from = c.dinos === 'any' ? WALKERS.filter((d) => !EATERS.includes(d)) /* 먹이가 정해진 공룡은 남겨 둠 */ : (c.dinos as string[]).map(Number), free = from.filter((d) => !used.includes(d) && !used.some((x) => alike(x, d))), fresh = free.filter((d) => !last.includes(d))
      const dino = pick(fresh.length ? fresh : free.length ? free : from.filter((d) => !used.includes(d))); used.push(dino)
      return { skill, item: c.item, dino, say: c[key] as PairId, ans: c.tool }
    })
    const tools = who.map((w) => w.ans)
    for (const t of shuffle(CASES.map((c) => c.tool))) if (tools.length < 4 && !tools.includes(t) && !(food(t) && (tools.some(food) || !who.every((w) => fits(t, w.dino))))) tools.push(t)
    return { who, tools: shuffle(tools) }
  })
}
export const HOSPITAL_DINOS = [...new Set([...WALKERS, ...EATERS])]

/* ---------- 누구 발자국? ---------- */
export type FootKey = 'arms' | 'horns' | 'neck' | 'wings' | 'head' | 'tail'
export type FootDino = { no: number; name: string; key: FootKey }
export const FOOT = D.footprints.dinos.map((d) => ({ no: Number(d.no), name: d.name, key: d.key as FootKey })) as FootDino[]
export const footOf = (no: number) => FOOT.find((d) => d.no === no)!
/** 그 공룡의 짧은 소개 (박물관) */
export const introPair = (no: number): PairId | null => { const d = FOOT.find((x) => x.no === no); return d ? (`f.i.${d.key}` as PairId) : null }
/** 32번 2-2 알을 찾아라, 공룡 탐정: 발자국이 같은 셋(눈) → 그 가운데 한 마리(귀) */
export const CLAWS = [50, 98, 80], ROUNDS = [71, 77, 26]
export const mates = (no: number) => (CLAWS.includes(no) ? CLAWS : ROUNDS)
export const CASES3 = 3
export type FootCase = Cand & { no: number; say: PairId; /** 여섯 마리의 차례 */ line: number[] }
export function makeFoot(stage: number, { last = [] as number[], carry = [] as number[], take = byLuck as Picker } = {}): FootCase[] {
  const skill = stage < 3 ? 'en.word.listen' : 'en.sentence', pre = stage < 3 ? 'f.' : stage === 3 ? 'f.s.' : 'f.d.'
  const all = take(FOOT.map((d) => ({ ...d, skill, item: 'dino-' + d.key })), FOOT.length), rest = [...all, ...shuffle(FOOT.filter((d) => !all.some((x) => x.no === d.no)))]
  const out = carry.slice(0, CASES3).map(footOf)
  /* 지난 판 마지막 범인은 뒤로, 두 발자국이 모두 나오게 */
  for (const d of [...rest].sort((x, y) => Number(last.includes(x.no)) - Number(last.includes(y.no)))) if (out.length < CASES3 && !out.some((x) => x.no === d.no) && out.filter((x) => mates(x.no) === mates(d.no)).length < 2) out.push(d)
  return out.map((d) => ({ skill, item: 'dino-' + d.key, no: d.no, say: (pre + d.key) as PairId, line: shuffle(FOOT.map((x) => x.no)) }))
}

/* ---------- 공룡 뼈 탐험대 ---------- */
export type Part = 'head' | 'neck' | 'body' | 'tail' | 'leg'
export const PARTS = D.bones.parts as Part[]
/** 머리·목·몸·꼬리·다리가 모두 잘 보이는 목 긴 공룡 (옛 뼈 조각은 네모로 자른 것이라 다섯으로 묶을 수 없었음) */
export const BONE_DINOS = [31, 101, 26]
/** 32번 2-7 파라, 와플!: 3×3 모래밭의 알파벳 팻말. 연료 8칸, 뼈 5개 */
export const FUEL = 8, CELLS = 9
/** 첫 글자를 찾는 낱말 (짝 말과 그림이 모두 있는 것) */
export const DIG_WORDS = D.bones.words as unknown as [letter: string, id: PairId, pic: string][]
/** 글자 이름·소리로 낼 글자 — 같은 소리가 나는 c·q·x 는 소리 단계에서 뺌 */
const ABC = [...'abcdefghijklmnopqrstuvwxyz'], SAME = ['c', 'q', 'x']
/** 한 판에 하나만 넣는 글자들 */
export const TWINS = [['b', 'd', 'p', 'q'], ['m', 'n', 'w', 'u'], ['i', 'l', 'j'], ['g', 'z'], ['c', 'k']]
export const clash = (a: string, b: string) => a !== b && TWINS.some((t) => t.includes(a) && t.includes(b))
export type DigAsk = Cand & { l: string; /** 3·4단계의 낱말 */ id?: PairId; pic?: string }
/** signs = 아홉 팻말 (모두 물어볼 수 있는 글자) — 먼저 물어볼 차례로 order */
export function makeDig(stage: number, { carry = [] as string[], take = byLuck as Picker } = {}): { signs: string[]; order: DigAsk[] } {
  const skill = stage === 1 ? 'en.letter.name' : 'en.letter.sound', pool: DigAsk[] = stage <= 2 ? ABC.filter((l) => stage === 1 || !SAME.includes(l)).map((l) => ({ skill, item: stage === 1 ? l.toUpperCase() : l, l })) : DIG_WORDS.map(([l, id, pic]) => ({ skill, item: l, l, id, pic }))
  const first = take(pool, pool.length), line = [...pool.filter((x) => carry.includes(x.l)), ...first, ...shuffle(pool)], order: DigAsk[] = []
  /* 낱말 단계는 글자가 모자라 b·d·p·q 만 가림 (쓰는 낱말에 b 만 있음) */
  for (const x of line) if (order.length < CELLS && !order.some((o) => o.l === x.l || (stage <= 2 && clash(o.l, x.l)))) order.push(x)
  return { signs: shuffle(order.map((o) => o.l)), order }
}
/** 한 번에 듣는 낱말 수 (4단계는 둘을 기억해 차례로) */
export const askSize = (stage: number, left: number) => (stage === 4 ? Math.min(2, left) : 1)

/* ---------- 엄마한테 가는 지도 (32번 2-3) ---------- */
export type Dir = 'up' | 'down' | 'left' | 'right'
export const DIRS: Dir[] = ['left', 'up', 'down', 'right']
export const MAP = 4, LAMPS = 3
export const MOVE: Record<Dir, [number, number]> = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }
export type Cell = [x: number, y: number]
export const go = ([x, y]: Cell, d: Dir): Cell => [x + MOVE[d][0], y + MOVE[d][1]]
export const inMap = ([x, y]: Cell) => x >= 0 && y >= 0 && x < MAP && y < MAP
/** 땅에서 걷는 공룡만 (나는 공룡은 작게 보임) */
export const LANDERS = WALKERS.filter((n) => n !== 98 && n !== 42)
/** 왼쪽 아래(0,0) 아기 → 오른쪽 위(3,3) 엄마. 여섯 걸음을 단계마다 1·2·2·3 걸음씩 나눠 들려줌 */
export function makeHome(stage: number): { legs: Dir[][]; deco: { at: Cell; e: string }[] } {
  const way = shuffle<Dir>(['up', 'up', 'up', 'right', 'right', 'right']), size = [1, 2, 2, 3][stage - 1], legs: Dir[][] = []
  for (let k = 0; k < way.length; k += size) legs.push(way.slice(k, k + size))
  const path = new Set<string>(); let p: Cell = [0, 0]; for (const d of way) { p = go(p, d); path.add(p.join()) }
  const cells: Cell[] = []; for (let x = 0; x < MAP; x++) for (let y = 0; y < MAP; y++) if ((x || y) && !(x === MAP - 1 && y === MAP - 1)) cells.push([x, y])
  /* 나무·돌·집은 지나가는 길 밖에, 꽃은 아무 데나 */
  const far = shuffle(cells.filter((c) => !path.has(c.join()))), big = far.slice(0, 5), rest = shuffle(cells.filter((c) => !big.includes(c)))
  return { legs, deco: [...big, ...rest.slice(0, 2)].map((at, k) => ({ at, e: ['🌳', '🪨', '🏠', '🌳', '🪨', '🌷', '🌼'][k] })) }
}

/* ---------- 공룡 마음 날씨 ---------- */
export type Feel = keyof typeof D.heart.feelings
export const FEEL = D.heart.feelings as Record<Feel, { weather: string; actor: string }>
export type Deed = keyof typeof D.heart.actions
export const DEED_PIC = D.heart.actions as Record<Deed, string>
export type HeartScene = { say: PairId; pic: string; feel: Feel; good: Deed; level: number }
export const SCENES = D.heart.scenes as unknown as HeartScene[]
export const alsoGood = (s: PairId): Deed[] => ((D.heart.alsoGood as Record<string, string[]>)[s] ?? []) as Deed[]
const apartFeel = (l: Feel[]) => !(D.heart.notTogether as Feel[][]).some(([a, b]) => l.includes(a) && l.includes(b))
export type HeartQ = { scene: HeartScene; feels: Feel[]; deeds: Deed[] }
export function makeHeart(stage: number): HeartQ[] {
  const list: HeartScene[] = []
  for (const s of shuffle(SCENES.filter((x) => stage > 1 || x.level === 1))) if (list.length < 3 && !list.some((x) => x.good === s.good)) list.push(s)
  /* 한 판에 기쁜 장면만 나오지 않게 */
  if (list.every((s) => s.feel === list[0].feel)) { const o = shuffle(SCENES.filter((x) => (stage > 1 || x.level === 1) && x.feel !== list[0].feel && !list.some((y) => y.good === x.good)))[0]; if (o) list[2] = o }
  return list.map((scene, k) => {
    const nF = stage === 1 ? 2 : stage === 2 ? 3 : stage === 3 ? (k === 0 ? 3 : 4) : 4, all = (stage === 1 ? ['m.happy', 'm.sad'] : Object.keys(FEEL)) as Feel[]
    const feels: Feel[] = [scene.feel]
    for (const f of shuffle(all)) if (feels.length < nF && !feels.includes(f) && apartFeel([...feels, f])) feels.push(f)
    const ok = alsoGood(scene.say), nD = [2, 3, 3, 4][stage - 1]
    return { scene, feels: shuffle(feels), deeds: shuffle([scene.good, ...shuffle((Object.keys(DEED_PIC) as Deed[]).filter((d) => d !== scene.good && !ok.includes(d))).slice(0, nD - 1)]) }
  })
}
/** 지난 일의 마음이 아직 남았나 (슬픈 장면에서 다른 행동을 고름) */
export const deedMiss = (s: HeartScene): PairId => (s.feel === 'm.sad' ? 'm.hint' : 'again')

/* ---------- 반짝반짝 아기 공룡 ---------- */
export type Habit = { id: string; say: PairId; pic: string; steps: PairId[] }
export const HABITS = D.clean.habits as unknown as Habit[]
/** 옛 습관 놀이의 습관 이름 (스티커판을 그대로 이음) */
export const OLD_ID: Record<string, string> = { teeth: 'brush', hands: 'hands', bath: 'bath', eat: 'eat', sleep: 'sleep', tidy: 'tidy' }
/** 단계 카드 그림 (모두 fluent 물건 그림, 수건은 지금 습관 놀이의 그림) */
export const STEP_PIC: Record<string, string> = {
  'c.paste': '🧴', 'c.brush': '🪥', 'c.rinse': '💧', 'c.dry': 'svg:towel', 'c.wateron': '🚰', 'c.soap': '🧼', 'c.bubbles': '🫧', 'c.hands': '🧼', 'c.sit': '🪑', 'c.yum': '🍚', 'c.meal': '🙏',
  'c.teeth': '🪥', 'c.book': '📖', 'c.off': '💡', 'c.night': '🌙', 'c.pick': '🧸', 'c.in': '📦', 'c.close': '🔒', done: '⭐',
}
export const TIMER = D.clean.timer as PairId[]
export type CleanQ = { say: PairId; ans: PairId; opts: PairId[]; skill: string; item: string }
export function makeClean(h: Habit, stage: number): CleanQ[] {
  return h.steps.map((s, k) => ({
    ans: s, opts: shuffle(h.steps.slice(k)), say: stage < 3 ? s : ((k === 0 ? 'c.first' : k === 3 ? 'c.last' : 'c.next') as PairId),
    skill: stage === 1 ? '' : stage === 2 ? 'en.word.listen' : 'think.order', item: stage < 3 ? s.replace('c.', '') : `habit:${h.id}${k}`,
  }))
}
