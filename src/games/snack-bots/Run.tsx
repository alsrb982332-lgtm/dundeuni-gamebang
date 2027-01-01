import { useEffect, useMemo, useReducer, useRef, useState, type RefObject } from 'react'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { ListenButton } from '../../shared/ListenButton'
import { SnackBot, Ball, type BallColor, type BotForm, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { hearWord } from '../../shared/heardWords'
import { recordAnswer } from '../../shared/learn/engine'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { N } from './lines'
import { isOk, noteAdd, COLORS, type Item, type Mission, type Play, type Say, type Stage } from './rounds'
import { Frame, Ladder, LookView, Mixer, Pins } from './parts'
import { arc, mid, nameSay, saySeq, sp, useHelp, warm } from './talk'
import css from './bots.module.css'

/* 26번 3장: 문제 진행기 — 골대·바구니·볼링·구조대가 같이 씀 (규칙은 rounds.ts 가 만든 Mission)
   누름 하나 = 말 하나. 말이 끝나야 다음이 눌림(usePace), 말이 안 나와도 4초 안에 이어짐 */
type St = { at: number; used: string[]; gone: Set<number>; miss: number; total: number; glow: boolean; ko: boolean; quick: boolean; t0: number; got: BallColor[]; rolled: boolean; side: number; seen: Set<number>; merged: boolean; eq?: string; filled: boolean; busy: boolean; out?: BallColor }
const fresh = (): St => ({ at: 0, used: [], gone: new Set(), miss: 0, total: 0, glow: false, ko: false, quick: false, t0: performance.now(), got: [], rolled: false, side: 0, seen: new Set(), merged: false, filled: false, busy: false })

export function Run({ id, play, stage, missions, form, lead, bot, onDone }: { id: BotId; play: Play; stage: Stage; missions: Mission[]; form: BotForm; /** 첫 문제 앞에 한 번 하는 말 */ lead?: Say[]; bot: RefObject<BotHandle | null>; onDone: () => void }) {
  const baby = stage === 0
  const [mi, setMi] = useState(0), [pi, setPi] = useState(0)
  const [, draw] = useReducer((x: number) => x + 1, 0)
  const m = missions[mi], p = m.phases[pi]
  const st = useRef(fresh()), prev = useRef<{ items: Item[]; gone: Set<number>; give?: boolean } | null>(null)
  /* 임무 하나 동안 이어지는 것: 담긴 공·구한 공·볼링 병 */
  const mem = useRef<{ pile: BallColor[]; fill: BallColor[]; rolled: boolean; side: number; merged: boolean }>({ pile: [], fill: [], rolled: false, side: 0, merged: false })
  const seq = useRef(0), on = useRef(true), oks = useRef<boolean[]>([]), down = useRef<{ x: number; y: number } | null>(null)
  const pace = usePace(), { word, show } = useBigWord()
  const botEl = useRef<HTMLDivElement>(null), fly = useRef<HTMLSpanElement>(null), low = useRef<HTMLDivElement>(null)
  const flyC = useRef<BallColor>('red')
  const s = st.current

  const here = () => { const k = seq.current; return () => on.current && k === seq.current }
  const ask = (press = false) => { if (!press) warm(p.ask); return saySeq(p.ask, here()) }
  useEffect(() => { on.current = true; return () => { on.current = false; seq.current++ } }, [])
  useEffect(() => {
    seq.current++; st.current = fresh(); draw()
    const ok = here(); let t = 0
    void (async () => {
      if (mi === 0 && pi === 0 && lead?.length) { await saySeq(lead, ok); if (!ok()) return }
      st.current.t0 = performance.now(); await ask()
    })()
    const n = m.phases[pi + 1] ?? missions[mi + 1]?.phases[0]
    t = window.setTimeout(() => { if (ok()) warm([...(p.after ?? []), ...(n?.ask ?? []), ...p.items.slice(0, 4).map((i) => [i.say, 'en'] as Say)]) }, 900)
    return () => clearTimeout(t)
  }, [mi, pi]) // eslint-disable-line react-hooks/exhaustive-deps

  useHelp(baby ? 6 : 8, `${mi}-${pi}-${s.at}`, !s.busy, (n) => {
    const x = st.current
    if (x.busy) return
    if (n === 1) void ask()
    else if (n === 2) { if (p.help) { x.ko = true; void sp(p.help, 'ko') } else void ask() }
    else { x.glow = true; draw() }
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
    if (p.rec && !baby) { /* 동생 방은 만난 낱말(hearWord)만 적음 */ const first = st.current.total === 0 && !st.current.ko; recordAnswer({ ...p.rec, firstTry: first, game: 'snack-bots', quick: st.current.quick || undefined }); if (play === 'basket') oks.current.push(first) }
    if (p.eq) { st.current.eq = p.eq; draw() }
    if (p.blank) { st.current.filled = true; draw() }
    if (p.after) { const big = p.after[p.after.length - 1], said = saySeq(p.after, ok); if (!p.blank) show(big[0], said); await Promise.race([said, sleep(7000)]) } else if (p.eq) await sleep(1400)
    if (!ok()) return
    await sleep(p.eq || p.blank ? 900 : 300)
    if (!ok()) return
    prev.current = { items: p.items, gone: st.current.gone, give: p.give }
    if (pi + 1 < m.phases.length) return setPi(pi + 1)
    if (!p.roll) void bot.current?.act('cheer')
    if (mi + 1 < missions.length) { await sleep(450); if (!ok()) return; mem.current = { pile: [], fill: [], rolled: false, side: 0, merged: false }; prev.current = null; setMi(mi + 1); setPi(0) }
    else { if (play === 'basket' && stage === 4) noteAdd(oks.current); await sleep(500); if (ok()) onDone() }
  }

  const hit = (it: Item, el: HTMLElement | null) => {
    const x = st.current, ok = here()
    if (x.busy || !ok() || !pace.open()) return
    if (x.gone.has(it.k)) return
    if (x.at === 0 && !x.total && performance.now() - x.t0 < 1000 && !p.keep && !p.fill) x.quick = true
    if (!isOk(p, x.used, it.v)) { /* 다른 것: 이름을 말해 주고 문제를 다시 */
      x.miss++; x.total++; if (x.miss >= 2) x.glow = true
      if (play === 'goal') void send(el, 'white', { back: true }); else el?.animate?.([{ transform: 'none' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], 320)
      sfx.tong(); void bot.current?.act('think')
      const said = say1(it, it.say, it.ko); show(it.say, said)
      void pace.hold(said).then(() => { if (ok() && !st.current.busy && st.current.at === x.at) void ask() })
      draw(); return
    }
    /* 맞음 */
    const c: BallColor = it.look.t === 'ball' ? it.look.c : COLORS[(mem.current.pile.length + mi) % COLORS.length]
    x.at++; x.used.push(it.v); x.miss = 0; x.glow = false
    const end = x.at >= p.steps.length
    if (end) x.busy = true
    const n = p.count !== undefined ? p.count + x.at : 0
    const text = n ? N[n] + '!' : it.say, ko = n ? KO(n) : it.ko
    if (p.roll) {
      const side = mem.current.side = x.side
      sfx.whoosh(); void bot.current?.act('throw'); show(it.say)
      const rack = botEl.current?.parentElement?.querySelector('[data-total]') ?? null
      const said = sp(it.say)
      void pace.hold(said)
      void (async () => {
        await arc(el, { x: 0, y: 0 }, rack && el ? { x: mid(rack).x - mid(el).x + side * 60, y: mid(rack).y - mid(el).y, s: 0.5 } : { x: 0, y: -300 }, 700, { h: 0, spin: 540, fade: true })
        if (!ok()) return
        sfx.thunk(); mem.current.rolled = true; x.gone.add(it.k); draw()
        if (m.panel!.pins!.down === m.panel!.pins!.total) { void bot.current?.act('cheer'); celebrate({ big: false }) }
        await said; await sleep(700); if (ok()) await next(ok)
      })()
      draw(); return
    }
    if (p.merge) { mem.current.merged = true; sfx.swish(); void bot.current?.act('cheer'); draw(); void pace.hold(sleep(700)); void sleep(900).then(() => { if (ok()) void next(ok) }); return }
    sfx.pop()
    void bot.current?.act(form === 'ride' ? 'special' : play === 'goal' ? 'kick' : play === 'basket' ? 'catch' : 'nod')
    const said = say1(it, text, ko)
    if (!p.after || !end || n) show(text, said)
    if (play === 'goal') void send(el, 'white')
    else if (p.give) { void send(el, c); x.gone.add(it.k) }
    else if (p.keep) { if (!m.panel?.steps) { const k = COLORS[(x.at - 1) % COLORS.length]; void send(null, k, { from: el, to: botEl.current }).then(() => { if (on.current) { mem.current.pile.push(k); draw() } }) } }
    else if (it.look.t === 'num' && !p.ordered) { /* 숫자 보기는 그 자리에서 통통 */ }
    else {
      const to = p.fill ? (botEl.current?.parentElement?.querySelector(`.${css.cell}:empty`) ?? botEl.current) : botEl.current
      const go = el && to ? { x: mid(to).x - mid(el).x, y: mid(to).y - mid(el).y, s: 0.45 } : { x: 0, y: -200, s: 0.45 }
      void arc(el, { x: 0, y: 0 }, go, 620, { h: 60, fade: true }).then(() => {
        if (!ok() && !on.current) return
        x.gone.add(it.k); if (p.fill) mem.current.fill.push(c); else if (m.panel?.mix) x.got.push(c); else mem.current.pile.push(c)
        draw()
      })
    }
    const held = pace.hold(said)
    draw()
    if (!end) return
    void (async () => {
      await Promise.all([held, sleep(720)]); if (!ok()) return
      if (m.panel?.mix) { await sleep(250); st.current.out = (p.title.match(/Make (\w+)!/)?.[1] as BallColor) ?? undefined; sfx.sparkle(); draw() }
      await next(ok)
    })()
  }
  const pin = (k: number) => { const x = st.current; if (!pace.open() || x.busy) return; const downN = m.panel!.pins!.down, grp = (q: number) => q < downN; if (x.seen.has(k)) x.seen.clear(); else if ([...x.seen].some((q) => grp(q) !== grp(k))) x.seen.clear(); x.seen.add(k); sfx.pop(); const t = N[x.seen.size] + '!'; const said = sp(t); show(t, said); void pace.hold(said); draw() }

  const pic = (k: number) => low.current?.querySelector<HTMLElement>(`[data-i="${k}"]`) ?? null
  const pn = m.panel, mm = mem.current
  const held = p.hold && prev.current ? prev.current.items.filter((i) => prev.current!.give || !prev.current!.gone.has(i.k)) : null
  const items = p.items, glow = (i: Item) => s.glow && !s.busy && isOk(p, s.used, i.v) && !s.gone.has(i.k)
  const firstGlow = items.find(glow)?.k
  const wide = useMemo(() => p.title.length > 16, [p])
  return (
    <div className={css.run} data-play={play} data-form={form} data-baby={baby ? '' : undefined} data-q={`${mi}-${pi}`} data-busy={s.busy ? '' : undefined}>
      <div className={css.head}>
        <div className={css.dots} aria-hidden="true">{missions.map((_, k) => <i key={k} className={k < mi ? css.did : k === mi ? css.now : ''} />)}</div>
        <div className={css.ask} data-wide={wide ? '' : undefined}>
          {s.eq ? <b className={css.title}>{s.eq}</b>
            : p.blank ? <span className={css.blank}><LookView l={p.blank.look} /><b className={css.title} lang="en">{s.filled ? p.blank.full : [...p.blank.text].map((ch, k) => (ch === '_' ? <i key={k} className={css.hole} /> : ch))}</b></span>
            : <b className={css.title} lang={/[가-힣]/.test(p.title) ? 'ko' : 'en'}>{p.title}</b>}
          {p.sub !== p.title && !s.eq && !/^[가-힣]/.test(p.title) && <span className={css.sub}>{p.sub}</span>}
        </div>
      </div>
      <div className={css.mid}>
        <div ref={botEl} className={css.bot}><SnackBot ref={bot} id={id} form={form} talks onTap={(n) => { if (st.current.busy || !pace.open()) return; const t = nameSay(id), q = sp(t); show(t, q); void pace.hold(q); if (n) void bot.current?.act(n === 1 ? 'hello' : 'cheer') }} /></div>
        {pn?.frame && (pn.add && !mm.merged
          ? <div className={css.two}><Frame size={pn.have! > 5 ? 10 : 5} a={pn.have!} c={pn.c} small /><Frame size={5} a={pn.add} c={pn.c2} small /></div>
          : <Frame size={pn.frame} a={pn.have ?? 0} b={pn.add ?? mm.fill.length} c={pn.c} c2={pn.c2} list={pn.add ? undefined : mm.fill} />)}
        {pn?.pins && <Pins p={{ ...pn.pins, curtain: pn.pins.curtain && !s.busy }} rolled={mm.rolled} side={mm.side} seen={s.seen} onPin={pin} />}
        {pn?.steps && <Ladder n={pn.steps} at={s.at} />}
        {pn?.mix && <Mixer got={s.got} out={s.out} swatch={pn.swatch} />}
        {held && <div className={css.held} data-held={held.length}>{held.map((i) => <span key={i.k}><LookView l={i.look} />{prev.current!.give && <i className={css.gift}><Ball color={COLORS[i.k % 7]} /></i>}</span>)}</div>}
        {!pn && mm.pile.length > 0 && !held && <div className={css.pile} data-pile={mm.pile.length}>{mm.pile.map((c, k) => <Ball key={k} color={c} />)}</div>}
      </div>
      <div ref={low} className={css.low} data-n={items.length <= 2 ? 2 : items.length <= 4 ? 4 : items.length <= 6 ? 6 : 10} data-c={items.length} data-kind={play === 'goal' ? 'goal' : items[0].look.t}>
        {items.map((i) => (
          <Tap key={`${mi}-${pi}-${i.k}`} className={css.it + (glow(i) ? ' ' + css.glow : '')} data-paced="" data-v={i.v} data-ok={isOk(p, s.used, i.v) && !s.gone.has(i.k) ? '' : undefined} data-gone={s.gone.has(i.k) && !p.give ? '' : undefined} aria-label={i.say.replace('!', '')}
            onPointerDownCapture={(e) => { down.current = { x: e.clientX, y: e.clientY } }}
            onPointerUpCapture={(e) => { /* 끌거나 밀어도 됨: 버튼 밖에서 손을 뗀 경우 */
              const d = down.current; if (!d || !(p.roll || p.fill) || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 60) return
              if (p.roll) st.current.side = Math.max(-1, Math.min(1, Math.round((e.clientX - d.x) / 50)))
              hit(i, pic(i.k))
            }}
            onTap={() => hit(i, pic(i.k))}>
            <span className={css.in} data-i={i.k}><LookView l={i.look} />{p.give && s.gone.has(i.k) && <i className={css.gift}><Ball color={COLORS[i.k % 7]} /></i>}</span>
            {baby && glow(i) && i.k === firstGlow && <i className={css.finger} aria-hidden="true"><Pic e="👆" /></i>}
          </Tap>
        ))}
      </div>
      <span ref={fly} className={css.fly} aria-hidden="true"><Ball color={flyC.current} /></span>
      <BigWord word={word} />
      <ListenButton wiggle={s.glow} onTap={() => { if (!st.current.busy) void ask(true) }} />
    </div>
  )
}
const KON = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
const KO = (n: number) => KON[n] && KON[n] + '!'
