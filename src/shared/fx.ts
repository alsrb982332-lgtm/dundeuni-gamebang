import { playMelody, sfx } from './sfx'

/* 축하 연출 (게임방 공통, 2026-11-30 새로 만듦)
   - 양쪽 아래 모서리에서 색종이 대포가 「팡!」 → 하늘로 솟았다가 팔랑팔랑 떨어짐
   - 위쪽에 불꽃놀이 3번 (천천히 퍼지는 색 불꽃, 화면 전체가 하얗게 번쩍이는 효과는 없음)
   - 짝짝짝 박수 + 신나는 팡파르
   1단계 복사본(공룡나라·따라 쓰기·블록)도 window.parent.ddCelebrate() 로 같이 씀 */

const COLORS = ['#FF6B8A', '#FFB443', '#FFE04D', '#5FD38A', '#4FB3FF', '#9B7BFF', '#FF8FD8']
type Bit = { x: number; y: number; vx: number; vy: number; w: number; h: number; c: string; rot: number; vr: number; flip: number; vf: number; life: number; kind: 'paper' | 'spark'; trail?: [number, number][] }

let running: { stop: () => void } | null = null

/** 축하 연출. big = 한 판 끝(더 크게), 아니면 작은 성공 */
export function celebrate(opts: { big?: boolean; sound?: boolean | 'clap' } = {}) {
  const big = opts.big ?? true
  if (opts.sound === 'clap') claps(big)
  else if (opts.sound !== false) cheer(big)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  running?.stop()
  const cv = document.createElement('canvas')
  cv.setAttribute('aria-hidden', 'true')
  Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: '80', pointerEvents: 'none' })
  document.body.appendChild(cv)
  const DPR = Math.min(2, devicePixelRatio || 1)
  const W = innerWidth, H = innerHeight
  cv.width = W * DPR; cv.height = H * DPR
  const ctx = cv.getContext('2d')!
  ctx.scale(DPR, DPR)
  const bits: Bit[] = []
  const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)]
  const unit = Math.min(W, H) / 800

  /* 색종이 대포 (왼쪽 아래 → 오른쪽 위, 오른쪽 아래 → 왼쪽 위) */
  const cannon = (fromLeft: boolean, n: number) => {
    for (let i = 0; i < n; i++) {
      const ang = (fromLeft ? -62 : -118) + (Math.random() - 0.5) * 34
      const sp = (13 + Math.random() * 11) * Math.sqrt(H / 900) * 1.15
      const a = (ang * Math.PI) / 180
      bits.push({ x: fromLeft ? -10 : W + 10, y: H + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: (8 + Math.random() * 8) * unit * 1.6, h: (12 + Math.random() * 10) * unit * 1.6, c: pick(), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, flip: Math.random() * 6, vf: 0.12 + Math.random() * 0.18, life: 260, kind: 'paper' })
    }
  }
  /* 불꽃 (천천히 퍼졌다 사라짐) */
  const firework = (x: number, y: number) => {
    const c1 = pick(), c2 = pick()
    const n = 46
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const sp = (4.2 + Math.random() * 1.6) * unit * 1.5
      bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: 3.2 * unit * 1.5, h: 0, c: i % 2 ? c1 : c2, rot: 0, vr: 0, flip: 0, vf: 0, life: 70 + Math.random() * 20, kind: 'spark', trail: [] })
    }
    sfx.boing()
  }
  cannon(true, big ? 90 : 45); cannon(false, big ? 90 : 45)
  const timers: number[] = []
  if (big) {
    timers.push(window.setTimeout(() => firework(W * 0.28, H * 0.26), 450))
    timers.push(window.setTimeout(() => firework(W * 0.72, H * 0.2), 900))
    timers.push(window.setTimeout(() => firework(W * 0.5, H * 0.34), 1350))
    timers.push(window.setTimeout(() => { cannon(true, 40); cannon(false, 40) }, 1100))
  }

  let raf = 0
  let t0 = performance.now()
  const step = (now: number) => {
    const dt = Math.min(2.5, (now - t0) / 16.7)
    t0 = now
    ctx.clearRect(0, 0, W, H)
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]
      b.life -= dt
      if (b.kind === 'paper') {
        b.vy += 0.32 * dt; b.vx *= Math.pow(0.985, dt); b.vy *= Math.pow(0.985, dt)
        if (b.vy > 3.2) { b.vy = 3.2; b.vx += Math.sin(b.flip) * 0.15 } // 팔랑팔랑
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.flip += b.vf * dt
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(1, Math.cos(b.flip))
        ctx.globalAlpha = Math.min(1, b.life / 40); ctx.fillStyle = b.c
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h)
        ctx.restore()
      } else {
        b.trail!.push([b.x, b.y]); if (b.trail!.length > 7) b.trail!.shift()
        b.vy += 0.06 * dt; b.vx *= Math.pow(0.965, dt); b.vy *= Math.pow(0.965, dt)
        b.x += b.vx * dt; b.y += b.vy * dt
        const al = Math.max(0, Math.min(1, b.life / 40))
        ctx.globalAlpha = al * 0.5; ctx.strokeStyle = b.c; ctx.lineWidth = b.w * 0.8; ctx.lineCap = 'round'
        ctx.beginPath(); b.trail!.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke()
        ctx.globalAlpha = al; ctx.fillStyle = b.c
        ctx.beginPath(); ctx.arc(b.x, b.y, b.w, 0, 7); ctx.fill()
      }
      if (b.life <= 0 || b.y > H + 60) bits.splice(i, 1)
    }
    ctx.globalAlpha = 1
    if (bits.length || timers.some(Boolean)) raf = requestAnimationFrame(step)
    else stop()
  }
  const stop = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.remove(); if (running === handle) running = null }
  const handle = { stop }
  running = handle
  raf = requestAnimationFrame(step)
  window.setTimeout(() => { timers.length = 0 }, 1500)
  window.setTimeout(stop, 6500)
}

/** 박수 + 팡파르 (오리지널 멜로디) */
function claps(big: boolean) {
  sfx.clap(); window.setTimeout(() => sfx.clap(), 180); window.setTimeout(() => sfx.clap(), 360)
  if (big) { window.setTimeout(() => sfx.clap(), 620); window.setTimeout(() => sfx.clap(), 800) }
}
export function cheer(big = true) {
  claps(big)
  window.setTimeout(() => {
    playMelody(big ? [523, 659, 784, 0, 659, 784, 1046, 1046] : [659, 784, 1046], big ? 0.14 : 0.13, 0.09)
  }, 250)
}

/** 예전 이름 (게임 안 여러 곳에서 씀) — 이제 공통 축하 연출 */
export function confetti(_emojis?: string[]) {
  void _emojis
  celebrate({ big: true, sound: 'clap' })
}

/* 1단계 복사본 게임(iframe)이 부를 수 있게 */
declare global { interface Window { ddCelebrate?: (o?: { big?: boolean; sound?: boolean | 'clap' }) => void } }
if (typeof window !== 'undefined') window.ddCelebrate = (o) => celebrate(o)
