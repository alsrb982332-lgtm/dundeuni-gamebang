import { useEffect, useRef, useState } from 'react'
import { kidConfig } from '../kidConfig'
import { isHeld, onPointer, withAuto } from '../audioBus'

/* 17차 2장: 가만히 있을 때 — 6초에 한 번 더 말하고(1), 12초에 손가락 시범(2). 무엇이든 누르면 처음부터. key 가 바뀌어도 처음부터 */
export function useIdle(on: (n: 1 | 2) => void, key: unknown[], active = true): 0 | 1 | 2 {
  const [n, setN] = useState<0 | 1 | 2>(0)
  const f = useRef(on)
  f.current = on
  useEffect(() => {
    setN(0)
    if (!active) return
    let at = Date.now(), s = 0
    const off = onPointer(() => { at = Date.now(); if (s) { s = 0; setN(0) } })
    const t = setInterval(() => {
      if (isHeld()) { at = Date.now(); return } /* 쉬는 시간 같은 창이 떠 있으면 처음부터 다시 셈 */
      const d = Date.now() - at, step = kidConfig().coach.idleMs
      if (s < 1 && d > step) { s = 1; setN(1); withAuto('idle', () => f.current(1)) } else if (s < 2 && d > step * 2) { s = 2; setN(2); withAuto('idle', () => f.current(2)) }
    }, 500)
    return () => { off(); clearInterval(t) }
  }, [...key, active]) // eslint-disable-line react-hooks/exhaustive-deps
  return n
}
