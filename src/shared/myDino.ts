import { createStore, todayKey } from './storage'
import { has } from './roomFeatures'

/* 13차 H: 내 공룡 키우기 (형 방) — 오늘의 학습과 공룡 놀이를 하면 자라는 공룡.
   줄어들거나 아프거나 슬퍼지는 일은 없음(안 들어와도 그대로). 숫자·점수는 아이 화면에 보이지 않음.
   그림은 공룡나라 그림 파일(legacy/dino/images/번호.png)만 씀 — 코드로 공룡을 그리지 않음. 저장: dundeuni:<방>:myDino */

/** 그림 파일이 있는 공룡 21마리 (공룡나라 도감 번호 · 이름) — 이 가운데서 고름 */
export const ART_DINOS: { no: number; name: string }[] = [
  { no: 50, name: '티라노사우루스' }, { no: 71, name: '트리케라톱스' }, { no: 20, name: '스테고사우루스' },
  { no: 98, name: '프테라노돈' }, { no: 31, name: '마멘키사우루스' }, { no: 81, name: '이구아노돈' },
  { no: 82, name: '파라사우롤로푸스' }, { no: 101, name: '세이스모사우루스' }, { no: 104, name: '토로사우루스' },
  { no: 85, name: '코리토사우루스' }, { no: 102, name: '에우오플로케팔루스' }, { no: 67, name: '갈리미무스' },
  { no: 56, name: '카르노타우루스' }, { no: 14, name: '딜로포사우루스' }, { no: 103, name: '친타오사우루스' },
  { no: 94, name: '엘라스모사우루스' }, { no: 44, name: '이크티오사우루스' }, { no: 42, name: '람포린쿠스' },
  { no: 3, name: '코엘로피시스' }, { no: 2, name: '헤레라사우루스' }, { no: 9, name: '노토사우루스' },
  /* 14차 E-2: 점토 그림으로 8마리 더 (모두 29마리) */
  { no: 26, name: '브라키오사우루스' }, { no: 57, name: '스피노사우루스' }, { no: 60, name: '벨로키랍토르' }, { no: 77, name: '안킬로사우루스' },
  { no: 80, name: '파키케팔로사우루스' }, { no: 92, name: '모사사우루스' }, { no: 46, name: '플레시오사우루스' }, { no: 23, name: '알로사우루스' },
]
/** 처음에 알에서 고를 수 있는 세 친구 (아이에게 익숙한 공룡) */
export const FIRST_PICKS = [50, 71, 20]

/* 14차 E-2: 형 방 = 점토 그림 (도감 번호 그대로라 내 공룡 기록이 이어짐) */
export const dinoImg = (no: number, face: '' | 'happy' | 'sleep' = '') => `${import.meta.env.BASE_URL}art/clay/dino/${String(no).padStart(3, '0')}${face ? '-' + face : ''}.webp`
export const dinoName = (no: number | null) => ART_DINOS.find((d) => d.no === no)?.name ?? ''

/** 자라는 단계 (at = 모은 자람 수) — 크기만 커지고 소품이 하나씩 생김 */
export const STAGES = [
  { at: 0, id: 'egg', name: '알', scale: 0 },
  { at: 1, id: 'baby', name: '아기 공룡', scale: 0.45 },
  { at: 6, id: 'kid', name: '꼬마 공룡', scale: 0.62 },
  { at: 15, id: 'big', name: '어린이 공룡', scale: 0.8 },
  { at: 30, id: 'king', name: '큰 공룡', scale: 1 },
] as const
export type StageId = (typeof STAGES)[number]['id']

/** 하루에 자라는 양 — 오늘의 학습 끝 3, 공룡 놀이 한 판 1 (하루 4판까지) */
export const LEARN_XP = 3
export const DINO_XP = 1
export const DINO_DAY_MAX = 4

export type MyDino = { version: 1; xp: number; no: number | null; day: string; learnDay: string; dinoToday: number; seen: number }
const DEF: MyDino = { version: 1, xp: 0, no: null, day: '', learnDay: '', dinoToday: 0, seen: 0 }
export const myDinoStore = createStore<MyDino>('myDino', DEF)

export const stageOf = (xp: number) => [...STAGES].reverse().find((s) => xp >= s.at)!
export const nextStage = (xp: number) => STAGES.find((s) => s.at > xp) ?? null
/** 다음 단계까지 몇 걸음 중 몇 걸음 왔나 (발자국 표시용, 0~1) */
export const stepFrac = (xp: number) => {
  const cur = stageOf(xp), nx = nextStage(xp)
  return nx ? (xp - cur.at) / (nx.at - cur.at) : 1
}

/** 자라기 (규칙만 — 순수 함수). 하루가 바뀌면 공룡 놀이 횟수만 다시 셈 */
export function grow(s: MyDino, src: 'learn' | 'dino', now = new Date()): { s: MyDino; added: number } {
  const d = todayKey(now)
  const base = s.day === d ? s : { ...s, day: d, dinoToday: 0 }
  if (src === 'learn') {
    if (base.learnDay === d) return { s: base, added: 0 }
    return { s: { ...base, learnDay: d, xp: base.xp + LEARN_XP }, added: LEARN_XP }
  }
  if (base.dinoToday >= DINO_DAY_MAX) return { s: base, added: 0 }
  return { s: { ...base, dinoToday: base.dinoToday + 1, xp: base.xp + DINO_XP }, added: DINO_XP }
}

/** 17차: 두 방 모두 (기록은 방마다 따로) */
export function growMyDino(src: 'learn' | 'dino') {
  if (!has('myDino')) return 0
  let added = 0
  myDinoStore.set((s) => { const r = grow(s, src); added = r.added; return r.s })
  return added
}

/* 공룡나라 복사본이 한 판을 끝내면 window.parent.ddGrow('dino') */
if (typeof window !== 'undefined') (window as unknown as { ddGrow?: (src: string) => number }).ddGrow = (src) => growMyDino(src === 'learn' ? 'learn' : 'dino')
