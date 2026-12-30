import { CLAY } from '../art/clay'
import { onVoicePlay } from '../audioBus'
import { settingsStore } from '../settings'
import { BIG_ACTS, BREATH, KEYFRAMES, POINT_TALK, QUAKE, TALK, dinoNo, moveOf, sheetKey, sheetOf, type Act, type Frame, type SheetInfo, type Who } from './moves'

/* 15차 B: 배우(Actor) 엔진 — 형 방 캐릭터 35종이 모두 이 부품 하나로 움직임 (게임방 화면 · 공룡나라 iframe 같이)
   - 한 줄 그림(동작 칸)의 자리(background-position)만 바꾸고, 몸은 transform 만 움직임. 필터·새 무한 애니메이션 없음
   - 시계는 하나(requestAnimationFrame, 1초에 25번쯤). 화면이 안 보이면 멈춤
   - 화면에서 가장 큰 5명만 움직임. 동작 그림은 그 5명 것만 받아 풀고(decode) 그때까지는 멈춘 그림
   - 큰 동작(포효·웃음·울음·걷기)은 동시에 2명까지
   - 모든 동작은 끝나면 쉬는 칸(보통 0)으로 */

export type Rest = 'basic' | 'smile' | 'sleep' | 'surprise' | 'cry' | 'point'
const REST_CELL: Record<Rest, number> = { basic: 0, smile: 4, sleep: 1, surprise: 3, cry: 5, point: 8 }
export type CoreOpts = {
  /** 문제를 읽는 목소리에 입을 맞춤 (든든이·마음이 기본 켜짐) */
  mouth?: boolean
  /** 말할 때 가리키기 (든든이) */
  pointTalk?: boolean
  /** 그림자 없이 */
  noShadow?: boolean
  /** 자리 안쪽 여백 비율 */
  pad?: number
  rest?: Rest
  /** 저절로 깜빡이지 않음 (메인 카드 — 시킬 때만) */
  still?: boolean
}
export const MAX_ACTIVE = 5
const MAX_BIG = 2

export type MotionLevel = 'many' | 'some' | 'off'
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export function motionLevel(): MotionLevel {
  const m = settingsStore.get().motion ?? 'many'
  return m === 'many' && reduced() ? 'some' : m
}

/* ---------- 동작 그림 받기 (문서마다, 최근 8장만 들고 있음) ---------- */
const sheets = new Map<string, { img: HTMLImageElement; ready: boolean; p: Promise<boolean> }>()
const docIds = new WeakMap<Document, number>()
let docN = 0
const docId = (d: Document) => { let i = docIds.get(d); if (!i) { i = ++docN; docIds.set(d, i) } return i }
export const sheetURL = (who: Who) => new URL(CLAY + 'motion/' + sheetKey(who) + '.webp', location.href).href
function loadSheet(who: Who, doc: Document) {
  const k = docId(doc) + '|' + who
  const had = sheets.get(k)
  if (had) { sheets.delete(k); sheets.set(k, had); return had }
  const img = doc.createElement('img')
  img.decoding = 'async'
  img.src = sheetURL(who)
  const e = { img, ready: false, p: Promise.resolve(false) }
  e.p = (typeof img.decode === 'function' ? img.decode() : new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = rej }))
    .then(() => { e.ready = true; return true }, () => { sheets.delete(k); return false })
  sheets.set(k, e)
  if (sheets.size > 8) for (const [kk, v] of sheets) { if (sheets.size <= 8) break; if (v.ready && ![...cores].some((c) => c.active && docId(c.doc) + '|' + c.who === kk)) sheets.delete(kk) }
  return e
}
/** 멈춘 그림 (동작 그림을 받기 전·끄기일 때) */
export function stillURL(who: Who) {
  const n = dinoNo(who)
  const u = n ? 'dino/' + String(n).padStart(3, '0') : who === 'dundun' ? 'dundun/stand' : 'friends/' + who + '-stand'
  return new URL(CLAY + u + '.webp', location.href).href
}

/* ---------- 배우 한 명 ---------- */
export const cores = new Set<ActorCore>()
let uid = 0
export class ActorCore {
  readonly id = ++uid
  readonly doc: Document
  readonly info: SheetInfo
  active = false /* 화면에서 큰 5명 안에 듦 */
  shown = false /* 동작 그림이 보이는 중 */
  act: Act | '' = ''
  cell = 0
  mouthOn = false
  area = 0
  startedAt = 0
  private q: Frame[] = []
  private until = 0
  private resolve: ((done: boolean) => void) | null = null
  private nextBlink = 0
  private mouthI = 0
  private mouthAt = 0
  private breathAt = 0
  private rest: Rest
  private anim: Animation | null = null
  private ro: ResizeObserver | null = null
  private frame: HTMLElement
  private still: HTMLImageElement
  private sp: HTMLElement
  private sh: HTMLElement

  constructor(readonly host: HTMLElement, public who: Who, public opts: CoreOpts = {}) {
    const info = sheetOf(who)
    if (!info) throw new Error('동작 그림이 없는 캐릭터: ' + who)
    this.info = info
    const d = (this.doc = host.ownerDocument)
    this.rest = opts.rest ?? 'basic'
    const cs = d.defaultView?.getComputedStyle(host)
    if (cs && cs.position === 'static') host.style.position = 'relative'
    const el = (css: string) => { const e = d.createElement('span'); e.style.cssText = css; e.setAttribute('aria-hidden', 'true'); return e }
    this.sh = el('position:absolute;left:50%;bottom:0;width:0;height:0;border-radius:50%;background:radial-gradient(closest-side,rgba(40,70,20,.34),transparent);pointer-events:none')
    this.frame = el('position:relative;display:block;width:100%;height:100%;transform-origin:50% 100%;pointer-events:none')
    this.sp = el('position:absolute;left:0;top:0;opacity:0;background-repeat:no-repeat;pointer-events:none')
    this.still = d.createElement('img')
    this.still.alt = ''
    this.still.draggable = false
    this.still.src = stillURL(who)
    this.still.style.cssText = `display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%;${opts.pad ? `box-sizing:border-box;padding:${opts.pad * 100}%;` : ''}`
    this.frame.append(this.still, this.sp)
    if (opts.noShadow) this.sh.style.display = 'none'
    host.append(this.sh, this.frame)
    host.setAttribute('data-actor', who)
    const RO = (d.defaultView as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)?.ResizeObserver
    if (RO) { this.ro = new RO(() => this.fit()); this.ro.observe(host) }
    this.fit()
    this.nextBlink = performance.now() + 800 + Math.random() * 3000
    cores.add(this)
    startClock()
    scheduleRank(30)
  }

  /** 멈춘 그림이 놓인 자리와 똑같이 (첫 칸의 캐릭터 크기·발끝 맞춤) */
  private fit() {
    const { w, h, b } = this.info
    const W = this.host.clientWidth
    let H = this.host.clientHeight
    /* 오래된 브라우저(aspect-ratio 를 모름): 높이가 0이면 그림 비율로 */
    if (W && !H) { H = Math.round((W * h * (b[3] - b[1])) / (w * (b[2] - b[0]))); this.host.style.height = H + 'px' }
    if (!W || !H) return
    const pad = (this.opts.pad ?? 0) * W
    const bw = w * (b[2] - b[0]), bh = h * (b[3] - b[1])
    const k = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh)
    const cw = w * k, ch = h * k
    const left = W / 2 - ((b[0] + b[2]) / 2) * cw, top = H - pad - b[3] * ch
    const s = this.sp.style
    s.width = cw.toFixed(1) + 'px'; s.height = ch.toFixed(1) + 'px'
    s.left = left.toFixed(1) + 'px'; s.top = top.toFixed(1) + 'px'
    s.backgroundSize = `${this.info.n * 100}% 100%`
    const sw = bw * k * 0.76, sh = Math.max(6, Math.min(bh * k * 0.09, sw * 0.16))
    const g = this.sh.style
    g.width = sw.toFixed(0) + 'px'; g.height = sh.toFixed(0) + 'px'
    g.marginLeft = (-sw / 2).toFixed(0) + 'px'; g.bottom = (pad - sh * 0.4).toFixed(0) + 'px'
  }

  setActive(on: boolean) {
    if (on && motionLevel() === 'off') on = false
    if (on === this.active) return
    this.active = on
    if (!on) { this.swap(false); return }
    const e = loadSheet(this.who, this.doc)
    const show = () => { if (this.active && cores.has(this)) { this.sp.style.backgroundImage = `url("${e.img.src}")`; this.draw(this.cell, true); this.swap(true) } }
    if (e.ready) show(); else void e.p.then((ok) => { if (ok) show() })
  }
  private swap(on: boolean) {
    this.shown = on
    this.sp.style.opacity = on ? '1' : '0'
    this.still.style.opacity = on ? '0' : '1'
  }
  private draw(i: number, force = false) {
    if (i >= this.info.n) i = 0
    if (i === this.cell && !force) return
    this.cell = i
    this.sp.style.backgroundPosition = `${(i / (this.info.n - 1)) * 100}% 0`
  }
  private get restCell() { return this.posed ?? REST_CELL[this.rest] }

  /** 놀이가 시킨 동작·누른 반응이 나오는 중 (깜빡임·말하기는 아님) */
  get inPlace() { return this.frame.parentNode === this.host }
  get busy() { return !!this.act && this.act !== 'blink' }
  isBig() { return BIG_ACTS.includes(this.act as Act) }

  /** 동작 하나 (끝나면 true, 다른 동작에 밀리면 false). 새로 시키면 앞의 것은 바로 끊김 */
  play(act: Act, o: { tapped?: boolean } = {}): Promise<boolean> {
    const m = moveOf(this.who, act)
    const lv = motionLevel()
    if (!m || lv === 'off' || !cores.has(this)) return Promise.resolve(false)
    if (lv === 'some' && act !== 'blink' && act !== 'talk') {
      /* 「조금」: 몸은 그대로, 말하는 입만 짧게 */
      return act === 'surprise' || act === 'smile' ? Promise.resolve(false) : this.run('talk', moveOf(this.who, 'talk')!)
    }
    if (BIG_ACTS.includes(act)) {
      const big = [...cores].filter((c) => c !== this && c.doc === this.doc && c.isBig()).sort((a, b) => a.startedAt - b.startedAt)
      if (big.length >= MAX_BIG) { if (!o.tapped) return Promise.resolve(false); big[0].cancel() }
    }
    return this.run(act, m)
  }
  private run(act: Act, m: Move2): Promise<boolean> {
    this.cancel()
    const now = performance.now()
    this.act = act
    this.startedAt = now
    if (act !== 'blink') this.host.setAttribute('data-act', act)
    this.q = m.f.slice()
    const [c, ms] = this.q.shift()!
    this.draw(c)
    this.until = now + ms
    if (m.move && typeof this.frame.animate === 'function') {
      this.anim = this.frame.animate(KEYFRAMES[m.move.k], { duration: m.move.ms, iterations: m.move.n ?? 1, easing: 'ease-in-out' })
      if (m.move.k === 'fly' || m.move.k === 'swim') this.sh.animate?.([{ opacity: 1 }, { opacity: 0.15, offset: 0.2 }, { opacity: 0.15, offset: 0.85 }, { opacity: 1 }], { duration: m.move.ms })
    }
    return new Promise((res) => { this.resolve = res })
  }
  /** 지금 동작을 끊고 쉬는 칸으로 */
  cancel() {
    const r = this.resolve
    this.resolve = null
    this.q = []
    this.act = ''
    this.host.removeAttribute('data-act')
    if (this.anim) { try { this.anim.cancel() } catch { /* 무시 */ } this.anim = null }
    this.draw(this.restCell)
    this.nextBlink = performance.now() + 2000 + Math.random() * 3000
    r?.(false)
  }
  private finish() {
    const r = this.resolve
    this.resolve = null
    this.act = ''
    this.anim = null
    this.host.removeAttribute('data-act')
    this.draw(this.restCell)
    this.nextBlink = performance.now() + 2000 + Math.random() * 3000
    r?.(true)
  }
  /** 쉬는 표정 (자는 중 = 눈 감고 숨쉬기 · 마음이가 고른 마음 따라 하기 …) */
  setRest(r: Rest) {
    if (r === this.rest) return
    this.rest = r
    if (!this.act && !this.mouthOn) this.draw(this.restCell)
  }
  getRest() { return this.rest }
  private posed: number | null = null
  /** 춤: 박자마다 칸을 직접 (null = 그만). 정한 칸은 다음에 정할 때까지 */
  pose(cell: number | null) {
    if (motionLevel() !== 'many') cell = null
    this.posed = cell
    if (!this.act) this.draw(cell ?? REST_CELL[this.rest])
  }
  /** 목소리에 맞춰 입 */
  mouth(on: boolean) {
    if (on === this.mouthOn) return
    this.mouthOn = on
    this.host.toggleAttribute('data-talking', on)
    if (on) { this.mouthI = 0; this.mouthAt = 0 } else if (!this.busy) this.draw(this.restCell)
  }
  tick(now: number) {
    if (this.act) {
      if (now < this.until) return
      const f = this.q.shift()
      if (f) { this.draw(f[0]); this.until = Math.max(now, this.until + f[1]); return }
      this.finish()
    }
    if (!this.active || this.posed !== null || motionLevel() === 'off') return
    if (this.mouthOn) {
      if (now < this.mouthAt) return
      const pat = this.who === 'dundun' && (this.opts.pointTalk || this.rest === 'point') ? POINT_TALK : TALK
      const [c, ms] = pat[this.mouthI++ % pat.length]
      this.draw(c === 0 ? this.restCell === 1 ? 0 : this.restCell : c)
      this.mouthAt = now + ms
      return
    }
    if (this.rest === 'sleep') {
      if (now > this.breathAt && typeof this.frame.animate === 'function') { this.breathAt = now + 4200; this.frame.animate(BREATH, { duration: 3400, easing: 'ease-in-out' }) }
      return
    }
    if (now > this.nextBlink && !this.opts.still) {
      if (this.rest === 'basic') void this.run('blink', moveOf(this.who, 'blink')!)
      else this.nextBlink = now + 3000
    }
  }
  destroy() {
    if (!cores.has(this)) return
    this.cancel()
    cores.delete(this)
    this.ro?.disconnect()
    this.sh.remove(); this.frame.remove()
    this.host.removeAttribute('data-actor')
    scheduleRank(30)
  }
}
type Move2 = NonNullable<ReturnType<typeof moveOf>>

/* ---------- 화면에서 큰 5명 고르기 ---------- */
function shownArea(c: ActorCore) {
  const w = c.doc.defaultView
  if (!w) return 0
  const r = c.host.getBoundingClientRect()
  if (r.width < 20 || r.height < 20) return 0
  const x = Math.min(r.right, w.innerWidth) - Math.max(r.left, 0), y = Math.min(r.bottom, w.innerHeight) - Math.max(r.top, 0)
  return x > r.width * 0.3 && y > r.height * 0.3 ? r.width * r.height : 0
}
let rankTimer: ReturnType<typeof setTimeout> | undefined
export function scheduleRank(ms = 120) { if (rankTimer === undefined) rankTimer = setTimeout(rank, ms) }
function rank() {
  rankTimer = undefined
  for (const c of [...cores]) if (!c.host.isConnected) c.destroy()
  const all = [...cores]
  for (const c of all) c.area = shownArea(c)
  all.sort((a, b) => b.area - a.area)
  all.forEach((c, i) => c.setActive(i < MAX_ACTIVE && c.area > 0))
  routeMouth()
}

/* ---------- 시계 하나 ---------- */
let raf = 0
let lastTick = 0
let lastRank = 0
function loop(now: number) {
  raf = 0
  if (!cores.size && !tickers.size) return
  raf = requestAnimationFrame(loop) /* 22차 1-3: 다음 그림을 먼저 예약 */
  if (!document.hidden && now - lastTick >= 40) {
    lastTick = now
    const t = performance.now()
    for (const c of [...cores]) c.tick(t)
    for (const f of [...tickers]) f(t)
    if (now - lastRank > 1000) { lastRank = now; rank() }
  }
}
/* 16차: 괴물(MonsterView 캔버스)도 이 시계 하나를 같이 씀 */
const tickers = new Set<(now: number) => void>()
export function addTicker(f: (now: number) => void) { tickers.add(f); startClock(); return () => { tickers.delete(f) } }
function startClock() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop) }

/* ---------- 입 맞추기: 캐릭터가 말하면 그 캐릭터만, 아니면 화면의 든든이(없으면 마음이) ---------- */
let playing = false
let speaker: ActorCore | null = null
/** 지금부터 나올 말은 이 캐릭터의 말 (null = 안내 목소리) */
export function setSpeaker(c: ActorCore | null) { speaker = c; routeMouth() }
export const getSpeaker = () => speaker
/** 16차: 배우가 아닌 괴물(캔버스)이 말하는 중 — 든든이·마음이 입은 다물고 있음 */
let outer = false
export function setOuterSpeaker(on: boolean) { outer = on; routeMouth() }
function guide(): ActorCore | null {
  let best: ActorCore | null = null
  for (const c of cores) {
    if (!c.active || c.opts.mouth === false || (c.who !== 'dundun' && c.who !== 'maeumi')) continue
    if (!best || (best.who !== 'dundun' && c.who === 'dundun') || (best.who === c.who && c.area > best.area)) best = c
  }
  return best
}
function routeMouth() {
  const who = playing && !outer ? speaker ?? guide() : null
  for (const c of cores) c.mouth(c === who)
}
if (typeof window !== 'undefined') {
  onVoicePlay((on) => { playing = on; routeMouth() })
  window.addEventListener('resize', () => scheduleRank(200))
  settingsStore.subscribe(() => { if (motionLevel() === 'off') for (const c of cores) c.setActive(false); else scheduleRank() })
  /* 점검용 (npm run check:motion) */
  ;(window as unknown as { __ddCores?: unknown }).__ddCores = () => [...cores].map((c) => ({ id: c.id, who: c.who, act: c.act, cell: c.cell, active: c.active, shown: c.shown, mouth: c.mouthOn, inFrame: c.doc !== document }))
}

/** 포효할 때 화면이 살짝 흔들림 (0.4초, 뒤쪽 큰 상자 하나) */
export function quake(c: ActorCore) {
  if (motionLevel() !== 'many') return
  const el = c.host.closest('[data-stage]') as HTMLElement | null
  if (el && typeof el.animate === 'function') el.animate(QUAKE, { duration: 400 })
}
