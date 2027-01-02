import { ANIMALS, up, type Say } from '../animal-race/lines'
import { FIRST } from '../../shared/learn/firstWords'

/* 28번 의뢰서 (2027-01-01): 로봇·동물 놀이터의 말 — 화면도 이 표로 말하고 scripts/collect-lines.mjs 가 pgLines() 로 고급 목소리를 만듦 (React 없이)
   '|' 는 두 조각을 이어 붙이는 말 (sayPieces) */
export const SAY = {
  hub: '로봇·동물 놀이터!', letter: '로봇 충전소!', hide: '살금살금 숨바꼭질!', stop: '로봇이 돌아본다!', march: '흔들흔들 다리 행진!',
  missing: '빠진 글자를 찾아 줘!', morph: '변신!', swap: '받침을 바꿔 볼까?',
  listen: '잘 듣고 찾아봐!', all: '다 찾았다!',
  how: '로봇이 돌아보면 멈춰!', close: '아깝다! 한 번 더 해 볼까?', charge: '글자를 모아서 충전하자!', load: '짐을 실어 줘!',
  next: '다음은 누구일까?', here: '여기는 누구일까?', odd: '잘못 선 친구는 누구일까?', cross: '다리를 건너자!', watch: '어디 숨는지 잘 봐!', boo: '까꿍!', go: '행진!', leader: '네가 대장이야! 줄을 세워 봐!',
  egg: '알이야! 놀이터에서 놀면 알이 깨어나!',
} as const

/* ---------- 꼭꼭 숨어라 ---------- */
export type Cover = 'box' | 'basket' | 'tree' | 'rock' | 'house'
export type Spot = { id: Cover; e: string; side: boolean; en: string; ko: string }
export const SPOTS: Spot[] = [
  { id: 'box', e: '📦', side: false, en: 'In the box!', ko: '상자 안!' }, { id: 'basket', e: '🧺', side: false, en: 'In the basket!', ko: '바구니 안!' },
  { id: 'tree', e: '🌳', side: true, en: 'Behind the tree!', ko: '나무 뒤!' }, { id: 'rock', e: '🪨', side: true, en: 'Behind the rock!', ko: '바위 뒤!' },
  { id: 'house', e: '🏠', side: true, en: 'Behind the house!', ko: '집 뒤!' },
]
export const spot = (id: Cover) => SPOTS.find((s) => s.id === id)!
export type Where = { prep: 'in' | 'on' | 'behind' | 'under'; obj: 'box' | 'tree' | 'umbrella'; size?: 'big' | 'little' }
export const whereEn = (w: Where) => `${w.prep} the ${w.size ? w.size + ' ' : ''}${w.obj}.`
const OBJ = { box: '상자', tree: '나무', umbrella: '우산' }, PREP = { in: '안', on: '위', behind: '뒤', under: '아래' }
export const whereKo = (w: Where) => `${w.size ? (w.size === 'big' ? '큰 ' : '작은 ') : ''}${OBJ[w.obj]} ${PREP[w.prep]}!`
/** 위치만 다른 장면 */
export const WHERE3: Where[] = [{ prep: 'in', obj: 'box' }, { prep: 'on', obj: 'box' }, { prep: 'behind', obj: 'box' }, { prep: 'behind', obj: 'tree' }, { prep: 'under', obj: 'umbrella' }]
/** 크기와 위치 두 가지가 다른 장면 */
export const WHERE4: Where[] = (['big', 'little'] as const).flatMap((size): Where[] => [{ prep: 'behind', obj: 'tree', size }, { prep: 'in', obj: 'box', size }, { prep: 'on', obj: 'box', size }])
export const LAND = ANIMALS.filter((a) => a.track === 'land')
export const isIn = (id: string, w: Where) => `The ${id} is|${whereEn(w)}`

/* ---------- 달려라 멈춰라 ---------- */
export const VERB = { land: 'Run!', sea: 'Swim!', sky: 'Fly!' } as const
export const JUMPS = [2, 3, 4, 5]
/** 32번 2-1: 가짜 말 — 이 말에 움직이면 한 칸 뒤로 */
export const FAKES = ['Banana!', 'Lion!', 'Apple!', 'Ball!', 'Car!']
export const jump = (n: number) => `Jump ${['', '', 'two', 'three', 'four', 'five'][n]} times!`

/* ---------- 변신! 글자 로봇 ---------- */
/** 받침 없는 글자마다 낱말 하나 (한글 마을 낱말 먼저, 모자란 줄만 더함). 그림이 없는 글자는 내지 않음 */
export const SYL_WORDS: [word: string, pic: string][] = [
  ['가방', '🎒'], ['나무', '🌳'], ['다리', '🦵'], ['라면', '🍜'], ['마이크', '🎤'], ['바나나', '🍌'], ['사과', '🍎'], ['아기', '👶'], ['자동차', '🚗'], ['카메라', '📷'], ['파도', '🌊'], ['하마', '🦛'],
  ['거북', '🐢'], ['너구리', '🦝'], ['머리', '💇'], ['버스', '🚌'], ['저울', '⚖️'], ['커피', '☕'], ['퍼즐', '🧩'],
  ['고래', '🐳'], ['도마뱀', '🦎'], ['로켓', '🚀'], ['모자', '🧢'], ['소', '🐮'], ['오리', '🦆'], ['조개', '🐚'], ['코끼리', '🐘'], ['토끼', '🐰'], ['포도', '🍇'],
  ['구름', '☁️'], ['누나', '👧'], ['무지개', '🌈'], ['부엉이', '🦉'], ['수박', '🍉'], ['우산', '☂️'], ['주스', '🥤'],
  ['그릇', '🥣'], ['드럼', '🥁'], ['브로콜리', '🥦'], ['스키', '⛷️'], ['크레파스', '🖍️'], ['트럭', '🚚'],
  ['기차', '🚂'], ['미끄럼틀', '🛝'], ['비행기', '✈️'], ['시계', '⏰'], ['이', '🦷'], ['지하철', '🚇'], ['피자', '🍕'],
]
/** 32번: 짐 싣기에서 부르는 말 — 낱말만 부르는 소리가 없는 것은 글자 로봇이 하던 말 그대로 */
const NO_SOLO = ['라면', '마이크', '카메라', '너구리', '저울', '커피', '그릇', '드럼', '브로콜리', '스키', '크레파스']
export const soloWord = (w: string) => (NO_SOLO.includes(w) ? ofWord(w) : w + '!')
export const ofWord = (w: string) => (w.length === 1 ? `${w}!` : `${w}의 ${w[0]}!`)

/** 33번 2-7 까꿍 숨바꼭질 (동생 방) */
export const PEEK = { name: '까꿍 숨바꼭질!', none: '여기 없네!', boo: '까꿍!' }
export const peekAsk = (ko: string) => `${ko} 어디 있지?`
export function pgLines(): [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] {
  const en = new Set<string>([...SPOTS.map((s) => s.en), ...Object.values(VERB), 'Go!', 'Stop!', 'Oops!', 'Hooray!', ...FAKES, ...JUMPS.map(jump)])
  for (const a of ANIMALS) en.add(up(a.en) + '!')
  for (const a of LAND) { en.add(`Find the ${a.en}!`); en.add(`The ${a.en} is`) }
  for (const t of ['run', 'swim', 'fly']) en.add(`I can ${t}!`)
  for (const w of [...WHERE3, ...WHERE4]) en.add(whereEn(w))
  const ko = new Set<string>([...Object.values(SAY), '동물 달리기!', '동물 이어달리기!', '로봇 공놀이!', '로봇 슛 대결!', ...SPOTS.map((s) => s.ko), ...[...WHERE3, ...WHERE4].map(whereKo), ...SYL_WORDS.map(([w]) => ofWord(w)), ...SYL_WORDS.map(([w]) => soloWord(w)), ...['하나', '둘', '셋', '넷', '다섯'].map((t) => t + '!')])
  for (const a of LAND) { ko.add(a.ko + '!'); ko.add(peekAsk(a.ko)) }
  for (const w of FIRST) ko.add(w.ko + '!') /* 로봇 충전소 영어 문제: Lion! 사자! */
  for (const t of Object.values(PEEK)) ko.add(t)
  return [...[...en].map((t) => [t, 'en-US', undefined] as [string, 'en-US', undefined]), ...[...ko].map((t) => [t, 'ko-KR', undefined] as [string, 'ko-KR', undefined])]
}
export type { Say }
