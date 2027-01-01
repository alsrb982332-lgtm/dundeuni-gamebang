import { createStore, raw } from '../../shared/storage'
import { ART_DINOS } from '../../shared/myDino'

/* 29번: 공룡 마을 기록 (방마다 dundeuni:<방>:dinoVillage) — 숫자·점수는 화면에 보이지 않음 */
export type Village = { version: 1; /** 한 판 해 본 놀이 */ tried: string[]; /** 손가락 시범을 본 놀이 */ shown: string[]; /** 병원에서 도와준 공룡 */ helped: number[]; /** 뼈로 깨운 공룡 */ woke: number[]; /** 놀이마다 지난 판의 주인공 */ last: Record<string, number[]> }
export const villageStore = createStore<Village>('dinoVillage', { version: 1, tried: [], shown: [], helped: [], woke: [], last: {} })
const addTo = (k: 'tried' | 'shown' | 'helped' | 'woke', v: never) => villageStore.set((s) => ((s[k] as unknown[]).includes(v) ? s : { ...s, [k]: [...s[k], v] }))
export const markTried = (id: string) => addTo('tried', id as never)
export const markShown = (id: string) => addTo('shown', id as never)
export const markHelped = (no: number) => addTo('helped', no as never)
export const markWoke = (no: number) => addTo('woke', no as never)
export const lastHeroes = (g: string) => villageStore.get().last[g] ?? []
export const setLast = (g: string, l: number[]) => villageStore.set((s) => ({ ...s, last: { ...s.last, [g]: l } }))
/** 박물관: 옛 「나의 박물관」(공룡나라에서 깨운 공룡 — 읽기만) + 병원에서 도와준 공룡 + 뼈로 깨운 공룡. 그림이 있는 공룡만 */
export function metDinos(v: Village): number[] {
  const old = raw.get<{ woke?: Record<string, unknown> } | null>('dino.v1', null)?.woke ?? {}
  const ids = Object.keys(old).map((k) => Number(k.replace(/\D/g, '')))
  return [...new Set([...v.woke, ...v.helped, ...ids])].filter((n) => ART_DINOS.some((d) => d.no === n))
}
