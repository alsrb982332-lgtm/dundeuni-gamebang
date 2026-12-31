import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { settingsStore } from '../shared/settings'
import { gateOn, needLeft, tickOther, WRITE_GAME, writingStore, wrote } from '../shared/writing'
import { missionRoom, tickOther as missionTick } from '../shared/mission'
import { present } from '../shared/presence'

/* 쓰기 먼저: 다른 놀이 시간을 세고(따라 쓰기·메인 화면은 안 셈), 따라 쓰기에서 글자를 다 쓰면 받는 창구(window.ddWrote) */
declare global { interface Window { ddWrote?: () => { left: number; opened: boolean; goal: number } | null; ddWriteLeft?: () => number } }

if (typeof window !== 'undefined') {
  window.ddWriteLeft = () => needLeft(writingStore.get(), settingsStore.get())
  window.ddWrote = () => {
    const s = settingsStore.get()
    if (!gateOn(s)) return null
    const before = writingStore.get()
    writingStore.set((w) => wrote(w, s.writeGoal))
    const after = writingStore.get()
    return { left: after.need, opened: after.need === 0 && (before.need > 0 || before.day !== after.day), goal: s.writeGoal }
  }
}

export function WritingClock() {
  const { pathname } = useLocation()
  const m = pathname.match(/^\/play\/([^/]+)/)
  /* 13차: 마음일기는 시간을 세지 않음 (쓰기 미션) */
  const other = !!m && m[1] !== WRITE_GAME && m[1] !== 'maeum-ilgi' && m[1] !== 'buddy-talk' && m[1] !== 'today-learn'
  const ref = useRef(other)
  ref.current = other

  useEffect(() => {
    const t = setInterval(() => {
      if (!ref.current || document.visibilityState !== 'visible' || !present()) return /* 18차 12번: 논 시간만 */
      if (missionRoom()) return missionTick()
      const s = settingsStore.get()
      if (!gateOn(s)) return
      writingStore.set((w) => tickOther(w, s.writeGoal, s.writeEveryMin))
    }, 1000)
    return () => clearInterval(t)
  }, [])
  return null
}
