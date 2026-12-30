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

/* ---------- 스프라이트 (모양 × 색, 처음 쓸 때 한 번만 그림) ----------
   19차 B: 납작한 도형 → 그라디언트·빛 번짐·하이라이트가 있는 그림 조각. 빛 번짐(shadowBlur)은 이 한 번만 그리고
   매 프레임엔 찍기만 하므로 렉 규칙(움직이는 흐림·그림자 없음) 그대로 */
const SP = 64 // 스프라이트 한 칸 (CSS px) — 빛 번짐 자리까지
const sprites = new Map<string, HTMLCanvasElement>()
const mixC = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const x = p(a), y = p(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const lite = (c: string, t = 0.55) => mixC(c, '#ffffff', t)
const deep = (c: string, t = 0.28) => mixC(c, '#3a2a55', t)
function starPath(g: CanvasRenderingContext2D, R: number, r: number, round = 0.32) {
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r : R, a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr
    if (!i) g.moveTo(x, y)
    else { const pa = ((i - 0.5) / 10) * Math.PI * 2 - Math.PI / 2, pr = (i % 2 ? R : r) * (1 - round * 0.15); g.quadraticCurveTo(Math.cos(pa) * pr * 0.92, Math.sin(pa) * pr * 0.92, x, y) }
  }
  g.closePath()
}
function heartPath(g: CanvasRenderingContext2D, k = 1) {
  g.beginPath(); g.moveTo(0, 13 * k)
  g.bezierCurveTo(-18 * k, 1 * k, -13 * k, -15 * k, 0, -6 * k); g.bezierCurveTo(13 * k, -15 * k, 18 * k, 1 * k, 0, 13 * k); g.closePath()
}
function glow(g: CanvasRenderingContext2D, col: string, r: number, a = 0.55) {
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, r)
  rg.addColorStop(0, col.length === 7 ? col + Math.round(a * 255).toString(16).padStart(2, '0') : col); rg.addColorStop(1, col.length === 7 ? col + '00' : 'rgba(255,255,255,0)')
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
}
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
  const lin = (y0: number, y1: number, a: string, b: string, m?: string) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); if (m) l.addColorStop(0.5, m); l.addColorStop(1, b); return l }
  g.lineJoin = 'round'; g.lineCap = 'round'
  switch (kind) {
    case 'rect': { /* 종이 색종이: 둥근 모서리 + 위 밝게 + 반짝 띠 */
      g.fillStyle = lin(-10, 10, lite(col, 0.35), deep(col, 0.12), col)
      g.beginPath(); g.roundRect(-6, -10, 12, 20, 2.5); g.fill()
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-4, -8, 3, 16)
      g.strokeStyle = deep(col, 0.25); g.lineWidth = 0.8; g.beginPath(); g.roundRect(-6, -10, 12, 20, 2.5); g.stroke()
      break
    }
    case 'streamer': { /* 꼬불 리본 */
      g.strokeStyle = deep(col, 0.2); g.lineWidth = 6.5
      const path = () => { g.beginPath(); g.moveTo(-4, -16); g.bezierCurveTo(10, -12, -10, -4, 4, 0); g.bezierCurveTo(14, 4, -8, 10, 4, 16) }
      path(); g.stroke()
      g.strokeStyle = col; g.lineWidth = 4.5; path(); g.stroke()
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3, -15); g.bezierCurveTo(9, -11, -9, -4, 3, -1); g.stroke()
      break
    }
    case 'coin': { /* 반짝 동그라미 (스팽글) */
      const rg = g.createRadialGradient(-3, -3, 1, 0, 0, 9)
      rg.addColorStop(0, lite(col, 0.75)); rg.addColorStop(0.55, col); rg.addColorStop(1, deep(col, 0.25))
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 8.5, 0, 7); g.fill()
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-3, -3.5, 2.6, 1.6, -0.6, 0, 7); g.fill()
      break
    }
    case 'star': { /* 말랑 반짝 별 + 빛 번짐 */
      glow(g, lite(col, 0.3), 26, 0.5)
      g.shadowColor = lite(col, 0.2); g.shadowBlur = 8
      const rg = g.createRadialGradient(-3, -4, 1, 0, 0, 16)
      rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.35, lite(col, 0.45)); rg.addColorStop(1, col)
      g.fillStyle = rg; starPath(g, 15, 7); g.fill()
      g.shadowBlur = 0
      g.strokeStyle = deep(col, 0.15); g.lineWidth = 1.2; starPath(g, 15, 7); g.stroke()
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-4, -6, 3, 1.8, -0.5, 0, 7); g.fill()
      break
    }
    case 'heart': { /* 반들반들 하트 */
      glow(g, lite(col, 0.4), 24, 0.45)
      const rg = g.createRadialGradient(-5, -6, 1, 0, 0, 18)
      rg.addColorStop(0, lite(col, 0.7)); rg.addColorStop(0.5, col); rg.addColorStop(1, deep(col, 0.2))
      g.fillStyle = rg; heartPath(g); g.fill()
      g.strokeStyle = deep(col, 0.3); g.lineWidth = 1; heartPath(g); g.stroke()
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.2; g.beginPath(); g.arc(-6, -4, 4.5, 3.4, 4.6); g.stroke()
      g.fillStyle = '#fff'; g.beginPath(); g.arc(5, -6, 1.4, 0, 7); g.fill()
      break
    }
    case 'ring': { /* 무지갯빛 비눗방울 */
      const rg = g.createRadialGradient(0, 0, 8, 0, 0, 14)
      rg.addColorStop(0, 'rgba(255,255,255,0.05)'); rg.addColorStop(0.8, 'rgba(190,230,255,.35)'); rg.addColorStop(1, 'rgba(160,210,255,.7)')
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill()
      const iri = ['#FF9AD5', '#FFE27A', '#8FF0C4', '#7FC8FF', '#C39BFF']
      g.lineWidth = 1.6
      iri.forEach((cc, i) => { g.strokeStyle = cc; g.globalAlpha = 0.75; g.beginPath(); g.arc(0, 0, 13.4, (i / 5) * 6.28 + 0.3, ((i + 1) / 5) * 6.28 + 0.3); g.stroke() })
      g.globalAlpha = 1
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-5, -6, 4, 2.4, -0.7, 0, 7); g.fill()
      g.beginPath(); g.arc(6, 6, 1.6, 0, 7); g.fill()
      break
    }
    case 'twinkle': { /* 뾰로롱 빛: 긴 십자 빛살 + 짧은 사선 빛살 + 빛나는 중심 (밝은 바탕에서도 보이게 색 있는 빛살 + 얇은 테) */
      glow(g, col, 26, 0.45)
      const flare = (R: number, w: number) => { g.beginPath(); g.moveTo(0, -R); g.quadraticCurveTo(w, -w, R, 0); g.quadraticCurveTo(w, w, 0, R); g.quadraticCurveTo(-w, w, -R, 0); g.quadraticCurveTo(-w, -w, 0, -R); g.closePath() }
      const fg = g.createRadialGradient(0, 0, 0, 0, 0, 26)
      fg.addColorStop(0, '#FFFFFF'); fg.addColorStop(0.22, lite(col, 0.3)); fg.addColorStop(0.6, col); fg.addColorStop(1, deep(col, 0.08))
      g.shadowColor = col; g.shadowBlur = 6
      g.fillStyle = fg; flare(28, 4.2); g.fill(); g.fill()
      g.shadowBlur = 0
      g.save(); g.rotate(Math.PI / 4); g.globalAlpha = 0.9; g.fillStyle = fg; flare(15, 2.6); g.fill(); g.restore()
      const core = g.createRadialGradient(0, 0, 0, 0, 0, 8)
      core.addColorStop(0, '#FFFFFF'); core.addColorStop(0.55, 'rgba(255,255,255,.95)'); core.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = core; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill()
      break
    }
    case 'orb': { /* 보케 빛 방울 */
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 22)
      rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(0.25, lite(col, 0.15) + 'DD'); rg.addColorStop(0.6, col + '55'); rg.addColorStop(1, col + '00')
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill()
      break
    }
    case 'drop': { /* 물방울 */
      const rg = g.createLinearGradient(-6, -10, 6, 10)
      rg.addColorStop(0, '#DFF4FF'); rg.addColorStop(0.5, '#8FD3FF'); rg.addColorStop(1, '#4FA8E8')
      g.fillStyle = rg; g.beginPath(); g.moveTo(0, -11); g.bezierCurveTo(5, -3, 8, 2, 8, 5); g.arc(0, 5, 8, 0, Math.PI); g.bezierCurveTo(-8, 2, -5, -3, 0, -11); g.fill()
      g.strokeStyle = 'rgba(60,140,210,.5)'; g.lineWidth = 0.9; g.stroke()
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-3, 3, 1.8, 3, 0.3, 0, 7); g.fill()
      break
    }
    case 'dot': glow(g, '#ffffff', 9, 0.95); break
    case 'flake': { /* 눈 결정: 여섯 갈래 + 잔가지 */
      glow(g, '#E6F4FF', 18, 0.6)
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 2
      g.shadowColor = '#9CCBF2'; g.shadowBlur = 3
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate((i / 6) * Math.PI * 2)
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -13); g.stroke()
        g.beginPath(); g.moveTo(0, -6); g.lineTo(-4, -9.5); g.moveTo(0, -6); g.lineTo(4, -9.5); g.moveTo(0, -10); g.lineTo(-2.6, -12.4); g.moveTo(0, -10); g.lineTo(2.6, -12.4); g.stroke()
        g.restore()
      }
      g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill()
      break
    }
    case 'petal': { /* 벚꽃 잎: 끝이 살짝 갈라진 하트꼴 + 분홍 그라디언트 + 잎맥 */
      const rg = g.createLinearGradient(0, -12, 0, 12)
      rg.addColorStop(0, '#FFF0F6'); rg.addColorStop(0.55, '#FFC4DC'); rg.addColorStop(1, '#FF9CC2')
      g.fillStyle = rg
      g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-11, 4, -10, -9, -3, -12); g.lineTo(0, -8.5); g.lineTo(3, -12); g.bezierCurveTo(10, -9, 11, 4, 0, 12); g.fill()
      g.strokeStyle = 'rgba(230,110,160,.45)'; g.lineWidth = 0.9; g.stroke()
      g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -6); g.stroke()
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-3.5, -3, 2, 4, 0.3, 0, 7); g.fill()
      break
    }
    case 'leaf': { /* 가을 잎: 그라디언트 + 가운데 잎맥 + 곁맥 */
      const a = color % 2 ? '#F7C64A' : '#F4A04E', b = color % 2 ? '#E89A2C' : '#D9662F'
      g.rotate(0.4)
      const rg = g.createLinearGradient(-12, 0, 12, 0); rg.addColorStop(0, lite(a, 0.3)); rg.addColorStop(0.5, a); rg.addColorStop(1, b)
      g.fillStyle = rg; g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-6, -10, 8, -9, 14, 0); g.bezierCurveTo(8, 9, -6, 10, -14, 0); g.fill()
      g.strokeStyle = deep(b, 0.2); g.lineWidth = 1; g.stroke()
      g.beginPath(); g.moveTo(-14, 0); g.lineTo(13, 0); for (const x of [-6, 0, 6]) { g.moveTo(x, 0); g.lineTo(x + 4, -5); g.moveTo(x, 0); g.lineTo(x + 4, 5) } g.stroke()
      g.beginPath(); g.moveTo(-14, 0); g.lineTo(-19, 2); g.stroke()
      break
    }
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
  raf = requestAnimationFrame(frame) /* 22차 1-3: 다음 그림을 먼저 예약 (오류 한 번에 멈추지 않게) */
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  runFrames++
  parts = parts.filter((p) => stepParticle(p, dt))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, cv.width, cv.height)
  const flutter = (s: Sprite) => s === 'rect' || s === 'petal' || s === 'leaf' || s === 'streamer' || s === 'coin'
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
  if (!parts.length && !pending) { cancelAnimationFrame(raf); raf = 0; finishRun(now) }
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
export function burst(type: FxType = 'confetti', opts: { origin?: Origin; big?: boolean; count?: number } = {}) {
  if (typeof document === 'undefined' || document.hidden) return
  ensure()
  pending++
  requestAnimationFrame(() => {
    pending = Math.max(0, pending - 1)
    if (!cv) return
    const q = fxQuality()
    /* 14차 A-3: 개수를 정해 주면 그만큼만 (전체 24개 넘지 않게) */
    const n = opts.count != null ? Math.max(0, Math.min(opts.count, spawnCount(q, !!opts.big, parts.length), 24 - parts.length)) : spawnCount(q, !!opts.big, parts.length)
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
