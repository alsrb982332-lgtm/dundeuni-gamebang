import type { Sheet, Track } from '../../shared/art/characters/animalpals/animalpals.js'

/* 27번 의뢰서 2장: 경주 규칙 (React·캔버스·소리를 모름). step(dt) 로만 움직이고 on 으로 알림. 길이 단위 = 아이 동물 크기
   부모 요청(2027-01-01): 문을 하나 지날 때마다 달리는 길이 길어지고(gap) 부스터가 세짐(lv) · 달리는 동안 누르면 폴짝, 길 위의 별은 저절로 모임 */
export type Runner = { id: string; x: number; v: number; y: number; vy: number; f: number; hop: number; go?: Sheet; idle?: Sheet; /** 31번: 닫힌 문을 먼저 넘어간 친구 */ over?: boolean }
export type Spark = { x: number; y: number; vx: number; vy: number; r: number; a: number; c: string; k: 'dust' | 'star' }
export type Star = { x: number; h: number; got: boolean }
export type Mode = 'load' | 'wait' | 'run' | 'ask' | 'sprint' | 'done'
export type RaceOn = { gate: (i: number) => void; sprint: () => void; finish: () => void; leg: () => void; star: () => void; count: (n: number) => void; whoosh: () => void }
export const COLORS = ['#ff7f9e', '#ffc93c', '#57bf6b', '#4a86e8', '#9561d8']

/** k 번째 문까지(0부터) 달리는 길이 — 뒤로 갈수록 길어짐 */
export const gap = (k: number, baby: boolean) => (k === 0 ? 8 : baby ? 9 + 5 * k : 14 + 6 * k)
export const cruise = (lv: number) => 2.6 + 0.3 * lv
export const fast = (lv: number) => 3.8 + 0.6 * lv
export const boostSec = (lv: number, first: boolean) => (2.4 + 0.5 * lv) * (first ? 1 : 0.55)
/* 31번 (형 방): 친구의 자리 = 점수 차이. 문마다 얻는 것으로 치는 점수(rates), 점수 1점 = 0.35칸, 뒤 0.9 · 앞 1.2칸까지 */
export type Fair = { /** 지금까지 아이 점수 */ score: number; /** 친구가 문마다 얻는 점수 */ rates: number[]; /** 첫 문까지 · 그다음 문까지(없으면 지금 길이) */ first: number; next?: number }
export const PER = 0.35
export const relOf = (diff: number) => Math.max(-0.9, Math.min(1.2, -diff * PER))
const STEP = 1.8 /* 힘껏 달리기: 누를 때마다 나가는 길이 */

export class Race {
  gates: { x: number; open: number }[] = []
  stars: Star[] = []
  end: number
  i = 0
  cam = 0
  t = 0
  mode: Mode = 'load'
  run: Runner[]
  sparks: Spark[] = []
  boost = 0
  /** 지나온 문의 수 (이어달리기는 앞 나라에서 지난 것도) */
  lv: number
  sp: { n: number; k: number; from: number; idle: number } | null = null
  fair?: Fair
  /** 수 징검다리: at = 밟고 있는 돌 */
  stones?: { x: number; gap: number; n: number; at: number; text: (string | undefined)[] }
  /** 31번 로봇: 몰고 가는 공 (to = 가진 선수) · 배터리가 찰수록 반짝임 0~1 */
  ball?: { x: number; l: number; to: number; f: number }
  shine = 0
  /** 34번: 바다 대신 연못 (곤충 이어달리기) */
  pond = false
  private knock: { t: number; x: number } | null = null
  /** 마지막 도전에서 친구들이 먼저 나간 걸음 · 지금까지 딴 점수 */
  private shove = 0
  private live = 0
  private closing = false
  /** 꾸밈 없애기 (동작 줄이기 켬) */
  plain = false
  /** 느린 태블릿: 먼지·물방울만 뺌 (바람·무지개·별은 그대로) */
  lite = false
  track: Track
  baby: boolean
  win: string
  private last: boolean
  private sprintN: number
  private on: RaceOn
  private rnd: () => number
  constructor(o: { track: Track; ids: string[]; gates: number; from?: number; sprint: number; last?: boolean; baby?: boolean; win?: string; fair?: Fair; on: RaceOn; rnd?: () => number }) {
    this.track = o.track; this.baby = !!o.baby; this.lv = o.from ?? 0; this.last = o.last !== false; this.sprintN = o.sprint; this.on = o.on; this.rnd = o.rnd ?? Math.random
    this.win = o.win ?? o.ids[0]; this.fair = o.fair
    let x = 0
    for (let k = 0; k < o.gates; k++) { const a = x; x += o.fair ? (k === 0 ? o.fair.first : o.fair.next ?? gap(this.lv + k, this.baby)) : k === 0 && this.lv ? 6 : gap(this.lv + k, this.baby); this.gates.push({ x, open: 0 }); this.lay(a + (k ? 2.5 : 4), x - 3) }
    const tail = o.fair?.next ?? gap(this.lv + o.gates, this.baby); this.lay(x + 2.5, x + tail - 3)
    this.end = x + tail + (this.last ? STEP * o.sprint + 1 : 0)
    this.run = o.ids.map((id) => ({ id, x: 0, v: 0, y: 0, vy: 0, f: this.rnd(), hop: 0 }))
  }
  /** 길 위의 별: 낮은 것 네 개(달리면 모임) → 높은 것 세 개(폴짝 뛰면 모임) */
  private lay(a: number, b: number) { let k = 0; for (let x = a; x < b; x += 1.1, k++) { const m = k % 9; if (m < 4) this.stars.push({ x, h: 0, got: false }); else if (m > 5) this.stars.push({ x, h: m === 7 ? 0.72 : 0.55, got: false }) } }
  get me() { return this.run[0] }
  get progress() { return Math.min(1, this.me.x / (this.end - 0.6)) }
  get sprintAt() { return this.end - STEP * this.sprintN - 1 }
  pass(first: boolean, boost = true) {
    const g = this.gates[this.i]
    if (!g || this.mode !== 'ask') return
    if (this.knock) { this.knock = null; this.me.x = g.x - 0.78 }
    for (const r of this.run) r.over = false
    if (this.ball) this.ball.to = 0
    g.open = g.open || 0.01; this.i++; this.lv++; this.mode = 'run'; if (!this.fair || boost) this.kick(boostSec(this.lv, first))
  }
  /* ---------- 31번: 밀려나기 · 징검다리 ---------- */
  /** 문에 콩: 내 동물은 뒤로 통, 친구 하나(who)는 문을 폴짝 넘어 앞서감 */
  bump(who: number) {
    if (this.mode !== 'ask') return
    this.knock = { t: 0, x: this.me.x }; this.me.vy = 1.5; this.me.y = 0.001
    const r = this.run[who]; if (r && !r.over) { r.over = true; if (this.ball) this.ball.to = who; r.vy = 3.6; r.y = 0.001 }
  }
  /** 다음 돌로 크게 한 걸음. live = 지금까지로 치는 점수 */
  hop(text: string, live: number) { const s = this.stones; if (!s || s.at >= s.n) return; s.at++; s.text[s.at] = text; this.live = live; this.me.vy = 3.3; this.me.y = 0.001; this.on.whoosh() }
  /** 제자리에서 콩, 친구들이 한 걸음 */
  slip(live: number) { this.live = live; this.shove = Math.min(2, this.shove + 1); this.me.vy = 1.2; this.me.y = 0.001; this.run.slice(1).forEach((r, i) => { r.hop = 0.05 + i * 0.15 }) }
  /** 마지막 점수를 받고 결승선으로 */
  close(pts: number) { if (!this.fair) return; this.fair.score += pts; this.live = 0; this.shove = 0; this.closing = true; this.boost = 0.9; this.on.whoosh() }
  /** 나와 i 번 친구의 점수 차이 (+ 면 내가 앞) */
  diff(i: number) { const f = this.fair!; return f.score + this.live - f.rates[i - 1] * this.lv - this.shove }
  /** i 번 친구가 나보다 몇 칸 앞인가 */
  rel(i: number) { const d = this.diff(i); return this.closing ? (d > -1e-6 ? Math.min(-PER, relOf(d)) : Math.max(PER, relOf(d))) : relOf(d) }
  /** 부스터 켜기: 빠르게 + 먼지 구름 */
  private kick(sec: number) { this.boost = Math.max(this.boost, sec); this.on.whoosh(); if (!this.plain) for (let k = 0; k < 12; k++) this.spark({ x: this.me.x - 0.4, y: 0.1 + this.rnd() * 0.5, vx: -1 - this.rnd() * 2, vy: (this.rnd() - 0.3) * 0.8, r: 0.05 + this.rnd() * 0.06, a: 1, c: '', k: 'dust' }) }
  private spark(s: Spark) { if (this.lite && s.k === 'dust') return; if (this.sparks.length < 46) this.sparks.push(s) }
  /** 달리는 동안 누르면 폴짝 */
  jump() { const m = this.me; if (this.mode !== 'run' || m.y > 0) return false; m.vy = 3.3; m.y = 0.001; this.run.slice(1).forEach((r, i) => { r.hop = 0.22 + i * 0.18 }); return true }
  /** 힘껏 달리기 한 번 누름 */
  push() {
    const s = this.sp
    if (this.mode !== 'sprint' || !s || s.k >= s.n) return false
    s.k++; s.idle = 0; this.boost = 0.7; this.on.whoosh(); this.on.count(s.k); return true
  }
  order() { if (this.fair) return this.run.map((r, i) => ({ id: r.id, d: i ? -this.diff(i) : 0, i })).sort((a, b) => (Math.abs(a.d - b.d) < 1e-6 ? a.i - b.i : b.d - a.d)).map((x) => x.id); const ids = this.run.map((r) => r.id); return [this.win, ...ids.filter((i) => i !== this.win)] }

  step(dt: number) {
    if (this.mode === 'load') return
    this.t += dt
    const me = this.me, next = this.gates[this.i], stop = next ? next.x - 0.78 : 1e9
    let v = 0
    if (this.mode === 'run') v = this.boost > 0 ? fast(this.lv) : cruise(this.lv)
    if (this.mode === 'sprint') { const s = this.sp!, z = this.stones, goal = z ? (this.closing ? this.end + 0.55 : z.x + z.gap * z.at) : s.from + (this.end + 0.55 - s.from) * s.k / s.n; v = Math.max(0, Math.min(7.5, (goal - me.x) * 3)); s.idle += dt; if (!z && s.idle > 6) this.push() }
    if (this.mode === 'done') v = Math.max(0, 2.6 - (me.x - this.end) * 1.1)
    this.boost = Math.max(0, this.boost - dt)
    me.v += (v - me.v) * Math.min(1, dt * 6); me.x += me.v * dt
    if (this.knock) { /* 0.4초에 1.2칸 밀렸다가 다시 문 앞으로 걸어옴 */ const k = this.knock; k.t += dt; if (k.t < 0.4) { const p = k.t / 0.4; me.x = k.x + (stop - 1.2 - k.x) * (1 - (1 - p) ** 2); me.v = 0 } else { me.v = 1.9; me.x += me.v * dt; if (me.x >= stop) { me.x = stop; me.v = 0; this.knock = null } } }
    if (this.mode === 'run') {
      if (next && me.x >= stop) { me.x = stop; me.v = 0; this.boost = 0; this.mode = 'ask'; this.on.gate(this.i) }
      else if (!next && this.last && me.x >= this.sprintAt) { this.mode = 'sprint'; this.sp = { n: this.sprintN, k: 0, from: me.x, idle: 0 }; if (this.fair) { me.v = 0; this.boost = 0; this.stones = { x: me.x, gap: STEP, n: this.sprintN, at: 0, text: [] } } this.on.sprint() }
      else if (!next && !this.last && me.x >= this.end) { this.mode = 'done'; this.on.leg() }
    }
    if (this.mode === 'sprint' && (this.stones ? this.closing : this.sp!.k >= this.sp!.n) && me.x >= this.end + 0.1) { this.mode = 'done'; this.on.finish() }
    /* 친구들은 늘 곁에서. 문이 닫혀 있으면 함께 기다림 */
    const shut = this.gates.find((g) => !g.open)
    this.run.forEach((r, i) => {
      if (i) {
        let want = me.x + (i === 1 ? 0.35 : -0.3) + 0.28 * Math.sin(this.t * 0.8 + i * 2.3) - (this.boost > 0 ? 0.45 : 0)
        if (this.last && this.sp) { const k = this.sp.k / this.sp.n; want = me.x + (r.id === this.win ? 0.5 : -0.45 - 0.2 * i) * (0.3 + 0.7 * k) }
        if (this.fair) want = me.x + this.rel(i) + 0.05 * Math.sin(this.t * 0.8 + i * 2.3)
        if (r.over && next) want = next.x + (i === 1 ? 0.45 : 0.25)
        else if (shut) want = Math.min(want, shut.x - 0.8)
        let nx = Math.max(r.x + (this.fair && this.mode === 'run' ? me.v * dt * 0.55 : 0), r.x + me.v * dt + (want - r.x) * Math.min(1, dt * 3))
        if (shut && !r.over) nx = Math.min(nx, Math.max(r.x, shut.x - 0.8))
        r.v += ((nx - r.x) / Math.max(dt, 0.001) - r.v) * 0.3; r.x = nx
        if (r.hop) { r.hop -= dt; if (r.hop <= 0) { r.hop = 0; r.vy = 3; r.y = 0.001 } }
      }
      if (r.y > 0) { r.y += r.vy * dt; r.vy -= 7.6 * dt; if (r.y <= 0) { r.y = 0; r.vy = 0 } }
      const go = r.v > 0.25 || r.y > 0 || !!r.over, ms = (go ? r.go?.ms : r.idle?.ms) ?? 600
      r.f = (r.f + (dt * 1000) / ms * (go ? Math.min(2.1, 0.65 + r.v * 0.22) : 1)) % 1
      if (!this.plain && go && r.y <= 0 && this.rnd() < dt * (i ? 3 : 8)) this.spark({ x: r.x - 0.42 + 0.34 * i, y: 0.02 + this.rnd() * (this.track === 'land' ? 0.06 : 0.5) + i, vx: 0, vy: this.track === 'sea' ? 0.35 : 0.1, r: 0.025 + this.rnd() * 0.05, a: 0.85, c: '', k: 'dust' })
    })
    if (this.ball) { const b = this.ball, o = this.run[b.to], x = b.x, k = Math.min(1, dt * 9); b.x += o.v * dt; b.x += (o.x + 0.46 - b.x) * k; b.l += (b.to - b.l) * Math.min(1, dt * 5); b.f += b.x - x }
    if (!this.plain && this.shine > 0 && this.rnd() < dt * this.shine * 7) this.spark({ x: me.x - 0.4 + this.rnd() * 0.8, y: 0.1 + this.rnd() * 0.9, vx: me.v, vy: 0.4, r: 0.05 + this.rnd() * 0.05, a: 1, c: COLORS[1], k: 'star' })
    /* 부스터 꼬리: 세 번째 문부터 별이 흩날림 */
    if (!this.plain && this.boost > 0 && this.lv >= 3 && this.rnd() < dt * (8 + this.lv * 2)) this.spark({ x: me.x - 0.4, y: 0.15 + this.rnd() * 0.6, vx: -0.8, vy: this.rnd() - 0.4, r: 0.05 + this.rnd() * 0.05, a: 1, c: COLORS[Math.floor(this.rnd() * 5)], k: 'star' })
    for (const s of this.stars) if (!s.got && s.x < me.x + 0.25) {
      if (s.x > me.x - 0.45 && Math.abs(s.h - me.y) < 0.4) { s.got = true; this.on.star(); if (!this.plain) for (let k = 0; k < 4; k++) this.spark({ x: s.x, y: 0.4 + s.h, vx: (this.rnd() - 0.3) * 2, vy: this.rnd() * 1.6, r: 0.045, a: 1, c: COLORS[1], k: 'star' }) }
    }
    if (this.stars[0] && this.stars[0].x < this.cam - 3) this.stars.shift()
    this.sparks = this.sparks.filter((d) => (d.a -= dt * 1.5) > 0)
    for (const d of this.sparks) { d.x += d.vx * dt; d.y += d.vy * dt; if (d.k === 'dust') d.r += dt * 0.05 }
    for (const g of this.gates) if (g.open && g.open < 1) g.open = Math.min(1, g.open + dt * 3.2)
    this.cam += ((this.knock ? (me.x + stop) / 2 : me.x) - this.cam) * Math.min(1, dt * 8)
  }
}
