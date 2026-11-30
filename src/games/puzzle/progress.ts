import { createStore, todayKey } from '../../shared/storage'
import { addSticker } from '../../shared/useStickers'
import type { Who } from '../../shared/useProfile'
import { nextLevel, type Count } from './logic'

/* 쏙쏙 퍼즐 기록 (dundeuni:puzzle) — 아이별 앨범(맞춘 퍼즐·조각 수 별 배지)·레벨, 부모 설정
   우리 가족 사진 자체는 photos.ts (IndexedDB) — 여기에는 사진 id 만 */
export const GAME_ID = 'puzzle'
export type KidKey = 'hyeong' | 'dong' | 'both'
export const kidKey = (who: Who | null): KidKey => (who === 'dong' ? 'dong' : who === 'both' ? 'both' : 'hyeong')

type KidRec = { done: Record<string, number[]>; level: number; clean: number; hard: number; plays: number; helps: number; counts: Record<string, number> }
const emptyKid = (): KidRec => ({ done: {}, level: 1, clean: 0, hard: 0, plays: 0, helps: 0, counts: {} })
export type PuzzleSettings = { off: string[]; level: number }
type Store = { version: 1; kids: Record<KidKey, KidRec>; settings: PuzzleSettings; today: { day: string; ids: string[]; sticker: boolean } }

export const puzzleStore = createStore<Store>('puzzle', {
  version: 1,
  kids: { hyeong: emptyKid(), dong: emptyKid(), both: emptyKid() },
  settings: { off: [], level: 0 },
  today: { day: '', ids: [], sticker: false },
})
export const setPuzzleSettings = (p: Partial<PuzzleSettings>) => puzzleStore.set((s) => ({ ...s, settings: { ...s.settings, ...p } }))
export const kidRec = (k: KidKey): KidRec => ({ ...emptyKid(), ...puzzleStore.get().kids[k] })
export const levelFor = (k: KidKey) => { const s = puzzleStore.get(); return s.settings.level || kidRec(k).level }
const todayOf = (s: Store) => (s.today.day === todayKey() ? s.today : { day: todayKey(), ids: [], sticker: false })

/** 퍼즐 하나 완성. 레벨은 아이가 고른 조각 수와 상관없이 도와줘 사용으로만 오르내림 */
export function recordDone(k: KidKey, id: string, count: Count, helps: number) {
  puzzleStore.set((s) => {
    const r = { ...emptyKid(), ...s.kids[k] }
    const had = r.done[id] ?? []
    const lv = nextLevel({ level: r.level, clean: r.clean, hard: r.hard }, helps)
    const t = todayOf(s)
    return {
      ...s,
      kids: { ...s.kids, [k]: { ...r, ...lv, done: { ...r.done, [id]: had.includes(count) ? had : [...had, count].sort((a, b) => a - b) }, plays: r.plays + 1, helps: r.helps + helps, counts: { ...r.counts, [count]: (r.counts[count] ?? 0) + 1 } } },
      today: { ...t, ids: [...t.ids, id].slice(-12) },
    }
  })
}
export const todayDone = () => todayOf(puzzleStore.get()).ids

/** 한 번 놀 때 공통 스티커 1개 (하루 한 번) */
export function finishSticker(who: Who | null) {
  const t = todayOf(puzzleStore.get())
  if (!t.ids.length || t.sticker) return false
  addSticker(GAME_ID, { who, icon: '🧩' })
  puzzleStore.set((v) => ({ ...v, today: { ...todayOf(v), sticker: true } }))
  return true
}
