import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { motionLevel, sheetURL } from '../../shared/actor/engine'
import { sheetOf, type Who } from '../../shared/actor/moves'
import { Pic } from '../../shared/art/Pic'
import { isHeld, onPointer, withAuto } from '../../shared/audioBus'
import { hearWord } from '../../shared/heardWords'
import { recordAnswer } from '../../shared/learn/engine'
import { ListenButton } from '../../shared/ListenButton'
import { usePace } from '../../shared/pace'
import { present } from '../../shared/presence'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
import { useComplete } from '../../shared/useComplete'
import D from './data.json'
import { isLong, P, type PairId } from './lines'
import { canPress, hushAll, sayPair, saySplit, talking, usePairNow, warmPairs } from './pair'
import { easyNow, noteMatch, useListen, type FairGame } from '../../shared/fair'
import { markShown, villageStore } from './store'
import css from './dino-village.module.css'

/* 29번 3장: 여섯 놀이 공통 (effects-ok-file: 축하는 useFinish 의 useComplete 한 번) */
export type PlayProps = { onExit: () => void; stage?: number }
export const calm = () => motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
/** 이 화면이 아직 열려 있나 — 나가면 말을 모두 멈춤 */
export function useLive() {
  const on = useRef(true)
  useEffect(() => { on.current = true; return () => { on.current = false; hushAll() } }, [])
  return () => on.current
}

/* ---------- 두 줄 글자 (1-4) ---------- */
/** mask: 글자 찾기에서 빈칸이 뚫린 낱말 (그 낱말을 말하는 동안) */
export function PairText({ mask, pic, bubble }: { mask?: { id: PairId; text: string }; pic?: string; bubble?: boolean }) {
  const n = usePairNow()
  if (!n.id && !n.name) return <div className={css.pair} data-empty="" />
  const long = !!n.id && isLong(n.id), en = n.id ? (mask?.id === n.id ? mask.text : P[n.id][0]) : '', ko = n.id ? P[n.id][1] : n.name + '!'
  return (
    <div className={css.pair} data-pair={n.id ?? 'name'} data-bubble={bubble ? '' : undefined} data-long={long ? '' : undefined} aria-hidden="true">
      {pic && <Pic e={pic} className={css.pairPic} />}
      <span className={css.pairIn}>
        {en && <b lang="en" data-on={n.part === 'en' ? '' : undefined} data-dim={n.part === 'ko' ? '' : undefined}>{en}</b>}
        <i data-on={n.part === 'ko' ? '' : undefined} data-dim={n.part === 'en' ? '' : undefined} data-hide={n.hideKo ? '' : undefined}>{ko}</i>
      </span>
    </div>
  )
}

/* ---------- 문제 하나 (1-2·1-3·1-5·3장) ---------- */
export type Ask = {
  /** 문제마다 다른 이름 */ k: string; say: PairId; koFirst: boolean; active: boolean; game: string
  /** 문제 앞에 한 번만 하는 말 */ lead?: PairId[]; /** 앞말도 우리말을 먼저 (장면 말) */ leadKo?: boolean
  skill?: string; item: string
  /** '순서 기술' — 우리말을 들었는지와 상관없이 첫 번에 맞혔나 */ order?: boolean
  next?: (PairId | undefined)[]
}
export function useAsk(o: Ask) {
  const live = useRef(true), pace = usePace(), now = usePairNow(), idle = D.timing.helpAfterMs / 1000
  const [off, setOff] = useState<Set<string>>(new Set()), [hint, setHint] = useState(false), [done, setDone] = useState(false), [asked, setAsked] = useState(false)
  const st = useRef({ k: '', miss: 0, ko: false, open: 0, busy: true, rec: false, turn: 0 }), cur = useRef(o); cur.current = o
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  const mine = (k: string) => live.current && st.current.k === k && !st.current.busy
  /** 문제 다시 들려주기: 영어 → 우리말 */
  const again = (press = false) => sayPair(cur.current.say, { press, onSecond: () => { st.current.ko = true } })
  useEffect(() => {
    st.current = { k: o.k, miss: 0, ko: false, open: 0, busy: true, rec: false, turn: 0 }
    setOff(new Set()); setHint(false); setDone(false); setAsked(false)
    if (!o.active) return
    warmPairs([o.say, ...(o.lead ?? []), ...(o.next ?? [])])
    let stop = false
    const t = setTimeout(() => void (async () => {
      for (const id of o.lead ?? []) { await withAuto('first', () => sayPair(id, o.leadKo || o.koFirst ? { first: 'ko' } : {})); if (stop) return }
      if (stop || !live.current) return
      st.current.busy = false; setAsked(true)
      const open = () => { if (st.current.k === o.k && !st.current.open) st.current.open = performance.now() }
      void withAuto('first', () => (o.koFirst ? sayPair(o.say, { first: 'ko', onOpen: open }) : sayPair(o.say, { gap: 'think', onOpen: open, onSecond: () => { st.current.ko = true } })))
    })(), 200)
    return () => { stop = true; clearTimeout(t) }
  }, [o.k, o.active]) // eslint-disable-line react-hooks/exhaustive-deps
  /* 8초 조용하면 다시 들려주고, 또 8초면 맞는 것이 반짝 */
  useEffect(() => {
    if (!o.active || done) return
    let t = 0, n = 0
    const un = onPointer(() => { t = 0 })
    const iv = setInterval(() => {
      if (document.hidden || !present() || isHeld() || talking() || st.current.busy) { t = 0; return }
      t += 0.5
      if (t < idle || n > 1) return
      t = 0; n++
      if (n === 1) withAuto('idle', () => void again()); else setHint(true)
    }, 500)
    return () => { un(); clearInterval(iv) }
  }, [o.k, o.active, done, off.size]) // eslint-disable-line react-hooks/exhaustive-deps
  /** 첫 번에 누른 답을 적음 (1-5) */
  const note = (right: boolean) => {
    const s = st.current, c = cur.current
    if (s.rec) return
    s.rec = true
    if (performance.now() - s.open < 300) return /* 켜지자마자 누른 것은 찍은 것 */
    const rec = (firstTry: boolean) => recordAnswer({ skill: c.skill!, item: c.item, firstTry, game: 'dv-' + c.game })
    if (c.skill && c.order) rec(right)
    else if (c.skill && !c.koFirst && !right) rec(false)
    else if (c.skill && !c.koFirst && !s.ko) rec(true)
    else hearWord(c.item)
  }
  return {
    off, hint, done, asked, again,
    /** 첫 말이 끝나기 전 — 카드를 살짝 흐리게 */
    lock: now.lock || !asked,
    can: (id: string) => mine(cur.current.k) && !off.has(id) && canPress() && pace.open(),
    /** 다른 것을 누름: 흐려지고, 그 이름(또는 도움말)을 짝으로 → 문제를 다시 */
    wrong(id: string, name: () => Promise<void>) {
      const s = st.current
      note(false); s.miss++; sfx.tong(); setOff((x) => new Set(x).add(id)); if (s.miss >= 2) setHint(true)
      const k = cur.current.k, turn = ++s.turn
      void (async () => { const p = name(); void pace.hold(null); await p; if (mine(k) && s === st.current && turn === s.turn) void again() })()
    },
    right() { note(true); st.current.busy = true; setHint(false); setDone(true) },
    alive: () => live.current,
  }
}
export const press = (id: PairId) => sayPair(id, { press: true })

/* ---------- 32번 1장: 듣고 나서 누르기 (마음 날씨·습관 놀이는 예전 useAsk 그대로) ---------- */
/** early: 영어만 들으면 열림(우리말은 뒤에) · 아니면 짝을 모두 듣고 열림. ready 가 아니면 카드를 뒤집어 둠(data-shut) */
export function useHear(early: boolean) {
  const L = useListen(), st = useRef({ at: 0, ko: false })
  useEffect(() => () => hushAll(), [])
  const say = async (ids: PairId[], open?: () => void, press = false) => {
    if (early) await saySplit(ids, { press, onOpen: open, onSecond: () => { st.current.ko = true } })
    else { st.current.ko = true; for (const [k, id] of ids.entries()) { await sayPair(id, { press: press && k === 0 }); if (!live.current) return } }
    open?.()
  }
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  return {
    ready: L.ready, close: L.close,
    /** 들려주고 펼침. lead 는 앞말 */
    hear: async (ids: PairId[], o: { lead?: PairId[]; twice?: boolean; /** 짝 말 대신 (글자 소리·여러 공룡이 차례로). 누를 수 있게 되면 open 을 부름 */ play?: (open: () => void) => Promise<unknown>; /** play 가 우리말까지 들려줌 */ ko?: boolean } = {}) => {
      warmPairs(ids); st.current.ko = false
      await L.lock((async () => { for (const id of o.lead ?? []) { await sayPair(id, { first: 'ko' }); if (!live.current) return } const one = (r?: () => void) => (o.play ? o.play(r ?? (() => undefined)) : say(ids, r)); if (o.play && o.ko) st.current.ko = true; if (o.twice) await one(); if (live.current) await new Promise<void>((r) => void one(r).then(() => r())) })(), 24000)
      st.current.at = performance.now()
    },
    /** 듣기 버튼·8초 조용할 때: 잠그지 않고 다시 */
    again: (ids: PairId[], press = false) => say(ids, undefined, press),
    can: () => L.open() && canPress(),
    /** 펼쳐진 지 1초 안에 누름 = 찍은 것 (배움 기록에 안 넣음) */
    quick: () => performance.now() - st.current.at < 1000,
    heardKo: () => st.current.ko, koNow: () => { st.current.ko = true },
  }
}
/** 배움 기록: 우리말까지 듣고 맞힌 것은 「들은 낱말」로만 */
export function noteAsk(o: { skill: string; item: string; game: string; ok: boolean; quick: boolean; ko?: boolean }) {
  if (o.quick) return
  if (o.ok && o.ko) hearWord(o.item); else recordAnswer({ skill: o.skill, item: o.item, firstTry: o.ok, game: 'dv-' + o.game })
}
/** 8초씩 두 번 조용할 때: 1 다시 들려줌 · 2 반짝 (말하는 동안은 세지 않음) */
export function useQuiet(key: unknown, active: boolean, on: (n: 1 | 2) => void) {
  const f = useRef(on); f.current = on
  useEffect(() => {
    if (!active) return
    let t = 0, n = 0
    const un = onPointer(() => { t = 0 }), iv = setInterval(() => {
      if (document.hidden || !present() || isHeld() || talking()) { t = 0; return }
      t += 0.5
      if (t < D.timing.helpAfterMs / 1000 || n > 1) return
      t = 0; n++; const k = n as 1 | 2; withAuto('idle', () => f.current(k))
    }, 500)
    return () => { un(); clearInterval(iv) }
  }, [key, active])
}

/** 한 판의 끝: 축하 한 번 + 「All done! 다 했다!」. game 을 주면 이기고 지는 판 (32번) */
export function useFinish(game?: FairGame) {
  const complete = useComplete(), [fin, setFin] = useState(false), [lost, setLost] = useState(false), [easy] = useState(() => !!game && easyNow(game))
  return { lost, easy, lose: () => { setLost(true); if (game) noteMatch(game, false); setTimeout(() => void sayPair('lose', { first: 'ko' }), 250) }, fin, finish: () => { setFin(true); if (game) noteMatch(game, true); complete({ type: 'confetti', big: true, sound: 'clap' }); setTimeout(() => void sayPair('done', { first: 'ko' }), 900) } }
}
/** 32번: 지는 끝 — 폭죽도 별도 없이 웃긴 장면 + 큰 「다시」 */
export function Lost({ onAgain, onExit, children }: { onAgain: () => void; onExit: () => void; children: ReactNode }) {
  return (
    <div className={css.fin + ' ' + css.lost} data-dv-lost="">
      <PairText />
      <div className={css.lostArt}>{children}</div>
      <div className={css.finRow}>
        <Tap className={css.finBtn + ' ' + css.againBtn} aria-label="다시" onTap={onAgain}><Pic e="🔁" /></Tap>
        <Tap className={css.finBtn + ' ' + css.smallBtn} aria-label="마을로" onTap={onExit}><Pic e="🏠" /></Tap>
      </div>
    </div>
  )
}
export function Done({ who, onAgain, onExit }: { who: number; onAgain: () => void; onExit: () => void }) {
  return (
    <div className={css.fin} data-dv-fin="">
      <PairText />
      <Actor who={`dino:${who}`} rest="smile" play="cheer" onTap="none" className={css.finDino} />
      <div className={css.finRow}>
        <Tap className={css.finBtn} aria-label="한 번 더" onTap={onAgain}><Pic e="🔁" /></Tap>
        <Tap className={css.finBtn} aria-label="마을로" onTap={onExit}><Pic e="🏠" /></Tap>
      </div>
    </div>
  )
}
export const Stars = ({ n, at }: { n: number; at: number }) => <div className={css.stars} aria-label={`${n}개 중 ${at}개`}>{Array.from({ length: n }, (_, k) => <span key={k} data-on={k < at ? '' : undefined} data-now={k === at ? '' : undefined}><Pic e="⭐" /></span>)}</div>

/** 그림 밑 글자: 영어 + 우리말 */
export const Cap = ({ id }: { id: PairId }) => <span className={css.cap}><b lang="en">{P[id][0].replace(/[!.]$/, '')}</b><small>{P[id][1].replace(/[!.]$/, '')}</small></span>
/** 답 카드들. ok 카드에 처음 한 번만 손가락 시범 */
export function Cards<T extends string | number>({ q, opts, ans, onPick, draw, label, wide, demo }: { q: ReturnType<typeof useAsk>; opts: T[]; ans: T; onPick: (o: T, el: HTMLElement) => void; draw: (o: T) => ReactNode; label: (o: T) => string; wide?: boolean; demo?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  return (
    <div ref={box} className={css.opts} data-n={opts.length} data-wide={wide ? '' : undefined} data-lock={q.lock ? '' : undefined}>
      {opts.map((o, i) => (
        <Tap key={o} className={css.opt} data-paced="" data-opt={o} data-ok={o === ans ? '' : undefined} data-off={q.off.has(String(o)) ? '' : undefined} data-hint={q.hint && o === ans ? '' : undefined} data-right={q.done && o === ans ? '' : undefined} aria-label={label(o)}
          onTap={() => { if (q.can(String(o))) onPick(o, box.current!.children[i] as HTMLElement) }}>
          {draw(o)}
          {demo && o === ans && !q.done && !q.lock && <Hand />}
        </Tap>
      ))}
    </div>
  )
}
export const Hand = () => <span className={css.hand}><Pic e="👆" /></span>
/** 처음 하는 놀이인가 (한 번 보여 주면 적어 둠) */
export function useDemo(game: string, used: boolean) {
  const [on] = useState(() => !villageStore.get().shown.includes(game))
  useEffect(() => { if (used) markShown(game) }, [used]) // eslint-disable-line react-hooks/exhaustive-deps
  return on && !used
}
export const Listen = ({ q, hint, onTap }: { q?: ReturnType<typeof useAsk>; hint?: boolean; onTap?: () => void }) => <ListenButton wiggle={q ? q.hint : hint} onTap={onTap ?? (() => { if (q && !q.done && q.asked && canPress()) void q.again(true) })} />

/* ---------- 공룡 ---------- */
export type Walker = { to: (x: number, ms: number, from?: number) => Promise<void>; face: (left: boolean) => void; act: ActorHandle['play']; rest: ActorHandle['setRest']; el: () => HTMLElement | null }
/** 걸어 다니는 공룡 (x = 제 너비의 몇 배). 왼쪽으로 갈 때는 뒤집음 */
export function useWalker(): { ref: Ref<HTMLDivElement>; actor: Ref<ActorHandle>; w: Walker } {
  const box = useRef<HTMLDivElement>(null), a = useRef<ActorHandle>(null)
  const w = useRef<Walker>(null as unknown as Walker)
  w.current ??= {
    el: () => box.current,
    face: (left) => { const f = box.current?.firstElementChild as HTMLElement | null; if (f) f.style.transform = left ? 'scaleX(-1)' : 'none' },
    act: (x) => a.current?.play(x) ?? Promise.resolve(false),
    rest: (r) => a.current?.setRest(r),
    to: async (x, ms, from) => {
      const el = box.current; if (!el) return
      const end = `translateX(${x * 100}%)`, start = from === undefined ? el.style.transform || 'none' : `translateX(${from * 100}%)`
      el.style.transform = end
      if (calm() || !el.animate) return
      el.animate([{ transform: start }, { transform: end }], { duration: ms, easing: 'linear' })
      void a.current?.play('walk')
      await sleep(ms)
    },
  }
  return { ref: box, actor: a, w: w.current }
}
export function Dino({ no, walker, className, style, children, rest = 'basic' }: { no: number; walker: ReturnType<typeof useWalker>; className?: string; style?: CSSProperties; children?: ReactNode; rest?: 'basic' | 'smile' | 'cry' | 'sleep' | 'surprise' }) {
  return <div ref={walker.ref} className={css.dino + (className ? ' ' + className : '')} style={style} data-dino={no}><span className={css.flip}><Actor ref={walker.actor} who={`dino:${no}`} rest={rest} onTap="none" mouth={false} className={css.actor} /></span>{children}</div>
}
/** 멈춘 공룡 얼굴 (동작 칸 하나) — 0 기본 1 눈 감기 2 깜짝 3 포효 4 활짝 5 울기 */
export function DinoStill({ no, cell = 0, className, style }: { no: number; cell?: number; className?: string; style?: CSSProperties }) {
  const who = `dino:${no}` as Who, s = sheetOf(who)!
  return <svg viewBox={`${s.b[0] * s.w} ${s.b[1] * s.h} ${(s.b[2] - s.b[0]) * s.w} ${(s.b[3] - s.b[1]) * s.h}`} className={className} style={style} preserveAspectRatio="xMidYMax meet" data-raw="" aria-hidden="true"><svg x="0" y="0" width={s.w} height={s.h} overflow="hidden"><image href={sheetURL(who)} x={-cell * s.w} y="0" width={s.w * s.n} height={s.h} preserveAspectRatio="none" /></svg></svg>
}
/** 누른 카드의 그림이 공룡에게 날아감 */
export function useFly() {
  const [fly, setFly] = useState<ReactNode>(null), ref = useRef<HTMLSpanElement>(null)
  return {
    node: fly && <span ref={ref} className={css.fly}>{fly}</span>,
    async go(what: ReactNode, from: Element, to: Element | null, ms = 620) {
      if (!to) return
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), z = Math.min(a.width, a.height, 170)
      setFly(what); await new Promise((r) => requestAnimationFrame(r)); await sleep(0)
      const el = ref.current; if (!el) return
      el.style.width = el.style.height = z + 'px'
      const ax = a.left + a.width / 2 - z / 2, ay = a.top + a.height / 2 - z / 2, bx = b.left + b.width / 2 - z / 2, by = b.top + b.height / 2 - z / 2, H = calm() ? 0 : 110, n = 12
      el.style.transform = `translate(${bx}px,${by}px)`
      el.animate?.(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return { transform: `translate(${ax + (bx - ax) * t}px,${ay + (by - ay) * t - H * 4 * t * (1 - t)}px) scale(${1 - t * 0.35})`, opacity: t > 0.9 ? 0 : 1 } }), { duration: ms, fill: 'both' })
      await sleep(ms); setFly(null)
    },
  }
}
export { sleep }
