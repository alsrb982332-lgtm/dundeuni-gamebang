import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { settingsStore } from '../shared/settings'
import { gateOn, needLeft, tickOther, WRITE_GAME, writingStore, wrote } from '../shared/writing'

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
  const other = !!m && m[1] !== WRITE_GAME
  const ref = useRef(other)
  ref.current = other

  useEffect(() => {
    const t = setInterval(() => {
      if (!ref.current || document.visibilityState !== 'visible') return
      const s = settingsStore.get()
      if (!gateOn(s)) return
      writingStore.set((w) => tickOther(w, s.writeGoal, s.writeEveryMin))
    }, 1000)
    return () => clearInterval(t)
  }, [])
  return null
}
