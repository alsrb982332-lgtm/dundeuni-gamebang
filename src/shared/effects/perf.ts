/* 19차 A-5: 개발·점검용 긴 작업 기록 (?perf=1)
   주소 끝에 ?perf=1 을 붙여 열면 50ms 넘는 일(Long Task)을 화면 왼쪽 아래에 「게임 이름 · 시간」으로 기록. ?perf=0 으로 끔 (이 탭에서만 기억)
   평소 아이 화면에는 안 보임 */
const KEY = 'dundeuni:perf'

export function startPerfLog() {
  if (typeof window === 'undefined') return
  const m = location.href.match(/[?&]perf=([01])/)
  try {
    if (m) sessionStorage.setItem(KEY, m[1])
    if (sessionStorage.getItem(KEY) !== '1') return
  } catch { if (!m || m[1] !== '1') return }
  if (typeof PerformanceObserver === 'undefined') return
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  Object.assign(el.style, {
    position: 'fixed', left: '6px', bottom: '6px', zIndex: '9999', pointerEvents: 'none', maxWidth: '60vw',
    font: '12px/1.35 monospace', color: '#fff', background: 'rgba(31,42,68,.78)', padding: '4px 8px', borderRadius: '8px', whiteSpace: 'pre',
  })
  el.textContent = '긴 작업 기록 (50ms 넘음): 없음'
  document.body.appendChild(el)
  const log: string[] = []
  const where = () => decodeURIComponent((location.hash.match(/#\/play\/([^/?]+)/) || [])[1] || location.hash.replace(/^#\/?/, '') || '첫 화면')
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.duration <= 50) continue
        const t = new Date()
        log.unshift(`${t.toTimeString().slice(0, 8)} ${where()} ${Math.round(e.duration)}ms`)
      }
      log.length = Math.min(log.length, 8)
      el.textContent = '긴 작업 기록 (50ms 넘음)\n' + (log.join('\n') || '없음')
      el.style.background = log.length ? 'rgba(200,90,60,.85)' : 'rgba(31,42,68,.78)'
    }).observe({ type: 'longtask', buffered: false })
  } catch { el.textContent = '이 브라우저는 긴 작업 기록을 지원하지 않아요' }
}
