import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { startUpdates, tryApply } from './update'

/* 새 버전 확인·바꾸기 (규칙은 update.ts) — 메인이나 시작 화면에 오면 기다리던 새 버전으로 */
startUpdates()
export function UpdateWatcher() {
  const { pathname } = useLocation()
  useEffect(() => { tryApply(pathname) }, [pathname])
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
    sessionStorage.setItem('dd-auto-reload', '1')
    location.reload()
  })
}
