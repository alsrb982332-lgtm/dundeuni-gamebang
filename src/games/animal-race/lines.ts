import D from './data.json'
import B from './bugs.json'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'

/* 27번: 동물 달리기 말 — 화면도 이 함수로 말하고 scripts/collect-lines.mjs 가 raceLines() 로 고급 목소리를 만듦 (React 없이) */
export type Say = [text: string, lang: 'en' | 'ko']
export type Animal = { id: string; en: string; ko: string; track: Track; verb: string; easy: boolean }
export const ANIMALS = D.animals as Animal[]
/** 34번: 곤충 14 + 연못 친구 4. ANIMALS 에 섞지 않음 (「누가 날개가 있을까?」 같은 문제의 보기로 나오면 안 됨) */
export type Bug = Animal & { /** 영어 낱말을 여는 차례 (0 = 이름만 들려줌) */ open: number }
export const BUGS: Bug[] = [...B.bugs, ...B.pondFriends].map((b) => ({ ...b, track: b.track as Track, verb: '' }))
/** 동생 방에 더하는 쉬운 셋 */
export const BABY_BUGS = [...B.baby.land, ...B.baby.sky]
export const animal = (id: string): Animal => ANIMALS.find((a) => a.id === id) ?? BUGS.find((a) => a.id === id)!
export const isBug = (id: string) => BUGS.some((b) => b.id === id)
export const up = (s: string) => s[0].toUpperCase() + s.slice(1)
export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty']
export const N = (n: number) => up(NUM[n])
export const imA = (a: Animal) => (a.id === 'coral' ? "I'm coral!" : `I'm ${/^[aeiou]/.test(a.en) ? 'an' : 'a'} ${a.en}!`)
export const PLACE = [{ id: 'first', ko: '누가 일등이지?' }, { id: 'second', ko: '누가 이등이지?' }, { id: 'third', ko: '누가 삼등이지?' }]
export const isNth = (id: string, k: number) => `The ${animal(id).en} is ${PLACE[k].id}.`
export type Course = Track | 'relay'
export const COURSE: Record<Course, { ko: string; move: string; moveKo: string; hero: string }> = {
  land: { ko: '땅에서 달리기', move: 'Jump!', moveKo: '점프!', hero: 'lion' }, sea: { ko: '바다에서 헤엄치기', move: 'Swim!', moveKo: '헤엄쳐!', hero: 'dolphin' },
  sky: { ko: '하늘에서 날기', move: 'Fly!', moveKo: '날아라!', hero: 'parrot' }, relay: { ko: '이어달리기', move: '', moveKo: '', hero: '' },
}
export const WHO = { where: '어디서 달릴까?', pick: '누구랑 달릴까?', land: '땅에서 달릴 친구는?', sea: '바다에서 헤엄칠 친구는?', sky: '하늘을 날 친구는?', end: '모두 잘 달렸어!', go: '톡톡 눌러 달리자!' }
/** 31번 (형 방): 동물 이어달리기 */
export const FAIR = { together: '같이 풀어 보자!', steps: '차례대로 눌러 달리자!', we: '우리가 일등!', again: '아깝다! 한 번 더 하면 이길 수 있어!' }
/** 1 + 7 → 「일에 칠을 더하면 얼마일까?」 One plus seven? / 7 - 2 → 「칠에서 이를 빼면 얼마일까?」 Seven minus two? */
const KO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], EUL = (n: number) => KO[n] + ([2, 4, 5, 9].includes(n) ? '를' : '을')
export const sumSay = (op: '+' | '-', a: number, b: number) => (op === '+'
  ? { ko: `${KO[a]}에 ${EUL(b)} 더하면 얼마일까?`, en: `${N(a)} plus ${NUM[b]}?`, yes: `${N(a)} plus ${NUM[b]} equals ${NUM[a + b]}!` }
  : { ko: `${KO[a]}에서 ${EUL(b)} 빼면 얼마일까?`, en: `${N(a)} minus ${NUM[b]}?`, yes: `${N(a)} minus ${NUM[b]} equals ${NUM[a - b]}!` })

/** 2027-01-02 부모: 수식 대신 이야기로 — 「사과가 다섯 개 있어!」 → 「두 개를 냠냠 먹었어!」 → 「이제 몇 개 남았지?」 */
const MANY = ['', '한', '두', '세', '네', '다섯', '여섯']
export const FRUIT: Record<string, string> = { '🍎': '사과가', '🍌': '바나나가', '🥕': '당근이', '🍓': '딸기가' }
export const TALE = { left: '이제 몇 개 남았지?', all: '모두 몇 개지?' }
export const taleSay = (op: '+' | '-', e: string, a: number, b: number): Say[] => [[`${FRUIT[e]} ${MANY[a]} 개 있어!`, 'ko'], [op === '+' ? `${MANY[b]} 개가 더 왔어!` : `${MANY[b]} 개를 냠냠 먹었어!`, 'ko'], [op === '+' ? TALE.all : TALE.left, 'ko']]
/** 34번 3-1: 팀 고르기 (형 방) */
export const TEAM = { ask: '동물 팀이랑 달릴까, 곤충 팀이랑 달릴까?', animal: '동물 팀', bug: '곤충 팀', land: '풀밭에서 달릴 친구는?', sea: '연못에서 헤엄칠 친구는?', sky: WHO.sky }
/** 33번 2-5 메달 동물원 */
export const ZOO = { name: '메달 동물원!' }
function taleLines() {
  const out = new Set<string>()
  for (const e of Object.keys(FRUIT)) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 4; b++) {
    if (a + b <= 5) for (const s of taleSay('+', e, a, b)) out.add(s[0])
    if (b < a && b <= 3) for (const s of taleSay('-', e, a, b)) out.add(s[0])
  }
  return [...out]
}

export function raceLines(): [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] {
  const out: [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] = []
  for (const t of D.voice.en) out.push([t, 'en-US', undefined])
  for (const t of [...D.voice.ko, ...Object.values(FAIR), ...Object.values(ZOO)]) out.push([t, 'ko-KR', undefined])
  for (const t of taleLines()) out.push([t, 'ko-KR', undefined])
  for (const a of ANIMALS) { out.push([a.ko + '!', 'ko-KR', undefined, 'baby']) }
  for (const t of [...Object.values(WHO), ...Object.values(COURSE).map((c) => c.ko + '!')]) out.push([t, 'ko-KR', undefined, 'baby'])
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (const op of ['+', '-'] as const) { if (op === '+' ? a + b > 12 : b >= a) continue; if (op === '+' ? a + b < 5 : a < 3) continue; const s = sumSay(op, a, b); out.push([s.ko, 'ko-KR', undefined], [s.en, 'en-US', undefined], [s.yes, 'en-US', undefined]) }
  return out
}
