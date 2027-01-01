import { useEffect, useMemo, useRef, useState } from 'react'
import { ListenButton } from '../../../../shared/ListenButton'
import { SceneBg } from '../../../../shared/SceneBg'
import { Pic } from '../../../../shared/art/Pic'
import { loadPics } from '../../../../shared/art/pics'
import { eggURL, EGGS } from '../../../../shared/art/clay'
import { dinoName } from '../../../../shared/myDino'
import { present } from '../../../../shared/presence'
import { isHeld, withAuto } from '../../../../shared/audioBus'
import { useAlive } from '../../../../shared/useAlive'
import { useComplete } from '../../../../shared/useComplete'
import { sleep } from '../../../../shared/storage'
import { recordAnswer } from '../../../../shared/learn/engine'
import { prefetchSay } from '../../../../shared/useVoice'
import { Game, type Ev } from './engine'
import { loadArt, View } from './draw'
import type { EggW, Round } from './rounds'
import { eggTalk } from './sound'
import css from './egg.module.css'

/* 20번 🥚 알 팡팡 (형 방) · 알 톡톡 (동생 방) — 화면 틀 + 캔버스 하나
   - 화면 어디든 누르면 든든이가 그 줄로 가서 별 3개가 저절로 퉁·퉁·퉁 → 세 번째에 알이 깨짐 (부모 요청)
   - 규칙 = engine.ts · 그림 = draw.ts · 소리 = sound.ts. 매 프레임 setState 하지 않음 (글자가 바뀔 때만) */
type Card = { w: EggW; help: boolean; done: number }
const IDLE_ASK = 7, IDLE_FINGER = 12

export function EggPlay({ round, baby = false, onFinish }: { round: Round; baby?: boolean; onFinish: (met: EggW[], allFirst: boolean) => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const cv = useRef<HTMLCanvasElement>(null)
  const talk = useMemo(() => eggTalk(round, baby), [round, baby])
  const [ready, setReady] = useState(false)
  const [card, setCard] = useState<Card | null>(null)
  const [slots, setSlots] = useState<EggW[]>([])
  const [title, setTitle] = useState('')
  const [wig, setWig] = useState(false)
  const game = useRef<Game<EggW> | null>(null)
  const view = useRef<View | null>(null)
  const idle = useRef(0)
  const enTap = useRef<EggW | null>(null)
  const nestOpen = useRef<(i: number) => void>(() => {})

  useEffect(() => { void loadPics().then(() => Promise.all([loadArt([...round.targets, ...round.pool, ...(round.bossFrom ?? []).slice(0, 4)], round.cfg.boss ? round.dino : 0), document.fonts?.load('40px Jua').catch(() => null)])).then(() => { if (alive()) setReady(true) }) }, [round]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || !cv.current) return
    const el = cv.current, v = new View(el, round.cfg.lanes)
    view.current = v; v.dino = round.dino
    let allFirst = true, spOk = true, seq = 0, over = false, raf = 0, last = 0, asked = 0
    const end = (g: Game<EggW>) => { if (over) return; over = true; onFinish([...g.met, ...g.nest], allFirst) }
    const note = (w: EggW, first: boolean, quick: boolean) => {
      if (!first) allFirst = false
      if (w.sp) { /* 스펠링: 낱말 하나에 기록 하나 */
        spOk = spOk && first
        if (w.sp.at === w.sp.w.en.length - 1) { recordAnswer({ skill: round.skill, item: w.sp.w.en, firstTry: spOk, game: 'en-eggpop' }); spOk = true }
        return
      }
      talk.note(w, first)
      recordAnswer({ skill: round.skill, item: baby ? w.ko : w.kind === 'letter' ? w.face : w.en, firstTry: first, game: baby ? 'bw-egg' : 'en-eggpop', quick: quick || undefined })
    }
    const on = (e: Ev<EggW>) => {
      const g = game.current
      if (e.type === 'ask') {
        idle.current = 0; asked = 0; seq++; enTap.current = null
        if (e.w.sp?.at === 0 && !e.back) spOk = true
        setWig(false); setTitle(''); setCard({ w: e.w, help: e.back, done: e.w.sp?.at ?? 0 })
        v.finger = !e.boss && !slotsN.n && !e.back && !baby
        void talk.ask(e.w, e.boss, e.back)
      } else if (e.type === 'shoot') talk.star()
      else if (e.type === 'tick') talk.tick(e.n)
      else if (e.type === 'move') { idle.current = 0; setWig(false) }
      else if (e.type === 'bonk') {
        const my = seq
        talk.bonk()
        void (async () => { await talk.name(e.w); if (alive() && my === seq && game.current && ['show', 'fall', 'boss'].includes(game.current.phase)) await talk.ask(e.target, e.boss, false, true) })()
        if (e.tries >= round.cfg.helpAt) setCard((c) => c && { ...c, help: true })
      } else if (e.type === 'hatch') {
        const p = v.at(e.lane, g!.winner!.p); slotsN.n++
        v.spray(p.x, p.y); talk.pop()
        if (e.w.sp) { if (!e.w.short) setSlots((s) => [...s, e.w]) } else setSlots((s) => [...s, e.w])
        setCard({ w: e.w, help: true, done: (e.w.sp?.at ?? 0) + 1 })
        if (!e.back) note(e.w, e.first, e.quick)
        else if (e.w.sp) note(e.w, false, false)
        const my = seq
        window.setTimeout(() => { if (alive() && my === seq) { enTap.current = e.w; void talk.hatch(e.w) } }, 240)
        const nx = g!.queue[0]; if (nx) prefetchSay(() => talk.ask(nx.w, false, nx.back))
      } else if (e.type === 'pass') { talk.roll(); if (e.touched && !e.back && !e.w.sp) note(e.w, false, false) }
      else if (e.type === 'wait') { idle.current = Math.max(idle.current, IDLE_FINGER) }
      else if (e.type === 'crack') { v.spray(v.W / 2, v.H * 0.3, 8); talk.pop(); void talk.name(e.w) }
      else if (e.type === 'bossOut') {
        setTitle(round.dino === 50 ? 'T. rex!' : dinoName(round.dino) + '!')
        window.setTimeout(() => { if (!alive()) return; v.spray(v.W / 2, v.H * 0.35, 20); void talk.dino(round.dino) }, 420)
      } else if (e.type === 'end') {
        if (e.nest.length) { v.nest = e.nest.map((w) => ({ w, open: false, t: 0 })); setTitle('톡톡!'); void talk.nest() }
        else end(g!)
      }
    }
    const slotsN = { n: 0 }
    const g = (game.current = new Game<EggW>(round.targets, round.pool, round.cfg, on, Math.random, round.bossFrom))
    ;(window as unknown as { ddEgg?: unknown }).ddEgg = { g, v } /* 검사용 (check:cover) */
    nestOpen.current = (i) => {
      const o = v.nest?.[i]; if (!o || o.open) return
      o.open = true; idle.current = 0; talk.pop(); setSlots((s) => [...s, o.w])
      void (async () => {
        await talk.name(o.w)
        if (!alive() || !v.nest!.every((x) => x.open)) return
        await sleep(500); if (!alive() || over) return
        setTitle('모두 태어났다!'); complete({ type: 'stars', big: false, sound: false }); await talk.born()
        await sleep(700); if (alive()) end(g)
      })()
    }
    /* 시계 하나. 화면이 가려지거나 자리에 없으면 멈추고, 밀린 시간은 버림 */
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now
      if (document.hidden || !present() || isHeld()) return
      if (!v.nest) for (let k = dt; k > 0; k -= 0.05) g.step(Math.min(0.05, k))
      if (!v.nest && ['show', 'fall', 'boss'].includes(g.phase) && !g.armed) {
        /* 가만히 있으면: 한 번 더 말하고, 그다음 손가락 시범 */
        idle.current += dt
        if (idle.current > IDLE_ASK && asked < 1) { asked = 1; setWig(true); const c = g.cur.w; withAuto('idle', () => void talk.ask(c, !!g.boss, false)) }
        if (idle.current > IDLE_FINGER) v.finger = true
      }
      v.frame(dt, g)
    }
    raf = requestAnimationFrame((t) => { last = t; loop(t) })
    const fit = () => v.resize()
    const ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null
    ro?.observe(el); addEventListener('resize', fit)

    return () => { cancelAnimationFrame(raf); ro?.disconnect(); removeEventListener('resize', fit); game.current = null; view.current = null; talk.stop(); delete (window as unknown as { ddEgg?: unknown }).ddEgg }
  }, [ready, round]) // eslint-disable-line react-hooks/exhaustive-deps

  const down = (x: number, y: number) => {
    const g = game.current, v = view.current
    if (!g || !v) return
    if (v.nest) { nestOpen.current(v.nestOf(x, y)); return }
    /* 동생 방: 깨진 친구를 누르면 영어로 한 번 */
    if (g.phase === 'hatch') { const w = enTap.current; if (w && baby) { enTap.current = null; void talk.english(w) } return }
    g.pick(v.laneOf(x))
    v.finger = false
  }
  const ear = () => { const g = game.current; if (!g) return; idle.current = 0; setWig(false); if (view.current?.nest) void talk.nest(); else if (g.phase !== 'end' && g.phase !== 'bossOut') void talk.ask(g.cur.w, !!g.boss, false) }
  const n = round.step === 4 ? 2 : round.targets.length
  return (
    <div className={css.root} data-eggpop="" data-ready={ready ? '' : undefined}>
      <div className={css.bg}><SceneBg scene="field" /></div>
      <canvas ref={cv} className={css.cv} aria-label="알 놀이판" onPointerDown={(e) => down(e.clientX, e.clientY)}
        onPointerMove={(e) => { const g = game.current, v = view.current; if (!e.buttons || !g || !v || v.nest || g.phase === 'hatch') return; const l = v.laneOf(e.clientX); if (l !== g.lane && !g.eggs[l]?.gray) g.pick(l) }} />
      <div className={css.top} data-baby={baby ? '' : undefined}>
        <div className={css.slots} aria-hidden="true">{Array.from({ length: n }, (_, i) => slots[i] ? <span key={i} className={css.got}><Face w={slots[i]} /></span> : <img key={i} src={eggURL(EGGS[(i * 2 + 1) % 6])} alt="" className={css.yet} />)}</div>
        {(title || card) && <div className={css.card} data-eggcard="">{title ? <span className={css.word}>{title}</span> : card && <CardBody c={card} baby={baby} />}</div>}
      </div>
      <ListenButton onTap={ear} wiggle={wig} />
    </div>
  )
}
const Face = ({ w }: { w: EggW }) => <FaceOf e={w.word && w.kind !== 'color' ? w.body : w.face} />
function FaceOf({ e }: { e: string }) { return e.startsWith('egg:') ? <img src={eggURL(e.slice(4) as (typeof EGGS)[number])} alt="" className={css.pic} /> : <Pic e={e} className={css.pic} /> }
function CardBody({ c, baby }: { c: Card; baby: boolean }) {
  const { w, help, done } = c
  if (w.sp) return <><FaceOf e={w.body} /><span className={css.word} lang="en">{[...w.sp.w.en].map((l, i) => <i key={i} className={i < done ? css.lit : i === done ? css.now : css.off}>{i < done || (i === done && help) ? l : '_'}</i>)}</span></>
  if (w.kind === 'letter') return <><FaceOf e={w.body} /><span className={css.word} lang="en">{help ? w.face : '?'}</span></>
  return <>{help && <FaceOf e={w.face} />}<span className={css.word} lang={baby ? 'ko' : 'en'}>{baby ? w.ko : w.en}</span></>
}
