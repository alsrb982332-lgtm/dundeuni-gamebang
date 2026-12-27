import { useSyncExternalStore } from 'react'
import { flushStores } from '../shared/storage'

/* 새 버전 받기 (17차에서 새로 만듦 — 규칙은 여기 한 곳)
   ① 확인: 앱을 열 때 · 화면으로 돌아올 때(탭 전환·화면 켜기·뒤로 가기·인터넷 다시 연결) · 30분마다
      → 저장하지 않는 작은 파일 version.json 을 읽어 지금 돌아가는 것과 비교
   ② 받기: 서비스 워커가 새 파일을 모두 받아 자리 잡으면(controllerchange) 준비 끝
   ③ 바꾸기: 시작·메인 화면이면 바로 새로고침 1번, 놀이 중이면 메인으로 돌아왔을 때
      같은 버전으로는 두 번 새로고침하지 않음 + 20초 안에 또 하지 않음 (무한 새로고침 방지)
   아이 기록(localStorage·IndexedDB)과 받아 둔 소리·그림 캐시는 건드리지 않음 */
export type Ver = { id: string; at: string }
export const NOW_VER: Ver = { id: __BUILD_ID__, at: __BUILD_AT__ }
export const SAFE = ['/', '/main']
type Phase = 'idle' | 'checking' | 'same' | 'getting' | 'ready' | 'offline'
type State = { phase: Phase; latest: Ver | null; checkedAt: number }

let state: State = { phase: 'idle', latest: null, checkedAt: 0 }
const subs = new Set<() => void>()
const put = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useUpdate = () => useSyncExternalStore(sub, () => state, () => state)

const KEY = 'dd-updated'
type Mark = { to: string[]; at: number }
/** 이 버전으로 새로고침해도 되는가 (한 버전에 한 번 · 20초에 한 번) — 시험하려고 순수 함수로 */
export function mayReload(mark: Mark | null, to: string, now: number): boolean {
  if (!mark) return true
  return !mark.to.includes(to) && now - mark.at > 20000
}
const readMark = (): Mark | null => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') as Mark | null } catch { return null } }
function reloadOnce(to: string): boolean {
  const m = readMark(), now = Date.now()
  if (!mayReload(m, to, now)) return false
  try { sessionStorage.setItem(KEY, JSON.stringify({ to: [...(m?.to ?? []), to].slice(-20), at: now })) } catch { return false /* 표시를 못 남기면 새로고침하지 않음 */ }
  flushStores()
  try { sessionStorage.setItem('dd-auto-reload', '1') } catch { /* 무시 */ } /* 18차 12번: 저절로 새로고침한 뒤엔 누르기 전까지 조용히 */
  location.reload()
  return true
}

const on = typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD
const here = () => (location.hash.replace(/^#/, '') || '/').split('?')[0]
let reg: ServiceWorkerRegistration | null = null
let swNew = false
let gettingSince = 0

/** 지금 바꿔도 되면 바꿈 (시작·메인 화면에서만) */
export function tryApply(path = here()) {
  if (!on || !SAFE.includes(path)) return
  const to = state.latest?.id ?? 'sw'
  if (swNew) { reloadOnce(to + ':sw'); return }
  /* 새 파일 받기가 자꾸 실패하면(1분) 입구 화면만이라도 새 것으로 — sw-nav.js 가 인터넷에서 먼저 받음 */
  if (state.phase === 'getting' && gettingSince && Date.now() - gettingSince > 60000) reloadOnce(to + ':net')
}
export async function readLatest(): Promise<Ver | null> {
  try {
    const c = typeof AbortController === 'function' ? new AbortController() : null
    const t = setTimeout(() => c?.abort(), 6000)
    const r = await fetch(import.meta.env.BASE_URL + 'version.json?t=' + Date.now(), { cache: 'no-store', signal: c?.signal })
    clearTimeout(t)
    const v = r.ok ? ((await r.json()) as Ver) : null
    return v && typeof v.id === 'string' ? v : null
  } catch { return null }
}
let busy: Promise<void> | null = null
export function checkUpdate(): Promise<void> {
  if (!on) return Promise.resolve()
  busy ??= (async () => {
    if (state.phase !== 'getting' && state.phase !== 'ready') put({ phase: 'checking' })
    const v = await readLatest()
    if (!v) { if (state.phase === 'checking') put({ phase: 'offline', checkedAt: Date.now() }); return }
    void reg?.update().catch(() => {})
    /* 화면이 이미 새 버전(인터넷에서 먼저 받은 것)이면 저장본이 뒤따라 바뀐 것뿐 — 새로고침할 까닭이 없음 */
    if (v.id === NOW_VER.id) swNew = false
    if (swNew) put({ phase: 'ready', latest: v, checkedAt: Date.now() })
    else if (v.id === NOW_VER.id) { gettingSince = 0; put({ phase: 'same', latest: v, checkedAt: Date.now() }) }
    else { gettingSince ||= Date.now(); put({ phase: 'getting', latest: v, checkedAt: Date.now() }) }
    tryApply()
  })().finally(() => { busy = null })
  return busy
}
/** 부모 설정 「지금 업데이트」: 새 것이 있으면 다 받을 때까지(30초까지) 기다렸다가 새로고침 */
export async function updateNow(): Promise<'same' | 'offline' | 'reload'> {
  await checkUpdate()
  if (state.phase === 'offline') return 'offline'
  if (state.phase === 'same' && !swNew) return 'same'
  for (let i = 0; i < 60 && !swNew; i++) await new Promise((r) => setTimeout(r, 500))
  flushStores()
  location.reload()
  return 'reload'
}

let started = false
export function startUpdates() {
  if (!on || started) return
  started = true
  ;(window as unknown as { __ddVer?: string }).__ddVer = NOW_VER.id /* 점검용 (npm run check:update) */
  /* 저장해 둔 화면으로 연 표시(?saved)는 지움 — 다음에 열 때는 다시 새 것부터 */
  if (/[?&]saved/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.hash)
  const had = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had && !swNew && state.phase !== 'getting') return /* 처음 설치 — 이미 새 버전 화면 */
    swNew = true
    ;(window as unknown as { __ddSw?: number }).__ddSw = Date.now()
    /* 지금 화면이 새 것인지 한 번 더 확인한 뒤에 (하던 확인이 있으면 끝나고) 바꿈. 확인을 못 하면 바꿈 */
    void (busy ?? Promise.resolve()).then(() => checkUpdate()).then(() => { if (swNew) { put({ phase: 'ready' }); tryApply() } })
  })
  const go = () => {
    /* updateViaCache none: sw.js 와 sw-nav.js 를 브라우저 저장본이 아니라 늘 서버에서 비교 */
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })
      .then((r) => { reg = r }).catch(() => {}).finally(() => { void checkUpdate() })
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true })
  let last = 0
  const back = () => { if (document.hidden || Date.now() - last < 3000) return; last = Date.now(); void checkUpdate() }
  document.addEventListener('visibilitychange', back)
  window.addEventListener('pageshow', (e) => { if (e.persisted) back() })
  window.addEventListener('focus', back)
  window.addEventListener('online', back)
  setInterval(() => { if (!document.hidden) void checkUpdate() }, 30 * 60 * 1000)
  setInterval(() => { if (state.phase === 'getting') tryApply() }, 10000)
}
