import { useEffect, useMemo, useReducer, useRef, useState, type PointerEvent as RPE, type RefObject } from 'react'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { freshAsk } from '../../shared/listenGate'
import { ListenButton } from '../../shared/ListenButton'
import { SnackBot, Ball, type BallColor, type BotForm, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { hearWord } from '../../shared/heardWords'
import { recordAnswer } from '../../shared/learn/engine'
import { noteFirst } from '../../shared/learn/firstWords'
import { noteBug } from '../animal-race/bugs'
import { points, reorder, useListen } from '../../shared/fair'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { FAIR } from '../animal-race/lines'
import { DRAG, N } from './lines'
import { dragOf, isOk, noteAdd, COLORS, type Item, type Mission, type Play, type Say, type Stage } from './rounds'
import { Frame, Ladder, ItemView, LookView, Mixer, Pins } from './parts'
import { arc, mid, nameSay, saySeq, sp, useHelp, warm } from './talk'
import { goHome, showHand, useGrab, type Drop, type XY } from './drag'
import css from './bots.module.css'

/* 26번 3장: 문제 진행기 — 골대·바구니·볼링·구조대가 같이 씀 (규칙은 rounds.ts 가 만든 Mission)
   누름 하나 = 말 하나. 말이 끝나야 다음이 눌림(usePace), 말이 끝내 안 나와도 이어짐 (talk.ts sp) */
/* 끌기 놀이(dragOf)는 누르기만으로는 넘어가지 않음 → 손가락 그림이 끄는 방법을 보여 줌. 오래 막히면(도움 3번 · 아기 방은 다섯 번 누르면) 눌러도 됨 */
type St = { taps: number; free: boolean;  at: number; used: string[]; gone: Set<number>; miss: number; total: number; glow: boolean; ko: boolean; quick: boolean; t0: number; got: BallColor[]; rolled: boolean; side: number; seen: Set<number>; merged: boolean; eq?: string; filled: boolean; busy: boolean; out?: BallColor }
const fresh = (): St => ({ taps: 0, free: false, at: 0, used: [], gone: new Set(), miss: 0, total: 0, glow: false, ko: false, quick: false, t0: performance.now(), got: [], rolled: false, side: 0, seen: new Set(), merged: false, filled: false, busy: false })

/** 31번 (형 방 로봇 슛 대결): 말이 끝나야 눌림 · 틀리면 자리 섞기 · 두 번 틀리면 같이 풀기. 점수는 문제(임무) 하나에 하나 */
export type FairRun = { /** 배터리 0~1 */ p: number; /** 틀렸을 때 보여 줄 장면 */ onMiss: (n: number) => Promise<void>; onPts: (pts: number) => void }
export function Run({ id, play, stage, missions, form, lead, bot, onDone, fair }: { fair?: FairRun; id: BotId; play: Play; stage: Stage; missions: Mission[]; form: BotForm; /** 첫 문제 앞에 한 번 하는 말 */ lead?: Say[]; bot: RefObject<BotHandle | null>; onDone: () => void }) {
  const baby = stage === 0
  const [mi, setMi] = useState(0), [pi, setPi] = useState(0)
  const [, draw] = useReducer((x: number) => x + 1, 0)
  const m = missions[mi], p = m.phases[pi]
  const st = useRef(fresh()), prev = useRef<{ items: Item[]; gone: Set<number>; give?: boolean } | null>(null)
  /* 임무 하나 동안 이어지는 것: 담긴 공·구한 공·볼링 병 */
  const mem = useRef<{ pile: BallColor[]; fill: BallColor[]; rolled: boolean; side: number; merged: boolean; gifts: Record<number, BallColor> }>({ pile: [], fill: [], rolled: false, side: 0, merged: false, gifts: {} })
  const seq = useRef(0), on = useRef(true), oks = useRef<boolean[]>([])
  const grab = useGrab(), src = useRef<HTMLSpanElement>(null), hand = useRef<HTMLSpanElement>(null), runEl = useRef<HTMLDivElement>(null), wait = useRef(false), asking = useRef(false), shown = useRef(new Set<string>())
  const drag = dragOf(p, play)
  const pace = usePace(), { word, show } = useBigWord()
  const botEl = useRef<HTMLDivElement>(null), fly = useRef<HTMLSpanElement>(null), low = useRef<HTMLDivElement>(null)
  const flyC = useRef<BallColor>('red')
  const s = st.current
  /* 31번 */
  const listen = useListen(), tally = useRef({ miss: 0, both: false, n: 0 }), turn = useRef(0)
  const [order, setOrder] = useState<number[]>([]), [only, setOnly] = useState<number[] | null>(null)
  const quiz = p.steps[0] !== '*'

  const here = () => { const k = seq.current; return () => on.current && k === seq.current }
  const ask = async (press = false) => { if (!press) warm(p.ask); asking.current = true; const h = here(), t = ++turn.current; await saySeq(p.ask, () => h() && (!fair || t === turn.current)); asking.current = false }
  useEffect(() => { on.current = true; return () => { on.current = false; seq.current++ } }, [])
  useEffect(() => {
    if (baby) freshAsk(); seq.current++; st.current = fresh(); draw(); if (fair) { setOrder(p.items.map((_, k) => k)); setOnly(null) }
    const ok = here(); let t = 0
    const started = (async () => {
      if (mi === 0 && pi === 0 && lead?.length) { await saySeq(lead, ok); if (!ok()) return }
      st.current.t0 = performance.now(); await ask()
      if (ok() && drag && (baby || !shown.current.has(drag)) && !st.current.total && !wait.current) { shown.current.add(drag); demo() }
    })()
    if (fair) void listen.lock(started)
    const n = m.phases[pi + 1] ?? missions[mi + 1]?.phases[0]
    t = window.setTimeout(() => { if (ok()) warm([...(p.after ?? []), ...(n?.ask ?? []), ...p.items.slice(0, 4).map((i) => [i.say, 'en'] as Say)]) }, 900)
    return () => clearTimeout(t)
  }, [mi, pi]) // eslint-disable-line react-hooks/exhaustive-deps

  useHelp(baby ? 6 : 8, `${mi}-${pi}-${s.at}` + (fair ? `-${tally.current.miss}-${only ? 1 : 0}` : ''), !s.busy && (!fair || listen.ready), (n) => {
    const x = st.current
    if (x.busy) return
    if (fair && quiz && n === 3 && !tally.current.both) return together()
    if (drag && n !== 2) demo()
    if (n === 1) void ask()
    else if (n === 2) { if (p.help) { x.ko = true; void sp(p.help, 'ko') } else void ask() }
    else { x.glow = true; x.free = true; draw() }
  })

  const say1 = async (it: Item, text: string, ko?: string) => { if (it.word) hearWord(it.word); await sp(text); if (baby && ko && on.current) await sp(ko, 'ko') }
  const send = (el: Element | null, c: BallColor, o: { back?: boolean; from?: Element | null; to?: Element | null } = {}) => {
    const f = fly.current, b = botEl.current; if (!f || !b) return Promise.resolve()
    flyC.current = c; draw()
    const box = f.parentElement!.getBoundingClientRect(), A = mid(o.from ?? b), B = mid(o.to ?? el ?? b), P = (q: { x: number; y: number }) => ({ x: q.x - box.left - f.offsetWidth / 2, y: q.y - box.top - f.offsetHeight / 2 })
    f.style.opacity = '1'
    const end = () => { f.style.opacity = '0'; f.getAnimations?.().forEach((a) => a.cancel()) }
    return arc(f, P(A), P(B), 480, { h: 70 }).then(() => (o.back ? arc(f, P(B), P(A), 480, { h: 90 }) : undefined)).then(end)
  }

  const next = async (ok: () => boolean) => {
    if (p.rec && !baby) { /* 동생 방은 만난 낱말(hearWord)만 적음 */ const first = st.current.total === 0 && !st.current.ko && !tally.current.both; recordAnswer({ ...p.rec, firstTry: first, game: 'snack-bots', quick: st.current.quick || undefined }); if (play === 'basket') oks.current.push(first) }
    if (p.first) { hearWord(p.first); noteFirst(p.first, st.current.total === 0 && !tally.current.both && !st.current.quick) }
    if (p.bug) noteBug(p.bug, st.current.total === 0 && !tally.current.both && !st.current.quick)
    if (p.eq) { st.current.eq = p.eq; draw() }
    if (p.blank) { st.current.filled = true; draw() }
    if (p.after) { const big = p.after[p.after.length - 1], said = saySeq(p.after, ok); if (!p.blank) show(big[0], said); await Promise.race([said, sleep(7000)]) } else if (p.eq) await sleep(1400)
    if (!ok()) return
    await sleep(p.eq || p.blank ? 900 : 300)
    if (!ok()) return
    prev.current = { items: p.items, gone: st.current.gone, give: p.give }
    /* 33번: 「같이 풀기」로 남긴 카드 번호를 다음 단계로 가져가지 않음 (없는 공을 그리려다 앱이 멈췄음) */
    if (pi + 1 < m.phases.length) { setOnly(null); return setPi(pi + 1) }
    if (!p.roll) void bot.current?.act('cheer')
    if (fair) { await sleep(400); if (ok()) fair.onPts(points(tally.current.miss, tally.current.both)); return }
    if (mi + 1 < missions.length) { await sleep(450); if (!ok()) return; mem.current = { pile: [], fill: [], rolled: false, side: 0, merged: false, gifts: {} }; prev.current = null; setMi(mi + 1); setPi(0) }
    else { if (play === 'basket' && stage === 4) noteAdd(oks.current); await sleep(500); if (ok()) onDone() }
  }

  /* ---------- 끌기 ---------- */
  const dropEl = () => botEl.current?.parentElement?.querySelector(`.${css.frame}, .${css.mixer}, .${css.rack}`) ?? botEl.current
  const demo = (it?: Item) => {
    const el = drag === 'aim' ? src.current : pic((it ?? items.find((i) => !st.current.gone.has(i.k)) ?? items[0]).k); if (!el || !drag) return
    const a = mid(el), t = drag === 'aim' ? (it ? pic(it.k) : low.current) : drag === 'to' ? dropEl() : null
    showHand(hand.current, a, t ? mid(t) : { x: a.x + (drag === 'away' ? 170 : 0), y: a.y - (drag === 'away' ? 90 : 210) })
  }
  /** 끌기 놀이에서 누르기만 함 */
  const nudge = (it?: Item) => {
    const x = st.current
    if (x.busy || wait.current) return
    x.taps++
    if (fair && !listen.open()) return
    if (it && (x.free || ((baby || fair) && x.taps >= 5))) return hit(it, pic(it.k))
    ;(drag === 'aim' ? src.current : it && pic(it.k))?.animate?.([{ transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], 300)
    sfx.boing(); demo(it)
    if (x.taps === 1 && !asking.current && pace.open()) void pace.hold(sp(DRAG[drag!], 'ko'), { board: true })
  }
  /** 공이 놓인 곳의 골대·친구 */
  const aimAt = (q: XY) => { let best: Item | undefined, far = 1e9; for (const i of items) { if (st.current.gone.has(i.k)) continue; const r = pic(i.k)?.getBoundingClientRect(); if (!r || q.x < r.left - 30 || q.x > r.right + 30 || q.y < r.top - 50 || q.y > r.bottom + 30) continue; const d = Math.hypot(q.x - r.left - r.width / 2, q.y - r.top - r.height / 2); if (d < far) { far = d; best = i } } return best }
  const inMid = (q: XY) => q.y < (low.current?.getBoundingClientRect().top ?? 0) + 10
  const over = (q: XY | null) => {
    runEl.current?.toggleAttribute('data-over', !!q && drag === 'to' && inMid(q))
    const g = q && drag === 'aim' ? aimAt(q)?.k : undefined
    for (const i of items) pic(i.k)?.parentElement?.toggleAttribute('data-over', i.k === g)
  }
  const take = (e: RPE, it?: Item) => {
    const el = drag === 'aim' ? src.current : pic(it!.k), ok = here(), x = st.current
    if (x.busy || wait.current || (it && x.gone.has(it.k)) || (fair && !listen.open())) return
    grab(e, el, {
      move: over, end: () => over(null), tap: () => { if (ok()) nudge(it) },
      drop: async (d: Drop) => {
        const from = { x: d.dx, y: d.dy }, far = Math.hypot(d.px, d.py)
        const hitIt = drag === 'aim' ? aimAt(d.at) ?? aimAt(d.to) : (drag === 'to' ? inMid(d.to) || (baby && d.py < -90) : drag === 'up' ? d.py < -90 : far > 110) ? it : undefined
        if (!hitIt) { sfx.tong(); return goHome(el, from) }
        /* 앞말이 아직 나오는 중이면 놓은 자리에서 잠깐 기다렸다가 들어감 */
        wait.current = true
        for (let k = 0; k < 90 && ok() && !pace.open(); k++) await sleep(50)
        wait.current = false
        if (!ok() || st.current.busy || !pace.open()) return goHome(el, from)
        if (drag === 'up') st.current.side = Math.max(-1, Math.min(1, Math.round(d.px / 90)))
        hit(hitIt, pic(hitIt.k), drag === 'aim' ? undefined : from)
        if (drag === 'aim' && el) { el.style.opacity = '0'; el.style.transform = ''; await sleep(520); el.style.opacity = '' }
      },
    })
  }

  /* ---------- 31번: 틀렸을 때 · 같이 풀기 ---------- */
  const miss = async (it: Item) => {
    const x = st.current, h = here(), g = tally.current; x.total++
    sfx.tong(); void bot.current?.act('think')
    if (g.both) { const said = say1(it, it.say); show(it.say, said); return void listen.lock(said) }
    g.miss++; listen.close(); turn.current++; draw()
    const said = say1(it, it.say); show(it.say, said); await said
    if (!h()) return
    await fair!.onMiss(g.miss); if (!h()) return
    if (g.miss >= 2) return together()
    /* 남은 것만 자리를 섞음 */
    setOrder((o) => { const at = o.map((k, i) => (x.gone.has(p.items[k].k) ? -1 : i)).filter((i) => i >= 0), n = reorder(at.map((i) => o[i])), out = [...o]; at.forEach((i, j) => { out[i] = n[j] }); return out })
    void listen.lock(ask())
  }
  const together = () => {
    const x = st.current, h = here(), left = p.steps.slice(x.at), right = p.items.filter((i) => !x.gone.has(i.k) && left.includes(i.v)), n = left.length === 1 && right[0]?.look.t === 'num' ? +right[0].v : 0
    tally.current.both = true; x.glow = true; x.free = true; turn.current++; setOnly(right.map((i) => i.k)); draw()
    void listen.lock((async () => {
      await sp(FAIR.together, 'ko')
      for (let i = 1; i <= n && h(); i++) { tally.current.n = i; if (m.panel?.pins) x.seen = new Set(Array.from({ length: i }, (_, j) => m.panel!.pins!.down + j)); draw(); await sp(N[i] + '!') }
      if (!n && h()) { if (left.length === 1 && p.after) await saySeq(p.after.filter(([t]) => t !== 'Goal!'), h); else await saySeq(p.ask, h) }
    })(), n ? 5000 + 1500 * n : undefined)
  }

  const hit = (it: Item, el: HTMLElement | null, from: XY = { x: 0, y: 0 }) => {
    const x = st.current, ok = here()
    if (x.busy || !ok() || !pace.open() || (fair && !listen.open())) return
    if (x.gone.has(it.k)) return
    if (x.at === 0 && !x.total && performance.now() - x.t0 < 1000 && !p.keep && !p.fill) x.quick = true
    if (!isOk(p, x.used, it.v)) { /* 다른 것: 이름을 말해 주고 문제를 다시 */
      if (!fair) { x.miss++; x.total++; if (x.miss >= 2) x.glow = true }
      if (play === 'goal') void send(el, 'white', { back: true, from: src.current }); else if (from.x || from.y) goHome(el, from); else el?.animate?.([{ transform: 'none' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], 320)
      if (fair) return void miss(it)
      sfx.tong(); void bot.current?.act('think')
      const said = say1(it, it.say, it.ko); show(it.say, said)
      void pace.hold(said, { board: !!drag }).then(() => { if (ok() && !st.current.busy && st.current.at === x.at) void ask() })
      draw(); return
    }
    /* 맞음 */
    const c: BallColor = it.look.t === 'ball' ? it.look.c : p.give ? COLORS[x.at % COLORS.length] : COLORS[(mem.current.pile.length + mi) % COLORS.length]
    x.at++; x.used.push(it.v); x.miss = 0; x.glow = tally.current.both
    const end = x.at >= p.steps.length
    if (end) x.busy = true
    const n = p.count !== undefined ? p.count + x.at : 0
    const text = n ? N[n] + '!' : it.say, ko = n ? KO(n) : it.ko
    if (p.roll) {
      const side = mem.current.side = x.side
      sfx.whoosh(); void bot.current?.act('throw'); show(it.say)
      const rack = botEl.current?.parentElement?.querySelector('[data-total]') ?? null
      const said = sp(it.say)
      void pace.hold(said, { board: true })
      const to = rack && el ? { x: mid(rack).x - mid(el).x + from.x + side * 60, y: mid(rack).y - mid(el).y + from.y, s: 0.5 } : { x: 0, y: -300 }
      if (el) el.style.transform = ''
      void (async () => {
        await arc(el, from, to, 700, { h: 0, spin: 540, fade: true })
        if (!ok()) return
        sfx.thunk(); mem.current.rolled = true; x.gone.add(it.k); draw()
        if (m.panel!.pins!.down === m.panel!.pins!.total) { void bot.current?.act('cheer'); celebrate({ big: false }) }
        await said; await sleep(700); if (ok()) await next(ok)
      })()
      draw(); return
    }
    if (p.merge) { const t = dropEl(), to = el && t ? { x: mid(t).x - mid(el).x + from.x, y: mid(t).y - mid(el).y + from.y } : { x: 0, y: -200 }; if (el) el.style.transform = ''; void bot.current?.act('cheer'); void pace.hold(sleep(900), { board: true }); void arc(el, from, to, 320, { h: 20, spin: 0, fade: true }).then(() => { if (!on.current) return; sfx.swish(); x.gone.add(it.k); mem.current.merged = true; draw() }); draw(); void sleep(1200).then(() => { if (ok()) void next(ok) }); return }
    sfx.pop()
    void bot.current?.act(form === 'ride' ? 'special' : play === 'goal' ? 'nod' : play === 'basket' ? 'catch' : 'nod')
    const said = say1(it, text, ko)
    if (!p.after || !end || n) show(text, said)
    if (play === 'goal') void send(el, 'white', { from: src.current })
    else if (p.give) { void send(el, c, { from: src.current }); mem.current.gifts[it.k] = c; x.gone.add(it.k) }
    else if (p.keep) { if (from.x || from.y) goHome(el, from); if (!m.panel?.steps) { const k = COLORS[(x.at - 1) % COLORS.length]; void send(null, k, { from: el, to: botEl.current }).then(() => { if (on.current) { mem.current.pile.push(k); draw() } }) } }
    else if (it.look.t === 'num' && !p.ordered) { /* 숫자 보기는 그 자리에서 통통 */ }
    else {
      const to = p.fill ? (botEl.current?.parentElement?.querySelector(`.${css.cell}:empty`) ?? botEl.current) : botEl.current
      const go = el && to ? { x: mid(to).x - mid(el).x + from.x, y: mid(to).y - mid(el).y + from.y, s: 0.45 } : { x: 0, y: -200, s: 0.45 }
      if (el) el.style.transform = ''
      if (drag === 'away') sfx.whoosh()
      void arc(el, from, go, from.y ? 420 : 620, { h: from.y ? 30 : 60, fade: true }).then(() => {
        if (!ok() && !on.current) return
        x.gone.add(it.k); if (p.fill) mem.current.fill.push(c); else if (m.panel?.mix) x.got.push(c); else mem.current.pile.push(c)
        draw()
      })
    }
    const held = pace.hold(said, { board: !!drag })
    draw()
    if (!end) return
    void (async () => {
      await Promise.all([held, sleep(720)]); if (!ok()) return
      if (m.panel?.mix) { await sleep(250); st.current.out = (p.title.match(/Make (\w+)!/)?.[1] as BallColor) ?? undefined; sfx.sparkle(); draw() }
      await next(ok)
    })()
  }
  const pin = (k: number) => { const x = st.current; if (!pace.open() || x.busy || (fair && !listen.open())) return; const downN = m.panel!.pins!.down, grp = (q: number) => q < downN; if (x.seen.has(k)) x.seen.clear(); else if ([...x.seen].some((q) => grp(q) !== grp(k))) x.seen.clear(); x.seen.add(k); sfx.pop(); const t = N[x.seen.size] + '!'; const said = sp(t); show(t, said); void pace.hold(said); draw() }

  const pic = (k: number) => low.current?.querySelector<HTMLElement>(`[data-i="${k}"]`) ?? null
  const pn = m.panel, mm = mem.current
  const held = p.hold && prev.current ? prev.current.items.filter((i) => prev.current!.give || !prev.current!.gone.has(i.k)) : null
  const picked = !fair ? p.items : (only ?? (order.length === p.items.length ? order : p.items.map((_, k) => k))).map((k) => p.items[k]).filter(Boolean), items = picked.length ? picked : p.items, glow = (i: Item) => s.glow && !s.busy && isOk(p, s.used, i.v) && !s.gone.has(i.k)
  const firstGlow = items.find(glow)?.k
  const wide = useMemo(() => p.title.length > 16, [p])
  return (
    <div ref={runEl} className={css.run} data-fair={fair ? '' : undefined} data-together={only ? '' : undefined} style={fair ? { ['--p' as string]: fair.p } : undefined} data-play={play} data-dragging={drag} data-form={form} data-baby={baby ? '' : undefined} data-q={`${mi}-${pi}`} data-at={s.at} data-busy={s.busy ? '' : undefined}>
      <div className={css.head}>
        <div className={css.dots} aria-hidden="true">{!fair && missions.map((_, k) => <i key={k} className={k < mi ? css.did : k === mi ? css.now : ''} />)}</div>
        <div className={css.ask} data-wide={wide ? '' : undefined}>
          {s.eq ? <b className={css.title}>{s.eq}</b>
            : p.blank ? <span className={css.blank}><LookView l={p.blank.look} /><b className={css.title} lang="en">{s.filled ? p.blank.full : [...p.blank.text].map((ch, k) => (ch === '_' ? <i key={k} className={css.hole} /> : ch))}</b></span>
            : <b className={css.title} lang={/[가-힣]/.test(p.title) ? 'ko' : 'en'}>{p.title}</b>}
          {p.sub !== p.title && !s.eq && !/^[가-힣]/.test(p.title) && <span className={css.sub}>{p.sub}</span>}
        </div>
      </div>
      <div className={css.mid}>
        <div ref={botEl} className={css.bot}><SnackBot ref={bot} id={id} form={form} talks onTap={(n) => { if (st.current.busy || !pace.open() || (fair && !listen.open())) return; const t = nameSay(id), q = sp(t); show(t, q); void pace.hold(q); if (n) void bot.current?.act(n === 1 ? 'hello' : 'cheer') }} /></div>
        {pn?.frame && (pn.add && !mm.merged
          ? <Frame size={pn.have! > 5 ? 10 : 5} a={pn.have!} c={pn.c} small />
          : <Frame size={pn.frame} a={pn.have ?? 0} b={pn.add ?? mm.fill.length} c={pn.c} c2={pn.c2} list={pn.add ? undefined : mm.fill} hit={only && quiz ? tally.current.n : 0} />)}
        {pn?.pins && <Pins p={{ ...pn.pins, curtain: pn.pins.curtain && !s.busy && !(fair && tally.current.miss + +tally.current.both > 0) }} rolled={mm.rolled} side={mm.side} seen={s.seen} onPin={pin} />}
        {pn?.steps && <Ladder n={pn.steps} at={s.at} />}
        {pn?.mix && <Mixer got={s.got} out={s.out} swatch={pn.swatch} />}
        {held && <div className={css.held} data-held={held.length}>{held.map((i, j) => <span key={i.k} data-hit={only && j < tally.current.n ? '' : undefined}><LookView l={i.look} />{prev.current!.give && <i className={css.gift}><Ball color={mm.gifts[i.k] ?? 'red'} /></i>}</span>)}</div>}
        {drag === 'aim' && <button type="button" key={`${mi}-${pi}`} className={css.src} data-src="" data-off={s.busy ? '' : undefined} aria-label="공" onPointerDown={(e) => take(e)}><span ref={src}><Ball color={p.give ? COLORS[s.at % COLORS.length] : 'white'} /></span></button>}
        {!pn && drag !== 'aim' && mm.pile.length > 0 && !held && <div className={css.pile} data-pile={mm.pile.length}>{mm.pile.map((c, k) => <Ball key={k} color={c} />)}</div>}
      </div>
      <div ref={low} className={css.low} data-n={items.length <= 2 ? 2 : items.length <= 4 ? 4 : items.length <= 6 ? 6 : 10} data-c={items.length} data-kind={play === 'goal' ? 'goal' : items[0].look.t}>
        {items.map((i) => (
          <Tap key={`${mi}-${pi}-${i.k}`} className={css.it + (glow(i) ? ' ' + css.glow : '')} data-paced="" data-hear={baby ? '' : undefined} data-wait={fair && !listen.ready && !s.busy ? '' : undefined} data-v={i.v} data-ok={isOk(p, s.used, i.v) && !s.gone.has(i.k) ? '' : undefined} data-gone={s.gone.has(i.k) && !p.give ? '' : undefined} aria-label={i.say.replace('!', '')}
            data-drag={drag}
            onPointerDownCapture={drag && drag !== 'aim' ? (e) => take(e, i) : undefined}
            onTap={() => { if (!drag) hit(i, pic(i.k)); else if (drag === 'aim') nudge(i) }}>
            <span className={css.in} data-i={i.k}><ItemView i={i} />{p.give && s.gone.has(i.k) && <i className={css.gift}><Ball color={mm.gifts[i.k] ?? 'red'} /></i>}</span>
            {baby && glow(i) && i.k === firstGlow && <i className={css.finger} aria-hidden="true"><Pic e="👆" /></i>}
          </Tap>
        ))}
      </div>
      <span ref={fly} className={css.fly} aria-hidden="true"><Ball color={flyC.current} /></span>
      <span ref={hand} className={css.hand} aria-hidden="true"><Pic e="👆" /></span>
      <BigWord word={word} />
      <ListenButton wiggle={s.glow} onTap={() => { if (st.current.busy) return; if (!fair || listen.open()) void ask(true); else if (!only && asking.current) void listen.lock(ask(true)) }} />
    </div>
  )
}
const KON = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
const KO = (n: number) => KON[n] && KON[n] + '!'
