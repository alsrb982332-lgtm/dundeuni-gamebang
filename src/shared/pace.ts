import { useEffect } from 'react'
import { lastPressed, setKeepVoice } from './audioBus'
import { kidConfig } from './kidConfig'
import { koToo } from './heardWords'
import { settingsStore } from './settings'

/* 25번 1-3: 누르는 간격 — 낱말이 끝까지 나온 뒤에 다음 것이 눌림 (상상도화지·괴물 연구소·문장 기차가 같이 씀)
   - open() 이 false 인 동안 누른 것은 버림 (모아 두지 않음)
   - hold(말) : 말이 끝나고 tailMs 뒤, 적어도 minMs, 길어도 maxMs 에 풀림 (소리가 없거나 늦어도 여기서 풀림)
   - 같이 쓰는 카드에는 data-paced. 누른 카드만 통통 + 둘레 고리, 나머지는 흐려짐 (base.css). React 를 다시 그리지 않게 html 에 표시만 함 */
let token = 0
let locked = false
let me: Element | null = null
let ring: SVGSVGElement | null = null

export function paceMs() {
  const c = kidConfig().pace
  return { min: settingsStore.get().paceMs ?? c.minMs, tail: c.tailMs, max: koToo() ? Math.max(c.maxMs, 4000) : c.maxMs }
}
export const paceOpen = () => !locked

function drawRing(el: Element, ms: number) {
  const r = el.getBoundingClientRect()
  if (!r.width) return
  const w = r.width + 10, h = r.height + 10, rad = Math.min(34, w / 2, h / 2)
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('class', 'dd-pace-ring'); s.setAttribute('width', String(w)); s.setAttribute('height', String(h)); s.setAttribute('aria-hidden', 'true')
  s.style.left = r.left - 5 + 'px'; s.style.top = r.top - 5 + 'px'
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  for (const [k, v] of Object.entries({ x: 4, y: 4, width: w - 8, height: h - 8, rx: rad, pathLength: 1 })) p.setAttribute(k, String(v))
  s.append(p); document.body.append(s); ring = s
  p.animate?.([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, fill: 'forwards' })
}
export function paceFree() {
  token++; locked = false; setKeepVoice(false)
  if (typeof document === 'undefined') return
  delete document.documentElement.dataset.pace
  me?.removeAttribute('data-pace-me'); me = null
  ring?.remove(); ring = null
}
/** 이 말이 끝날 때까지 다음 누름을 막음. 같은 약속을 돌려줌 */
export function paceHold(p: Promise<unknown> | null | undefined, o: { board?: boolean; guess?: number } = {}): Promise<void> {
  paceFree()
  const my = token, { min, tail, max } = paceMs(), t0 = performance.now()
  locked = true; setKeepVoice(true)
  const said = Promise.resolve(p).then(() => undefined, () => undefined)
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.pace = 'on'
    me = o.board ? null : lastPressed()?.closest?.('[data-paced]') ?? null
    if (me) { me.setAttribute('data-pace-me', ''); drawRing(me, Math.min(max, Math.max(min, o.guess ?? min))) }
  }
  const free = () => { if (my === token) paceFree() }
  setTimeout(free, max)
  void said.then(() => setTimeout(free, Math.max(tail, min - (performance.now() - t0))))
  return said
}
/** 화면을 나가면 풀어 줌 */
export function usePace() {
  useEffect(() => () => paceFree(), [])
  return PACE
}
const PACE = { open: paceOpen, hold: paceHold }
