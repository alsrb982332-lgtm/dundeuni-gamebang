/* 개발·점검용 fps 표시 (앱개선 개발서 A-4)
   주소 끝에 ?fps=1 을 붙여 열면 화면 오른쪽 아래 구석에 초당 화면 수(fps)와 가장 느린 프레임(ms)이 나옴.
   배포 버전에서도 동작 · 평소 아이 화면에는 안 보임 · ?fps=0 으로 끔 (이 탭에서만 기억) */
const KEY = 'dundeuni:fps'

export function startFpsMeter() {
  if (typeof window === 'undefined') return
  const m = location.href.match(/[?&]fps=([01])/)
  try {
    if (m) sessionStorage.setItem(KEY, m[1])
    if (sessionStorage.getItem(KEY) !== '1') return
  } catch { if (!m || m[1] !== '1') return }
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  Object.assign(el.style, {
    position: 'fixed', right: '6px', bottom: '6px', zIndex: '9999', pointerEvents: 'none',
    font: '13px/1.3 monospace', color: '#fff', background: 'rgba(31,42,68,.75)', padding: '3px 7px', borderRadius: '8px',
  })
  document.body.appendChild(el)
  let frames = 0, worst = 0, t0 = performance.now(), last = t0, longTasks = 0
  try {
    new PerformanceObserver((l) => { longTasks += l.getEntries().filter((e) => e.duration > 50).length }).observe({ type: 'longtask', buffered: false })
  } catch { /* 지원 안 하는 브라우저 */ }
  const tick = (now: number) => {
    frames++
    worst = Math.max(worst, now - last)
    last = now
    if (now - t0 >= 1000) {
      const fps = Math.round((frames * 1000) / (now - t0))
      el.textContent = `${fps} fps · 최장 ${Math.round(worst)}ms · 긴 작업 ${longTasks}`
      el.style.background = fps < 30 ? 'rgba(200,90,60,.85)' : 'rgba(31,42,68,.75)'
      frames = 0; worst = 0; t0 = now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
