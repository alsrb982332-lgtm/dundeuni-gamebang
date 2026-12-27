/* 20번 알 팡팡 — 놀이 규칙 (React·캔버스·소리를 모름). step(dt) 로만 움직이고 onEvent 로 알림
   한 문제 = 알이 곡선으로 날아와 줄 서기(enter) → 살피기(show) → 내려오기(fall) → 깨기(hatch)
   부모 요청 (2026-12-27): 자리를 한 번만 골라도 별 3개가 저절로 「퉁·퉁·퉁」 나가서 세 번째에 깨짐 (금 → 큰 금 + 흔들 → 팡) */
export const TUNE = {
  ENTER: 0.9, SHOW: 1.3,
  FALL: 7, FALL_MIN: 4.5, FALL_MAX: 9,
  MOVE: 0.16,
  /** 알 하나를 깨는 별 수 · 별 사이 */
  SHOTS: 3, FIRE_GAP: 0.28,
  STAR_SEC: 0.42,
  HATCH: 2.3, HATCH_SHORT: 1.1, PASS: 0.7,
  BOSS_HITS: 3,
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 알 하나에 든 것: id 가 같으면 같은 답 · pic = 그림이 같은지 가리는 이름표 · group = 닮은 그림 무리 */
export type EggItem = { id: string; pic: string; cat: string; groups?: string[]; /** 깨진 뒤 짧게 (스펠링 가운데 글자) */ short?: boolean }
export type Egg<W> = { w: W; lane: number; p: number; gray: boolean; hit: number; color: number; cracks: number }
export type Ev<W> =
  | { type: 'ask'; w: W; back: boolean; boss: boolean }
  | { type: 'move' | 'shoot'; lane: number }
  | { type: 'tick'; lane: number; n: number; boss: boolean }
  | { type: 'bonk'; w: W; target: W; tries: number; boss: boolean; lane: number }
  | { type: 'hatch'; w: W; lane: number; first: boolean; back: boolean; quick: boolean; last: boolean }
  | { type: 'pass'; w: W; toNest: boolean; touched: boolean; back: boolean; lane: number }
  | { type: 'crack'; w: W; n: number }
  | { type: 'wait' | 'bossOut' }
  | { type: 'end'; met: W[]; nest: W[] }

export type Cfg = {
  lanes: 2 | 3
  /** 내려오는 시간(초). 0 = 내려오지 않고 줄 서서 기다림 (동생 방) */
  fall: number
  boss: boolean
  sameCat?: boolean
  /** 차례대로만 나옴 (스펠링) — 놓치면 그 글자가 바로 다시, 둥지 없음 */
  ordered?: boolean
  /** 몇 번 틀리면 정답이 통통 (형 2 · 동생 1) */
  helpAt: number
  hatch?: number
}
export type Phase = 'idle' | 'enter' | 'show' | 'fall' | 'hatch' | 'pass' | 'bossIn' | 'boss' | 'bossWait' | 'bossOut' | 'end'

const near = (a: EggItem, b: EggItem) => a.id === b.id || a.pic === b.pic || !!a.groups?.some((g) => b.groups?.includes(g))
/** 문제: 정답 1 + 서로 다른 그림. 정답 자리는 고르게 (같은 자리 3번 연속 없음) */
export function makeQuestion<W extends EggItem>(target: W, pool: W[], hist: number[], lanes: number, rnd: () => number = Math.random, sameCat = false) {
  const mix = pool.map((w) => [rnd(), w] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  const fit = (w: W) => (w.cat === target.cat) === sameCat
  const out: W[] = []
  for (const list of [mix.filter(fit), mix.filter((w) => !fit(w))]) for (const w of list) {
    if (out.length >= lanes - 1) break
    if (!near(w, target) && !out.some((o) => near(o, w))) out.push(w)
  }
  /* 닮은 것뿐이면 (만난 낱말이 적은 대왕 알) 그림만 다르면 됨 */
  for (const w of mix) if (out.length < lanes - 1 && w.id !== target.id && w.pic !== target.pic && !out.some((o) => o.id === w.id || o.pic === w.pic)) out.push(w)
  let free = Array.from({ length: lanes }, (_, i) => i)
  const n = hist.length
  if (n >= 2 && hist[n - 1] === hist[n - 2]) free = free.filter((l) => l !== hist[n - 1])
  const at = free[Math.floor(rnd() * free.length)]
  hist.push(at)
  const words: W[] = []
  for (let l = 0, k = 0; l < lanes; l++) words.push(l === at ? target : out[k++])
  return { target, at, words }
}

type Star = { on: boolean; lane: number; p: number }
export class Game<W extends EggItem> {
  queue: { w: W; back: boolean }[]
  total: number
  hist: number[] = []
  met: W[] = []
  nest: W[] = []
  fall: number
  streak = 0
  lane: number
  /** 화면에 보이는 자리 (부드럽게 따라감) */
  px: number
  /** 미리 만들어 두고 다시 씀 */
  stars: Star[] = Array.from({ length: 6 }, () => ({ on: false, lane: 0, p: 0 }))
  phase: Phase = 'idle'
  t = 0
  shotT = 9
  cool = 0
  armed = false
  untouched = 0
  tries = 0
  touched = false
  waiting = false
  cur!: { w: W; back: boolean }
  q!: { target: W; at: number; words: W[] }
  eggs: Egg<W>[] = []
  winner: Egg<W> | null = null
  boss: { hits: number } | null = null
  private bossWords: W[] = []
  /** 별이 처음 닿은 알이 정답이었나 (기록은 이것 하나) */
  private firstOk: boolean | null = null
  private quick = false
  /** 줄 선 뒤 지난 시간 (찍기 가리기) */
  private lined = 0
  constructor(targets: W[], public pool: W[], public cfg: Cfg, private onEvent: (e: Ev<W>) => void = () => {}, private rnd: () => number = Math.random, private bossFrom?: W[]) {
    this.queue = targets.map((w) => ({ w, back: false }))
    this.total = targets.length
    this.fall = cfg.fall
    this.lane = this.px = cfg.lanes === 3 ? 1 : 0
    this.next()
  }
  private set(p: Phase) { this.phase = p; this.t = 0 }
  private reset() { for (const s of this.stars) s.on = false; this.armed = false; this.tries = 0; this.touched = false; this.waiting = false; this.firstOk = null; this.quick = false; this.lined = 0 }
  private lay(words: W[]) {
    const c = Math.floor(this.rnd() * 6)
    this.eggs = words.map((w, lane) => ({ w, lane, p: 0, gray: false, hit: 0, color: (c + lane * 2) % 6, cracks: 0 }))
  }
  /** 정답을 도와주는 중 (통통 + 카드에 그림) */
  get help() { return this.tries >= this.cfg.helpAt || this.cur.back }
  private next() {
    this.reset(); this.winner = null
    const c = this.queue.shift()
    if (!c) { if (this.cfg.boss) this.startBoss(); else this.finish(); return }
    this.cur = c
    this.q = makeQuestion(c.w, this.pool, this.hist, this.cfg.lanes, this.rnd, this.cfg.sameCat)
    this.lay(this.q.words)
    this.set('enter'); this.onEvent({ type: 'ask', w: c.w, back: c.back, boss: false })
  }
  private finish() { this.set('end'); this.onEvent({ type: 'end', met: this.met, nest: this.nest }) }
  /* ---- 대왕 알: 내려오지 않음. 창문 3개 가운데 오늘 만난 낱말 — 세 문제를 맞히면 갈라짐 ---- */
  private startBoss() {
    this.boss = { hits: 0 }
    const l: W[] = []
    const from = this.bossFrom ?? [...this.met, ...this.nest, ...this.pool]
    for (const w of from) if (l.length < Math.max(3, this.bossFrom ? 0 : this.met.length) && !l.some((x) => near(x, w))) l.push(w)
    this.bossWords = l
    this.bossAsk(true)
  }
  private bossAsk(first: boolean) {
    this.reset()
    const t = this.bossWords[this.boss!.hits % this.bossWords.length]
    this.cur = { w: t, back: false }
    this.q = makeQuestion(t, this.bossWords, this.hist, 3, this.rnd)
    this.lay(this.q.words)
    this.set(first ? 'bossIn' : 'boss'); this.onEvent({ type: 'ask', w: t, back: false, boss: true })
  }
  /** 아이가 자리를 고름 (화면 아무 곳이나). 고르기 전에는 쏘지 않음 */
  pick(lane: number) {
    lane = clamp(lane, 0, this.cfg.lanes - 1)
    if (!['enter', 'show', 'fall', 'bossIn', 'boss'].includes(this.phase)) return
    const same = lane === this.lane
    if (!this.touched) this.quick = this.lined < 1 /* 19차 찍기 가리기: 줄 선 때부터 1초 */
    this.lane = lane; this.armed = !this.eggs[lane].gray; this.touched = true; this.untouched = 0; this.waiting = false
    if (!same) this.cool = Math.max(this.cool, TUNE.MOVE)
    this.onEvent({ type: 'move', lane })
  }
  private get live() { return this.phase === 'show' || this.phase === 'fall' || this.phase === 'boss' }
  /** 이 알로 가는 별이 있거나 금이 간 알을 쏘는 중 → 세 발이 다 닿을 때까지 알이 기다려 줌 */
  private get volley() { return this.armed || this.stars.some((s) => s.on && !this.eggs[s.lane].gray) }
  private hitEgg(e: Egg<W>) {
    const boss = this.phase === 'boss', right = e.w.id === this.cur.w.id
    e.hit = 1
    if (this.firstOk === null) this.firstOk = right
    if (!right) {
      /* 다른 알: 첫 발에 바로 「통!」 — 남은 별은 거둠 */
      for (const s of this.stars) if (s.lane === e.lane) s.on = false
      e.gray = true; this.tries++; this.streak = 0
      if (this.lane === e.lane) this.armed = false
      this.onEvent({ type: 'bonk', w: e.w, target: this.cur.w, tries: this.tries, boss, lane: e.lane })
      return
    }
    e.cracks++
    if (e.cracks < TUNE.SHOTS) { this.onEvent({ type: 'tick', lane: e.lane, n: e.cracks, boss }); return }
    for (const s of this.stars) s.on = false
    this.armed = false
    if (boss) {
      const b = this.boss!
      b.hits++; this.onEvent({ type: 'crack', w: e.w, n: b.hits })
      if (b.hits >= TUNE.BOSS_HITS) { this.set('bossOut'); this.onEvent({ type: 'bossOut' }) } else this.set('bossWait')
      return
    }
    const first = this.firstOk && !this.cur.back
    this.winner = e; this.met.push(e.w)
    if (first) { if (++this.streak >= 2 && this.cfg.fall) this.fall = Math.max(TUNE.FALL_MIN, this.fall - 0.4) } else this.streak = 0
    this.set('hatch')
    this.onEvent({ type: 'hatch', w: e.w, lane: e.lane, first, back: this.cur.back, quick: this.quick, last: !this.queue.length })
  }
  /** dt = 초 (0.05 를 넘지 않게 나눠서 부름) */
  step(dt: number) {
    this.t += dt; this.cool -= dt; this.shotT += dt
    if (this.live) this.lined += dt
    const d = this.lane - this.px, v = dt / TUNE.MOVE
    this.px = Math.abs(d) <= v ? this.lane : this.px + Math.sign(d) * v
    for (const e of this.eggs) e.hit = Math.max(0, e.hit - dt * 3)
    if (this.live && this.armed && this.cool <= 0 && Math.abs(this.px - this.lane) < 0.06 && !this.eggs[this.lane].gray) {
      /* 남은 금만큼만 쏨 (이미 가고 있는 별은 셈에 넣음) */
      const flying = this.stars.filter((s) => s.on && s.lane === this.lane).length
      const s = this.stars.find((x) => !x.on)
      if (s && this.eggs[this.lane].cracks + flying < TUNE.SHOTS) {
        s.on = true; s.lane = this.lane; s.p = 1; this.cool = TUNE.FIRE_GAP; this.shotT = 0
        this.onEvent({ type: 'shoot', lane: s.lane })
      }
    }
    for (const s of this.stars) {
      if (!s.on) continue
      s.p -= dt / TUNE.STAR_SEC
      const e = this.eggs[s.lane]
      if (this.live && !e.gray && s.p <= (this.phase === 'fall' ? e.p : 0) + 0.1) { s.on = false; this.hitEgg(e) } else if (s.p < -0.2) s.on = false
    }
    switch (this.phase) {
      case 'enter': if (this.t >= TUNE.ENTER) this.set('show'); break
      case 'show': if (this.cfg.fall && this.t >= TUNE.SHOW) this.set('fall'); break
      case 'fall': {
        /* 두 문제를 이어서 한 번도 안 누르면 알이 멈춰 기다림 */
        if (this.untouched >= 2 && !this.touched) { if (!this.waiting) { this.waiting = true; this.onEvent({ type: 'wait' }) } break }
        if (this.volley) break
        const slow = (this.tries ? 0.6 : 1) * (this.cur.back ? 0.75 : 1)
        for (const e of this.eggs) e.p += (dt / this.fall) * slow
        if (this.eggs[0].p >= 1) this.miss()
        break
      }
      case 'hatch': if (this.t >= (this.winner?.w.short ? TUNE.HATCH_SHORT : this.cfg.hatch ?? TUNE.HATCH)) this.next(); break
      case 'pass': if (this.t >= TUNE.PASS) this.next(); break
      case 'bossIn': if (this.t >= 1.2) this.set('boss'); break
      case 'bossWait': if (this.t >= 1.1) this.bossAsk(false); break
      case 'bossOut': if (this.t >= 3.8) this.finish(); break
    }
  }
  private miss() {
    if (!this.touched) this.untouched++
    this.fall = Math.min(TUNE.FALL_MAX, this.fall + 1); this.streak = 0
    const { w, back } = this.cur, toNest = back && !this.cfg.ordered
    if (this.cfg.ordered) this.queue.unshift({ w, back: true })
    else if (!back) this.queue.splice(Math.min(1, this.queue.length), 0, { w, back: true })
    else this.nest.push(w)
    this.set('pass'); this.onEvent({ type: 'pass', w, toNest, touched: this.touched, back, lane: this.q.at })
  }
}
