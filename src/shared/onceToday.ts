/* 19차 3-2: 묶음 화면의 환영 말은 하루 한 번만 — 그다음부터는 놀이 이름만 (방마다 dundeuni:<방>:onceToday) */
import { createStore, todayKey } from './storage'

const store = createStore<{ version: 1; day: string; keys: string[] }>('onceToday', { version: 1, day: '', keys: [] })
/** 오늘 처음이면 true (부르는 순간 「했음」으로 적음) */
export function firstToday(key: string): boolean {
  const day = todayKey()
  const s = store.get()
  const keys = s.day === day ? s.keys : []
  if (keys.includes(key)) return false
  store.set({ version: 1, day, keys: [...keys, key] })
  return true
}
