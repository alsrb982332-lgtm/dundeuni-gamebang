import { createStore, k as storeKey } from '../../shared/storage'
import { ROOM } from '../../shared/room'
import { addSticker } from '../../shared/useStickers'
import { noteUse } from '../../parent/usage'
import { todayKey } from '../../shared/storage'
import type { Stats } from './logic'
import { dayNum, DEFAULT_WEEK, SONG_ROOM, todayPath, type DayPlan } from './course'

/* 든든 영어 마을 저장
   - dundeuni:english:progress — 아이별(형·동생) 단어 별·놀이 횟수·단계 (version 포함, 옛 구조는 migrate 로 옮김)
   - dundeuni:english:settings — 부모 설정(한국어 뜻·끈 단어·단계 고정) + 지금 노는 사람 */

export const GAME_ID = 'english-town'
export type PlayId = 'balloon' | 'train' | 'errand' | 'star' | 'parrot' | 'library' | 'sight' | 'blend' | 'talk' | 'song' | 'plus' | 'fishing' | 'spell' | 'eggpop' | 'sentrain'
export const PLAY_NAME: Record<PlayId, string> = {
  balloon: '동물 풍선 팡', train: '알파벳 기차', errand: '든든이 심부름', star: '별 잇기 글자 놀이', parrot: '앵무새 따라쟁이',
  library: '그림책 도서관', sight: '자주 보는 단어', blend: '소리 합치기 공장', talk: '든든이 전화 놀이', song: '든든이 노래방', plus: '파닉스 2단계', fishing: '영어 낚시', spell: '스펠링 가게', eggpop: '알 팡팡', sentrain: '문장 기차',
}
export const PLAY_ICON: Record<PlayId, string> = { balloon: '🎈', train: '🚂', errand: '🧺', star: '⭐', parrot: '🦜', library: '📚', sight: '👀', blend: '🏭', talk: '📞', song: '🎤', plus: '🔤', fishing: '🎣', spell: '🏪', eggpop: '🥚', sentrain: '🚆' }
export type KidId = 'hyeong' | 'dong'
export type Who = KidId | 'both'

export type Kid = {
  words: Stats
  plays: Partial<Record<PlayId, number>>
  rounds: number
  balloonLevel: number // 1~3
  errandLevel: number // 1~4
  trainAt: number // 알파벳 기차: 다음 글자 순서 (TRAIN_ORDER 의 몇 번째)
  traced: Record<string, number> // 별 잇기: 글자별(대문자 A · 소문자 a) 쓴 횟수
  /* ---- version 3: 확장 과정 (10번 개발서) ---- */
  books: Record<string, number> // 그림책: 다 읽은 횟수
  sightAt: number // 자주 보는 단어: 다음 놀이 (낚시 → 문장 기차 → 반짝 카드)
  blendStage: number // 소리 합치기 단계 1~4
  blendVowels: number // 열린 모음 수 1~5 (a i o u e)
  plusAt: number // 파닉스 2단계: 다음 묶음
  talks: Record<string, number> // 전화 놀이: 주제별 통화 횟수
  songs: Record<string, number> // 노래방: 곡별 들은 횟수
  daily: { day: string; done: string[]; got: boolean } // 오늘의 학습 (날이 바뀌면 새로 — 밀린 숙제 없음)
  dailyDays: string[] // 오늘의 학습을 끝낸 날 (부모 리포트 달력용, 최근 30일)
  letters: number // 우체통 편지 수 (5통마다 마을 꾸미기 아이템)
  newMail: boolean // 아직 안 연 편지
  town: { id: string; n: number; x: number; y: number }[] // 지도에 놓은 아이템 (n = 몇 번째로 받은 것)
  seenDay: Record<string, number> // 낱말별 마지막으로 만난 날 (이번 주 낱말 → 활동지)
  week: { books: string[]; talks: string[]; day: number } // 이번 주 읽은 책·통화 주제 (부모 「집에서 해 볼 말」)
}
export type Progress = { version: 3; kids: Record<KidId, Kid> }

export const freshKid = (): Kid => ({
  words: {}, plays: {}, rounds: 0, balloonLevel: 1, errandLevel: 1, trainAt: 0, traced: {},
  books: {}, sightAt: 0, blendStage: 1, blendVowels: 1, plusAt: 0, talks: {}, songs: {},
  daily: { day: '', done: [], got: false }, dailyDays: [], letters: 0, newMail: false, town: [], seenDay: {}, week: { books: [], talks: [], day: 0 },
})
const DEFAULT: Progress = { version: 3, kids: { hyeong: freshKid(), dong: freshKid() } }

/** 옛 구조 옮기기 — version 1(시험판: 아이 구분 없이 words·plays 만) → 형 기록으로 · version 2 → 3: 새 칸만 기본값으로 채움 (09번 기록은 그대로) */
export function migrateProgress(old: Record<string, unknown>, from: number): Partial<Progress> {
  if (from < 2 && old && typeof old === 'object' && !('kids' in old)) {
    const o = old as Partial<Kid>
    return { kids: { hyeong: { ...freshKid(), ...o, words: o.words ?? {}, plays: o.plays ?? {} }, dong: freshKid() } }
  }
  const kids = (old as { kids?: Partial<Record<KidId, Partial<Kid>>> }).kids ?? DEFAULT.kids
  return { kids: { hyeong: { ...freshKid(), ...kids.hyeong }, dong: { ...freshKid(), ...kids.dong } } }
}
export const englishStore = createStore<Progress>('english:progress', DEFAULT, migrateProgress)

export type EnglishSettings = {
  version: 1
  koMeaning: boolean // 정답 뒤 한국어 뜻 (Lion! 사자!)
  off: string[] // 끈 단어 id
  balloonFix: number // 0 = 자동, 1~3 고정
  errandFix: number // 0 = 자동, 1~4 고정
  who: Who // 지금 노는 사람 (영어 마을 지도에서 바꿈)
  /* 확장 과정 */
  plusOpen: boolean // 파닉스 2단계(과정 F) 열기 — 처음엔 잠금
  week: DayPlan // 오늘의 학습 요일표 (0=일 … 6=토, '' = 자유 놀이)
  enName: Record<KidId, string> // 전화 놀이·편지에서 영어로 읽을 이름 (비우면 한국어 이름을 한국어 목소리로)
  giftMemo: string // 「편지 N통이면 실제 선물」 같은 부모 메모 (앱은 보여 주기만)
  blendFix: number // 0 = 자동, 1~4 소리 합치기 단계 고정
  books: 'auto' | 'all' // 그림책 레벨: 자동으로 열림 / 처음부터 모두
  /** 33번: 쉬는 놀이(문장·글자 소리 놀이 5개)를 지도에 보이기 */
  showRest?: boolean
  /** 16차: 4세 맞춤 — 33번부터 풍선 팡·심부름·소리 합치기 모두 1단계만 (AGE4) */
  age4?: boolean
}
/** 4세 맞춤일 때 놀이별 가장 높은 단계 */
export const AGE4 = { balloon: 1, errand: 1, blend: 1 }
/** 33번 2-1: 아직 어려워서 쉬는 놀이 — 지도와 오늘 갈 길에서만 빠지고 기록은 그대로 */
export const REST: string[] = ['sight', 'blend', 'spell', 'talk', 'train']
/** 4세 맞춤 요일표: 그림책·전화·소리 합치기(1단계) — 글자 읽기(자주 보는 단어)는 뺌 */
export const WEEK4: DayPlan = { '1': 'library', '2': 'talk', '3': 'blend', '4': 'sentrain', '5': 'talk' }
/** 25번 전의 4세 맞춤 요일표 — 그대로 쓰고 있었으면 목요일만 문장 기차로 (부모가 바꿨으면 건드리지 않음) */
export const WEEK4_OLD: DayPlan = { '1': 'library', '2': 'talk', '3': 'blend', '4': 'library', '5': 'talk' }
export const newWeek = (w: DayPlan): DayPlan => (JSON.stringify(w) === JSON.stringify(WEEK4_OLD) ? WEEK4 : w)
export const englishSettings = createStore<EnglishSettings>('english:settings', {
  version: 1, koMeaning: true, off: [], balloonFix: 0, errandFix: 0, who: 'hyeong',
  plusOpen: false, week: WEEK4, enName: { hyeong: '', dong: '' }, giftMemo: '', blendFix: 0, books: 'auto', age4: true,
})
/* 16차 (2026-12-08, 부모 요청): 지금은 4세 난이도 — 파닉스 2단계 잠금, 그림책은 레벨 1부터, 4세 맞춤 켬.
   이미 쓰던 기기도 한 번 맞춰 줌 (요일표는 부모가 바꾸지 않은 기본표일 때만 4세 표로) */
if (typeof localStorage !== 'undefined' && !localStorage.getItem(storeKey('age4a'))) {
  const cur = englishSettings.get()
  englishSettings.patch({ plusOpen: false, books: 'auto', age4: true, ...(JSON.stringify(cur.week) === JSON.stringify(DEFAULT_WEEK) ? { week: WEEK4 } : {}) })
  localStorage.setItem(storeKey('age4a'), '1')
}

if (typeof localStorage !== 'undefined' && !localStorage.getItem(storeKey('week25'))) {
  const w = englishSettings.get().week, n = newWeek(w)
  if (n !== w) englishSettings.patch({ week: n })
  localStorage.setItem(storeKey('week25'), '1')
}

/* 18차: 형제별 방 — 노는 사람은 방이 정함 (동생 방 = 아기 모드, 형 방 = 형). 지도의 「노는 사람」 버튼은 방이 있으면 숨김 */
if (ROOM && englishSettings.get().who !== ROOM) englishSettings.patch({ who: ROOM })

/** 아이 기록 (빠진 칸은 기본값으로 — 가져오기·옛 기록이 덜 채워져 있어도 안전하게) */
export const kid = (k: KidId): Kid => ({ ...freshKid(), ...englishStore.get().kids[k] })
/** 화면용: 기록이 바뀌면 다시 그림 */
export const useKid = (k: KidId): Kid => ({ ...freshKid(), ...englishStore.use().kids[k] })
const setKid = (k: KidId, f: (v: Kid) => Kid) => englishStore.set((p) => ({ ...p, kids: { ...p.kids, [k]: f({ ...freshKid(), ...p.kids[k] }) } }))

/** 한 단어에 답함: 첫 번에 맞히면 별 +1 (최대 3), 틀려도 깎지 않음 */
export function recordWord(k: KidId, id: string, firstTry: boolean) {
  setKid(k, (v) => {
    const s = v.words[id] ?? { s: 0, seen: 0, miss: 0 }
    return { ...v, words: { ...v.words, [id]: { s: firstTry ? Math.min(3, s.s + 1) : s.s, seen: s.seen + 1, miss: s.miss + (firstTry ? 0 : 1) } }, seenDay: { ...v.seenDay, [id]: dayNum() } }
  })
}
/** 말하기 놀이처럼 맞고 틀림이 없는 것: 만난 횟수만 */
export function seenWord(k: KidId, id: string) {
  setKid(k, (v) => { const s = v.words[id] ?? { s: 0, seen: 0, miss: 0 }; return { ...v, words: { ...v.words, [id]: { ...s, seen: s.seen + 1 } }, seenDay: { ...v.seenDay, [id]: dayNum() } } })
}
/** 놀이 하나를 시작 (부모 기록 「놀이별 횟수」 + 게임방 놀이 기록) */
export function startPlay(k: KidId, p: PlayId) {
  setKid(k, (v) => ({ ...v, plays: { ...v.plays, [p]: (v.plays[p] ?? 0) + 1 } }))
  noteUse(GAME_ID, p, PLAY_NAME[p])
}
export function finishPlay(k: KidId | 'both', p: PlayId) {
  for (const x of k === 'both' ? (['hyeong', 'dong'] as KidId[]) : [k]) setKid(x, (v) => ({ ...v, rounds: v.rounds + 1 }))
  addSticker(GAME_ID, { icon: PLAY_ICON[p], who: k })
  for (const x of k === 'both' ? (['hyeong', 'dong'] as KidId[]) : [k]) markDaily(x, p)
}
export const setKidLevel = (k: KidId, f: Partial<Pick<Kid, 'balloonLevel' | 'errandLevel' | 'trainAt' | 'sightAt' | 'blendStage' | 'blendVowels' | 'plusAt'>>) => setKid(k, (v) => ({ ...v, ...f }))

/* ---------- 확장 과정 기록 ---------- */
const thisWeek = (v: Kid) => { const d = dayNum(); return d - v.week.day < 7 ? v.week : { books: [], talks: [], day: d - ((new Date().getDay() + 6) % 7) } }
export function noteBook(k: KidId, id: string) {
  setKid(k, (v) => { const w = thisWeek(v); return { ...v, books: { ...v.books, [id]: (v.books[id] ?? 0) + 1 }, week: { ...w, books: [...new Set([...w.books, id])] } } })
}
export function noteTalk(k: KidId, id: string) {
  setKid(k, (v) => { const w = thisWeek(v); return { ...v, talks: { ...v.talks, [id]: (v.talks[id] ?? 0) + 1 }, week: { ...w, talks: [...new Set([...w.talks, id])] } } })
}
export const noteSong = (k: KidId, id: string) => setKid(k, (v) => ({ ...v, songs: { ...v.songs, [id]: (v.songs[id] ?? 0) + 1 } }))

/** 오늘의 학습 상태 (날이 바뀌면 빈 것 — 놓친 날은 쌓지 않음) */
export const dailyOf = (v: Kid, day = todayKey()) => (v.daily.day === day ? v.daily : { day, done: [] as string[], got: false })
/** 오늘 갈 길 (요일표 → 배우기 1개 + 복습 1개, 노래방이 켜져 있으면 노래 1곡 먼저). 아기 모드(동생)는 길 없음 */
export function pathFor(k: KidId, date = new Date()): string[] {
  if (k === 'dong') return []
  const s = englishSettings.get()
  const path = todayPath(date, s.week, kid(k).words, { song: SONG_ROOM, plusOpen: s.plusOpen })
  return s.showRest ? path : [...new Set(path.map((p, i) => (!REST.includes(p) ? p : i === path.length - 1 ? 'balloon' : 'library')))]
}
/** 놀이 하나를 끝냄 → 오늘 길에 있던 놀이면 표시, 길을 다 가면 우체통에 편지 1통 */
export function markDaily(k: KidId, p: string) {
  const path = pathFor(k)
  if (!path.includes(p)) return
  setKid(k, (v) => {
    const d = dailyOf(v)
    if (d.got || d.done.includes(p)) return v
    const done = [...d.done, p]
    const all = path.every((x) => done.includes(x))
    if (!all) return { ...v, daily: { ...d, done } }
    return { ...v, daily: { ...d, done, got: true }, letters: v.letters + 1, newMail: true, dailyDays: [...v.dailyDays.filter((x) => x !== d.day), d.day].slice(-30) }
  })
}
export const readMail = (k: KidId) => setKid(k, (v) => ({ ...v, newMail: false }))
export const placeItem = (k: KidId, n: number, id: string, x: number, y: number) =>
  setKid(k, (v) => ({ ...v, town: [...v.town.filter((t) => t.n !== n), { id, n, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }] }))
export const noteTraced = (k: KidId, letter: string) => setKid(k, (v) => ({ ...v, traced: { ...v.traced, [letter]: (v.traced[letter] ?? 0) + 1 } }))

/** 부모 보기: 어려워하는 단어 (틀린 횟수 많고 별 적은 순) */
export function hardWords(st: Stats, n = 5) {
  return Object.entries(st).filter(([, s]) => s.miss > 0).sort((x, y) => y[1].miss - x[1].miss || x[1].s - y[1].s).slice(0, n).map(([id]) => id)
}
