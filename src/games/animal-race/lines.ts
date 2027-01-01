import D from './data.json'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'

/* 27번: 동물 달리기 말 — 화면도 이 함수로 말하고 scripts/collect-lines.mjs 가 raceLines() 로 고급 목소리를 만듦 (React 없이) */
export type Say = [text: string, lang: 'en' | 'ko']
export type Animal = { id: string; en: string; ko: string; track: Track; verb: string; easy: boolean }
export const ANIMALS = D.animals as Animal[]
export const animal = (id: string) => ANIMALS.find((a) => a.id === id)!
export const up = (s: string) => s[0].toUpperCase() + s.slice(1)
export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty']
export const N = (n: number) => up(NUM[n])
export const imA = (a: Animal) => (a.id === 'coral' ? "I'm coral!" : `I'm ${/^[aeiou]/.test(a.en) ? 'an' : 'a'} ${a.en}!`)
export const iCan = (a: Animal) => `I can ${a.verb}!`
const PL: Record<string, string> = { fox: 'foxes', octopus: 'octopuses', butterfly: 'butterflies', lionfish: 'lionfish', mackerel: 'mackerel' }
export const many = (w: string) => PL[w] ?? w + 's'
/** 이어달리기: Lions run. Dolphins swim. Parrots fly. */
export const theyDo = (a: Animal) => `${up(many(a.en))} ${a.verb}.`
export const PLACE = [{ id: 'first', ko: '누가 일등이지?' }, { id: 'second', ko: '누가 이등이지?' }, { id: 'third', ko: '누가 삼등이지?' }]
export const isNth = (id: string, k: number) => `The ${animal(id).en} is ${PLACE[k].id}.`
export type Course = Track | 'relay'
export const COURSE: Record<Course, { ko: string; move: string; moveKo: string; hero: string }> = {
  land: { ko: '땅에서 달리기', move: 'Jump!', moveKo: '점프!', hero: 'lion' }, sea: { ko: '바다에서 헤엄치기', move: 'Swim!', moveKo: '헤엄쳐!', hero: 'dolphin' },
  sky: { ko: '하늘에서 날기', move: 'Fly!', moveKo: '날아라!', hero: 'parrot' }, relay: { ko: '이어달리기', move: '', moveKo: '', hero: '' },
}
export const WHO = { where: '어디서 달릴까?', pick: '누구랑 달릴까?', land: '땅에서 달릴 친구는?', sea: '바다에서 헤엄칠 친구는?', sky: '하늘을 날 친구는?', end: '모두 잘 달렸어!', go: '톡톡 눌러 달리자!' }
export const CAN = { run: '누가 달릴 수 있을까?', swim: '누가 헤엄칠 수 있을까?', fly: '누가 날 수 있을까?' }
const FOOD_KO = ['사과가', '바나나가', '당근이', '딸기가']
export const howMany = (k: number) => FOOD_KO[k] + ' 몇 개지?'

export function raceLines(): [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] {
  const out: [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] = []
  for (const t of D.voice.en) out.push([t, 'en-US', undefined])
  for (const t of D.voice.ko) out.push([t, 'ko-KR', undefined])
  for (const a of ANIMALS) { out.push([theyDo(a), 'en-US', undefined]); out.push([a.ko + '!', 'ko-KR', undefined, 'baby']) }
  for (const v of ['run', 'swim', 'fly']) out.push([`Who can ${v}?`, 'en-US', undefined])
  for (const t of Object.values(CAN)) out.push([t, 'ko-KR', undefined])
  for (const t of [...Object.values(WHO), ...Object.values(COURSE).map((c) => c.ko + '!')]) out.push([t, 'ko-KR', undefined, 'baby'])
  for (const v of 'aeiou') out.push([v.toUpperCase() + '!', 'en-US', undefined])
  return out
}
