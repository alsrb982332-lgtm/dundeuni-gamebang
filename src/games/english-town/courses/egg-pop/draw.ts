import { clamp, TUNE, type Egg, type Game } from './engine'
import type { EggW, Move } from './rounds'
import { picURL } from '../../../../shared/art/pics'
import { CLAY_DINOS, eggURL, EGGS, friendURL, type ClayFriend } from '../../../../shared/art/clay'
import { flipFor } from '../../../../shared/art/facing'
import { sheetURL } from '../../../../shared/actor/engine'
import { sheetOf, type Who } from '../../../../shared/actor/moves'

/* 20번 알 팡팡 — 그리기 (캔버스 한 장). 그림은 있는 것만 찍고, 알+그림은 한 번만 합쳐 두고 다시 씀. shadowBlur·filter 안 씀
   코드로 그리는 것은 알의 금 · 그림이 들어갈 흰 동그라미 · 길 색 띠뿐 */
type G = Game<EggW>
type Img = HTMLImageElement | HTMLCanvasElement
const IMG = new Map<string, Img>()
const wait = new Map<string, Promise<void>>()
function load(k: string, src: string | null): Promise<void> {
  if (IMG.has(k) || !src) return Promise.resolve()
  let p = wait.get(k)
  if (!p) { p = new Promise<void>((r) => { const i = new Image(); i.onload = () => { IMG.set(k, i); r() }; i.onerror = () => { wait.delete(k); r() }; i.src = src }); wait.set(k, p) }
  return p
}
const urlOf = (e: string) => (e.startsWith('egg:') ? eggURL(e.slice(4) as (typeof EGGS)[number]) : e.startsWith('who:') ? friendURL(e.slice(4) as ClayFriend) : picURL(e))
const whoOf = (e: string): Who | null => (e.startsWith('who:') ? (e.slice(4) as Who) : null)
const loadSheet = (w: Who) => load('sheet:' + w, sheetURL(w))
const SIDE_PICS = ['🌳', '🌼', '🌿', '🌷']
/** 한 판에 쓸 그림 받기 (다 받은 뒤 시작) */
export function loadArt(items: EggW[], dino: number) {
  const l = [...SIDE_PICS, '⭐', '👆', '🪺'].map((e) => load(e, picURL(e)))
  for (const c of EGGS) l.push(load('egg:' + c, eggURL(c)))
  l.push(loadSheet('dundun'))
  for (const w of items) {
    if (w.kind !== 'letter') l.push(load(w.face, urlOf(w.face)))
    const who = whoOf(w.body)
    if (who) l.push(loadSheet(who)); else l.push(load(w.body, urlOf(w.body)))
  }
  if (dino && CLAY_DINOS.includes(dino)) l.push(loadSheet(('dino:' + dino) as Who))
  return Promise.all(l)
}

const TAU = Math.PI * 2, sin = Math.sin
export const easeOut = (t: number) => 1 - (1 - t) ** 3
const bez = (a: number, b: number, c: number, d: number, t: number) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d }
/* 낱말 움직임 12가지: 그림 한 장을 옮기기·돌리기·늘리기만. t = 0…1 · dir = 지금 가는 쪽 (그림이 그쪽을 보게 뒤집음) */
type Mv = { x?: number; y?: number; r?: number; s?: number; sx?: number; sy?: number; bite?: number; glow?: boolean; dir?: 'left' | 'right' }
const side = (t: number) => (Math.cos(t * TAU) >= 0 ? 'right' : 'left')
export const MOVES: Record<Move, (t: number) => Mv> = {
  hop: (t) => { const j = Math.abs(sin(t * TAU * 1.5)); return { x: sin(t * TAU) * 90, y: -j * 130, sx: 1 + (1 - j) * 0.1, sy: 1 - (1 - j) * 0.12, dir: side(t) } },
  run: (t) => ({ x: sin(t * TAU) * 170, y: -Math.abs(sin(t * TAU * 5)) * 26, r: sin(t * TAU * 5) * 0.07, dir: side(t) }),
  fly: (t) => ({ x: sin(t * TAU) * 150, y: -70 + sin(t * TAU * 2) * 50, r: sin(t * TAU) * 0.2, sy: 1 + sin(t * TAU * 7) * 0.07, dir: side(t) }),
  swim: (t) => ({ x: sin(t * TAU) * 150, y: sin(t * TAU * 2) * 28, r: sin(t * TAU * 4) * 0.12, dir: side(t) }),
  roar: (t) => { const a = sin(Math.min(1, t * 1.3) * Math.PI); return { x: a * sin(t * TAU * 14) * 9, s: 1 + a * 0.35 } },
  roll: (t) => ({ x: sin(t * TAU) * 160, r: sin(t * TAU) * 3.2 }),
  bounce: (t) => { const j = Math.abs(sin(t * TAU * 1.25)) * (1 - t * 0.35); return { y: -j * 150, sx: 1 + (j < 0.15 ? 0.14 : 0), sy: 1 - (j < 0.15 ? 0.16 : 0) } },
  drive: (t) => ({ x: sin(t * TAU) * 200, y: sin(t * TAU * 12) * 5, r: Math.cos(t * TAU) * -0.05, dir: side(t) }),
  eat: (t) => ({ s: 1 + sin(t * TAU * 3) * 0.05, bite: Math.floor(clamp(t * 4.6 - 0.6, 0, 3)) }),
  shine: (t) => ({ s: 1 + sin(t * TAU * 2) * 0.13, r: sin(t * TAU) * 0.12, glow: true }),
  ring: (t) => ({ r: sin(t * TAU * 5) * 0.42 * (1 - t * 0.5) }),
  wiggle: (t) => ({ r: sin(t * TAU * 3) * 0.17, sx: 1 + sin(t * TAU * 3) * 0.05 }),
}

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')!] as const }
let glowImg: HTMLCanvasElement | null = null
function glow() {
  if (glowImg) return glowImg
  const [c, x] = canvas(200, 200), q = x.createRadialGradient(100, 100, 0, 100, 100, 100)
  q.addColorStop(0, 'rgba(255,240,150,.95)'); q.addColorStop(1, 'rgba(255,240,150,0)'); x.fillStyle = q; x.fillRect(0, 0, 200, 200)
  return (glowImg = c)
}
/** 네모 z 안에 비율대로 */
function contain(x: CanvasRenderingContext2D, im: Img, cx: number, cy: number, z: number) { const k = z / Math.max(im.width, im.height); x.drawImage(im, cx - (im.width * k) / 2, cy - (im.height * k) / 2, im.width * k, im.height * k) }
const EH = 340, EW = EH * 0.78
const eggs = new Map<string, HTMLCanvasElement>()
/** 알 + 그림 (회색은 색만 뺌) — 한 번 합쳐 두고 다시 씀 */
export function eggPic(color: number, w: EggW, gray: boolean) {
  const own = w.kind === 'color', shell = own ? w.face : 'egg:' + EGGS[color], key = shell + '|' + w.id + '|' + w.face + gray
  const old = eggs.get(key); if (old) return old
  const [c, x] = canvas(EW, EH), egg = IMG.get(shell)
  if (egg) x.drawImage(egg, 0, 0, EW, EH)
  if (!own) {
    x.fillStyle = 'rgba(255,252,244,.96)'; x.beginPath(); x.ellipse(EW / 2, EH * 0.53, EW * 0.4, EH * 0.31, 0, 0, 7); x.fill()
    face(x, w, EW / 2, EH * 0.53, EW * 0.66)
  }
  if (gray) {
    /* 픽셀을 읽지 않고 색만 빼기 (구형 태블릿) */
    x.globalCompositeOperation = 'saturation'; x.fillStyle = '#888'; x.fillRect(0, 0, EW, EH)
    x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(200,200,205,.35)'; x.fillRect(0, 0, EW, EH)
    x.globalCompositeOperation = 'destination-in'; if (egg) x.drawImage(egg, 0, 0, EW, EH)
  }
  if (eggs.size > 60) eggs.delete(eggs.keys().next().value!)
  eggs.set(key, c)
  return c
}
function face(x: CanvasRenderingContext2D, w: EggW, cx: number, cy: number, z: number) {
  if (w.kind === 'letter') { x.fillStyle = '#2E3350'; x.font = `${Math.round(z * 1.05)}px Jua, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w.face, cx, cy + z * 0.02); return }
  const im = IMG.get(w.face); if (im) contain(x, im, cx, cy, z)
}
const bites = new Map<string, HTMLCanvasElement>()
function bitten(k: string, n: number) {
  const key = k + n, o = bites.get(key); if (o) return o
  const im = IMG.get(k), [c, q] = canvas(256, 256)
  if (im) contain(q, im, 128, 128, 256)
  q.globalCompositeOperation = 'destination-out'
  for (const [a, b] of [[222, 70], [230, 140], [200, 205]].slice(0, n)) { q.beginPath(); q.arc(a, b, 52, 0, 7); q.fill() }
  if (bites.size > 12) bites.clear()
  bites.set(key, c)
  return c
}

export type NestEgg = { w: EggW; open: boolean; t: number }
type Dot = { x: number; y: number; vx: number; vy: number; h: number; t: number }
export type Rect = { l: number; t: number; r: number; b: number }

export class View {
  g: CanvasRenderingContext2D
  W = 800; H = 1280; S = 1; land = false
  private yTop = 0; private yBot = 0; private yDino = 0; private dunH = 0; private eH = 0
  private clock = 0
  private dots: Dot[] = []
  nest: NestEgg[] | null = null
  /** 손가락 시범을 보일 때 */
  finger = false
  dino = 50
  private side = Array.from({ length: 8 }, (_, i) => ({ k: SIDE_PICS[i % 4], side: i % 2 ? 1 : -1, p: i / 8, o: ((i * 37) % 10) / 10 }))
  constructor(private cv: HTMLCanvasElement, private lanes: number) { this.g = cv.getContext('2d')!; this.resize() }
  /** 화면을 돌려도 알은 같은 줄·같은 자리 (위치는 늘 lane·p 로 계산) */
  resize() {
    const w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 1280, dpr = Math.min(devicePixelRatio || 1, 1.5)
    this.land = w > h; this.W = this.land ? 1280 : 800; this.S = w / this.W; this.H = h / this.S
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr)
    this.g.setTransform(this.S * dpr, 0, 0, this.S * dpr, 0, 0)
    const H = this.H
    this.eH = this.land ? 214 : 262
    this.dunH = this.land ? clamp(H * 0.24, 150, 205) : clamp(H * 0.19, 200, 250)
    this.yDino = H - (this.land ? 12 : 34)
    this.yTop = this.land ? Math.max(204, H * 0.28) : Math.max(362, H * 0.31)
    this.yBot = this.yDino - this.dunH - this.eH / 2 - (this.land ? 6 : 16)
  }
  private get gap() { return this.lanes === 2 ? (this.land ? 460 : 350) : this.land ? 352 : 262 }
  at(lane: number, p: number) { const k = p < 0 ? 0.74 + p * 0.5 : 0.74 + 0.26 * p; return { x: this.W / 2 + (lane - (this.lanes - 1) / 2) * this.gap * k, y: this.yTop + (this.yBot - this.yTop) * p, s: k } }
  private spr(im: Img | undefined, x: number, y: number, h: number, r = 0, sx = 1, sy = 1) {
    if (!im) return
    const g = this.g, w = (h * im.width) / im.height
    g.save(); g.translate(x, y); if (r) g.rotate(r); g.scale(sx, sy); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore()
  }
  spray(x: number, y: number, n = 10) { for (let i = 0; i < n && this.dots.length < 24; i++) this.dots.push({ x, y, vx: (Math.random() - 0.5) * 760, vy: -200 - Math.random() * 480, h: 26 + Math.random() * 28, t: 0 }) }
  /** 동작 그림(가로 한 줄)의 한 칸을 발끝 자리에 */
  private frameOf(who: Who, f: number, x: number, foot: number, h: number, r = 0, flip = false) {
    const im = IMG.get('sheet:' + who), s = sheetOf(who); if (!im || !s) return
    const g = this.g, fw = im.width / s.n, w = (h * fw) / im.height
    g.save(); g.translate(x, foot); if (r) g.rotate(r); if (flip) g.scale(-1, 1); g.drawImage(im, f * fw, 0, fw, im.height, -w / 2, -h, w, h); g.restore()
  }
  private road(G: G) {
    const g = this.g, n = this.lanes
    for (let l = 0; l < n; l++) {
      const P = (y: number) => (y - this.yTop) / (this.yBot - this.yTop), A = this.at(l, P(this.H * 0.25)), B = this.at(l, P(this.H * 1.02)), wa = this.gap * 0.27, wb = this.gap * 0.46
      g.fillStyle = G.lane === l && G.touched ? 'rgba(255,240,160,.92)' : 'rgba(255,250,232,.62)'
      g.beginPath(); g.moveTo(A.x - wa, A.y); g.lineTo(A.x + wa, A.y); g.lineTo(B.x + wb, B.y); g.lineTo(B.x - wb, B.y); g.fill()
    }
  }
  private sides(dt: number, run: number) {
    const hy = this.yTop - this.eH * 0.2
    for (const s of this.side) {
      s.p += dt * 0.09 * run; if (s.p > 1) s.p -= 1
      const q = s.p * s.p, y = hy + (this.H * 1.08 - hy) * q, h = 26 + (this.land ? 130 : 105) * q, half = this.W / 2
      this.spr(IMG.get(s.k), half + s.side * (half * (0.86 + 0.14 * q) + s.o * 14 - h * 0.1), y - h / 2, h)
    }
  }
  private crack(w: number, h: number, n: number) {
    const g = this.g; g.strokeStyle = 'rgba(110,75,50,.8)'; g.lineWidth = Math.max(3, w * 0.024); g.lineJoin = g.lineCap = 'round'
    /* 첫 발 = 작은 금 하나, 둘째 발 = 위를 가로지르는 큰 금 */
    const L = n === 1 ? [[[0.02, -0.45], [0.06, -0.38], [-0.01, -0.34], [0.05, -0.28]]] : n >= 2 ? [[[0.02, -0.48], [0.07, -0.38], [-0.02, -0.33], [0.06, -0.24]], [[-0.3, -0.3], [-0.2, -0.24], [-0.13, -0.33], [-0.02, -0.33]], [[0.07, -0.38], [0.17, -0.31], [0.23, -0.37], [0.33, -0.24]]] : []
    for (const p of L) { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * w, b * h)); g.stroke() }
  }
  private egg(e: Egg<EggW>, dy = 0) {
    const g = this.g, a = this.at(e.lane, e.p), h = this.eH * a.s, w = (h * EW) / EH
    const shake = e.hit * (e.cracks >= 2 ? 0.26 : 0.14), r = e.hit ? sin(e.hit * 26) * shake : sin(this.clock * 2.2 + e.lane) * 0.03
    const y = a.y + dy + sin(this.clock * 3 + e.lane * 2) * 4 - (e.hit > 0.6 ? (e.hit - 0.6) * 34 : 0)
    g.fillStyle = 'rgba(60,80,50,.16)'; g.beginPath(); g.ellipse(a.x, a.y + h * 0.53, h * 0.3, h * 0.06, 0, 0, 7); g.fill()
    g.save(); g.translate(a.x, y); g.rotate(r); g.drawImage(eggPic(e.color, e.w, e.gray), -w / 2, -h / 2, w, h); this.crack(w, h, e.cracks); g.restore()
  }
  private shell(k: string, x: number, y: number, w: number, h: number, q: number) {
    const g = this.g, im = IMG.get(k); if (!im || q >= 1) return
    for (const up of [true, false]) {
      const d = up ? -1 : 1
      g.save(); g.globalAlpha = 1 - q; g.translate(x + d * q * 130, y + (up ? -q * 190 + q * q * 260 : q * 110)); g.rotate(d * q * 1.2)
      g.beginPath(); ZIG.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](-w / 2 + a * w, -h / 2 + b * h))
      g.lineTo(w / 2, d * h); g.lineTo(-w / 2, d * h); g.closePath(); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore()
    }
  }
  /** 낱말 움직임 (목록 화면 #/dev/egg-moves 도 이것) */
  word(w: EggW, x: number, y: number, h: number, t: number, k = 1) {
    if (w.kind === 'letter' && w.short) { const m = MOVES.bounce(t); const g = this.g; g.fillStyle = '#2E3350'; g.font = `${Math.round(h)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w.face, x, y + (m.y ?? 0) * k * 0.5); return }
    const who = whoOf(w.body), m = MOVES[w.move](t), dx = (m.x ?? 0) * k, dy = (m.y ?? 0) * k
    if (who) { this.frameOf(who, [4, 0, 6, 0][Math.floor(t * 12) % 4], x, y + h * 0.55 - Math.abs(sin(t * TAU * 2)) * 60 * k, h * 1.1); return }
    const im = IMG.get(w.body), s = m.s ?? 1
    if (m.glow) this.spr(glow(), x, y, h * 2)
    if (m.bite) { this.spr(bitten(w.body, m.bite), x, y, h * s); return }
    this.spr(im, x + dx, y + dy, h * s, m.r ?? 0, (m.sx ?? 1) * (m.dir && flipFor(w.body, m.dir) ? -1 : 1), m.sy ?? 1)
  }
  private hatch(G: G) {
    const e = G.winner!, a = this.at(e.lane, e.p), t = G.t, h = this.eH * a.s, w = (h * EW) / EH, len = e.w.short ? TUNE.HATCH_SHORT : G.cfg.hatch ?? TUNE.HATCH, g = this.g
    const k = easeOut(clamp(t / 0.35, 0, 1)), cy = this.H * (this.land ? 0.45 : 0.47), size = this.land ? 220 : 280
    g.fillStyle = `rgba(255,253,240,${0.62 * k * clamp((len - t) * 4, 0, 1)})`; g.fillRect(0, 0, this.W, this.H)
    const x = a.x + (this.W / 2 - a.x) * k, y = a.y + (cy - a.y) * k, out = clamp((t - len + 0.25) / 0.25, 0, 1)
    if (t < 0.5) this.spr(glow(), a.x, a.y, h * (1 + t * 2))
    this.word(e.w, x, y - out * this.H * 0.3, (110 + (size - 110) * k) * (1 - out * 0.7), clamp((t - 0.25) / (len - 0.5), 0, 1), this.land ? 0.8 : 1)
    this.shell(e.w.kind === 'color' ? e.w.face : 'egg:' + EGGS[e.color], a.x, a.y, w, h, clamp(t / 0.75, 0, 1))
  }
  /** 대왕 알의 자리: 창문은 세 줄과 꼭 맞음 */
  private bossBox() { const a = this.at(1, 0), bh = this.land ? Math.min(440, this.H - this.dunH - 134) : Math.min(500, this.H - this.dunH - 320), bw = this.land ? 800 : 700; return { x: this.W / 2, y: this.land ? 110 + bh / 2 : Math.max(a.y + 95, 252 + bh / 2), bw, bh, z: this.land ? 158 : 166 } }
  private boss(G: G) {
    const g = this.g, ph = G.phase, B = this.bossBox(), inn = ph === 'bossIn' ? easeOut(clamp(G.t / 1.1, 0, 1)) : 1, y = B.y - (1 - inn) * this.H * 0.7, im = IMG.get('egg:purple')
    const tick = Math.max(0, ...G.eggs.map((e) => e.hit)), jig = ph === 'bossWait' && G.t < 0.5 ? sin(G.t * 60) * 12 : tick ? sin(tick * 30) * 7 : sin(this.clock * 2) * 3
    if (ph === 'bossOut' && G.t > 0.4) {
      const q = clamp((G.t - 0.4) / 0.8, 0, 1), k = easeOut(q), who = ('dino:' + this.dino) as Who, s = sheetOf(who)
      const h = Math.min(this.land ? 360 : 430, s ? ((this.W * 0.8) / (s.w / s.h)) : 400) * k, r = G.t > 1 && G.t < 2.3
      this.spr(glow(), B.x, B.y, 640 * k)
      /* 칸 3 = 포효, 4 = 활짝 */
      this.frameOf(who, r ? 3 : [0, 4][Math.floor(this.clock * 3) % 2], B.x + (r ? sin(this.clock * 60) * 5 : 0), B.y + h / 2 - (r ? 0 : Math.abs(sin(this.clock * 6)) * 26), h)
      this.shell('egg:purple', B.x, B.y, B.bw, B.bh, q)
      return
    }
    g.save(); g.translate(B.x + jig, y); if (im) g.drawImage(im, -B.bw / 2, -B.bh / 2, B.bw, B.bh)
    const n = G.boss!.hits
    if (n) { g.strokeStyle = 'rgba(80,50,90,.75)'; g.lineWidth = 7; g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const x0 = [-0.02, -0.2, 0.17][i] * B.bw; g.beginPath(); [[0, -0.47 + i * 0.02], [0.03, -0.38], [-0.02, -0.33], [0.035, -0.24]].forEach(([p, q], j) => g[j ? 'lineTo' : 'moveTo'](x0 + p * B.bw, q * B.bh + (i ? 12 : 0))); g.stroke() } }
    g.restore()
    for (const e of G.eggs) {
      const x = this.at(e.lane, 0).x + jig + (e.hit ? sin(e.hit * 24) * 8 : 0), help = e.w === G.cur.w && G.tries >= G.cfg.helpAt
      if (help) this.spr(glow(), x, y, 270 + sin(this.clock * 6) * 20)
      g.globalAlpha = e.gray ? 0.35 : 1; g.fillStyle = 'rgba(255,252,244,.97)'; g.beginPath(); g.arc(x, y, B.z / 2 + 6, 0, 7); g.fill()
      face(g, e.w, x, y, B.z * (e.w.kind === 'letter' ? 0.62 : 0.76)); g.globalAlpha = 1
      if (e.cracks) { g.save(); g.translate(x, y); this.crack(B.z * 1.1, B.z * 1.1, e.cracks); g.restore() }
    }
  }
  private dun(G: G) {
    let f = 0, r = 0, y = 0
    const ph = G.phase, d = G.lane - G.px, c = this.clock; r = d * 0.16
    if (G.shotT < 0.16) { f = 4; y = -16 * (1 - G.shotT / 0.16) } else if (ph === 'hatch' || ph === 'bossOut' || ph === 'end') { f = [10, 11][Math.floor(c * 6) % 2]; y = -Math.abs(sin(c * 7)) * 12 } else { f = Math.abs(d) > 0.02 ? 6 : c % 3.4 < 0.12 ? 1 : 0; y = -Math.abs(sin(c * 5)) * 4 }
    const x = this.W / 2 + (G.px - (this.lanes - 1) / 2) * this.gap, g = this.g
    g.fillStyle = 'rgba(50,80,50,.2)'; g.beginPath(); g.ellipse(x, this.yDino - 5, this.dunH * 0.3, 13, 0, 0, 7); g.fill()
    this.frameOf('dundun', f, x, this.yDino + y, this.dunH, r)
  }
  private nestAt(i: number, n: number) {
    const per = this.land ? 5 : n > 3 ? 2 : 3, row = Math.floor(i / per), rows = Math.ceil(n / per), cols = Math.min(per, n - row * per)
    return { x: this.W / 2 + ((i % per) - (cols - 1) / 2) * (this.land ? 240 : per === 2 ? 320 : 250), y: this.H * 0.52 + (row - (rows - 1) / 2) * 270 }
  }
  private drawNest(dt: number) {
    const N = this.nest!, g = this.g; g.fillStyle = 'rgba(255,253,240,.7)'; g.fillRect(0, 0, this.W, this.H)
    N.forEach((o, i) => { const p = this.nestAt(i, N.length); if (o.open) o.t += dt
      if (!o.open) { this.spr(IMG.get('🪺'), p.x, p.y + 74, 190); this.spr(eggPic((i * 2) % 6, o.w, false), p.x, p.y - 20 + sin(this.clock * 4 + i) * 8, 200) } else this.word(o.w, p.x, p.y, 150, clamp(o.t / 1.8, 0, 1), 0.35) })
  }
  /** 화면의 자리 → 줄 · 둥지 알 */
  laneOf(cx: number) { const b = this.cv.getBoundingClientRect(); return clamp(Math.floor(((cx - b.left) / b.width) * this.lanes), 0, this.lanes - 1) }
  nestOf(cx: number, cy: number) { const b = this.cv.getBoundingClientRect(), x = (cx - b.left) / this.S, y = (cy - b.top) / this.S, N = this.nest ?? []; let bi = 0, bd = 1e9; N.forEach((_, i) => { const p = this.nestAt(i, N.length), d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; bi = i } }); return bi }
  frame(dt: number, G: G) {
    this.clock += dt
    const g = this.g, ph = G.phase, c = this.clock
    g.clearRect(0, 0, this.W, this.H)
    this.road(G)
    this.sides(dt, ph === 'fall' || ph === 'enter' ? 1 : 0)
    if (['enter', 'show', 'fall', 'hatch', 'pass'].includes(ph)) for (const e of G.eggs) {
      if (ph === 'enter') {
        const t = easeOut(clamp(G.t / TUNE.ENTER - e.lane * 0.06, 0, 1)) , z = this.at(e.lane, 0), sd = G.hist.length % 2 ? -1 : 1, W = this.W, H = this.H, u = t / easeOut(1 - e.lane * 0.06)
        this.spr(eggPic(e.color, e.w, false), bez(W / 2 + sd * W * 0.7, W / 2 - sd * W * 0.1, W / 2 - sd * W * 0.7, z.x, u), bez(H * 0.12, H * 0.1, H * 0.62, z.y, u), this.eH * z.s * (0.5 + 0.5 * u), (1 - u) * sd * 1.6)
      } else if (ph === 'hatch') { if (e !== G.winner && G.t < 0.35) { g.globalAlpha = 1 - G.t / 0.35; this.egg(e); g.globalAlpha = 1 } }
      else if (ph === 'pass') { const t = G.t / TUNE.PASS, a = this.at(e.lane, e.p + t * 0.4), o = e.lane - (this.lanes - 1) / 2; g.globalAlpha = 1 - t; this.spr(eggPic(e.color, e.w, e.gray), a.x + o * t * 200, a.y, this.eH * a.s, t * 3 * (o || 1)); g.globalAlpha = 1 }
      else { const help = e.w === G.cur.w && G.help; if (help) { const a = this.at(e.lane, e.p); this.spr(glow(), a.x, a.y, this.eH * a.s * (1.6 + sin(c * 6) * 0.1)) } this.egg(e, help ? -Math.abs(sin(c * 5)) * 14 : 0) }
    }
    if (G.boss && ph !== 'end') this.boss(G)
    for (const s of G.stars) if (s.on) { const a = this.at(s.lane, s.p); g.globalAlpha = 0.5; this.spr(glow(), a.x, a.y + 34, 110 * a.s); g.globalAlpha = 1; this.spr(IMG.get('⭐'), a.x, a.y, 78 * a.s, c * 9) }
    if (ph === 'hatch') this.hatch(G)
    this.dun(G)
    if (this.nest) this.drawNest(dt)
    for (const d of this.dots) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 900 * dt; g.globalAlpha = clamp(1.6 - d.t * 1.7, 0, 1); this.spr(IMG.get('⭐'), d.x, d.y, d.h, d.t * 6) }
    g.globalAlpha = 1
    if (this.dots.length) this.dots = this.dots.filter((d) => d.t < 0.95)
    if (this.finger && !G.touched && (ph === 'fall' || ph === 'show' || ph === 'boss')) { const x = this.W / 2 + (G.q.at - (this.lanes - 1) / 2) * this.gap, k = 0.5 + 0.5 * sin(c * 6); this.spr(IMG.get('👆'), x + (G.q.at === G.lane ? this.dunH * 0.46 : 0), this.yDino - this.dunH * 0.42 - k * 20, this.land ? 96 : 130) }
  }
  /** 검사용(check:cover): 알·창문·든든이가 화면에서 차지하는 자리 (CSS px) */
  rects(G: G): { name: string; r: Rect; pic: number }[] {
    const S = this.S, b = this.cv.getBoundingClientRect(), box = (x: number, y: number, w: number, h: number): Rect => ({ l: b.left + (x - w / 2) * S, r: b.left + (x + w / 2) * S, t: b.top + (y - h / 2) * S, b: b.top + (y + h / 2) * S })
    const dw = this.dunH * 0.66, out = [{ name: '든든이', r: box(this.W / 2 + (G.px - (this.lanes - 1) / 2) * this.gap, this.yDino - this.dunH / 2, dw, this.dunH), pic: this.dunH * S }]
    if (G.boss) { const B = this.bossBox(); out.push({ name: '대왕 알', r: box(B.x, B.y, B.bw, B.bh), pic: B.z * 0.76 * S }) } else for (const e of G.eggs) { const a = this.at(e.lane, e.p), h = this.eH * a.s; out.push({ name: '알 ' + e.w.en, r: box(a.x, a.y, (h * EW) / EH, h), pic: h * 0.66 * 0.78 * S }) }
    return out
  }
}
const ZIG = [[0, 0.5], [0.14, 0.42], [0.28, 0.55], [0.42, 0.43], [0.57, 0.56], [0.72, 0.43], [0.86, 0.55], [1, 0.47]]
