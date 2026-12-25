import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { registerSW } from 'virtual:pwa-register'

/* 업데이트 안전
   - 새 버전이 배포되면 몰래 받아 두기만 하고 (게임 중에 갑자기 새로고침하지 않음)
   - 아이가 게임방 메인(또는 시작 화면)에 있을 때 조용히 새 버전으로 바꿈 */
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null
let waiting = false
const subs = new Set<() => void>()

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh() {
      waiting = true
      /* 14차: 앱을 막 연 참(30초 안)이면 놀이 전이라 바로 새 버전으로 — 예전 버전이 오래 남지 않게 */
      if (performance.now() < 30000 && applyUpdate) { void applyUpdate(true); return }
      subs.forEach((f) => f())
    },
    onRegisteredSW(_url, reg) {
      /* 앱을 오래 켜 두는 태블릿: 1시간마다 새 버전 확인 */
      if (reg) setInterval(() => { void reg.update().catch(() => {}) }, 60 * 60 * 1000)
    },
  })
}

const SAFE = ['/', '/main']

/* 14차: 새 버전이 자리 잡으면(controllerchange) — 막 연 참이거나 메인이면 바로 새로고침, 놀이 중이면 메인에 올 때 */
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const had = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return /* 처음 설치 — 이미 새 버전 화면 */
    const p = (location.hash.replace(/^#/, '') || '/').split('?')[0]
    if (performance.now() < 30000 || SAFE.includes(p)) location.reload()
    else { waiting = true; applyUpdate = async () => { location.reload() }; subs.forEach((f) => f()) }
  })
}

export function UpdateWatcher() {
  const { pathname } = useLocation()
  const [ready, setReady] = useState(waiting)
  useEffect(() => {
    const f = () => setReady(true)
    subs.add(f)
    return () => { subs.delete(f) }
  }, [])
  useEffect(() => {
    if (ready && SAFE.includes(pathname) && applyUpdate) void applyUpdate(true)
  }, [ready, pathname])
  return null
}

/* 14차: 새 버전으로 바뀌어 예전 코드 조각을 못 받으면 한 번만 새로고침 (빈 화면 방지) */
if (typeof window !== 'undefined') {
  /* 잘 열렸으면 다음 배포 때 다시 한 번 새로고침할 수 있게 */
  setTimeout(() => { try { sessionStorage.removeItem('dd-reload-once') } catch { /* 무시 */ } }, 20000)
  window.addEventListener('vite:preloadError', (e) => {
    const k = 'dd-reload-once'
    if (sessionStorage.getItem(k)) return
    sessionStorage.setItem(k, '1')
    e.preventDefault()
    location.reload()
  })
}
