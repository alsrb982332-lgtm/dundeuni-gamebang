import { createStore } from '../storage'
import { settingsStore } from '../settings'
import {
  alphaOf, COLORS, DPR_MAX, judgeRun, makeParticles, qualityOf, scaleOf, spawnCount, stepParticle,
  type FxType, type P, type Quality, type Sprite,
} from './core'

/* 공통 이펙트 모듈 — 게임방 모든 축하·반짝 효과는 여기서 (앱개선 개발서 A-3, 2026-12-06)
   - 화면 맨 위 오버레이 캔버스 「1장」을 계속 다시 씀 (이펙트마다 새로 만들지 않음)
   - requestAnimationFrame 루프 「1개」: 파티클이 다 사라지면 멈춤, 화면이 안 보이면 멈춤
   - 파티클 모양은 처음 한 번 작은 캔버스에 그려 두고(스프라이트) 찍기만 함 → 그림자·흐림 없음
   - 완료 판정과 같은 프레임에 몰리지 않게 「다음 프레임」에 시작
   - 자동 품질: 느린 프레임이 쌓이면 한 단계 낮추고 이 기기에 저장 (dundeuni:fx) */

export type { FxType, Quality } from './core'
export type FxLevel = 'auto' | Quality

type Q = { version: 1; auto: Quality; slowMs: number }
export const fxStore = createStore<Q>('fx', { version: 1, auto: 'high', slowMs: 0 })

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const fxQuality = (): Quality => qualityOf((settingsStore.get().fxLevel ?? 'auto') as FxLevel, fxStore.get().auto, reduced())

/* ---------- 스프라이트 (모양 × 색, 처음 쓸 때 한 번만 그림) ---------- */
const SP = 32 // 스프라이트 한 칸 (CSS px)
const sprites = new Map<string, HTMLCanvasElement>()
function sprite(kind: Sprite, color: number, dpr: number): HTMLCanvasElement {
  const key = kind + color + '@' + dpr
  const hit = sprites.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = SP * dpr
  const g = c.getContext('2d')!
  g.scale(dpr, dpr)
  g.translate(SP / 2, SP / 2)
  const col = COLORS[color % COLORS.length]
  g.fillStyle = col
  g.strokeStyle = col
  switch (kind) {
    case 'rect': g.fillRect(-6, -9, 12, 18); break
    case 'star': {
      g.beginPath()
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
      g.closePath(); g.fill()
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(-3, -3, 3, 0, 7); g.fill()
      break
    }
    case 'heart':
      g.beginPath(); g.moveTo(0, 12)
      g.bezierCurveTo(-16, 2, -12, -13, 0, -5); g.bezierCurveTo(12, -13, 16, 2, 0, 12); g.fill()
      break
    case 'ring':
      g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.stroke()
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-5, -5, 3, 0, 7); g.fill()
      break
    case 'twinkle':
      g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(2, -2, 14, 0); g.quadraticCurveTo(2, 2, 0, 14); g.quadraticCurveTo(-2, 2, -14, 0); g.quadraticCurveTo(-2, -2, 0, -14); g.fill()
      break
    case 'drop':
      g.fillStyle = '#8FD3FF'; g.beginPath(); g.arc(0, 2, 7, 0, 7); g.fill()
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(-2, 0, 2, 0, 7); g.fill()
      break
    case 'dot': g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); break
    case 'petal': g.fillStyle = '#FFC0D9'; g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, 7); g.fill(); break
    case 'leaf': g.fillStyle = color % 2 ? '#F7C64A' : '#F4A04E'; g.beginPath(); g.ellipse(0, 0, 12, 6, 0.4, 0, 7); g.fill(); break
  }
  sprites.set(key, c)
  return c
}

/* ---------- 캔버스 1장 + 루프 1개 ---------- */
let cv: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let W = 0, H = 0, dpr = 1
let parts: P[] = []
let raf = 0
let last = 0
let runStart = 0, runFrames = 0
let pending = 0

function ensure() {
  if (cv && cv.isConnected) return
  cv = document.createElement('canvas')
  cv.setAttribute('aria-hidden', 'true')
  Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', zIndex: '80', pointerEvents: 'none', display: 'none', contain: 'strict' })
  document.body.appendChild(cv)
  ctx = cv.getContext('2d')
  resize()
}
function resize() {
  if (!cv) return
  dpr = Math.min(DPR_MAX, devicePixelRatio || 1, fxQuality() === 'low' ? 1 : DPR_MAX)
  W = innerWidth; H = innerHeight
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
}
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => { if (cv) resize() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll() })
}

function frame(now: number) {
  raf = 0
  if (!ctx || !cv) return
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  runFrames++
  parts = parts.filter((p) => stepParticle(p, dt))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, cv.width, cv.height)
  const flutter = (s: Sprite) => s === 'rect' || s === 'petal' || s === 'leaf'
  for (const p of parts) {
    const img = sprite(p.sprite, p.color, dpr)
    const sc = scaleOf(p)
    const sx = sc, sy = flutter(p.sprite) ? sc * Math.cos(p.flip) : sc
    const c = Math.cos(p.rot), s = Math.sin(p.rot)
    ctx.globalAlpha = alphaOf(p)
    ctx.setTransform(c * sx * dpr, s * sx * dpr, -s * sy * dpr, c * sy * dpr, p.x * dpr, p.y * dpr)
    ctx.drawImage(img, -SP / 2, -SP / 2, SP, SP)
  }
  ctx.globalAlpha = 1
  if (parts.length || pending) raf = requestAnimationFrame(frame)
  else finishRun(now)
}
function finishRun(now: number) {
  if (cv) cv.style.display = 'none'
  const ms = now - runStart
  if (runFrames > 5 && ms > 200) {
    const st = fxStore.get()
    const r = judgeRun({ slowMs: st.slowMs, q: st.auto }, ms / runFrames, ms)
    if (r.changed || Math.abs(r.slowMs - st.slowMs) > 50) fxStore.set({ ...st, auto: r.q, slowMs: r.slowMs })
    if (r.changed) resize()
  }
}
function stopAll() {
  parts = []
  pending = 0
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  if (ctx && cv) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none' }
}

type Origin = { x: number; y: number } | Element | null | undefined
const originOf = (o: Origin) => {
  if (!o) return { x: innerWidth / 2, y: innerHeight * 0.42 }
  if ('getBoundingClientRect' in o) { const r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
  return o
}

/** 이펙트 띄우기 (소리 없음). 다음 프레임에 시작해서 완료 판정과 같은 프레임에 몰리지 않음 */
export function burst(type: FxType = 'confetti', opts: { origin?: Origin; big?: boolean } = {}) {
  if (typeof document === 'undefined' || document.hidden) return
  ensure()
  pending++
  requestAnimationFrame(() => {
    pending = Math.max(0, pending - 1)
    if (!cv) return
    const q = fxQuality()
    const n = spawnCount(q, !!opts.big, parts.length)
    if (n) {
      if (!parts.length) { runStart = performance.now(); runFrames = 0 }
      parts.push(...makeParticles(type, n, originOf(opts.origin), W, H, !!opts.big))
    }
    if (parts.length && !raf) { cv.style.display = 'block'; last = performance.now(); raf = requestAnimationFrame(frame) }
  })
}

/** 지금 화면에 있는 파티클 수 (점검·시험용) */
export const aliveCount = () => parts.length

/** 무거운 일(기록 저장 등)은 한가할 때 — 지원 안 하면 setTimeout, 최대 1초 기다림 (완료 순간에 몰리지 않게) */
export function whenIdle(fn: () => void) {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) window.requestIdleCallback(() => fn(), { timeout: 1000 })
  else setTimeout(fn, 200)
}
