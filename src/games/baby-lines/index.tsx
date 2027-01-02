import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import type { GameProps, LegacyGame } from '../registry'
import { LegacyFrame } from '../LegacyFrame'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { Actor } from '../../shared/actor/Actor'
import type { Act, Who } from '../../shared/actor/moves'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { Finish } from '../../shared/learn/Quiz'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { say, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { advance, ARRIVE, nudge, pointAt, ROADS, ROAD_W, type Pt, type Road } from './path'
import css from './lines.module.css'

/* 17차 D-6 쭉쭉 선 긋기 (동생 방 따라 쓰기 자리): 자유 끼적이기 → 굵은 직선 → 동그라미. 벗어나도 이어지고 틀림이 없음
   두 번째 칸 = 지금까지의 「이름 쓰기」(1단계 복사본, 동생 방은 이름만) — 눌러야만 열림 */
const NAME: LegacyGame = { id: 'trace', name: '이름 쓰기', color: '#5C9FDA', kind: 'legacy', src: 'legacy/trace/index.html' }
export { PicTalk as default } from './PicTalk'
/** 쓰기는 아직 일러서 쉼 (2027-01-02 부모). 나중에 다시 켤 때 쓰려고 남겨 둠 */
export function BabyLines(_: GameProps) {
  const [scr, setScr] = useState<'home' | 'lines' | 'name'>('home')
  const [run, setRun] = useState(0)
  const home = () => { stopVoice(); setScr('home') }
  if (scr === 'name') return <><LegacyFrame game={NAME} /><BackButton onTap={home} /></>
  if (scr === 'lines') return <><Lines key={run} n={run} onAgain={() => setRun((r) => r + 1)} onExit={home} /><BackButton onTap={home} /></>
  return <BabyMenu title="쭉쭉 선 긋기" intro="bl_hi" items={[
    { id: 'lines', name: '쭉쭉 선 긋기', art: <CardPics e={['🐻', '🍯']} /> },
    { id: 'name', name: '이름 쓰기', art: <CardPics e={['✏️']} /> },
  ]} onOpen={(id) => { noteUse('trace', id === 'lines' ? 'baby-lines' : 'name', id === 'lines' ? '쭉쭉 선 긋기' : '이름 쓰기'); setRun((r) => r + 1); setScr(id as 'lines' | 'name') }} />
}

function Lines({ n, onAgain, onExit }: { n: number; onAgain: () => void; onExit: () => void }) {
  const [step, setStep] = useState(0)
  const next = () => setStep((s) => s + 1)
  if (step === 0) return <Scribble onDone={next} />
  if (step === 1) return <RoadPlay key="l" road={ROADS.line[n % ROADS.line.length]} who="bear" goal="🍯" line="bl_bear" act="eat" onDone={next} />
  if (step === 2) return <RoadPlay key="c" road={ROADS.circle[0]} who="chick" goal="🌻" line="bl_round" act="cheer" onDone={next} />
  return <Finish onAgain={onAgain} onExit={onExit} />
}

const COLORS = ['#F26B6B', '#F7A541', '#5FC46B', '#4F94E8', '#9A6AE0', '#F28AB8']
function Scribble({ onDone }: { onDone: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const at = useRef<{ x: number; y: number; id: number } | null>(null)
  const total = useRef(0), strokes = useRef(0), last = useRef(0)
  const [ok, setOk] = useState(false)
  const complete = useComplete()
  useEffect(() => { const t = setTimeout(() => void say('bl_free'), 350); return () => clearTimeout(t) }, [])
  useEffect(() => {
    const c = cv.current!
    const fit = () => {
      const r = c.getBoundingClientRect(), old = c.width ? c.cloneNode() as HTMLCanvasElement : null
      if (old) { old.width = c.width; old.height = c.height; old.getContext('2d')!.drawImage(c, 0, 0) }
      c.width = Math.round(r.width); c.height = Math.round(r.height)
      if (old) c.getContext('2d')!.drawImage(old, 0, 0, c.width, c.height)
    }
    fit(); const o = new ResizeObserver(fit); o.observe(c); return () => o.disconnect()
  }, [])
  const idle = useIdle((k) => { if (k === 1) void say(ok ? 'bl_done' : 'bl_free') }, [ok])
  const xy = (e: RPE) => { const r = cv.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const g = cv.current!.getContext('2d')!
    g.strokeStyle = COLORS[strokes.current % COLORS.length]; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y + 0.1); g.stroke()
  }
  const down = (e: RPE) => { if (at.current) return; const p = xy(e); at.current = { ...p, id: e.pointerId }; try { cv.current!.setPointerCapture(e.pointerId) } catch { /* 무시 */ } line(p, p); total.current += 220; sfx.crayon() }
  const move = (e: RPE) => {
    const a = at.current
    if (!a || a.id !== e.pointerId) return
    const p = xy(e), d = Math.hypot(p.x - a.x, p.y - a.y)
    if (d < 3) return
    line(a, p); total.current += d; at.current = { ...p, id: a.id }
    if (Date.now() - last.current > 320) { last.current = Date.now(); sfx.crayon() }
  }
  const up = (e: RPE) => { if (at.current?.id !== e.pointerId) return; at.current = null; strokes.current++; if (!ok && total.current > 900) { setOk(true); void say('bl_done') } }
  return (
    <div className={css.play}>
      <SceneBg scene="field" />
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void say('bl_free') }} />
      <div className={css.paper}>
        <canvas ref={cv} className={css.canvas} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {idle === 2 && !ok && <Pic e="👆" className={css.demo} />}
      </div>
      <Tap className={[babyCss.arrow, css.ok, ok ? css.ready : ''].join(' ')} data-done="" aria-label="다 했어" onTap={() => { if (total.current < 200) { void say('bl_free'); return } complete({ type: 'stars' }); onDone() }}><Pic e="✅" className={babyCss.arrowPic} /></Tap>
    </div>
  )
}

function RoadPlay({ road, who, goal, line, act, onDone }: { road: Road; who: Who; goal: string; line: string; act: Act; onDone: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const box = useRef<HTMLDivElement>(null), walker = useRef<HTMLDivElement>(null), ink = useRef<SVGPathElement>(null)
  const t = useRef(0), pid = useRef<number | null>(null), from = useRef(0), over = useRef(false), lastS = useRef(0)
  const [end, setEnd] = useState(false)
  const d = 'M' + road.pts.map((p) => p.join(' ')).join(' L')
  const goalAt = road.pts[road.pts.length - 1]
  const place = (v: number) => {
    t.current = v
    const [x, y] = pointAt(road.pts, v)
    if (walker.current) { walker.current.style.left = x / 10 + '%'; walker.current.style.top = y / 10 + '%' }
    ink.current?.setAttribute('stroke-dashoffset', String(1 - v))
  }
  useEffect(() => { place(0); const k = setTimeout(() => void say(line), 350); return () => clearTimeout(k) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const idle = useIdle((k) => { if (k === 1) void say(line) }, [end], !end)
  const finish = async () => {
    if (over.current) return
    over.current = true; place(1); setEnd(true); sfx.nyam(); stopVoice()
    complete({ type: 'confetti', sound: 'clap' })
    void say(who === 'bear' ? 'bl_yum' : 'bl_wow')
    await sleep(2300); if (alive()) onDone()
  }
  const go = (v: number) => {
    place(v)
    if (Date.now() - lastS.current > 420) { lastS.current = Date.now(); sfx.pop() }
    if (v >= ARRIVE) void finish()
  }
  const xy = (e: RPE): Pt => { const r = box.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * 1000] }
  const down = (e: RPE) => { if (over.current || pid.current !== null) return; pid.current = e.pointerId; from.current = t.current; try { box.current!.setPointerCapture(e.pointerId) } catch { /* 무시 */ } }
  const move = (e: RPE) => { if (over.current || pid.current !== e.pointerId) return; const v = advance(road.pts, t.current, xy(e)); if (v > t.current) go(v) }
  const up = (e: RPE) => { if (pid.current !== e.pointerId) return; pid.current = null; if (!over.current && t.current - from.current < 0.03) { celebrate('stars', { origin: { x: e.clientX, y: e.clientY } }); go(nudge(t.current)) } }
  return (
    <div className={css.play}>
      <SceneBg scene="field" />
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void say(line) }} />
      <div ref={box} className={css.road} data-road="" data-nopoke="" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg viewBox="0 0 1000 1000" data-raw="" aria-hidden="true">
          <path d={d} fill="none" stroke="#e2b878" strokeWidth={ROAD_W + 26} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#fff4dc" strokeWidth={ROAD_W} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#e9cf9f" strokeWidth="14" strokeLinecap="round" strokeDasharray="4 46" />
          <path ref={ink} d={d} pathLength="1" fill="none" stroke="#ffb63d" strokeWidth="92" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 2" strokeDashoffset="1" />
        </svg>
        <Pic e={goal} className={[css.goal, end ? css.eaten : ''].join(' ')} style={{ left: goalAt[0] / 10 + '%', top: goalAt[1] / 10 + '%' }} />
        <div ref={walker} className={css.walker}><Actor who={who} onTap="none" play={end ? act : undefined} playKey={end ? 1 : 0} style={{ width: '100%', height: '100%' }} /></div>
        {idle === 2 && <Pic e="👆" className={css.point} style={{ left: pointAt(road.pts, t.current + 0.12)[0] / 10 + '%', top: pointAt(road.pts, t.current + 0.12)[1] / 10 + '%' }} />}
      </div>
    </div>
  )
}
