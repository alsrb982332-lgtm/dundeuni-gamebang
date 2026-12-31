/* 23번 의뢰서 3-2 (2026-12-31): 잘 시간 규칙 (화면은 BedtimeWatch.tsx)
   마음일기가 쉬는 동안에는 옮겨 가지 않고 「잘 자」 하고 끝남. 마음일기를 켜면 예전 말과 예전 길(마음일기로) */
import { BEDTIME, BEDTIME_OFF } from '../games/maeum-ilgi/logic'

/** 「잘 자」 화면이 떠 있는 시간 */
export const BED_DARK_MS = 30_000
export type BedStep = 'bt10' | 'bt3' | 'bt0'
export const minutesOf = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + (m || 0) }
/** 지금 할 일 (잘 시간까지 남은 분): 10분 전 · 3분 전 · 잘 시간(1시간 반까지) */
export const bedStep = (now: Date, cfg: { weekday: string; weekend: string }): BedStep | null => {
  const wk = now.getDay() === 0 || now.getDay() === 6
  const diff = minutesOf(wk ? cfg.weekend : cfg.weekday) - (now.getHours() * 60 + now.getMinutes())
  return diff <= 10 && diff > 3 ? 'bt10' : diff <= 3 && diff > 0 ? 'bt3' : diff <= 0 && diff > -90 ? 'bt0' : null
}
export const bedText = (step: BedStep, ilgi: boolean) => (ilgi ? BEDTIME.find((l) => l.id === step)! : BEDTIME_OFF[step === 'bt0' ? 1 : 0]).t

/* 어두운 화면이 떠 있는 동안과 그 뒤 아이가 다시 누르기 전까지 — 메인 인사(「어떤 놀이를 할까?」)를 하지 않음 */
let dark = false
export const isBedDark = () => dark
export function setBedDark(on: boolean) { dark = on }
