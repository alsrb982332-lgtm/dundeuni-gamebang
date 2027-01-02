import { areaStage, easyEn } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { askLine, drawWords, FIRST, firstMeet, FIRST_KO, isPal, koLine, moreLines, nameLine, newLine, noteFirst, optsFor, type FirstWord } from '../../shared/learn/firstWords'
import { N, taleSay, type Say } from './lines'
import { bugRound } from './bugs'
import { FOOD, near, number, type Look, type Q } from './quiz'
import { WHOS } from './traits'

/* 33번 의뢰서 2-1 (2027-01-02, 형 방): 쉬운 문제 — 이어달리기·로봇 슛 대결이 같이 씀 (React 없이)
   질문은 우리말, 영어는 낱말 하나. 수는 5 안의 더하기·빼기 (그림을 늘 보여 줌)
   부모가 영어 2단계 이상으로 정했거나 저절로 3단계가 되면, 수는 3단계부터 예전 문제 */
export const hardEn = () => !easyEn()
export const hardNum = () => areaStage('num') >= 3
export const lookOf = (w: FirstWord): Look => (isPal(w) ? { t: 'pal', id: w.en } : { t: 'pic', e: w.e! })
const YES: Say = [FIRST_KO.yes, 'ko']
const opts = (l: FirstWord[]) => l.map((x) => ({ v: x.en, say: nameLine(x)[0], look: lookOf(x) }))
/** 낱말 듣고 찾기 「Lion!」 */
export function listenQ(w: FirstWord): Q {
  const l = optsFor(w), t = askLine(w), fresh = firstMeet(w)
  return { skill: 'en.word.listen', item: w.en, first: w.en, ask: { t: 'name', s: t[0], look: fresh ? lookOf(w) : undefined }, say: [...(fresh ? [newLine(w)] : [[FIRST_KO.listen, 'ko'] as Say]), t], help: t, opts: opts(l), ok: l.indexOf(w), yes: [YES, nameLine(w)], more: moreLines(w), done: w.en, pic: lookOf(w), word: w.en, heard: w.en }
}
/** 우리말로 묻기 「누가 코가 길까?」 → Elephant! */
const WHO = WHOS.map((w) => ({ w, yes: FIRST.filter((x) => isPal(x) && w.yes.includes(x.en)) })).filter((x) => x.yes.length)
const lastWho: string[] = []
export function whoQ(from: FirstWord[]): Q {
  const good = WHO.filter((x) => x.yes.some((y) => from.includes(y))), pool = good.filter((x) => !lastWho.includes(x.w.id)), { w, yes } = shuffle(pool.length ? pool : good.length ? good : WHO)[0]
  lastWho.push(w.id); if (lastWho.length > 6) lastWho.shift()
  const ans = shuffle(yes.filter((y) => from.includes(y)))[0] ?? yes[0], l = optsFor(ans, 4, (x) => !w.yes.includes(x.en) && !w.maybe.includes(x.en))
  return { item: 'who-' + w.id, first: ans.en, ask: { t: 'text', s: w.ko }, say: [[w.ko, 'ko']], help: [w.ko, 'ko'], opts: opts(l), ok: l.indexOf(ans), yes: [YES, nameLine(ans)], done: ans.en, pic: lookOf(ans), word: ans.en, heard: ans.en }
}
/** 5 안의 더하기·빼기 */
export const SUM5 = [1, 2, 3, 4].flatMap((a) => [1, 2, 3, 4].filter((b) => a + b <= 5).map((b) => ({ op: '+' as const, a, b })))
export const SUB5 = [2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3].filter((b) => b < a).map((b) => ({ op: '-' as const, a, b })))
const lastSum: string[] = []
export function sumQ(op: '+' | '-'): Q {
  const key = (x: { op: string; a: number; b: number }) => `race${x.a}${x.op}${x.b}`, all: { op: '+' | '-'; a: number; b: number }[] = op === '+' ? SUM5 : SUB5, pool = all.filter((x) => !lastSum.includes(key(x))), c = shuffle(pool.length ? pool : all)[0]
  lastSum.push(key(c)); if (lastSum.length > 8) lastSum.shift()
  const ans = op === '+' ? c.a + c.b : c.a - c.b, e = shuffle(FOOD)[0], tale = taleSay(op, e, c.a, c.b), v = near(ans, 1, 5)
  return { skill: op === '+' ? 'num.add10' : 'num.sub10', item: key(c), ask: { t: 'sum', op, e, a: c.a, b: c.b, tale: tale.map((x) => x[0]) }, say: tale, help: tale[2], opts: v.map((n) => ({ v: String(n), say: N(n) + '!', look: { t: 'txt', s: String(n) } })), ok: v.indexOf(ans), yes: [YES, [N(ans) + '!', 'en']], done: String(ans), pic: { t: 'pic', e } }
}
/** 이어달리기 한 판 여섯 문제: 영어 낱말 듣기 셋 · 우리말 질문 하나 · 셈 둘 (우리말 셋 : 영어 셋 — 2027-01-02 부모 「영어를 1단계로 더 넣어」). 시작은 판마다 바꿈 */
export function easyRound(round: number): Q[] {
  const w = drawWords(3), pals = drawWords(4, isPal, w.map((x) => x.en)), ops = shuffle(['+', '-'] as const)
  const make = [() => listenQ(w[0]), () => sumQ(ops[0]), () => listenQ(w[1]), () => whoQ(pals), () => listenQ(w[2]), () => sumQ(ops[1])]
  return make.map((_, i) => make[(i + round) % 6]())
}
/** 34번 곤충 팀: 수 두 문제는 동물 팀과 똑같이 (부모가 수를 3단계 이상으로 두면 예전 셈) */
export const bugGame = (round: number, team: string[]): Q[] => bugRound(round, team, (op) => (hardNum() ? number() : sumQ(op)))
export { koLine, noteFirst }
