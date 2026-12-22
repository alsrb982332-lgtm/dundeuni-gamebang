import { useSyncExternalStore } from 'react'

/* 21차 (2026-12-22): 태블릿을 가로로 눕혔나? — CSS 만으로 안 되는 배치(퍼즐 조각 칸 자리 등)에 씀
   CSS 의 @media (orientation: landscape) 와 같은 기준 (너비 > 높이) */
const Q = '(orientation: landscape)'
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(Q) : null

export const isLandscape = () => !!mq?.matches

function subscribe(f: () => void) {
  if (!mq) return () => {}
  mq.addEventListener?.('change', f)
  return () => mq.removeEventListener?.('change', f)
}

export const useLandscape = () => useSyncExternalStore(subscribe, isLandscape, () => false)
