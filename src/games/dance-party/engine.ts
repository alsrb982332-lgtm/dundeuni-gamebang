import { holdPresence } from '../../shared/presence'
import { audioOut } from '../../shared/sfx'
import { accelAt, bassRoot, Clock, freqOf, timeline, type Inst, type Song, type Timeline } from './logic'

/* 19차 D-6: 악보 연주 엔진 — 음원 파일 없이 Web Audio 로 (게임방 공통 AudioContext 하나)
   미리 예약 방식: 25ms 마다 0.15초 앞까지 음을 예약. 화면은 같은 오디오 시계(Clock)로 지금 박을 계산
   악기: 실로폰 · 종 · 피아노 · 베이스 · 북 · 탬버린 · 마라카스 (모두 만든 소리, 큰 소리 없음) */

export type Layer = 'drum' | 'tamb' | 'xylo' | 'maracas'
export type PlayOpts = {
  /** 따라 춤·얼음 땡: 기본 북장단(작게) / 꼬마 지휘자: 아이가 고른 악기만 */
  groove?: boolean
  freezes?: number[]
  /** 얼음 시간(초) */
  holdSecs?: () => number
  onFreeze?: (on: boolean) => void
  onEnd?: () => void
}

const STEP = 0.25
const AHEAD = 0.15

export class Player {
  readonly tl: Timeline
  readonly clock: Clock
  private c: AudioContext
  private out: GainNode
  private noise: AudioBuffer
  private sched = 0
  private timer = 0
  private speed = 1
  private ended = false
  private stopped = false
  private endAt = Infinity
  private passIdx = 0
  layers = new Set<Layer>()
  private freezes: number[]
  private holds: { from: number; to: number }[] = []

  static create(song: Song, opts: PlayOpts = {}) {
    const a = audioOut()
    return a ? new Player(a.c, a.out, song, opts) : null
  }

  private constructor(c: AudioContext, master: GainNode, readonly song: Song, readonly opts: PlayOpts) {
    this.c = c
    this.out = c.createGain()
    this.out.gain.value = 0.5 /* 최대 크기 제한 (게임방 소리 크기를 거쳐 나감) */
    this.out.connect(master)
    this.tl = timeline(song)
    this.freezes = [...(opts.freezes ?? [])]
    /* 잡음 재료는 시작할 때 한 번만 (박자마다 만들지 않음) */
    const n = Math.floor(c.sampleRate * 0.3)
    this.noise = c.createBuffer(1, n, c.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    this.clock = new Clock(c.currentTime + 0.25, this.spb(0))
  }

  private spb(beat: number) { return 60 / (this.song.bpm * this.speed * accelAt(this.song, this.tl, beat)) }
  now() { return this.c.currentTime }
  /** 지금 박 · 얼음 · 끝 */
  state() {
    const t = this.c.currentTime
    const s = this.clock.beatAt(t)
    return { ...s, done: t >= this.endAt }
  }

  start() {
    if (this.timer) return
    if (this.c.state === 'suspended') void this.c.resume()
    this.timer = window.setInterval(() => this.tick(), 25)
    holdPresence('dance', true) /* 18차 12번: 춤추는 동안은 누르지 않아도 노는 중 */
    this.tick()
  }
  stop() {
    this.stopped = true
    holdPresence('dance', false)
    clearInterval(this.timer); this.timer = 0
    try { this.out.gain.setTargetAtTime(0, this.c.currentTime, 0.05); setTimeout(() => this.out.disconnect(), 400) } catch { /* 무시 */ }
  }
  getSpeed() { return this.speed }
  /** 거북이·토끼 빠르기 (0.8 · 1 · 1.25) */
  setSpeed(s: number) {
    this.speed = s
    this.clock.retime(this.sched, this.spb(this.sched))
  }

  private tick() {
    if (this.stopped) return
    const horizon = this.c.currentTime + AHEAD
    let guard = 0
    while (guard++ < 64) {
      const t = this.clock.timeOf(this.sched)
      if (t > horizon) break
      if (this.sched >= this.tl.total - 1e-6) {
        if (!this.ended) {
          this.ended = true
          this.endAt = t + 0.6
          clearInterval(this.timer); this.timer = 0
          const ms = Math.max(0, (this.endAt - this.c.currentTime) * 1000)
          window.setTimeout(() => { if (!this.stopped) this.opts.onEnd?.() }, ms)
        }
        break
      }
      /* 부르기(pass)가 바뀌면 빠르기 배수 다시 (몸 노래: 점점 빨라지기) */
      const pass = Math.floor(this.sched / this.tl.passBeats + 1e-9)
      if (pass !== this.passIdx) { this.passIdx = pass; this.clock.retime(this.sched, this.spb(this.sched)) }
      /* 얼음 땡: 이 박에서 잠깐 멈춤 */
      if (this.freezes.length && this.sched >= this.freezes[0] - 1e-6) {
        this.freezes.shift()
        const secs = this.opts.holdSecs?.() ?? 2.5
        const from = this.clock.timeOf(this.sched)
        this.clock.hold(this.sched, secs, this.spb(this.sched))
        this.holds.push({ from, to: from + secs })
        const c = this.c, cb = this.opts.onFreeze
        window.setTimeout(() => { if (!this.stopped) cb?.(true) }, Math.max(0, (from - c.currentTime) * 1000))
        window.setTimeout(() => { if (!this.stopped) cb?.(false) }, Math.max(0, (from + secs - c.currentTime) * 1000))
        continue
      }
      this.scheduleStep(this.sched, this.sched + STEP)
      this.sched = Math.round((this.sched + STEP) * 1000) / 1000
    }
  }

  private scheduleStep(b0: number, b1: number) {
    const spb = this.clock.last.spb || this.spb(b0)
    for (const n of this.tl.notes) {
      if (n.beat < b0 - 1e-6 || n.beat >= b1 - 1e-6 || n.midi == null) continue
      const t = this.clock.timeOf(n.beat), d = n.dur * spb
      this.voice(this.song.inst, freqOf(n.midi), t, d, 0.22)
      if (this.layers.has('xylo')) this.voice('xylo', freqOf(n.midi + 12), t, d, 0.1)
    }
    /* 박자 격자: 베이스(2박마다) · 북 · 탬버린 · 마라카스 */
    for (let b = Math.ceil(b0 * 2 - 1e-6) / 2; b < b1 - 1e-6; b += 0.5) {
      const t = this.clock.timeOf(b)
      const whole = Math.abs(b - Math.round(b)) < 1e-6
      const beatN = Math.round(b)
      if (whole && beatN % 2 === 0) {
        const mel = this.tl.notes.find((x) => x.beat <= b + 1e-6 && x.beat + x.dur > b + 1e-6)
        this.bass(freqOf(bassRoot(mel?.midi ?? null)), t, spb * 1.8)
      }
      const groove = this.opts.groove
      if (whole && (this.layers.has('drum') ? true : groove && beatN % 2 === 0)) this.kick(t, this.layers.has('drum') ? 0.5 : 0.28)
      if (whole && (this.layers.has('tamb') ? beatN % 2 === 1 : groove && beatN % 2 === 1)) this.hiss(t, 0.07, 7000, this.layers.has('tamb') ? 0.16 : 0.07)
      if (this.layers.has('maracas')) this.hiss(t, 0.04, 4500, whole ? 0.1 : 0.06)
    }
  }

  /* ---------- 악기 ---------- */
  private env(g: GainNode, t: number, peak: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  }
  private voice(inst: Inst, f: number, t: number, d: number, v: number) {
    const c = this.c
    const g = c.createGain(); g.connect(this.out)
    const o = c.createOscillator()
    const decay = inst === 'bell' ? Math.max(0.9, d * 1.4) : inst === 'xylo' ? 0.45 : Math.max(0.5, d * 1.1)
    o.type = inst === 'piano' ? 'triangle' : 'sine'
    o.frequency.value = f
    o.connect(g); this.env(g, t, v, decay)
    o.start(t); o.stop(t + decay + 0.05)
    /* 배음 하나 (실로폰·종 느낌) */
    const o2 = c.createOscillator(), g2 = c.createGain()
    o2.type = 'sine'; o2.frequency.value = f * (inst === 'bell' ? 2.76 : inst === 'xylo' ? 4 : 2)
    o2.connect(g2); g2.connect(this.out); this.env(g2, t, v * (inst === 'piano' ? 0.18 : 0.3), decay * 0.35)
    o2.start(t); o2.stop(t + decay * 0.35 + 0.05)
  }
  private bass(f: number, t: number, d: number) {
    const o = this.c.createOscillator(), g = this.c.createGain()
    o.type = 'triangle'; o.frequency.value = f
    o.connect(g); g.connect(this.out); this.env(g, t, 0.16, Math.min(1.2, d))
    o.start(t); o.stop(t + d + 0.05)
  }
  private kick(t: number, v: number) {
    const o = this.c.createOscillator(), g = this.c.createGain()
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14)
    o.connect(g); g.connect(this.out); this.env(g, t, v, 0.2)
    o.start(t); o.stop(t + 0.25)
  }
  private hiss(t: number, d: number, hp: number, v: number) {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain()
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hp
    s.connect(f); f.connect(g); g.connect(this.out); this.env(g, t, v, d)
    s.start(t, Math.random() * 0.2, d + 0.03)
  }
}
