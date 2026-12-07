import { createStore } from '../../shared/storage'
import { addSticker } from '../../shared/useStickers'
import { noteUse } from '../../parent/usage'
import type { Stats } from './logic'

/* 든든 영어 마을 저장
   - dundeuni:english:progress — 아이별(형·동생) 단어 별·놀이 횟수·단계 (version 포함, 옛 구조는 migrate 로 옮김)
   - dundeuni:english:settings — 부모 설정(한국어 뜻·끈 단어·단계 고정) + 지금 노는 사람 */

export const GAME_ID = 'english-town'
export type PlayId = 'balloon' | 'train' | 'errand' | 'star' | 'parrot'
export const PLAY_NAME: Record<PlayId, string> = { balloon: '동물 풍선 팡', train: '알파벳 기차', errand: '든든이 심부름', star: '별 잇기 글자 놀이', parrot: '앵무새 따라쟁이' }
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
}
export type Progress = { version: 2; kids: Record<KidId, Kid> }

export const freshKid = (): Kid => ({ words: {}, plays: {}, rounds: 0, balloonLevel: 1, errandLevel: 1, trainAt: 0, traced: {} })
const DEFAULT: Progress = { version: 2, kids: { hyeong: freshKid(), dong: freshKid() } }

/** 옛 구조 옮기기 — version 1(시험판: 아이 구분 없이 words·plays 만) → 형 기록으로 */
export function migrateProgress(old: Record<string, unknown>, from: number): Partial<Progress> {
  if (from < 2 && old && typeof old === 'object' && !('kids' in old)) {
    const o = old as Partial<Kid>
    return { kids: { hyeong: { ...freshKid(), ...o, words: o.words ?? {}, plays: o.plays ?? {} }, dong: freshKid() } }
  }
  const kids = (old as Partial<Progress>).kids ?? DEFAULT.kids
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
}
export const englishSettings = createStore<EnglishSettings>('english:settings', { version: 1, koMeaning: true, off: [], balloonFix: 0, errandFix: 0, who: 'hyeong' })

export const kid = (k: KidId) => englishStore.get().kids[k]
const setKid = (k: KidId, f: (v: Kid) => Kid) => englishStore.set((p) => ({ ...p, kids: { ...p.kids, [k]: f({ ...freshKid(), ...p.kids[k] }) } }))

/** 한 단어에 답함: 첫 번에 맞히면 별 +1 (최대 3), 틀려도 깎지 않음 */
export function recordWord(k: KidId, id: string, firstTry: boolean) {
  setKid(k, (v) => {
    const s = v.words[id] ?? { s: 0, seen: 0, miss: 0 }
    return { ...v, words: { ...v.words, [id]: { s: firstTry ? Math.min(3, s.s + 1) : s.s, seen: s.seen + 1, miss: s.miss + (firstTry ? 0 : 1) } } }
  })
}
/** 말하기 놀이처럼 맞고 틀림이 없는 것: 만난 횟수만 */
export function seenWord(k: KidId, id: string) {
  setKid(k, (v) => { const s = v.words[id] ?? { s: 0, seen: 0, miss: 0 }; return { ...v, words: { ...v.words, [id]: { ...s, seen: s.seen + 1 } } } })
}
/** 놀이 하나를 시작 (부모 기록 「놀이별 횟수」 + 게임방 놀이 기록) */
export function startPlay(k: KidId, p: PlayId) {
  setKid(k, (v) => ({ ...v, plays: { ...v.plays, [p]: (v.plays[p] ?? 0) + 1 } }))
  noteUse(GAME_ID, p, PLAY_NAME[p])
}
export function finishPlay(k: KidId | 'both', p: PlayId) {
  for (const x of k === 'both' ? (['hyeong', 'dong'] as KidId[]) : [k]) setKid(x, (v) => ({ ...v, rounds: v.rounds + 1 }))
  const icon = { balloon: '🎈', train: '🚂', errand: '🧺', star: '⭐', parrot: '🦜' }[p]
  addSticker(GAME_ID, { icon, who: k })
}
export const setKidLevel = (k: KidId, f: Partial<Pick<Kid, 'balloonLevel' | 'errandLevel' | 'trainAt'>>) => setKid(k, (v) => ({ ...v, ...f }))
export const noteTraced = (k: KidId, letter: string) => setKid(k, (v) => ({ ...v, traced: { ...v.traced, [letter]: (v.traced[letter] ?? 0) + 1 } }))

/** 부모 보기: 어려워하는 단어 (틀린 횟수 많고 별 적은 순) */
export function hardWords(st: Stats, n = 5) {
  return Object.entries(st).filter(([, s]) => s.miss > 0).sort((x, y) => y[1].miss - x[1].miss || x[1].s - y[1].s).slice(0, n).map(([id]) => id)
}
