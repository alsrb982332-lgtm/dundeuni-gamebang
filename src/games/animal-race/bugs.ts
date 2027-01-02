import B from './bugs.json'
import { createStore, shuffle } from '../../shared/storage'
import { FIRST_KO } from '../../shared/learn/firstWords'
import { animal, BUGS, up, type Say } from './lines'
import type { Look, Q } from './quiz'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'

/* 34번 의뢰서 (2027-01-02, 형 방): 곤충 14마리 + 연못 친구 4마리의 팀·문제 (React 없이). 자료는 bugs.json, 그림은 animalpals/bugpals.js
   질문은 우리말, 영어는 낱말 하나. 벌·나비는 동물 친구 그림을 같이 씀. 연못 친구는 「곤충」이라고 부르지 않음 */
type WhoB = { id: string; ko: string; yes: string[]; maybe: string[] }
const WHOB = B.who as WhoB[], TEAM = B.team as Record<'land' | 'pond' | 'sky', string[]>
export const PG = B.playground as { hide: string[]; march: string[]; stop: string[] }
export const LEG_KEY = { land: 'land', sea: 'pond', sky: 'sky' } as const
export const bugTeam = (t: Track) => TEAM[LEG_KEY[t]].map(animal)
/** 헷갈려서 한 문제의 보기에 같이 내지 않는 짝 */
export const bugClash = (a: string, b: string) => a === b || B.avoid.some((g) => g.includes(a) && g.includes(b))
/** 생김새가 비슷해 같은 경주에 나오지 않는 짝 */
const TWINS = [['frog', 'toad'], ['salamander', 'axolotl']]
export function bugMates(id: string, t: Track, n = 2): string[] {
  return shuffle(TEAM[LEG_KEY[t]].filter((x) => x !== id)).reduce<string[]>((o, x) => (o.length < n && ![id, ...o].some((y) => TWINS.some((g) => g.includes(x) && g.includes(y))) ? [...o, x] : o), [])
}
const ALL = [...BUGS.map((b) => b.id), 'bee', 'butterfly']

/* ---------- 새 낱말은 조금씩 (dundeuni:<방>:bugwords) ---------- */
/** hit = 처음에 맞힌 횟수 · told = 「개미! Ant!」로 처음 만난 낱말 */
export const bugStore = createStore<{ version: 1; hit: Record<string, number>; told: string[] }>('bugwords', { version: 1, hit: {}, told: [] })
const openOf = (id: string) => BUGS.find((b) => b.id === id)?.open ?? 1 /* 벌·나비는 처음부터 */
const tier = (n: number) => ALL.filter((id) => openOf(id) === n)
/** 1 = 처음 · 2 = 첫 낱말 5개를 세 번씩 맞힌 뒤 · 3 = 둘째 낱말까지 모두 세 번씩 */
export function bugStage(hit = bugStore.get().hit): 1 | 2 | 3 {
  const easy = (n: number) => tier(n).filter((id) => (hit[id] ?? 0) >= 3).length
  return easy(1) < 5 ? 1 : easy(2) < tier(2).length ? 2 : 3
}
/** 영어로 물을 수 있는 친구 (어려운 이름은 open 0 이라 늘 빠짐) */
export const bugWords = (st = bugStage()) => ALL.filter((id) => openOf(id) >= 1 && openOf(id) <= st)
export function noteBug(id: string, firstTry: boolean) { if (firstTry) bugStore.set((s) => ({ ...s, hit: { ...s.hit, [id]: (s.hit[id] ?? 0) + 1 } })) }

/* ---------- 문제 ---------- */
const nameOf = (id: string): Say => [up(animal(id).en) + '!', 'en'], koOf = (id: string): Say => [animal(id).ko + '!', 'ko'], YES: Say = [FIRST_KO.yes, 'ko'], look = (id: string): Look => ({ t: 'pal', id })
function four(ans: string, from: string[]): string[] { const out = [ans]; for (const x of shuffle(from)) if (out.length < 4 && !out.some((y) => bugClash(x, y))) out.push(x); return shuffle(out) }
const opts = (l: string[]) => l.map((id) => ({ v: id, say: nameOf(id)[0], look: look(id) }))
const recent: string[] = [], keep = (k: string) => { recent.push(k); if (recent.length > 6) recent.shift() }
const act = (id: string): Say[] => { const a = (B.act as Record<string, { en: string; ko: string }>)[id]; return [[a.ko, 'ko'], [a.en, 'en']] }
/** 낱말 듣고 찾기 「Ladybug!」. 처음 만나는 낱말은 「무당벌레! Ladybug!」 + 그림 */
export function bugListen(skip: string[] = []): Q {
  const words = bugWords(), pool = words.filter((x) => !skip.includes(x) && !recent.includes('w' + x)), hit = bugStore.get().hit
  const id = shuffle(pool.length ? pool : words).sort((a, b) => Math.min(3, hit[a] ?? 0) - Math.min(3, hit[b] ?? 0) + (Math.random() - 0.5) * 2)[0], fresh = !bugStore.get().told.includes(id)
  keep('w' + id); if (fresh) bugStore.set((s) => ({ ...s, told: [...s.told, id] }))
  const l = four(id, words), t = nameOf(id)
  return { skill: 'en.word.listen', item: animal(id).en, bug: id, ask: { t: 'name', s: t[0], look: fresh ? look(id) : undefined }, say: [fresh ? koOf(id) : [FIRST_KO.listen, 'ko'], t], help: t, opts: opts(l), ok: l.indexOf(id), yes: [YES, t], more: act(id), done: animal(id).en, pic: look(id), word: animal(id).en, heard: animal(id).en }
}
/** 우리말로 묻기 「누가 꽁무니에서 반짝반짝 빛이 날까?」 → Firefly! 되도록 지금 팀이 답 */
export function bugWho(mine: string[] = [], skip: string[] = []): Q {
  const pool = WHOB.filter((w) => !skip.includes(w.id) && !recent.includes(w.id)), own = pool.filter((w) => w.yes.some((x) => mine.includes(x))), w = shuffle(own.length && Math.random() < 0.6 ? own : pool)[0]
  keep(w.id)
  const ans = shuffle(w.yes.filter((x) => mine.includes(x)))[0] ?? shuffle(w.yes)[0], l = four(ans, ALL.filter((x) => !w.yes.includes(x) && !w.maybe.includes(x)))
  return { item: 'who-' + w.id, ask: { t: 'text', s: w.ko }, say: [[w.ko, 'ko']], help: [w.ko, 'ko'], opts: opts(l), ok: l.indexOf(ans), yes: [YES, nameOf(ans)], more: act(ans), done: animal(ans).en, pic: look(ans), word: animal(ans).en, heard: animal(ans).en }
}
/** 로봇 슛 대결 「동물에게 패스」의 곤충 문제 */
export const bugPass = () => (Math.random() < 0.5 ? bugListen() : bugWho())
/** 이어달리기 한 판 여섯 문제: 자리는 동물 팀(easyRound)과 같고 영어 넷만 곤충 */
export function bugRound(round: number, team: string[], sum: (op: '+' | '-') => Q): Q[] {
  const ops = shuffle(['+', '-'] as const), a = bugListen(), b = bugListen([a.bug!]), c = bugWho(team), d = bugWho(team, [c.item.slice(4)])
  const l = [() => a, () => sum(ops[0]), () => c, () => b, () => sum(ops[1]), () => d]
  return l.map((_, i) => l[(i + round) % 6]())
}
/** 놀이터에서 함께 나올 곤충 n 마리 (헷갈리는 짝은 같이 안 나옴) */
export const pickBugs = (from: string[], n: number) => shuffle(from).reduce<string[]>((o, x) => (o.length < n && !o.some((y) => bugClash(x, y)) ? [...o, x] : o), [])

export function bugLines(): [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] {
  const E = (t: string): [string, 'en-US', undefined] => [t, 'en-US', undefined], K = (t: string): [string, 'ko-KR', undefined] => [t, 'ko-KR', undefined]
  return [
    ...BUGS.flatMap((b) => [E(up(b.en) + '!'), K(b.ko + '!')]), ...[...B.baby.land, ...B.baby.sky].map((id) => [...K(animal(id).ko + '!'), 'baby'] as [string, 'ko-KR', undefined, 'baby']),
    ...WHOB.map((w) => K(w.ko)), ...Object.values(B.act).flatMap((a) => [E(a.en), K(a.ko)]), ...B.voice.ko.map(K),
    ...TEAM.sky.flatMap((id) => ['first', 'second', 'third'].map((p) => E(`The ${animal(id).en} is ${p}.`))),
  ]
}
