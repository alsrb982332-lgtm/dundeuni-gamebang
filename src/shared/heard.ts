import { createStore } from './storage'

/* 놀이 중에 기계 목소리로 읽은 문장 모음 (9차, 2026-12-03) — dundeuni:heard
   부모 설정 「목소리 녹음」에서 자주 나온 문장부터 골라 녹음할 수 있게. 이 기기에만 저장 */
export type Heard = { t: string; lang: string; g: string; n: number; at: number }
type Store = { version: 1; list: Record<string, Heard> }
export const HEARD_MAX = 800

export const heardStore = createStore<Store>('heard', { version: 1, list: {} })

export function noteHeard(key: string, t: string, lang: string, g: string) {
  if (!t.trim()) return
  heardStore.set((s) => {
    const old = s.list[key]
    const list = { ...s.list, [key]: { t, lang, g: old?.g || g, n: (old?.n ?? 0) + 1, at: Date.now() } }
    const keys = Object.keys(list)
    if (keys.length > HEARD_MAX) {
      /* 적게 나오고 오래된 것부터 버림 */
      keys.sort((a, b) => list[a].n - list[b].n || list[a].at - list[b].at)
      for (const k of keys.slice(0, keys.length - HEARD_MAX)) delete list[k]
    }
    return { ...s, list }
  })
}
