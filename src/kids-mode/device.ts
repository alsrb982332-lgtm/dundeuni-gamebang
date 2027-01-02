/* 기기 판별 + 전체 화면 + 화면 꺼짐 방지 */

export type DeviceKind = 'android' | 'ipad' | 'iphone' | 'other'

export function deviceKind(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints || 0): DeviceKind {
  if (/android/i.test(ua)) return 'android'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ipad' // 아이패드OS 는 맥처럼 보임
  if (/iPhone|iPod/.test(ua)) return 'iphone'
  return 'other'
}

export const isStandalone = () =>
  matchMedia('(display-mode: fullscreen)').matches ||
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** 전체 화면 요청 — 사람이 화면을 누를 때만 됨 (안드로이드 크롬·삼성 인터넷, 아이패드 사파리)
    아이폰은 지원 안 함 → 홈 화면에 추가로 해결. 홈 화면 앱으로 열었으면 이미 꽉 찬 화면이라 안 함 */
export function requestAppFullscreen() {
  try {
    if (deviceKind() === 'iphone' || isStandalone()) return
    const d = document as Document & { webkitFullscreenElement?: Element | null }
    if (d.fullscreenElement || d.webkitFullscreenElement) return
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
    if (el.requestFullscreen) void el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
    else el.webkitRequestFullscreen?.()
  } catch { /* 무시 */ }
}

/** 화면 어디를 눌러도 전체 화면으로 (처음 켤 때·뒤로 가기로 풀렸을 때 다시). 게임 iframe 문서에도 붙임 */
export function installAutoFullscreen(doc: Document = document) {
  doc.addEventListener('pointerup', () => requestAppFullscreen(), true)
}

/* ---------- 화면 꺼짐 방지 (Screen Wake Lock, 지원 기기만) ---------- */
let sentinel: WakeLockSentinel | null = null
let want = false
const holds = new Set<string>()
/** 놀이 말고 다른 까닭(소리 받기)으로 화면을 켜 둠 — 까닭이 하나라도 남아 있으면 켜져 있음 */
export const holdAwake = (why: string, on: boolean) => { if (on) holds.add(why); else holds.delete(why); return apply(holds.size > 0) }
export const keepAwake = (on: boolean) => holdAwake('play', on)

async function apply(on: boolean) {
  want = on
  try {
    if (on) {
      if (sentinel || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return
      sentinel = await navigator.wakeLock.request('screen')
      sentinel.addEventListener('release', () => { sentinel = null })
    } else if (sentinel) {
      const s = sentinel
      sentinel = null
      await s.release()
    }
  } catch { /* 배터리 절약 모드 등: 무시 */ }
}

if (typeof document !== 'undefined') {
  /* 다른 앱에 갔다 오면 다시 켬 */
  document.addEventListener('visibilitychange', () => { if (want && document.visibilityState === 'visible') void apply(true) })
}
