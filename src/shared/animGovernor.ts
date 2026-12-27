import { onVoice, voiceActive } from './audioBus'

/* 14차 A-3: 가만히 있어도 움직이는 것 줄이기 (형 방)
   - 화면마다 무한 반복 애니메이션이 7~18개 → 한 화면에 3개까지만 움직이고 나머지는 그 자리에 멈춤
     (먼저: data-keep-anim 표시가 있는 것 — 듣기 버튼·든든이 숨쉬기 / 다음: 화면에 보이는 것 중 위에서부터)
   - 말하는 동안에는 배경 장식도 멈춤 (data-keep-anim 만 움직임)
   - 움직이는 그림에 걸린 그림자·흐림 필터(drop-shadow·blur)는 뺌 (매 프레임 다시 그리는 비싼 일)
   - 게임방 문서 + 1단계 복사본(iframe) 문서 모두. 화면이 바뀔 때만 다시 셈 (0.4초 모아서) */
const MAX = 3
/* 21차 1-4: 놀이에 꼭 필요한 움직임은 data-anim-scope 안에 — 먼저 움직이고 말하는 동안에도 안 멈춤 (스티커처럼 여럿이면 12개까지, 느린 태블릿은 8개).
   그동안 다른 배경 장식은 모두 멈춤. 묶음 하나 = 가장 가까운 [data-u] (없으면 움직이는 것 하나) */
let unitMax = 12
let measured = false
function measure() {
  if (measured) return
  measured = true
  let n = 0, t0 = 0
  const step = (t: number) => { if (!t0) t0 = t; n++; if (t - t0 < 1500) requestAnimationFrame(step); else if (n / ((t - t0) / 1000) < 24 && !document.hidden) { unitMax = 8; scheduleGovern(0) } else measured = document.hidden ? false : true }
  requestAnimationFrame(step)
}
const ours = new WeakSet<Animation>()
let timer = 0

function infinite(a: Animation) {
  try { return a.effect?.getTiming().iterations === Infinity } catch { return false }
}
function targetOf(a: Animation): Element | null {
  const t = (a.effect as KeyframeEffect | null)?.target
  return t instanceof Element ? t : null
}
function visible(el: Element, w: Window) {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < w.innerHeight && r.left < w.innerWidth
}

function govern(doc: Document) {
  const w = doc.defaultView
  if (!w || typeof doc.getAnimations !== 'function') return
  const list = doc.getAnimations().filter(infinite)
  if (!list.length) return
  const talking = voiceActive()
  const keep: Animation[] = []
  const units = new Set<Element>()
  for (const a of list) {
    const el = targetOf(a)
    if (!el?.closest('[data-anim-scope]') || !visible(el, w)) continue
    const u = el.closest('[data-u]') ?? el
    if (!units.has(u) && units.size >= unitMax) continue
    units.add(u); keep.push(a)
  }
  const scoped = keep.length > 0
  if (scoped) measure()
  const pinned = list.filter((a) => targetOf(a)?.closest('[data-keep-anim]'))
  if (!scoped) for (const a of pinned) if (keep.length < MAX) keep.push(a)
  if (!talking && !scoped) {
    for (const a of list) {
      if (keep.length >= MAX) break
      if (keep.includes(a)) continue
      const el = targetOf(a)
      if (el && visible(el, w)) keep.push(a)
    }
  }
  for (const a of list) {
    if (keep.includes(a)) {
      if (ours.has(a) && a.playState === 'paused') { a.play(); ours.delete(a) }
      const el = targetOf(a) as HTMLElement | null
      if (el && el.style) {
        const cs = w.getComputedStyle(el)
        if (/drop-shadow|blur/.test(cs.filter)) el.style.filter = 'none'
        const bf = (cs as CSSStyleDeclaration & { backdropFilter?: string }).backdropFilter
        if (bf && bf !== 'none') el.style.setProperty('backdrop-filter', 'none')
      }
    } else if (a.playState === 'running') { a.pause(); ours.add(a) }
  }
}

function runAll() {
  timer = 0
  govern(document)
  for (const f of Array.from(document.querySelectorAll('iframe'))) {
    try { if (f.contentDocument) govern(f.contentDocument) } catch { /* 다른 출처 */ }
  }
}
export function scheduleGovern(ms = 400) {
  if (timer) return
  timer = window.setTimeout(runAll, ms)
}

export function installAnimGovernor() {
  if (typeof window === 'undefined' || typeof document.getAnimations !== 'function') return
  new MutationObserver(() => scheduleGovern()).observe(document.body, { childList: true, subtree: true })
  window.addEventListener('hashchange', () => scheduleGovern(300))
  onVoice(() => scheduleGovern(60))
  /* iframe 안 화면이 바뀌는 것도 (1단계 복사본) — 1.5초마다 가볍게 */
  setInterval(() => { if (!document.hidden && document.querySelector('iframe')) scheduleGovern(0) }, 1500)
  scheduleGovern(800)
}
