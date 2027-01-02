import { ANIMALS, animal } from '../animal-race/lines'
import { PG } from '../animal-race/bugs'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import { shuffle } from '../../shared/storage'
import { FAKES, jump, JUMPS, VERB, type Say } from './lines'
import { nextItems } from '../../shared/learn/engine'
import { up } from '../animal-race/lines'

/* 32번 2-1 로봇이 돌아본다! 규칙 (React·소리를 모름). 시계는 화면이 step(초)로 밀어 줌
   길 5칸, 기회 7번. Go 한 번에 한 칸까지. 「Stop!」 말이 끝나고 0.6초 뒤에도 누르면 한 칸 뒤로 → 계속 누르고만 있으면 제자리
   가짜 말(1단계, 세 번째부터)은 움직이면 한 칸 뒤로, 기회로 세지 않음 */
export const RULE = { cells: 5, turns: 7, grace: 0.6, cellSec: 1, tapSec: 0.35, goMin: 2.4, goMax: 3.6, goWait: 7, after: 0.5, hold: 1.7, jumpRest: 1.3, jumpWait: 8, demoAt: 4 }
export type Cmd = { kind: 'go' | 'verb' | 'jump' | 'fake'; lane: number; n: number; say: Say[]; item: string; skill: string }
export type Mode = 'say' | 'go' | 'stop' | 'hold' | 'jump' | 'listen' | 'fake' | 'rest' | 'end'
const TR: Track[] = ['sky', 'land', 'sea']
export const ABLE = { land: 'run', sea: 'swim', sky: 'fly' } as const
export const pals = (t: Track) => ANIMALS.filter((a) => a.track === t && a.easy && a.id !== 'coral' && (t !== 'land' || a.verb === 'run'))
export function makeStop(stage: number): { ids: string[]; cmds: Cmd[] } {
  const go = (): Cmd => ({ kind: 'go', lane: 0, n: 0, say: [['Go!', 'en']], item: '', skill: '' })
  if (stage <= 1) {
    const cmds: Cmd[] = [], at = shuffle([2, 3, 4, 5, 6]).slice(0, 3), words = shuffle(FAKES)
    for (let k = 0; k < RULE.turns; k++) { if (at.includes(k)) cmds.push({ kind: 'fake', lane: 0, n: 0, say: [[words.pop()!, 'en']], item: '', skill: '' }); cmds.push(go()) }
    return { ids: [shuffle([...pals('land'), /* 34번 */ ...PG.stop.map(animal)])[0].id], cmds }
  }
  const game = 'pg-stop', list = TR.map((t) => { const l = pals(t), c = nextItems('en', 1, { pool: l.map((a) => ({ skill: 'en.word.listen', item: a.en, id: a.id })), game, noReview: true })[0]; return l.find((a) => a.id === c.id)! })
  const lanes = [...shuffle([0, 1, 2]), ...shuffle([0, 1, 2]), ...shuffle([0, 1, 2])].slice(0, RULE.turns)
  return {
    ids: list.map((a) => a.id),
    cmds: lanes.map((lane, k): Cmd => {
      if (stage >= 4 && k % 2) { const n = JUMPS[Math.floor(Math.random() * JUMPS.length)]; return { kind: 'jump', lane: -1, n, say: [[jump(n), 'en']], item: 'pg-jump' + n, skill: 'num.count5' } }
      const t = TR[lane], v = VERB[t]
      return stage === 2 ? { kind: 'verb', lane, n: 0, say: [[v, 'en']], item: ABLE[t], skill: 'en.word.listen' } : { kind: 'verb', lane, n: 0, say: [[up(list[lane].en) + '!', 'en'], [v, 'en']], item: list[lane].en, skill: 'en.word.listen' }
    }),
  }
}
export type Hooks = { say(c: Cmd): void; stop(): void; /** 로봇이 다시 등을 돌림 — 화면이 next() 를 부름 */ turn(): void; back(): void; laugh(): void; wrong(lane: number): void; hop(lane: number, n: number): void; short(): void; demo(): void; again(): void; ok(c: Cmd, first: boolean, quick: boolean): void; end(won: boolean): void }
export class StopGame {
  mode: Mode = 'say'; i = 0; t = 0; /** 지금 칸 */ pos = 0; /** 다음 칸으로 가는 중 (0~1) */ part = 0; used = 0; held = -1; run = 0; len = 3; count = 0; rest = 0; miss = 0; shown = 0; started = false; bad = false; demoed = false; won = false
  constructor(public cmds: Cmd[], public on: Hooks, public rnd = Math.random) {}
  get cmd() { return this.cmds[this.i] }
  /** 지금 달리는 줄 (-1 = 아무도) */
  get moving() { return this.mode === 'go' && this.run > 0 && this.part < 1 ? this.cmd.lane : -1 }
  begin() {
    const k = this.cmd.kind
    this.mode = k === 'jump' ? 'jump' : k === 'fake' ? 'listen' : 'go'
    Object.assign(this, { t: 0, shown: 0, part: 0, run: 0, count: 0, rest: 0, miss: 0, started: false, bad: false, len: RULE.goMin + this.rnd() * (RULE.goMax - RULE.goMin) })
    this.on.say(this.cmd)
  }
  /** 「Stop!」·가짜 말이 끝남 → 0.6초는 봐 줌 */
  said() { if (this.mode === 'stop') this.mode = 'hold'; else if (this.mode === 'listen') this.mode = 'fake'; else return; this.t = -RULE.grace }
  press(lane: number) {
    this.held = lane
    if (this.mode === 'go') this.push(lane, true)
    else if (this.mode === 'jump') {
      this.count++; this.rest = 0; this.started = true
      if (this.count > this.cmd.n) { this.on.ok(this.cmd, false, false); this.on.short(); this.done() } else this.on.hop(lane, this.count)
    } else this.caught()
  }
  release() { this.held = -1 }
  private push(lane: number, fresh: boolean) {
    const c = this.cmd
    if (c.kind === 'verb' && lane !== c.lane) { if (fresh) { this.miss++; this.on.wrong(lane) } return }
    this.run = Math.max(this.run, fresh ? RULE.tapSec : 0.05)
    if (!this.started) { this.started = true; if (c.kind === 'verb') this.on.ok(c, this.miss === 0, this.shown < 0.5) }
  }
  private caught() { if ((this.mode !== 'hold' && this.mode !== 'fake') || this.t < 0 || this.bad) return; this.bad = true; this.pos = Math.max(0, this.pos - 1); this.on.back() }
  private halt() { if (this.part >= 0.5) this.pos++; this.part = 0; this.run = 0; if (this.pos >= RULE.cells) { this.finish(true); return } this.mode = 'stop'; this.t = 0; this.on.stop() }
  private finish(won: boolean) { this.won = won; this.mode = 'end'; this.on.end(won) }
  private done() {
    if (this.cmd.kind !== 'fake') this.used++
    const left = RULE.turns - this.used
    if (this.pos >= RULE.cells) this.finish(true)
    else if (left <= 0 || this.pos + left < RULE.cells) this.finish(false)
    else { this.mode = 'rest'; this.t = 0; this.on.turn() }
  }
  next() { if (this.mode === 'rest') { this.i++; this.begin() } }
  step(dt: number) {
    this.t += dt; this.shown += dt
    if (this.mode === 'go') {
      if (this.held >= 0) this.push(this.held, false)
      if (this.run > 0 && this.part < 1) { this.part = Math.min(1, this.part + dt / RULE.cellSec); if (this.part >= 1) this.len = Math.min(this.len, this.t + RULE.after) }
      this.run = Math.max(0, this.run - dt)
      if (!this.started && this.t > RULE.demoAt && !this.demoed) { this.demoed = true; this.on.demo(); this.on.again() }
      if (this.t > (this.started ? Math.max(this.len, 1.2) : RULE.goWait) && !(this.run > 0 && this.part < 1 && this.t < this.len + 1)) this.halt()
    } else if (this.mode === 'jump') {
      this.rest += dt
      if (this.started ? this.rest > RULE.jumpRest : this.t > RULE.jumpWait) { const ok = this.count === this.cmd.n; if (ok) this.pos++; this.on.ok(this.cmd, ok, false); if (!ok) this.on.short(); this.done() }
    } else if (this.mode === 'hold' || this.mode === 'fake') {
      if (this.held >= 0) this.caught()
      if (this.t > RULE.hold) { if (this.mode === 'fake' && !this.bad) this.on.laugh(); this.done() }
    }
  }
}
