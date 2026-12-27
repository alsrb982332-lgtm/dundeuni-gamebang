import { withAuto } from '../audioBus'
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Tap } from '../Tap'
import { Dundeuni } from '../Dundeuni'
import { Actor, type ActorHandle } from '../actor/Actor'
import type { Rest } from '../actor/engine'
import { aspectOf, type Act, type Who } from '../actor/moves'
import { prefetchSay, say, stopVoice } from '../useVoice'
import { sfx } from '../sfx'
import { useComplete } from '../useComplete'
import { useAlive } from '../useAlive'
import { kidConfig } from '../kidConfig'
import { pick } from '../storage'
import { recordAnswer } from './engine'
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
   - 다 하면 「다 했다!」 + 한 번 더 / 돌아가기 (다음 판은 저절로 시작하지 않음) */

export type Opt = { id: string; pic?: ReactNode; label?: string; style?: CSSProperties }
export type Q = {
  /** 18차 10번: 두 번째로 틀렸을 때 들려줄 힌트 (없으면 「다시 잘 들어 볼까?」 + 문제) */
  hint?: () => unknown
  skill: string
  item: string
  ask: () => unknown
  opts: Opt[]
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
  /** 보기 상자에 더하는 class */
  box?: string
  /** 17차 (아기 방): 틀렸을 때 「고른 것의 이름」 (없으면 보기 글자) */
  nameOf?: (id: string) => string | undefined
}
export type Result = { item: string; skill: string; firstTry: boolean }
/** 13번 F: 오늘의 학습 안에 넣으면 — 다 했을 때 「한 번 더/돌아가기」 없이 done(결과) 로 다음 칸 */
export const LearnEmbed = createContext<{ done: (r: Result[]) => void } | null>(null)

export function Choices({ opts, onPick, dim, glow, done, cols, text, point }: { opts: Opt[]; onPick: (id: string, el: HTMLElement | null) => void; dim?: Set<string>; glow?: string; done?: string; cols?: number; text?: boolean; point?: string }) {
  return (
    <div className={css.choices + (text ? ' ' + css.textOpts : '')} style={{ ['--cols' as string]: cols ?? Math.min(opts.length, opts.length === 4 ? 2 : 3) }}>
      {opts.map((o) => (
        <Tap key={o.id} data-opt="" data-pt={point === o.id ? '' : undefined} className={[css.opt, dim?.has(o.id) && css.dim, glow === o.id && css.glow, done === o.id && css.right].filter(Boolean).join(' ')}
          style={o.style} aria-label={o.label ?? o.id} onTap={(e) => onPick(o.id, (e?.currentTarget as HTMLElement) ?? null)}>
          {o.pic != null && <span className={css.pic}>{o.pic}</span>}
          {o.label && <span className={css.lab}>{o.label}</span>}
          {point === o.id && <Pic e="👆" className={css.finger} />}
        </Tap>
      ))}
    </div>
  )
}

/** 15차 E: 문제를 같이 푸는 친구 (형 방) — 맞히면 right 몸짓, 다시 해 볼 때 wrong 몸짓. 소리는 내지 않음(문제·칭찬 말과 겹치지 않게) */
export type Buddy = { who: Who; right?: Act; wrong?: Act }

export function QuizRun({ qs, game, onDone, onExit, onAgain, title, doneSay = 'lq_done', scene = 'field', buddy }: { qs: Q[]; game: string; onDone?: (r: Result[]) => void; onExit: () => void; onAgain?: () => void; title?: ReactNode; doneSay?: string; scene?: Scene; buddy?: Buddy }) {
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
  const miss = useRef(0)
  const busy = useRef(false)
  const res = useRef<Result[]>([])
  const idle = useRef({ t: 0, n: 0 })
  const q = qs[i]
  const isAns = (id: string) => (typeof q.ans === 'function' ? q.ans(id) : q.ans === id)

  useEffect(() => {
    if (!q) return
    miss.current = 0; busy.current = false; setDim(new Set()); setGlow(undefined); setRight(undefined); setWig(false); setPoint(undefined)
    const t = setTimeout(() => { void q.ask(); if (q.hero) void hero.current?.play(q.hero.rest === 'cry' ? 'cry' : 'talk') }, 350)
    const nq = qs[i + 1]
    if (nq) setTimeout(() => prefetchSay(() => nq.ask()), 1200) /* 14차 A-1: 다음 문제 소리만 미리 */
    idle.current = { t: Date.now(), n: 0 }
    return () => clearTimeout(t)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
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
  const onPick = async (id: string, el: HTMLElement | null) => {
    if (busy.current || dim.has(id)) return /* 회색 카드는 또 눌러도 아무 소리 없음 */
    idle.current.t = Date.now(); setWig(false)
    if (!isAns(id)) {
      miss.current++
      if (baby) { setDim((d) => new Set(d).add(id)); void babyWrong(id); return }
      sfx.boing()
      /* 18차 10번: 틀린 카드는 한 번 흔들리고 회색 (그림은 알아보게) · 처음 = 다시 해 보자는 말(6가지, 연달아 같은 말 없음) · 두 번째 = 문제에 맞는 힌트 · 세 번째 = 정답 하나만 남고 통통 */
      const rightId = q.opts.find((o) => isAns(o.id))?.id
      if (miss.current >= 3) {
        setDim(new Set(q.opts.map((o) => o.id).filter((x) => x !== rightId)))
        setGlow(rightId)
        void say('lq_here')
      } else {
        setDim((d) => new Set(d).add(id))
        if (miss.current >= cfg.glowAt) setGlow(rightId)
        if (miss.current === 2) void (q.hint ? q.hint() : say('lq_hint').then(() => { if (alive()) void q.ask() }))
        else void say(retryKey())
      }
      void dun.current?.play('tilt') /* 갸웃 → 다시 가리키며 말하기. 울지 않음 */
      void bud.current?.play(buddy?.wrong ?? 'tilt')
      return
    }
    busy.current = true
    setRight(id); setPoint(undefined); setGlow(undefined); sfx.ding()
    const first = miss.current === 0
    if (!q.noRecord) recordAnswer({ skill: q.skill, item: q.item, firstTry: first, game })
    res.current.push({ item: q.item, skill: q.skill, firstTry: first })
    stopVoice()
    complete({ type: 'sparkle', origin: el, big: false, sound: false })
    void dun.current?.play(i % 2 ? 'cheer' : 'clap')
    if (q.hero) void hero.current?.play(q.hero.right ?? 'laugh').then((ok) => { if (ok && alive()) void hero.current?.play('laugh') })
    void bud.current?.play(buddy?.right ?? 'laugh').then((ok) => { if (ok && buddy?.right === 'eat') void bud.current?.play('smile') })
    if (q.after) await q.after(id)
    else await say(pick(['lq_ok1', 'lq_ok2', 'lq_ok3']))
    if (!alive()) return
    await new Promise((r) => setTimeout(r, 450))
    if (!alive()) return
    if (i + 1 >= qs.length) {
      setFin(true)
      onDone?.(res.current)
      complete({ type: 'confetti', big: true, sound: 'clap', say: () => say(doneSay) })
      if (embed) setTimeout(() => { if (alive()) embed.done(res.current) }, 2200)
    } else setI(i + 1)
  }

  if (fin) return embed ? <div className={css.finish}><Dundeuni face="cheer" className={css.finPic} /><p className={css.finText}>다 했다!</p></div> : <Finish onAgain={onAgain} onExit={onExit} />
  if (!q) return null
  /* 14차 F: 형 방 공통 놀이 틀 — 가운데 위 별 진행(글자 제목 없음) · 오른쪽 위 듣기 140px · 가운데 장면 · 아래 큰 카드 */
  if (hy) return (
    <div className={css.quiz + ' ' + css.hy + (q.box ? ' ' + q.box : '') + ((q.cols ?? 0) > 4 ? ' ' + css.many : '')}>
      <SceneBg scene={scene} />
      {baby && <span className={css.pale} data-on={q.hero?.pale && !right ? '' : undefined} aria-hidden="true" />}
      {!baby && <div className={css.stars} aria-label={`${qs.length}문제 중 ${i + 1}번째`}>{qs.map((_, k) => <img key={k} src={star()} alt="" draggable={false} className={k < i ? css.sOn : k === i ? css.sNow : css.sOff} />)}</div>}
      <ListenButton wiggle={wig} onTap={() => { idle.current.t = Date.now(); setWig(false); void q.ask() }} />
      <div className={css.stage + (q.top && q.hero !== null ? ' ' + css.withTop : '')} data-right={right ? '' : undefined}>
        <div className={css.topBox}>{q.top}</div>
        {/* 15차 E: 든든이는 문제가 바뀌어도 그대로 — 문제를 읽을 때 가리키며 말하고, 맞히면 손뼉·만세, 다시 할 땐 갸웃 */}
        {q.hero ? <Actor key={i} ref={hero} who={q.hero.who} rest={right ? 'smile' : q.hero.rest ?? 'basic'} className={css.hero} style={{ aspectRatio: String(aspectOf(q.hero.who)), ['--ar' as string]: aspectOf(q.hero.who) }} />
        : q.hero === null ? null : <div className={css.duo}><Dundeuni ref={dun} act="point" className={css.stageDun} />{buddy && <Actor ref={bud} who={buddy.who} className={css.stageBud} style={{ aspectRatio: String(aspectOf(buddy.who)) }} />}</div>}
      </div>
      <Choices opts={q.opts} onPick={onPick} dim={dim} glow={glow} done={right} cols={q.cols} text={q.text} point={point} />
    </div>
  )
  return (
    <div className={css.quiz}>
      <div className={css.head}>
        {title}
        <span className={css.dots} aria-label={`${qs.length}문제 중 ${i + 1}번째`}>{qs.map((_, k) => <i key={k} className={k < i ? css.on : k === i ? css.now : ''} />)}</span>
        <Tap className={css.again} aria-label="다시 듣기" onTap={() => { idle.current.t = Date.now(); void q.ask() }}>🔊</Tap>
      </div>
      {q.top && <div className={css.top}>{q.top}</div>}
      <Choices opts={q.opts} onPick={onPick} dim={dim} glow={glow} done={right} cols={q.cols} text={q.text} />
    </div>
  )
}

export function Finish({ onAgain, onExit, text = '다 했다!', bare }: { onAgain?: () => void; onExit: () => void; text?: string; /** 놀이 길 안: 버튼 없이 */ bare?: boolean }) {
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
