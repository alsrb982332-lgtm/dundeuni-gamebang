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
export type FootQ = Cand & { say: PairId; ans: number; opts: number[]; /** 1단계: 그리는 크기 */ size: Record<number, number>; count: number }
/** 1단계 큰 공룡 ↔ 작은 공룡 크기 차 */
export const LITTLE = 0.42
export function makeFoot(stage: number, last: number[] = [], take: Picker = byLuck): FootQ[] {
  const skill = stage < 3 ? 'en.word.listen' : 'en.sentence', count = 2 + Math.floor(Math.random() * 4)
  if (stage === 1) {
    let prev: number[] = last
    return Array.from({ length: ROUND }, (_, k) => {
      const two = heroes(2, prev, FOOT.map((d) => d.no)), big = Math.random() < 0.5; prev = two
      const say: PairId = big ? 'big' : 'little'
      return { skill, item: say, say, ans: two[0], opts: shuffle(two), size: { [two[0]]: big ? 1 : LITTLE, [two[1]]: big ? LITTLE : 1 }, count: k === 2 ? count : 0 }
    })
  }
  const pre = stage === 2 ? 'f.' : stage === 3 ? 'f.s.' : 'f.d.'
  const list = fillUp(FOOT.map((d) => ({ ...d, skill, item: 'dino-' + d.key })), ROUND, take)
  /* 지난 판의 마지막 주인공이 첫 문제에 또 나오지 않게 */
  if (last.includes(list[0].no)) { const j = list.findIndex((d) => !last.includes(d.no)); if (j > 0) [list[0], list[j]] = [list[j], list[0]] }
  return list.map((d, k) => ({ skill, item: d.item, say: (pre + d.key) as PairId, ans: d.no, opts: shuffle([d.no, ...shuffle(FOOT.filter((x) => x.no !== d.no).map((x) => x.no)).slice(0, optCount(k) - 1)]), size: {}, count: k === 2 ? count : 0 }))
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

/* ---------- 아기 공룡아, 집에 가자 ---------- */
export type Dir = 'up' | 'down' | 'left' | 'right'
export type Place = keyof typeof D.home.places
export const PLACE_PIC = D.home.places as Record<Place, string>
export type Road = { id: string; dir: Dir; place?: Place; size?: 'big' | 'little'; color?: 'red' | 'yellow'; name: PairId }
export type HomeQ = Cand & { say: PairId; ans: string; roads: Road[] }
const DIRS: Dir[] = ['up', 'down', 'left', 'right']
const PLACES = D.home.stage1 as Place[]
/** 장소 3곳이 놓이는 길 (아기가 늘 가운데에 서게) */
const spots = (n: number) => shuffle(n === 2 ? (['up', 'down'] as Dir[]) : shuffle(DIRS).slice(0, n))
const placeRoads = (places: Place[]): Road[] => { const at = spots(places.length); return places.map((p, k) => ({ id: p, dir: at[k], place: p, name: p as PairId })) }
const dirRoads = (dirs: Dir[]): Road[] => dirs.map((d) => ({ id: d, dir: d, name: d as PairId }))
export function makeHome(stage: number, take: Picker = byLuck): HomeQ[] {
  const three = (p: Place) => placeRoads(shuffle([p, ...shuffle(PLACES.filter((x) => x !== p)).slice(0, 2)]))
  if (stage === 1) return fillUp(PLACES.map((p) => ({ skill: 'en.word.listen', item: p as string, p })), ROUND, take).map(({ p, ...c }) => ({ ...c, say: p as PairId, ans: p, roads: three(p) }))
  if (stage === 2) {
    const pool = (D.home.stage2 as PairId[]).map((say) => ({ say, skill: say.startsWith('w.') ? 'en.word.listen' : 'think.space', item: say.replace('w.', '') }))
    const dir = shuffle(pool.filter((c) => !c.say.startsWith('w.'))), place = fillUp(pool.filter((c) => c.say.startsWith('w.')), 3, take)
    return shuffle([...dir, ...place]).map((c) => ({ ...c, ans: c.item, roads: c.say.startsWith('w.') ? three(c.item as Place) : dirRoads(['up', 'down']) }))
  }
  if (stage === 3) {
    const order: PairId[] = shuffle(D.home.stage3 as PairId[]); order.push(pick(order.slice(0, 3)))
    return order.map((say) => ({ skill: 'think.space', item: say, say, ans: say, roads: dirRoads(shuffle(DIRS)) }))
  }
  const twos = D.home.stage4 as [PairId, PairId][], seq = [...shuffle(twos), ...shuffle(twos)].slice(0, ROUND), seen = new Set<PairId>()
  return seq.map((two) => {
    const say = (two.find((s) => seen.has(two[0]) || seen.has(two[1]) ? !seen.has(s) : Math.random() < 0.5) ?? two[1]) as PairId
    seen.add(say)
    const at = spots(3), place = say.split('.')[2] as Place, other = pick(PLACES.filter((p) => p !== place))
    const mk = (s: PairId, dir: Dir): Road => { const how = s.split('.')[1]; return { id: s, dir, place, name: s, ...(how === 'big' || how === 'little' ? { size: how } : { color: how as 'red' | 'yellow' }) } }
    return { skill: 'en.sentence', item: say.slice(2).replace('.', ' '), say, ans: say, roads: shuffle([mk(two[0], at[0]), mk(two[1], at[1]), { id: other, dir: at[2], place: other, name: other as PairId }]) }
  })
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
