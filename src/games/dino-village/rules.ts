import { alike } from '../../shared/art/dinoGroups'
import { ART_DINOS } from '../../shared/myDino'
import { pick, shuffle } from '../../shared/storage'
import type { Cand } from '../../shared/learn/engine'
import D from './data.json'
import type { PairId } from './lines'

/* 29번 의뢰서: 공룡 마을 여섯 놀이의 문제 만들기 (React·소리 없이 — dino-village.test.ts 가 단계마다 1,000개씩 봄) */
export const ROUND = 5
export const clampStage = (n: number) => Math.min(4, Math.max(1, Math.round(n || 1)))
/** 보기 수: 처음 3문제는 3개, 그 뒤 4개 */
export const optCount = (k: number) => (k < 3 ? 3 : 4)
/** 앞의 두 문제는 우리말 먼저 */
export const koFirst = (k: number, n: number = D.timing.koFirstQuestions) => k < n
/** 후보에서 n 개 고르기 (학습 엔진 nextItems 를 넘겨받음). 모자라면 되풀이하되 바로 앞과 같은 것은 피함 */
export type Picker = <T extends Cand>(pool: T[], n: number) => T[]
export const byLuck: Picker = (pool, n) => shuffle(pool).slice(0, n)
function fillUp<T extends Cand>(pool: T[], n: number, take: Picker): T[] {
  const mine = pool, out = take(mine, n).slice(0, n)
  while (out.length < n) { const rest = mine.filter((c) => c.item !== out[out.length - 1]?.item && out.filter((o) => o.item === c.item).length <= out.length / mine.length); out.push(pick(rest.length ? rest : mine)) }
  return out
}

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
export type HospitalQ = Cand & { dino: number; say: PairId; ans: Tool; opts: Tool[] }
export function makeHospital(stage: number, last: number[] = [], take: Picker = byLuck): HospitalQ[] {
  const key = (['tool', 'need', 'want', 'both'] as const)[stage - 1], skill = ['en.word.listen', 'en.word.listen', 'en.sent.i', 'en.sentence'][stage - 1]
  /* 2단계 「배고파」는 어느 먹을 것이든 답이 되므로 한 판에 한 번만 */
  let hungry = 0
  const cases = fillUp(shuffle(CASES).filter((c) => stage !== 2 || !FOODS.includes(c.tool) || hungry++ === 0).map((c) => ({ ...c, skill, item: c.tool as string })), ROUND, take)
  const used: number[] = []
  return cases.map((c, k) => {
    const from = c.dinos === 'any' ? WALKERS : (c.dinos as string[]).map(Number)
    const fresh = from.filter((d) => !used.includes(d) && !last.includes(d)), dino = pick(fresh.length ? fresh : from.filter((d) => d !== used[used.length - 1]))
    used.push(dino)
    const food = FOODS.includes(c.tool)
    const others = shuffle(CASES.map((x) => x.tool)).filter((t) => t !== c.tool && (!FOODS.includes(t) || (!food && fits(t, dino))))
    const opts: Tool[] = [c.tool]
    for (const t of others) if (opts.length < optCount(k) && !(FOODS.includes(t) && opts.some((x) => FOODS.includes(x)))) opts.push(t)
    return { skill, item: c.item, dino, say: c[key] as PairId, ans: c.tool, opts: shuffle(opts) }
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
export type BoneOpt = { id: string; part?: Part; big?: boolean; letter?: string }
export type BoneQ = Cand & { part: Part; say: PairId; /** 글자 놀이의 낱말·빈칸 */ word?: string; blank?: number; pic?: string; ans: string; opts: BoneOpt[] }
const half = (p: Part, big: boolean) => `${p}-${big ? 'big' : 'little'}`
export function makeBones(stage: number, take: Picker = byLuck): BoneQ[] {
  const skill = ['en.word.listen', 'en.letter.sound', 'en.spell.blank', 'en.sentence'][stage - 1], parts = shuffle(PARTS)
  if (stage === 1) return fillUp(PARTS.map((p) => ({ skill, item: p as string, part: p })), ROUND, take).map((c, k) => ({ ...c, say: c.part as PairId, ans: c.part, opts: shuffle([c.part, ...shuffle(PARTS.filter((x) => x !== c.part)).slice(0, optCount(k) - 1)]).map((p) => ({ id: p, part: p })) }))
  if (stage < 4) {
    const src = (stage === 2 ? D.bones.letters : D.bones.vowels) as { word: string; blank: number; choices: string[]; pic?: string }[]
    return shuffle(src).map((w, k) => ({ skill, item: stage === 2 ? w.word[w.blank] : w.word, part: stage === 2 ? (w.word as Part) : w.word === 'leg' ? 'leg' : parts.filter((p) => p !== 'leg')[src.filter((x) => x.word !== 'leg').findIndex((x) => x.word === w.word)], say: w.word as PairId, word: w.word, blank: w.blank, pic: w.pic && w.pic !== 'bone' ? w.pic : undefined, ans: w.choices[0], opts: shuffle(w.choices).map((l) => ({ id: l, letter: l })), k }))
  }
  return shuffle(D.bones.sentences as [PairId, PairId][]).map((two, k) => {
    const big = Math.random() < 0.5, say = two[big ? 0 : 1], part = say.split('.')[2] as Part
    return { skill, item: say.slice(2).replace('.', ' '), part, say, ans: half(part, big), opts: shuffle([{ id: half(part, true), part, big: true }, { id: half(part, false), part, big: false }, ...shuffle(PARTS.filter((p) => p !== part)).slice(0, optCount(k) - 2).map((p) => { const b = Math.random() < 0.5; return { id: half(p, b), part: p, big: b } })]) }
  })
}
/** 누른 뼈의 이름 */
export const bonePair = (o: BoneOpt, stage: number): PairId => (stage === 4 ? (D.bones.sentences as [PairId, PairId][]).find((s) => s[0].endsWith('.' + o.part))![o.big ? 0 : 1] : (o.part as PairId))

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
