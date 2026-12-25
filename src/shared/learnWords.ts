import { createStore, todayKey } from './storage'
import { kidConfig } from './kidConfig'
import { AREAS, learnState, moveOld, recordAnswer, setParentStage, type Stage } from './learn/engine'

/* 23차 (형 방 수정의뢰서 요청 12·8장): 여러 놀이가 같이 쓰는 「배운 낱말」 기록 (방마다: dundeuni:<방>:learnWords)
   - 새 영어 낱말은 하루 kidConfig().learn.newWordsPerDay 개까지만 새로 소개 (이미 아는 낱말은 언제든)
   - 틀린 낱말은 다음 날 · 3일 뒤 · 7일 뒤에 다시 나오게 (dueWords)
   - 어디서 봤는지(src)는 부모 화면 요약에 씀 */
export type WordRec = { first: string; last: string; n: number; miss: number; due?: string; step?: number; src: string[] }
export type LearnRec = { version: 1; words: Record<string, WordRec>; today: { day: string; fresh: string[] } }
export const learnStore = createStore<LearnRec>('learnWords', { version: 1, words: {}, today: { day: '', fresh: [] } })

const REVIEW_DAYS = [1, 3, 7]
const addDays = (day: string, n: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return todayKey(d) }

/** 이 낱말을 지금 소개해도 되나 (아는 낱말이거나 오늘 새 낱말 자리가 남음) */
export function canUse(word: string) {
  const r = learnStore.get(), day = todayKey()
  if (r.words[word]) return true
  const fresh = r.today.day === day ? r.today.fresh : []
  return fresh.includes(word) || fresh.length < kidConfig().learn.newWordsPerDay
}
/** 낱말을 보여 줬을 때 (canUse 가 false 면 기록하지 않고 false) */
export function seeWord(word: string, src: string) {
  if (!canUse(word)) return false
  const day = todayKey()
  learnStore.set((r) => {
    const old = r.words[word]
    const fresh = r.today.day === day ? r.today.fresh : []
    return {
      ...r,
      today: { day, fresh: old || fresh.includes(word) ? fresh : [...fresh, word] },
      words: { ...r.words, [word]: { ...(old ?? { first: day, n: 0, miss: 0, src: [] }), last: day, n: (old?.n ?? 0) + 1, src: old?.src.includes(src) ? old.src : [...(old?.src ?? []), src].slice(-6) } },
    }
  })
  return true
}
/** 맞혔다 / 틀렸다 — 틀리면 1·3·7일 뒤 다시 */
export function markWord(word: string, ok: boolean, game = 'alpha') {
  recordAnswer({ skill: 'en.word.listen', item: word, firstTry: ok, game }) /* 13차: 학습 엔진에도 (복습이 다른 놀이에서 나오게) */
  const day = todayKey()
  learnStore.set((r) => {
    const w = r.words[word] ?? { first: day, last: day, n: 1, miss: 0, src: [] }
    if (!ok) return { ...r, words: { ...r.words, [word]: { ...w, miss: w.miss + 1, step: 0, due: addDays(day, REVIEW_DAYS[0]) } } }
    if (w.due && w.due <= day) {
      const step = (w.step ?? 0) + 1
      return { ...r, words: { ...r.words, [word]: { ...w, step, due: step < REVIEW_DAYS.length ? addDays(day, REVIEW_DAYS[step]) : undefined } } }
    }
    return r
  })
}
/** 오늘 다시 볼 낱말 (틀렸던 것 중 날짜가 된 것) */
export const dueWords = (day = todayKey()) => Object.entries(learnStore.get().words).filter(([, w]) => w.due && w.due <= day).map(([k]) => k)
export const knownWords = () => Object.keys(learnStore.get().words)

/* ---------- 학습 단계 (8장 단계표 1~4) — 부모가 바꾸면 그 값, 아니면 kidConfig().stage ---------- */
export const stageStore = createStore<{ version: 1; stage: 0 | 1 | 2 | 3 | 4 }>('learnStage', { version: 1, stage: 0 })
export const currentStage = () => stageStore.get().stage || kidConfig().stage
export const STAGE_TABLE: { stage: number; age: string; ko: string; num: string; en: string; write: string }[] = [
  { stage: 1, age: '36~42개월', ko: '사물 이름, 통글자 낱말', num: '1~5 세기', en: '낱말 듣기, 따라 말하기', write: '곧은 선, 굽은 선' },
  { stage: 2, age: '42~48개월', ko: '자음·모음 이름과 소리', num: '1~10 세기·읽기, 많고 적음', en: '알파벳 이름, 낱말 짝짓기', write: 'ㄱㄴㄷ, ㅏㅓㅗㅜ, 1~5' },
  { stage: 3, age: '48~54개월', ko: '받침 없는 글자', num: '11~30, 10개 묶음', en: '첫소리 찾기', write: '자모 전체, 1~10, 대문자' },
  { stage: 4, age: '54~60개월', ko: '받침 글자, 짧은 문장', num: '31~50, 빠진 수, 1 더하기', en: '첫소리 심화, 짧은 문장 듣기', write: '이름 쓰기, 소문자' },
]

/* 13차: 예전 기록을 학습 엔진으로 한 번 옮김 (낱말 → en:낱말, 부모가 정한 단계 → 네 영역 모두) */
moveOld(learnStore.get().words)
if (stageStore.get().stage && AREAS.every((a) => !learnState.get().parent[a])) { for (const a of AREAS) setParentStage(a, stageStore.get().stage as Stage); stageStore.patch({ stage: 0 }) }
