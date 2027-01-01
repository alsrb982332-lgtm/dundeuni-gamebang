import { useEffect, useRef, type PointerEvent as RPE } from 'react'
import { notePointer } from '../../shared/audioBus'
import { mid } from './talk'

/* 로봇 공놀이 끌기: 손가락을 따라오다가 놓으면 drop — 한 번에 하나만. 손을 튕기듯 떼면 가던 쪽으로 조금 더 간 것으로 봄(px·py)
   거의 안 움직이고 떼면 tap (끌기 놀이에서는 끄는 방법을 보여 줌) */
export type XY = { x: number; y: number }
export type Drop = { dx: number; dy: number; /** 가던 쪽까지 더한 거리 */ px: number; py: number; vx: number; vy: number; /** 놓은 곳(화면 좌표, 공 가운데) */ at: XY; /** 가던 쪽까지 더한 곳 */ to: XY }
type On = { move?: (at: XY) => void; drop: (d: Drop) => void; tap: () => void; end?: () => void }

/** 제자리로 통통 돌아가기 */
export function goHome(el: HTMLElement | null, from: XY, quiet = false) {
  if (!el) return
  el.style.transform = ''
  if (!quiet) el.animate?.([{ transform: `translate(${from.x}px,${from.y}px)`, easing: 'ease-out' }, { transform: `translate(${-from.x * 0.06}px,${-from.y * 0.06}px)`, offset: 0.75 }, { transform: 'none' }], 380)
}
export function useGrab() {
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  return (e: RPE, el: HTMLElement | null, on: On) => {
    if (!el || stop.current || (e.pointerType === 'mouse' && e.button !== 0)) return
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, box = el.closest('button')
    el.getAnimations?.().forEach((a) => a.cancel()); el.style.transform = ''
    const c = mid(el)
    let trail: { t: number; x: number; y: number }[] = [{ t: performance.now(), x: x0, y: y0 }], far = false
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      const dx = ev.clientX - x0, dy = ev.clientY - y0, t = performance.now()
      if (!far && Math.hypot(dx, dy) < 16) return
      if (!far) { far = true; box?.setAttribute('data-held', '') }
      trail = [...trail.filter((q) => t - q.t < 120), { t, x: ev.clientX, y: ev.clientY }]
      el.style.transform = `translate3d(${dx}px,${dy}px,0) scale(1.08)`
      on.move?.({ x: c.x + dx, y: c.y + dy })
    }
    const done = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); box?.removeAttribute('data-held'); stop.current = null; on.end?.() }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      move(ev); done(); notePointer()
      if (!far) return on.tap()
      const dx = ev.clientX - x0, dy = ev.clientY - y0, a = trail[0], ms = Math.max(16, performance.now() - a.t)
      const cap = (v: number) => Math.max(-2, Math.min(2, v)), vx = cap((ev.clientX - a.x) / ms), vy = cap((ev.clientY - a.y) / ms)
      const px = dx + vx * 130, py = dy + vy * 130
      on.drop({ dx, dy, px, py, vx, vy, at: { x: c.x + dx, y: c.y + dy }, to: { x: c.x + px, y: c.y + py } })
    }
    const cancel = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const q = trail[trail.length - 1]; done(); if (far) goHome(el, { x: q.x - x0, y: q.y - y0 }) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel)
    stop.current = done
  }
}
/** 손가락 그림이 from 에서 to 로 한 번 지나감 (끄는 방법) */
export function showHand(hand: HTMLElement | null, from: XY, to: XY) {
  if (!hand?.animate) return
  const b = hand.parentElement!.getBoundingClientRect(), P = (q: XY) => `translate(${q.x - b.left - 30}px,${q.y - b.top - 10}px)`
  hand.getAnimations().forEach((a) => a.cancel())
  hand.animate([{ transform: P(from), opacity: 0 }, { transform: P(from) + ' scale(.9)', opacity: 1, offset: 0.2 }, { transform: P(to), opacity: 1, offset: 0.8 }, { transform: P(to), opacity: 0 }], { duration: 1500, easing: 'ease-in-out' })
}
