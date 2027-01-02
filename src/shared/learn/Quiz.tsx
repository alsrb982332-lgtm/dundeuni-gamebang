import { enOf } from '../spell'
import { withAuto } from '../audioBus'
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Tap } from '../Tap'
import { Dundeuni } from '../Dundeuni'
import { Actor, type ActorHandle } from '../actor/Actor'
import type { Rest } from '../actor/engine'
import { aspectOf, type Act, type Who } from '../actor/moves'
import { hasVoice, prefetchSay, say, stopVoice } from '../useVoice'
import { sfx } from '../sfx'
import { useComplete } from '../useComplete'
import { useAlive } from '../useAlive'
import { takeYawn } from './learnClock'
import { kidConfig } from '../kidConfig'
import { pick } from '../storage'
import { mastered, recordAnswer } from './engine'
import { firstToday } from '../onceToday'
import { freshAsk } from '../listenGate'
/* 19차 4-2 한 판의 짜임 (형 방 고르기 놀이): ① 알아보기 — 아직 못 해낸 기술이면 그날 처음 한 판에 든든이가 첫 문제를 먼저 풀어 보임(5초 안, 기록 안 함)
   ② 익히기 — 그대로 ③ 써 보기 — 마지막 문제는 다른 장면에서 「이번엔 다른 곳에서!」 */
const OTHER: Record<Scene, Scene> = { field: 'market', market: 'field', river: 'field', volcano: 'field', night: 'room', sea: 'river', room: 'field' }
import css from './quiz.module.css'
import { useClay } from '../art/clay'
import { picURL } from '../art/pics'
import { ListenButton } from '../ListenButton'
import { isBabyRoom } from '../room'
import { Pic } from '../art/Pic'
import { sayText } from '../useVoice'
import { SceneBg, type Scene } from '../SceneBg'
const star = () => picURL('⭐') ?? ''

/* 13번: 학습 놀이 공통 고르기 판 (한글 마을 · 수·생각 놀이터 · 스펠링 가게 · 오늘의 학습)
   - 문제마다 ask(말) → 보기 누르기. 틀려도 벌 없음: 살짝 흔들리고 흐려짐 + 「다시 골라 볼까?」, coach.glowAt 번 틀리면 답이 반짝
   - 가만히 있으면 coach.idleMs 마다 다시 물어봄 (coach.idleMax 번까지)
   - 맞히면 학습 엔진에 recordAnswer({ skill, item, firstTry }) → after() → 다음 문제
   - 33번 2-2 (형 방): 처음 틀림 = 누른 것의 이름을 말하고 자리를 섞어 다시 물음 · 두 번째(보기 2~3개는 첫 번째) = 정답을 보여 주고 다음 문제
     노란 별은 처음에 맞힌 문제만. 모자라면 폭죽 없이 「아깝다! 한 번 더 해 볼까?」 → 다시 하면 못 맞힌 문제부터
   - 다 하면 「다 했다!」 + 한 번 더 / 돌아가기 (다음 판은 저절로 시작하지 않음) */

export type Opt = { id: string; pic?: ReactNode; label?: string; /** 그림 밑 이름 (소리·이름 부르기에는 안 씀) */ word?: string; /** 영어 글자 (없으면 이름으로 찾음, null = 안 씀) */ en?: string | null; style?: CSSProperties }
export type Q = {
  /** 18차 10번: 두 번째로 틀렸을 때 들려줄 힌트 (없으면 「다시 잘 들어 볼까?」 + 문제) */
  hint?: () => unknown
  skill: string
  item: string
  ask: () => unknown
  /** 19차 1-1: 이 문제에서 읽을 문장들 (다음 문제 미리 받기는 ask 를 부르지 않고 이것만 받음) */
  lines?: () => string[]
  /** 19차 3-2: 문제를 읽는 중에 틀리면 「다시 해 보자」 뒤에 이 짧은 질문만 (「모두 몇 개?」) */
  short?: () => unknown
  opts: Opt[]
  /** 그림만으로 알기 어려운 보기: 문제 뒤에 보기를 하나씩 반짝이며 읽어 줌 (글자를 못 읽어도 고르게) */
  read?: (o: Opt) => string
  /** 정답 (함수면 여러 답을 모두 받아 줌) */
  ans: string | ((id: string) => boolean)
  /** 문제 위 그림·글자 */
  top?: ReactNode
  /** 맞힌 뒤 (보여 주기·더 말하기) — 끝나면 다음 문제 */
  after?: (picked: string) => unknown
  /** 기록하지 않음 (정답 없는 질문) */
  noRecord?: boolean
  cols?: number
  /** 보기 글자를 크게 (글자 카드) */
  text?: boolean
  /** 17차 (아기 방): 가운데 주인공을 든든이 대신 이 친구로 (null = 아무도 없음, top 만). pale = 맞힐 때까지 세상이 옅은 색 */
  hero?: { who: Who; rest?: Rest; right?: Act; wrong?: Act; pale?: boolean } | null
  /** 21차 1-2: 가로에서도 문제는 위, 답은 아래 한 줄 (줄 서기·나눠 주기처럼 넓은 문제) */
  row?: boolean
  /** 보기 상자에 더하는 class */
  box?: string
  /** 17차 (아기 방): 틀렸을 때 「고른 것의 이름」 (없으면 보기 글자) */
  nameOf?: (id: string) => string | undefined
}
/** 19차 check:ask: 지금 문제·다음 문제가 말할 문장 (검사할 때만 — window.__ddPre 가 있을 때) */
function probeAsk(q: Q, nq?: Q) {
  const w = window as unknown as { __ddPre?: string[]; __ddAsk?: { cur: string[]; next: string[] } }
  if (!w.__ddPre) return
  const grab = (x?: Q) => { if (!x) return []; w.__ddPre = []; prefetchSay(() => (x.lines ? x.lines().forEach((t) => void sayText(t)) : x.ask())); return w.__ddPre.slice() }
  w.__ddAsk = { cur: grab(q), next: grab(nq) }
}
export type Result = { item: string; skill: string; firstTry: boolean }
/** 13번 F: 오늘의 학습 안에 넣으면 — 다 했을 때 「한 번 더/돌아가기」 없이 done(결과) 로 다음 칸 */
export const LearnEmbed = createContext<{ done: (r: Result[]) => void } | null>(null)

/** 19차 1-3: 글자 카드의 긴 낱말(balloon·banana)이 카드 끝에 닿지 않게 — 글자 수만큼 글씨를 줄임 (21차: 카드 너비는 CSS 가 칸 수로 셈 --cw) */
/* 22차 2-3: 한 문제의 답 글자는 모두 같은 크기 — 가장 긴 답에 맞춤 */
const labW = (t: string) => [...t].reduce((n, c) => n + (/[ㄱ-힣]/.test(c) ? 1 : 0.6), 0)
/** 그림 카드 이름: 한글 + 영어 글자 (글자만 있는 카드는 그대로) */
function Name({ o, text }: { o: Opt; text?: boolean }) {
  const ko = o.label || o.word, en = o.pic != null && !text && o.en !== null ? o.en ?? enOf(ko) : undefined
  if (!en) return ko ? <span className={css.lab}>{ko}</span> : null
  return <span className={css.names}>{ko && <span className={css.lab}>{ko}</span>}<small lang="en">{en}</small></span>
}
export function Choices({ opts, onPick, dim, glow, done, cols, text, point }: { opts: Opt[]; onPick: (id: string, el: HTMLElement | null) => void; dim?: Set<string>; glow?: string; done?: string; cols?: number; text?: boolean; point?: string }) {
  return (
    <div data-hear="" className={css.choices + (text ? ' ' + css.textOpts : '')} style={{ ['--cols' as string]: cols ?? Math.min(opts.length, opts.length === 4 ? 2 : 3), ['--w' as string]: Math.max(1, ...opts.map((o) => labW(o.label ?? ''))) }}>
      {opts.map((o) => (
        <Tap key={o.id} data-opt="" data-pt={point === o.id ? '' : undefined} className={[css.opt, dim?.has(o.id) && css.dim, glow === o.id && css.glow, done === o.id && css.right].filter(Boolean).join(' ')}
          style={o.style} aria-label={o.label ?? o.word ?? o.id} onTap={(e) => onPick(o.id, (e?.currentTarget as HTMLElement) ?? null)}>
          {o.pic != null && <span className={css.pic}>{o.pic}</span>}
          <Name o={o} text={text} />
          {point === o.id && <Pic e="👆" className={css.finger} />}
        </Tap>
      ))}
    </div>
  )
}

/** 15차 E: 문제를 같이 푸는 친구 (형 방) — 맞히면 right 몸짓, 다시 해 볼 때 wrong 몸짓. 소리는 내지 않음(문제·칭찬 말과 겹치지 않게) */
export type Buddy = { who: Who; right?: Act; wrong?: Act }

/** 33번 2-2: 이만큼 처음에 맞혀야 폭죽 (보기가 2~3개뿐이면 찍기 쉬우니 더 많이) */
export const needStars = (n: number, few: boolean) => Math.ceil(n * (few ? 0.75 : 0.6))
const mixed = (ids: string[]) => { for (let k = 0; k < 9; k++) { const a = [...ids].sort(() => Math.random() - 0.5); if (a.some((x, n) => x !== ids[n])) return a } return ids }

export function QuizRun({ qs: first0, game, onDone, onExit, onAgain, title, doneSay = 'lq_done', scene = 'field', buddy }: { qs: Q[]; game: string; onDone?: (r: Result[]) => void; onExit: () => void; onAgain?: () => void; title?: ReactNode; doneSay?: string; scene?: Scene; buddy?: Buddy }) {
  const hy = useClay()
  const baby = isBabyRoom()
  const [point, setPoint] = useState<string>() /* 17차: 손가락 시범 (아기 방 — 12초 가만히 · 두 번 틀림) */
  const [wig, setWig] = useState(false)
  const dun = useRef<ActorHandle>(null)
  const bud = useRef<ActorHandle>(null)
  const hero = useRef<ActorHandle>(null)
  const alive = useAlive()
  const complete = useComplete()
  const cfg = kidConfig().coach
  const embed = useContext(LearnEmbed)
  const [i, setI] = useState(0)
  const [dim, setDim] = useState<Set<string>>(new Set())
  const [glow, setGlow] = useState<string>()
  const [right, setRight] = useState<string>()
  const [fin, setFin] = useState(false)
  const [lost, setLost] = useState(false)
  const [redo, setRedo] = useState<Q[] | null>(null) /* 「다시」: 못 맞힌 문제부터 */
  const qs = redo ?? first0
  const [marks, setMarks] = useState<Record<number, boolean>>({})
  const [order, setOrder] = useState<string[] | null>(null)
  const miss = useRef(0)
  const busy = useRef(false)
  const asking = useRef(false)
  const res = useRef<Result[]>([])
  const idle = useRef({ t: 0, n: 0 })
  /* 19차 4-5: 찍기 가려내기 — 나온 지 1초 안에 누르거나 3문제 내리 같은 자리를 누른 답은 「해냈다」 계산에서 뺌(quick). 두 번 이어지면 「같이 들어 볼까?」 */
  const shownAt = useRef(0), firstPick = useRef(true), quick = useRef(false), quickRun = useRef(0), posHist = useRef<number[]>([]), listen = useRef(false)
  const shape = !baby && !embed && qs.length >= 4
  const demo = useRef<boolean | null>(null)
  if (demo.current === null) demo.current = shape && !mastered(qs[0].skill) && firstToday('demo:' + game)
  const useLast = shape && i === qs.length - 1
  const q = qs[i]
  const shown = order ? order.map((id) => q.opts.find((o) => o.id === id)!).filter(Boolean) : q?.opts ?? []
  const [tell, setTell] = useState<string>()
  const rd = useRef(0)
  const speak = async () => {
    const my = ++rd.current, here = () => alive() && my === rd.current
    await q.ask()
    if (q.read) for (const o of q.opts) { if (!here()) return; setTell(o.id); await sayText(q.read(o)) }
    if (here()) setTell(undefined)
  }
  const isAns = (id: string) => (typeof q.ans === 'function' ? q.ans(id) : q.ans === id)

  useEffect(() => {
    if (!q) return
    freshAsk(); miss.current = 0; busy.current = false; setOrder(null); setDim(new Set()); setGlow(undefined); setRight(undefined); setWig(false); setPoint(undefined)
    shownAt.current = Date.now(); firstPick.current = true; quick.current = false
    const ask = () => {
      if (listen.current) { listen.current = false; return say('lq_listen').then(() => (alive() ? speak() : undefined)) }
      if (useLast) return say('lq_use').then(() => (alive() ? speak() : undefined))
      if (i === 0 && demo.current) {
        busy.current = true
        return Promise.resolve(speak()).then(async () => {
          if (!alive()) return
          const rid = q.opts.find((o) => isAns(o.id))?.id
          await say('lq_demo'); if (!alive()) return
          setGlow(rid); void dun.current?.play('point')
          await new Promise((r) => setTimeout(r, 900)); if (!alive()) return
          setGlow(undefined); setRight(rid); sfx.ding()
          await say('lq_demo_ok'); if (!alive()) return
          demo.current = false; setI(1)
        })
      }
      return speak()
    }
    rd.current++; setTell(undefined)
    const t = setTimeout(() => { asking.current = true; void Promise.resolve(ask()).finally(() => { asking.current = false }); if (q.hero) void hero.current?.play(q.hero.rest === 'cry' ? 'cry' : 'talk') }, 350)
    const nq = qs[i + 1]
    probeAsk(q, nq)
    if (nq) setTimeout(() => prefetchSay(() => (nq.lines ? nq.lines().forEach((t) => void sayText(t)) : nq.ask())), 1200) /* 14차 A-1: 다음 문제 소리만 미리 (19차: 읽을 문장 목록이 있으면 그것만) */
    idle.current = { t: Date.now(), n: 0 }
    return () => clearTimeout(t)
  }, [i, redo]) // eslint-disable-line react-hooks/exhaustive-deps
  /* 가만히 있으면 다시 물어봄 */
  useEffect(() => {
    if (fin) return
    const t = setInterval(() => {
      if (busy.current || !q) return
      /* 14차 D-4 (형 방): 문제 말은 듣기 버튼으로만 다시 — 5초 가만히 있으면 버튼이 흔들리고, 12초 지나면 한 번만 다시 */
      if (hy) {
        const idleMs = Date.now() - idle.current.t
        /* 17차 2장 (아기 방): 6초에 한 번 더 말하고, 12초에 손가락으로 어디를 누르는지 보여 줌 */
        if (baby) {
          if (idleMs > cfg.idleMs && idle.current.n < 1) { idle.current.n = 1; setWig(true); void withAuto('repeat', () => q.ask()) }
          if (idleMs > cfg.idleMs * 2 && idle.current.n < 2) { idle.current.n = 2; setWig(false); setPoint(q.opts.find((o) => isAns(o.id))?.id) }
          return
        }
        if (idleMs > 5000) setWig(true)
        if (idleMs > 12000 && idle.current.n < 1) { idle.current = { t: Date.now(), n: 1 }; setWig(false); void withAuto('repeat', () => q.ask()) }
        return
      }
      if (Date.now() - idle.current.t > cfg.idleMs + 2500 && idle.current.n < cfg.idleMax) { idle.current = { t: Date.now(), n: idle.current.n + 1 }; void withAuto('repeat', () => q.ask()) }
    }, 700)
    return () => clearInterval(t)
  }, [i, fin]) // eslint-disable-line react-hooks/exhaustive-deps

  /* 17차 2장 (아기 방): 틀리면 고른 것의 이름을 말해 주고 맞는 것이 통통 → 한 번 더 틀리면 든든이가 같이 눌러 줌 (언제나 끝까지 갈 수 있게) */
  const babyWrong = async (id: string) => {
    const o = q.opts.find((x) => x.id === id), right = q.opts.find((x) => isAns(x.id))?.id
    const nm = q.nameOf ? q.nameOf(id) : o?.label
    sfx.boing(); stopVoice()
    setGlow(undefined); setTimeout(() => { if (alive()) setGlow(right) }, 30)
    void dun.current?.play('tilt'); if (q.hero) void hero.current?.play(q.hero.wrong ?? 'no')
    if (miss.current < 2 || !right) { if (nm) void sayText(nm + '!'); return }
    busy.current = true
    setPoint(right); void dun.current?.play('point')
    await Promise.race([say('bb_together'), new Promise((r) => setTimeout(r, 2200))])
    await new Promise((r) => setTimeout(r, 350))
    if (!alive()) return
    busy.current = false; setPoint(undefined)
    void onPick(right, null)
  }
  /* 33번 2-2 (형 방): 찍어서는 못 깨게 */
  const bigWrong = async (id: string) => {
    const at = i, here = () => alive() && at === iNow.current
    busy.current = true; sfx.boing(); stopVoice(); asking.current = false
    setDim(new Set([id]))
    void dun.current?.play('tilt'); void bud.current?.play(buddy?.wrong ?? 'tilt')
    const nm = q.nameOf ? q.nameOf(id) : q.opts.find((o) => o.id === id)?.label
    const call = nm && [nm + '!', nm].find((t) => hasVoice(t, 'ko-KR') || hasVoice(t))
    const rightId = q.opts.find((o) => isAns(o.id))?.id
    if (miss.current >= 2 || q.opts.length <= 3) {
      /* 정답을 보여 주고 다음 문제로 */
      setGlow(rightId); await say('lq_here'); if (!here()) return
      setGlow(undefined); setDim(new Set(q.opts.map((o) => o.id).filter((x) => x !== rightId))); setRight(rightId)
      if (!q.noRecord) recordAnswer({ skill: q.skill, item: q.item, firstTry: false, game })
      res.current.push({ item: q.item, skill: q.skill, firstTry: false }); setMarks((m) => ({ ...m, [at]: false }))
      if (q.after && rightId) await q.after(rightId)
      await next(here); return
    }
    /* 누른 것의 이름 → 자리를 섞고 다시 물음 */
    if (call) await (hasVoice(call, 'ko-KR') ? sayText(call) : say('__text__', { text: call, lang: 'en-US' })); else await say(retryKey())
    if (!here()) return
    setDim(new Set()); if (!q.row && (q.cols ?? 0) <= 4) setOrder(mixed(shown.map((o) => o.id)))
    freshAsk(); shownAt.current = Date.now(); idle.current = { t: Date.now(), n: 0 }; busy.current = false
    await (q.hint ? q.hint() : q.short ? q.short() : q.ask())
  }
  const iNow = useRef(0); iNow.current = i
  const next = async (ok: () => boolean) => {
    await new Promise((r) => setTimeout(r, 450))
    if (!ok()) return
    if (i + 1 < qs.length) { setI(i + 1); return }
    const r = res.current, good = r.filter((x) => x.firstTry).length
    if (!baby && !embed && r.length > 1 && good < needStars(r.length, qs.every((x) => x.opts.length <= 3))) { onDone?.(r); setLost(true); void say('lq_close'); return }
    setFin(true)
    onDone?.(r)
    complete({ type: 'confetti', big: true, sound: 'clap', say: () => say(doneSay) })
    if (embed) setTimeout(() => { if (alive()) embed.done(r) }, 2200)
  }
  const retry = () => {
    const bad = qs.filter((_, k) => marks[k] === false), ok = qs.filter((_, k) => marks[k] !== false)
    stopVoice(); res.current = []; demo.current = false; setMarks({}); setLost(false); setRedo([...bad, ...ok]); setI(0)
  }
  const onPick = async (id: string, el: HTMLElement | null) => {
    if (busy.current || dim.has(id)) return /* 회색 카드는 또 눌러도 아무 소리 없음 */
    idle.current.t = Date.now(); setWig(false); rd.current++; setTell(undefined)
    if (firstPick.current && !baby) {
      firstPick.current = false
      const pos = shown.findIndex((o) => o.id === id), h = posHist.current
      quick.current = Date.now() - shownAt.current < 1000 || (h.length >= 2 && h[h.length - 1] === pos && h[h.length - 2] === pos && q.opts.length > 2)
      posHist.current = [...h, pos].slice(-3)
      quickRun.current = quick.current ? quickRun.current + 1 : 0
      if (quickRun.current >= 2) { quickRun.current = 0; listen.current = true }
    }
    if (!isAns(id)) {
      miss.current++
      if (baby) { setDim((d) => new Set(d).add(id)); void babyWrong(id); return }
      void bigWrong(id)
      return
    }
    busy.current = true
    setRight(id); setPoint(undefined); setGlow(undefined); sfx.ding()
    const first = miss.current === 0
    if (!q.noRecord) recordAnswer({ skill: q.skill, item: q.item, firstTry: first, game, quick: quick.current })
    res.current.push({ item: q.item, skill: q.skill, firstTry: first }); setMarks((m) => ({ ...m, [i]: first }))
    stopVoice()
    complete({ type: 'sparkle', origin: el, big: false, sound: false })
    void dun.current?.play(i % 2 ? 'cheer' : 'clap')
    if (q.hero) void hero.current?.play(q.hero.right ?? 'laugh').then((ok) => { if (ok && alive()) void hero.current?.play('laugh') })
    void bud.current?.play(buddy?.right ?? 'laugh').then((ok) => { if (ok && buddy?.right === 'eat') void bud.current?.play('smile') })
    if (q.after) await q.after(id)
    else await say(baby ? pick(['lq_ok1', 'lq_ok2', 'lq_ok3']) : praiseKey(first))
    if (!alive()) return
    await next(alive)
  }

  if (lost) return <CloseOne onAgain={retry} onExit={onExit} />
  if (fin) return embed ? <div className={css.finish}><Dundeuni face="cheer" className={css.finPic} /><p className={css.finText}>다 했다!</p></div> : <Finish onAgain={onAgain} onExit={onExit} />
  if (!q) return null
  /* 14차 F: 형 방 공통 놀이 틀 — 가운데 위 별 진행(글자 제목 없음) · 오른쪽 위 듣기 140px · 가운데 장면 · 아래 큰 카드 */
  if (hy) return (
    <div className={css.quiz + ' ' + css.hy + (q.box ? ' ' + q.box : '') + ((q.cols ?? 0) > 4 || q.row ? ' ' + css.many : '')}>
      <SceneBg scene={useLast ? OTHER[scene] : scene} />
      {baby && <span className={css.pale} data-on={q.hero?.pale && !right ? '' : undefined} aria-hidden="true" />}
      {!baby && <div className={css.stars} aria-label={`${qs.length}문제 중 ${i + 1}번째`}>{qs.map((_, k) => <img key={k} src={star()} alt="" draggable={false} data-star={k < i || right ? (marks[k] ? 'on' : marks[k] === false ? 'off' : undefined) : undefined} className={k > i ? css.sOff : marks[k] === false ? css.sOff : k < i ? css.sOn : css.sNow} />)}</div>}
      <ListenButton wiggle={wig} onTap={() => { idle.current.t = Date.now(); setWig(false); void speak() }} />
      <div className={css.stage + (q.top && q.hero !== null ? ' ' + css.withTop : '')} data-right={right ? '' : undefined}>
        <div className={css.topBox}>{q.top}</div>
        {/* 15차 E: 든든이는 문제가 바뀌어도 그대로 — 문제를 읽을 때 가리키며 말하고, 맞히면 손뼉·만세, 다시 할 땐 갸웃 */}
        {q.hero ? <Actor key={i} ref={hero} who={q.hero.who} rest={right ? 'smile' : q.hero.rest ?? 'basic'} className={css.hero} style={{ aspectRatio: String(aspectOf(q.hero.who)), ['--ar' as string]: aspectOf(q.hero.who) }} />
        : q.hero === null ? null : <div className={css.duo}><Dundeuni ref={dun} act="point" className={css.stageDun} />{buddy && <Actor ref={bud} who={buddy.who} className={css.stageBud} style={{ aspectRatio: String(aspectOf(buddy.who)) }} />}</div>}
      </div>
      <Choices opts={shown} onPick={onPick} dim={dim} glow={glow ?? tell} done={right} cols={q.cols} text={q.text} point={point} />
    </div>
  )
  return (
    <div className={css.quiz}>
      <div className={css.head}>
        {title}
        <span className={css.dots} aria-label={`${qs.length}문제 중 ${i + 1}번째`}>{qs.map((_, k) => <i key={k} className={k < i ? css.on : k === i ? css.now : ''} />)}</span>
        <Tap className={css.again} aria-label="다시 듣기" onTap={() => { idle.current.t = Date.now(); void speak() }}>🔊</Tap>
      </div>
      {q.top && <div className={css.top}>{q.top}</div>}
      <Choices opts={shown} onPick={onPick} dim={dim} glow={glow ?? tell} done={right} cols={q.cols} text={q.text} />
    </div>
  )
}

/** 33번 2-2: 별이 모자란 끝 — 폭죽 없이 큰 「다시」 */
function CloseOne({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  return (
    <div className={css.finish} data-close="">
      <SceneBg scene="field" />
      <Dundeuni className={css.finPic} />
      <p className={css.finText}>아깝다!</p>
      <div className={css.finRow}>
        <Tap className={css.finBtn + ' ' + css.again33} aria-label="다시" onTap={onAgain}><Pic e="🔁" /></Tap>
        <Tap className={css.finBtn} aria-label="돌아가기" onTap={onExit}><Pic e="⬅️" /></Tap>
      </div>
    </div>
  )
}

/** 33번 2-4: 맞혔을 때 칭찬 9가지 — 연달아 같은 말 없이, 「한 번에」는 처음에 맞혔을 때만 */
let lastOk = ''
function praiseKey(first: boolean) {
  const k = pick(['lq_ok1', 'lq_ok2', 'lq_ok3', 'lq_ok4', 'lq_ok5', 'lq_ok6', 'lq_ok8', 'lq_ok9', ...(first ? ['lq_ok7'] : [])].filter((x) => x !== lastOk))
  lastOk = k
  return k
}
export function Finish({ onAgain, onExit, text = '다 했다!', bare }: { onAgain?: () => void; onExit: () => void; text?: string; /** 놀이 길 안: 버튼 없이 */ bare?: boolean }) {
  /* 19차: 오늘 하면 재밌는 놀이 안이면 버튼 없이 다음 칸으로 (글자 공장·받침 다리 등) */
  const embed = useContext(LearnEmbed)
  useEffect(() => { if (!embed) return; const t = setTimeout(() => embed.done([]), 2200); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (embed) bare = true
  /* 19차 4-5: 오늘 학습 놀이를 15분 넘게 했으면 (하루 한 번) 든든이가 하품 — 「한 번 더」 없이 돌아가기만 */
  const [yawn] = useState(() => !embed && !isBabyRoom() && takeYawn())
  useEffect(() => { if (yawn) { const t = setTimeout(() => void say('lq_yawn'), 900); return () => clearTimeout(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (yawn) return (
    <div className={css.finish}>
      <Dundeuni act="sleep" className={css.finPic} />
      <p className={css.finText}>오늘 배움은 충분해!</p>
      <div className={css.finRow}><Tap className="big-btn" onTap={onExit}>🎈 신나게 놀자</Tap></div>
    </div>
  )
  if (isBabyRoom()) return (
    <div className={css.finish + ' ' + css.bfin}>
      <SceneBg scene="field" />
      <Dundeuni face="cheer" className={css.finPic} />
      <p className={css.finText}>{text}</p>
      {!bare && <div className={css.finRow}>
        {onAgain && <Tap className={css.finBtn} aria-label="한 번 더" onTap={onAgain}><Pic e="🔁" /></Tap>}
        <Tap className={css.finBtn} aria-label="돌아가기" onTap={onExit}><Pic e="⬅️" /></Tap>
      </div>}
    </div>
  )
  return (
    <div className={css.finish}>
      <Dundeuni face="cheer" className={css.finPic} />
      <p className={css.finText}>{text}</p>
      <div className={css.finRow}>
        {onAgain && <Tap className="big-btn" onTap={onAgain}>🔁 한 번 더</Tap>}
        <Tap className="big-btn soft" onTap={onExit}>⬅️ 돌아가기</Tap>
      </div>
    </div>
  )
}

/** 보기 섞기 (정답 + 오답 k 개) */
/* 18차 10번: 다시 해 보자는 말 6가지 — 같은 말이 연달아 나오지 않게 */
const RETRY = ['lq_again', 'lq_again2', 'lq_again3', 'lq_again4', 'lq_again5', 'lq_again6']
let lastRetry = ''
export function retryKey() {
  const k = pick(RETRY.filter((x) => x !== lastRetry))
  lastRetry = k
  return k
}
export function optsOf<T>(ans: T, others: T[], k: number, rnd = Math.random): T[] {
  const pool = others.filter((o) => o !== ans)
  const out: T[] = [ans]
  while (out.length < k + 1 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
  for (let a = out.length - 1; a > 0; a--) { const b = Math.floor(rnd() * (a + 1)); [out[a], out[b]] = [out[b], out[a]] }
  return out
}
