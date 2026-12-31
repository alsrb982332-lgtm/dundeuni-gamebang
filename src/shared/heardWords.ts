import { createStore, todayKey } from './storage'
import { settingsStore } from './settings'
import { isBabyRoom } from './room'

/* 25번 1-1: 상상도화지·괴물 연구소에서 「들은 영어 낱말」 (방마다: dundeuni:<방>:heardWords)
   learnWords(배운 낱말)와 섞지 않음 — 한꺼번에 넣으면 다른 놀이가 「이미 아는 낱말」로 여김. 하루 새 낱말 제한도 여기에는 없음 */
export type Heard = { first: string; last: string; n: number }
export const heardStore = createStore<{ version: 1; words: Record<string, Heard> }>('heardWords', { version: 1, words: {} })
export function hearWord(w: string) {
  if (!w) return
  const day = todayKey()
  heardStore.set((r) => { const o = r.words[w]; return { ...r, words: { ...r.words, [w]: { first: o?.first ?? day, last: day, n: (o?.n ?? 0) + 1 } } } })
}
/** 부모 설정 「우리말 뜻도 같이」 (방마다 — 안 만졌으면 형 방 끔 · 동생 방 켬) */
export const koToo = () => settingsStore.get().koToo ?? isBabyRoom()
