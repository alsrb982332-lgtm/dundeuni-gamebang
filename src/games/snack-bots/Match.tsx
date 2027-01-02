import { useEffect, useRef, useState } from 'react'
import { SnackBots, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { SceneBg } from '../../shared/SceneBg'
import { Pic } from '../../shared/art/Pic'
import { isHeld } from '../../shared/audioBus'
import { motionLevel } from '../../shared/actor/engine'

import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Race } from '../animal-race/engine'
import { N } from '../animal-race/lines'
import { speed } from '../animal-race/Relay'
import { makeScene } from '../animal-race/scene.js'
import { drop, hush, talk } from '../animal-race/say'
import { countTo, Steps } from '../animal-race/Steps'
import { Run } from './Run'
import { SHOOT } from './lines'
import { CallIt } from '../animal-race/CallIt'
import { BOT_FULL as FULL, makeTasks, type Task } from './shootRules'
import { warm } from './talk'
import rc from '../animal-race/race.module.css'
import css from './bots.module.css'

/* 31번 의뢰서 3-3: 공을 몰고 달리기 → 문 → 공 문제, 여섯 번 → 거꾸로 세기. 달리기는 동물 달리기의 Race·makeScene 그대로 (땅, 로봇 둘)
   여기서는 변신도 탈것 모습도 보여 주지 않음 — 변신은 마지막 상 */
export const Battery = ({ pts, line, off }: { pts: number; line: number; off?: boolean }) => <div className={css.battery} data-battery={pts} data-off={off ? '' : undefined} aria-hidden="true">
  {Array.from({ length: FULL / 2 }, (_, k) => <i key={k}><i style={{ ['--f' as string]: Math.max(0, Math.min(1, pts / 2 - k)) }} /></i>)}
  <b style={{ left: (line / FULL) * 100 + '%' }}><Pic e="⭐" /></b>
</div>

export function Match({ me, foe, line, onDone }: { me: BotId; foe: BotId; line: number; onDone: (pts: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null), race = useRef<Race | null>(null), on = useRef(true), resize = useRef(() => undefined as void), bot = useRef<BotHandle | null>(null), covered = useRef(false)
  const [tasks] = useState(makeTasks), [pts, setPts] = useState(0), score = useRef(0)
  const [task, setTask] = useState<{ i: number; t: Task } | null>(null), [peek, setPeek] = useState(false), [steps, setSteps] = useState(false), [big, setBig] = useState('')
  const live = () => on.current, best = useRef(''), [call, setCall] = useState(false)
  /* 33번: 문제 말을 달리는 동안 미리 받아 둠 (문제 말 먼저) */
  const ahead = (i: number) => { const ps = tasks[i]?.mission.phases ?? []; warm([...ps.flatMap((p) => p.ask), ...ps.flatMap((p) => p.after ?? []), ...ps.flatMap((p) => p.items.slice(0, 4).map((x): [string, 'en'] => [x.say, 'en']))]) }
  const add = (n: number) => { score.current += n; setPts(score.current); if (race.current) { race.current.fair!.score = score.current; race.current.shine = score.current / FULL } }
  covered.current = !!task && !peek
  useEffect(() => {
    on.current = true; ahead(0)
    let raf = 0, stop = false, t0 = 0, slow = 0
    const scene = makeScene(cv.current!), calm = motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    const r: Race & { still?: boolean } = new Race({
      track: 'land', ids: [me, foe], gates: tasks.length, sprint: countTo(-1).length, last: true, fair: { score: 0, rates: [line / tasks.length], first: 24, next: 14 },
      on: { gate: (i) => { void (async () => { await hush(0); if (live()) { setBig(''); setTask({ i, t: tasks[i] }) } })() }, star: () => sfx.pop(), whoosh: () => sfx.whoosh(), count: () => undefined, sprint: () => setSteps(true), finish: () => undefined, leg: () => undefined },
    })
    r.ball = { x: 0.46, l: 0, to: 0, f: 0 }; r.still = calm; r.plain = calm; race.current = r
    if (import.meta.env.MODE === 'check' || import.meta.env.DEV) Object.assign(window, { __race: r, __score: score })
    const size = () => scene.size(r)
    resize.current = size; size(); window.addEventListener('resize', size)
    void (async () => {
      const px = Math.min(300, scene.px()), sh = await Promise.all([me, foe].map(async (id) => ({ go: await SnackBots.sheet(id, 'go', { size: px, n: 12 }), idle: await SnackBots.sheet(id, 'idle', { size: px, n: 6 }) })))
      if (stop) return
      r.run.forEach((x, i) => Object.assign(x, sh[i])); size(); r.mode = 'wait'
      for (const w of ['Ready?', 'Go!']) { if (stop) return; setBig(w); if (w === 'Go!') { sfx.ding(); r.mode = 'run' } await talk([[w, 'en']], live) }
      if (!stop && r.mode === 'run') setBig('')
    })()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const ms = now - t0; t0 = now
      if (document.hidden || r.mode === 'load' || ms > 1000 || isHeld()) return
      slow = ms > 45 ? slow + 1 : Math.max(0, slow - 0.25); if (slow > 25) r.lite = true
      for (let j = speed(); j > 0; j--) r.step(Math.min(0.05, ms / 1000))
      if (!covered.current) scene.draw(r)
    }
    raf = requestAnimationFrame(loop)
    return () => { stop = true; on.current = false; drop(); cancelAnimationFrame(raf); window.removeEventListener('resize', size); for (const x of r.run) for (const s of [x.go, x.idle]) if (s) s.canvas.width = s.canvas.height = 0; scene.clear(); race.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { resize.current() }, [steps])
  /** 틀리면: 첫 번엔 상대가 공을 가로채 문을 넘어가는 것을 잠깐 보여 줌 */
  const miss = async (n: number) => {
    const r = race.current; if (!r) return
    if (n > 1) { r.bump(2); return }
    setPeek(true); setBig('Oops!'); r.bump(1)
    await Promise.all([talk([['Oops!', 'en']], live), sleep(1700)])
    if (live()) { setBig(''); setPeek(false) }
  }
  const solved = (n: number) => { ahead((task?.i ?? 0) + 1); if (n === 2 && task?.t.first) best.current = task.t.first; add(n); setTask(null); race.current?.pass(n === 2, n > 0); void talk([['Go, go, go!', 'en']], live) }
  return (
    <div className={rc.race} data-race="land" data-match="" data-gate={task ? task.i : undefined} style={{ background: '#76bd5b', ['--slot' as string]: steps ? undefined : '0px' }}>
      <canvas ref={cv} className={rc.cv} data-canvas="" onPointerDown={() => { const r = race.current; if (r?.mode === 'run' && r.jump()) sfx.boing() }} />
      {big && <div className={rc.word} data-big="" lang="en">{big}</div>}
      {steps && <Steps dir={-1} intro={[SHOOT.down, 'ko']} onHop={(n, v) => { setBig(N(n) + '!'); race.current?.hop(String(n), v) }}
        onDone={(n) => { add(n); setBig(''); void sleep(900).then(() => { if (!live()) return; if (best.current) setCall(true); else onDone(score.current) }) }} />}
      {call && <CallIt en={best.current} onDone={() => { if (live()) onDone(score.current) }} />}
      {task && <div className={css.room + ' ' + css.cover} data-peek={peek ? '' : undefined} data-kind={task.t.kind}><SceneBg scene="field" /><Battery pts={pts} line={line} />{/* 말하는 큰 글자가 배터리 위에 보이게 안에 하나 더 */}<Run key={task.i} id={me} play={task.t.play} stage={3} missions={[task.t.mission]} form="bot" bot={bot} onDone={() => undefined} fair={{ p: pts / FULL, onMiss: miss, onPts: solved }} /></div>}
      <div className={task ? css.under : undefined}><Battery pts={pts} line={line} /></div>
    </div>
  )
}
