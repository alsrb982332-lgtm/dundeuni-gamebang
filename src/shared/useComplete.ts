import { useCallback, useEffect, useRef } from 'react'
import { celebrate } from './fx'
import { whenIdle, type FxType } from './effects'
import { premadeURL, textKey } from './useVoice'

/* 19차 A-4: 공통 완료 훅 — 새 게임은 이것만 부르면 렉 규칙이 저절로 지켜짐
   완료 판정 → (다음 프레임) 공통 이펙트 → 300ms 뒤 목소리 → 저장 같은 무거운 일은 한가할 때(requestIdleCallback)
   완료 화면에 나올 그림·목소리는 문제를 푸는 동안 prepare() 로 미리 (완료 순간에 처음 불러오지 않게) */

export type CompleteOpts = {
  type?: FxType
  origin?: { x: number; y: number } | Element | null
  big?: boolean
  sound?: boolean | 'clap'
  /** 300ms 뒤에 할 말 */
  say?: () => unknown
  /** 한가할 때 할 저장 */
  save?: () => void
}

export function complete(o: CompleteOpts = {}) {
  celebrate(o.type ?? 'confetti', { origin: o.origin, big: o.big ?? true, sound: o.sound ?? 'clap' })
  const timers: number[] = []
  if (o.say) timers.push(window.setTimeout(() => { try { void o.say?.() } catch { /* 무시 */ } }, 300))
  if (o.save) whenIdle(o.save)
  return () => timers.forEach((t) => clearTimeout(t))
}

const ready = new Set<string>()
/** 완료 화면 그림(img.decode)과 고급 목소리 파일(캐시 데우기)을 미리 준비 */
export function prepare(p: { images?: string[]; lines?: string[]; lang?: string }) {
  for (const src of p.images ?? []) {
    if (!src || ready.has(src)) continue
    ready.add(src)
    const img = new Image(); img.src = src
    void img.decode?.().catch(() => undefined)
  }
  for (const t of p.lines ?? []) {
    const url = premadeURL(textKey(t, p.lang ?? 'ko-KR'))
    if (!url || ready.has(url)) continue
    ready.add(url)
    void fetch(url).catch(() => undefined)
  }
}

/** 화면이 사라지면 예약한 말도 취소되는 완료 함수 */
export function useComplete() {
  const cancels = useRef<(() => void)[]>([])
  useEffect(() => () => { cancels.current.forEach((c) => c()) }, [])
  return useCallback((o: CompleteOpts = {}) => { cancels.current.push(complete(o)) }, [])
}
