import { useEffect, useMemo, useRef, useState } from 'react'
import { sleepUnheld } from './audioBus'
import { markPlayed } from './playedToday'
import { createStore, shuffle } from './storage'

/* 31번 의뢰서 1장 (2027-01-02, 형 방): 찍으면 못 이기는 규칙 — 동물 이어달리기·로봇 슛 대결이 같이 씀
   ① 문제 말이 끝나야 눌림 ② 틀리면 카드를 빼지 않고 자리를 섞음 ③ 두 번 틀리면(또는 세 번째 도움) 「같이 풀기」
   점수: 첫 번 2 · 한 번 틀리고 1 · 같이 풀기 0. 문제 6개 + 마지막 도전 = 14점 (아이에게 숫자로 보여 주지 않음) */
export const FULL = 14
export const MAX_WAIT = 20000 /* 33번: 9초 → 20초 (소리 파일을 늦게 받으면 말이 나오기 전에 카드가 열렸음). 보통은 말이 끝나면 바로 열림 */
export const points = (miss: number, together = false) => (together ? 0 : miss === 0 ? 2 : miss === 1 ? 1 : 0)

/* ---------- 이어서 진 판 수 (놀이마다) ---------- */
export type FairGame = 'race' | 'bots' | `pg:${string}` | `dv:${string}`
export const fairStore = createStore<{ version: 1; lost: Record<string, number> }>('fair', { version: 1, lost: {} })
/** 이기는 점수: 두 판을 이어서 졌으면 한 점 낮춤 (9 → 8 · 로봇 6 → 5. 더 낮추지 않음) */
export const winLine = (winAt: number, lost: number) => (lost >= 2 ? winAt - 1 : winAt)
export const lineFor = (g: FairGame, winAt: number) => winLine(winAt, fairStore.get().lost[g] ?? 0)
export const noteMatch = (g: FairGame, won: boolean) => fairStore.set((s) => ({ ...s, lost: { ...s.lost, [g]: won ? 0 : (s.lost[g] ?? 0) + 1 } }))
/** 32번: 두 판을 이어서 지면 그 다음 판만 쉽게 (보기 3개 · 문제를 두 번 들려줌). 아이에게 알리지 않음 */
export const easyNow = (g: FairGame) => (fairStore.get().lost[g] ?? 0) % 3 === 2
/** 졌을 때의 한 판 끝: 꽃가루·박수 없이 「오늘 한 놀이」 별과 내 공룡만 똑같이 */
export function quietEnd() { markPlayed(); window.dispatchEvent(new CustomEvent('dd:praise', { detail: { big: true } })) }

/** 자리 섞기: 늘 지난번과 다르게 */
export function reorder(prev: number[]): number[] { if (prev.length < 2) return prev; for (;;) { const n = shuffle(prev); if (n.some((x, k) => x !== prev[k])) return n } }


/* ---------- 듣고 나서 누르기 ---------- */
export type Listen = { /** 밝아짐 */ ready: boolean; open: () => boolean; close: () => void; /** 이 말이 끝나면 열림. 소리가 안 나오면 9초에 */ lock: (said: Promise<unknown>, max?: number) => Promise<void> }
export function useListen(): Listen {
  const [ready, setReady] = useState(false), st = useRef({ g: 0, open: false })
  useEffect(() => () => { st.current.g++; st.current.open = false }, [])
  const f = useMemo(() => {
    const close = () => { st.current.g++; st.current.open = false; setReady(false) }
    const lock = async (said: Promise<unknown>, max = MAX_WAIT) => {
      close(); const g = st.current.g
      await Promise.race([said.catch(() => undefined), sleepUnheld(max)])
      if (g === st.current.g) { st.current.open = true; setReady(true) }
    }
    return { open: () => st.current.open, close, lock }
  }, [])
  return { ...f, ready }
}
