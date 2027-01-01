import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimalPal, AnimalPals, type Sheet } from '../../shared/art/characters/animalpals/AnimalPal'
import { SnackBot, type BotHandle } from '../../shared/art/characters/snackbots/SnackBot'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { isHeld, withAuto } from '../../shared/audioBus'
import { present } from '../../shared/presence'
import { firstToday } from '../../shared/onceToday'
import { useAlive } from '../../shared/useAlive'
import { sfx } from '../../shared/sfx'
import { warm } from '../snack-bots/talk'
import { makeScene } from '../animal-race/scene.js'
import { animal } from '../animal-race/lines'
import { ABLE, makeStop, StopGame, type Mode } from './stopRules'
import { SAY, type Say } from './lines'
import { Done, drop, field, hush, sleep, Stars, talk, useFinish, type Field } from './kit'
import css from './playground.module.css'

/* 28번 5장: 달려라 멈춰라 — Go! 에 누르고 Stop! 에 손 떼기. 규칙은 stop.ts, 배경·달리는 그림은 동물 달리기 것 그대로
   시계(requestAnimationFrame) 하나가 줄마다 캔버스 하나씩을 그림 (1단계 한 줄, 2단계부터 하늘·땅·바다 세 줄) */
export function StopGo({ onExit, stage }: { onExit: () => void; stage?: number }) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
export default StopGo
const SPEED = 2.6
function Round({ onExit, onAgain, stage: fixed }: { onExit: () => void; onAgain: () => void; stage?: number }) {
  const plan = useMemo(() => makeStop(fixed ?? areaStage('en')), []) // eslint-disable-line react-hooks/exhaustive-deps
  const alive = useAlive(), res = useRef<Result[]>([]), { fin, finish } = useFinish(res)
  const cvs = useRef<(HTMLCanvasElement | null)[]>([]), bot = useRef<BotHandle>(null), game = useRef<StopGame | null>(null), hopT = useRef<number[]>([]), fingers = useRef(new Set<number>())
  const [mode, setMode] = useState<Mode>('say'), [stars, setStars] = useState(0), [big, setBig] = useState(''), [demo, setDemo] = useState<number | null>(null), [wow, setWow] = useState(-1), [dots, setDots] = useState(0), [end, setEnd] = useState(false)
  const live = () => alive() && !!game.current
  const cmdSay = (press = false) => { const g = game.current; if (!g) return Promise.resolve(); const i = g.i; return talk(g.cmd.say, () => live() && g.i === i && (g.mode === 'go' || g.mode === 'jump'), press) }
  useEffect(() => {
    let raf = 0, last = 0, frame = 0, off = false
    const tracks = plan.ids.map((id) => animal(id).track), scenes = tracks.map((_, k) => makeScene(cvs.current[k]!, tracks.length > 1 ? 1.65 : 1)), R: Field[] = tracks.map(field)
    const size = () => scenes.forEach((s, k) => s.size(R[k]))
    size(); window.addEventListener('resize', size)
    const g = (game.current = new StopGame(plan.cmds, plan.ids.length, {
      say: (c) => { setDots(0); setDemo(null); setBig(c.kind === 'go' ? 'Go!' : c.say.at(-1)![0]); bot.current?.face('joy'); void bot.current?.act('cheer'); void cmdSay() },
      stop: () => { setBig('Stop!'); setDemo(null); bot.current?.face('think'); void bot.current?.act('think'); void talk([['Stop!', 'en']], live, true).then(() => { if (live()) g.said() }) },
      star: (n) => { setStars(n); bot.current?.face('happy'); sfx.sparkle(); const jump = g.cmd.kind === 'jump'; if (!jump) setBig(''); void (async () => { await Promise.all([jump ? hush(0) : talk([[SAY.good, 'ko']], live), sleep(jump ? 500 : 900)]); await hush(200); if (live()) g.next() })() },
      oops: () => { setWow(0); setTimeout(() => setWow(-1), 700); sfx.tong(); void talk([['Oops!', 'en']], live, true) },
      wrong: (lane) => { setWow(lane); setTimeout(() => setWow(-1), 700); hopT.current[lane] = 0.35; sfx.tong(); void talk([[`I can ${ABLE[tracks[lane]]}!`, 'en']] as Say[], live, true); void cmdSay() },
      hop: (lane, n) => { hopT.current[lane] = 0.35; setDots(n); sfx.boing() },
      extra: () => void bot.current?.act('nod'),
      demo: () => setDemo(Math.max(0, g.cmd.lane)),
      again: () => void withAuto('idle', () => cmdSay()),
      ok: (c, first, quick) => { setDemo(null); if (!c.skill) return; recordAnswer({ skill: c.skill, item: c.item, firstTry: first, game: 'pg-stop', quick }); res.current.push({ skill: c.skill, item: c.item, firstTry: first }) },
      end: () => { setBig('Hooray!'); setEnd(true); void (async () => { await sleep(150); void bot.current?.act('cheer'); await Promise.all([talk([['Hooray!', 'en']], live, true), sleep(1700)]); await hush(200); if (alive()) finish() })() },
    }))
    if (import.meta.env.MODE === 'check' || import.meta.env.DEV) (window as unknown as { __stop?: unknown }).__stop = g
    warm([['Stop!', 'en'], ['Oops!', 'en'], [SAY.good, 'ko'], ...plan.cmds.flatMap((c) => c.say)])
    const baked: Sheet[] = []
    void (async () => {
      for (const [k, id] of plan.ids.entries()) { const px = scenes[k].px(); for (const m of ['go', 'idle'] as const) { const s = await AnimalPals.sheet(id, m, { size: px, n: m === 'go' ? 12 : 6 }); baked.push(s); if (off) return; (R[k].run[0] as unknown as Record<string, unknown>)[m] = s } }
      size(); if (firstToday('pg-stop')) await withAuto('first', () => talk([[SAY.how, 'ko']], live)); else await sleep(300)
      if (!off) g.begin()
    })()
    let was: Mode = 'say'
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (document.hidden || isHeld() || !present()) return
      if (g.mode !== 'say' && g.mode !== 'end') g.step(dt)
      if (g.mode !== was) { was = g.mode; setMode(was) }
      frame++
      R.forEach((r, k) => {
        const a = r.run[0] as unknown as { x: number; y: number; v: number; f: number; go?: Sheet; idle?: Sheet }, on = g.run[k] > 0 || g.mode === 'end'
        /* 말이 떨어지면 바로 섬 · 달릴 때는 조금씩 빨라짐 */
        a.v = on ? Math.min(SPEED, a.v + dt * 9) : 0
        const h = (hopT.current[k] = Math.max(0, (hopT.current[k] ?? 0) - dt)); a.y = h > 0 ? Math.sin((h / 0.35) * Math.PI) * 0.42 : 0
        const s = a.v > 0 ? a.go : a.idle; if (s) a.f += (dt * 1000) / s.ms
        a.x += a.v * dt; r.cam = a.x; r.t += dt
        /* 서 있는 줄은 세 번에 한 번만 그림 */
        if (a.v > 0 || h > 0 || frame % 3 === k % 3) scenes[k].draw(r)
      })
    }
    raf = requestAnimationFrame(loop)
    return () => { off = true; game.current = null; drop(); cancelAnimationFrame(raf); window.removeEventListener('resize', size); for (const s of baked) s.canvas.width = s.canvas.height = 0; scenes.forEach((s) => s.clear()) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (fin) return <Done onAgain={onAgain} onExit={onExit} />
  const up = (id: number) => { fingers.current.delete(id); if (!fingers.current.size) game.current?.release() }
  const edge = mode === 'go' || mode === 'jump' ? 'go' : mode === 'stop' || mode === 'hold' ? 'stop' : ''
  return (
    <div className={css.room + ' ' + css.sg} data-pg="stop" data-mode={mode} data-stars={stars} data-lanes={plan.ids.length} data-edge={edge}>
      <div className={css.sgTop}>
        <Stars n={5} at={stars} />
        <span className={css.sgBot}><SnackBot ref={bot} id="cherry" /></span>
        <b className={css.sgBig} data-big="" lang="en">{big}</b>
      </div>
      <div className={css.lanes}>
        {plan.ids.map((id, k) => <div key={id} className={css.lane} data-lane={k} data-want={game.current?.cmd?.lane === k ? '' : undefined} data-wow={wow === k || (wow === 0 && plan.ids.length === 1) ? '' : undefined}
          onPointerDown={(e) => { fingers.current.add(e.pointerId); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } game.current?.press(k) }} onPointerUp={(e) => up(e.pointerId)} onPointerCancel={(e) => up(e.pointerId)}>
          <canvas ref={(c) => { cvs.current[k] = c }} className={css.bg} />
          {wow === k && <span className={css.wow} lang="en">{mode === 'hold' ? 'Oops!' : '?'}</span>}
          {demo === k && <span className={css.finger} data-keep-anim=""><Pic e="👆" /></span>}
        </div>)}
        {dots > 0 && mode === 'jump' && <span className={css.dots}>{Array.from({ length: dots }, (_, k) => <i key={k} />)}</span>}
      </div>
      {end && <div className={css.cheer}><AnimalPal id={plan.ids[plan.ids.length === 1 ? 0 : 1]} motion="cheer" face="joy" /><SnackBot id="cherry" face="joy" /></div>}
      <ListenButton onTap={() => void cmdSay(true)} />
    </div>
  )
}
