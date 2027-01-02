import { createStore, todayKey } from '../shared/storage'
/** 33번 2-8: 놀이가 고장 난 기록 (마지막 3개, 이 기기에만 — 부모 설정에서만 보임) */
export const errorStore = createStore<{ version: 1; l: { day: string; game: string; text: string }[] }>('gameerrors', { version: 1, l: [] })
export const noteError = (game: string, e: unknown) => errorStore.set((s) => ({ ...s, l: [...s.l, { day: todayKey(), game, text: String((e as Error)?.message ?? e).slice(0, 160) }].slice(-3) }))
