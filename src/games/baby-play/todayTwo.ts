import { raw, todayKey } from '../../shared/storage'

/* 19차 4-4 오늘의 낱말 2개 — 말놀이에서 만난 낱말 두 개를 그날 수·모양 놀이·동물 소리에서도 다시 만남 (방마다·날마다) */
type Day = { day: string; words: string[] }
const KEY = 'baby:todayWords'

export function noteTodayWord(w: string) {
  const d = raw.get<Day>(KEY, { day: '', words: [] })
  const words = d.day === todayKey() ? d.words : []
  if (words.includes(w) || words.length >= 2) return
  raw.set(KEY, { day: todayKey(), words: [...words, w] })
}
export function todayTwo(): string[] {
  const d = raw.get<Day>(KEY, { day: '', words: [] })
  return d.day === todayKey() ? d.words : []
}
/** 목록 앞쪽에 오늘의 낱말을 놓아 줌 (없으면 그대로 섞인 목록) */
export function preferToday<X>(list: X[], nameOf: (x: X) => string): X[] {
  const t = todayTwo()
  return [...list.filter((x) => t.includes(nameOf(x))), ...list.filter((x) => !t.includes(nameOf(x)))]
}
