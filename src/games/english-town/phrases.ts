/* 19차 4-3 생활 영어 6개 — 놀이가 끝나거나 다시 할 때 상황에 맞게 짧게. 하루에 새 것 1개씩 열림 (엘리하이의 「짧은 생활 영어」 방식만 따옴)
   Thank you! · Here you are! 는 심부름 놀이에서 이미 씀 */
import { createStore, todayKey } from '../../shared/storage'
import { sayEn } from './voice'

export const PHRASES = ['All done!', 'One more!', 'Bye-bye!', "Let's go!", 'Thank you!', 'Here you are!'] as const
const rec = createStore<{ version: 1; first: string }>('enPhrases', { version: 1, first: '' })
function opened(): number {
  const d = todayKey()
  let f = rec.get().first
  if (!f) { rec.set(() => ({ version: 1, first: d })); f = d }
  const days = Math.round((new Date(d + 'T12:00:00').getTime() - new Date(f + 'T12:00:00').getTime()) / 86400000)
  return Math.min(PHRASES.length, 1 + Math.max(0, days))
}
/** 열린 말이면 말함 (안 열렸으면 바로 끝) */
export function sayPhrase(p: (typeof PHRASES)[number]): Promise<void> {
  return PHRASES.indexOf(p) < opened() ? Promise.resolve(sayEn(p)).then(() => undefined) : Promise.resolve()
}
