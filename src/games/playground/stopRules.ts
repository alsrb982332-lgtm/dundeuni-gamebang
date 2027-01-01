import { ANIMALS } from '../animal-race/lines'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import { shuffle } from '../../shared/storage'
import { jump, JUMPS, VERB, type Say } from './lines'
import { nextItems } from '../../shared/learn/engine'
import { up } from '../animal-race/lines'

/* 28번 5장 달려라 멈춰라 규칙 (React·소리·캔버스를 모름). 시계는 화면이 step(초)로 밀어 줌
   Go: 누르면 1초 달림(꾹 누르면 계속), 처음 누른 뒤 2~4초 · Stop: 말이 끝나고 0.6초까지는 봐 줌 → 1.5~2.5초 기다리면 별
   두 번 다시 세면 그냥 별. 아무것도 안 눌러도, 계속 눌러도 끝까지 감 */
export const RULE = { runSec: 1, grace: 0.6, hold: [1.5, 2, 2.5], goMin: 2, goMax: 4, demoAt: 6, autoAt: 9, oopsGap: 0.8, oopsMax: 2, jumpRest: 1, jumpCap: 3, againAt: 4 }
export type Cmd = { kind: 'go' | 'verb' | 'jump'; lane: number; n: number; say: Say[]; item: string; skill: string }
export type Mode = 'say' | 'go' | 'stop' | 'hold' | 'jump' | 'rest' | 'end'
const TR: Track[] = ['sky', 'land', 'sea']
export const ABLE = { land: 'run', sea: 'swim', sky: 'fly' } as const
export const pals = (t: Track) => ANIMALS.filter((a) => a.track === t && a.easy && a.id !== 'coral' && (t !== 'land' || a.verb === 'run'))
export function makeStop(stage: number): { ids: string[]; cmds: Cmd[] } {
  if (stage <= 1) return { ids: [shuffle(pals('land'))[0].id], cmds: Array.from({ length: 5 }, () => ({ kind: 'go' as const, lane: 0, n: 0, say: [['Go!', 'en']] as Say[], item: '', skill: '' })) }
  const game = 'pg-stop', list = TR.map((t) => { const l = pals(t), c = nextItems('en', 1, { pool: l.map((a) => ({ skill: 'en.word.listen', item: a.en, id: a.id })), game, noReview: true })[0]; return l.find((a) => a.id === c.id)! })
  const lanes = [...shuffle([0, 1, 2]), ...shuffle([0, 1, 2])].slice(0, 5)
  return {
    ids: list.map((a) => a.id),
    cmds: lanes.map((lane, k): Cmd => {
      if (stage >= 4 && k % 2) { const n = JUMPS[Math.floor(Math.random() * JUMPS.length)]; return { kind: 'jump', lane: -1, n, say: [[jump(n), 'en']], item: 'pg-jump' + n, skill: 'num.count5' } }
      const t = TR[lane], v = VERB[t]
      return stage === 2 ? { kind: 'verb', lane, n: 0, say: [[v, 'en']], item: ABLE[t], skill: 'en.word.listen' } : { kind: 'verb', lane, n: 0, say: [[up(list[lane].en) + '!', 'en'], [v, 'en']], item: list[lane].en, skill: 'en.word.listen' }
    }),
  }
}
export type Hooks = { say(c: Cmd): void; stop(): void; star(n: number): void; oops(): void; wrong(lane: number): void; hop(lane: number, n: number): void; extra(): void; demo(): void; again(): void; ok(c: Cmd, first: boolean, quick: boolean): void; end(): void }
export class StopGame {
  mode: Mode = 'say'; i = 0; t = 0; stars = 0; held = false; run: number[]; len = 3; started = -1; count = 0; rest = 0; miss = 0; oopsN = 0; gap = 0; demoed = false; shown = 0; log: string[] = []
  constructor(public cmds: Cmd[], lanes: number, public on: Hooks, public rnd = Math.random) { this.run = Array(lanes).fill(0) }
  get cmd() { return this.cmds[this.i] }
  begin() { this.mode = this.cmd.kind === 'jump' ? 'jump' : 'go'; Object.assign(this, { t: 0, shown: 0, started: -1, count: 0, rest: 0, miss: 0, demoed: false, len: RULE.goMin + this.rnd() * (RULE.goMax - RULE.goMin) }); this.on.say(this.cmd) }
  /** 「Stop!」 말이 끝남 */
  said() { if (this.mode === 'stop') { this.mode = 'hold'; this.t = -RULE.grace; this.oopsN = 0; this.gap = 0 } }
  private start(lane: number) { this.run[lane] = RULE.runSec; if (this.started < 0) { this.started = this.t; if (this.cmd.kind === 'verb') this.on.ok(this.cmd, this.miss === 0 && !this.demoed, this.shown < 1) } }
  press(lane: number) {
    this.held = true
    if (this.mode === 'go') {
      const want = this.cmd.lane
      if (this.cmd.kind === 'verb' && lane !== want) { if (this.started < 0) { this.miss++; this.on.wrong(lane) } return }
      this.start(want)
    } else if (this.mode === 'jump') {
      if (this.count >= this.cmd.n) { this.on.extra(); return }
      this.count++; this.rest = 0; this.on.hop(lane, this.count)
      if (this.count === this.cmd.n) { this.started = this.t; this.on.ok(this.cmd, this.miss === 0, false) }
    } else if (this.mode === 'hold' && this.t >= 0) this.bad()
  }
  release() { this.held = false }
  private bad() { if (this.gap > 0 || this.oopsN >= RULE.oopsMax) return; this.oopsN++; this.gap = RULE.oopsGap; this.t = 0; this.on.oops() }
  private halt() { this.mode = 'stop'; this.t = 0; this.run.fill(0); this.on.stop() }
  private star() { this.stars++; this.mode = 'rest'; this.t = 0; this.log.push('star' + this.i); this.on.star(this.stars) }
  /** 별을 준 뒤 화면이 말을 마치면 다음 */
  next() { if (this.mode !== 'rest') return; if (this.i + 1 >= this.cmds.length) { this.mode = 'end'; this.on.end() } else { this.i++; this.begin() } }
  step(dt: number) {
    this.t += dt; this.shown += dt; this.gap = Math.max(0, this.gap - dt)
    if (this.mode === 'go') {
      const w = this.cmd.lane
      if (this.held && this.started >= 0) this.run[w] = Math.max(this.run[w], 0.1)
      for (let k = 0; k < this.run.length; k++) this.run[k] = Math.max(0, this.run[k] - dt)
      if (this.started < 0) { if (this.t > RULE.demoAt && !this.demoed) { this.demoed = true; this.on.demo() } if (this.t > RULE.autoAt) this.start(w) } else if (this.t - this.started > this.len) this.halt()
    } else if (this.mode === 'jump') {
      this.rest += dt
      if (this.count >= this.cmd.n) { if (this.rest > RULE.jumpRest || this.t - this.started > RULE.jumpCap) this.star() } else if (this.rest > RULE.againAt) { this.rest = 0; this.miss++; if (this.miss === 1) { this.demoed = true; this.on.demo(); this.on.again() } else { this.press(0); this.held = false } }
    } else if (this.mode === 'hold') {
      if (this.held && this.t >= 0) this.bad()
      if (this.t > RULE.hold[Math.min(2, this.i >> 1)]) this.star()
    }
  }
}
