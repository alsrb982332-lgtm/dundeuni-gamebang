import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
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
import { shuffle } from '../../shared/storage'
import { warm } from '../snack-bots/talk'
import { animal, ANIMALS } from '../animal-race/lines'
import { PG } from '../animal-race/bugs'
import { ABLE, makeStop, RULE, StopGame, type Mode } from './stopRules'
import { SAY, type Say } from './lines'
import { Done, drop, hush, Lost, sleep, talk, TrackBg, useFinish } from './kit'
import css from './playground.module.css'

/* 32번 2-1: 로봇이 돌아본다! (28번 달려라 멈춰라를 바꿈) — 로봇이 등을 돌린 사이(탈것 모습)에 살금살금, 돌아보면(로봇 모습) 멈춤. 다섯 칸을 가면 보물 상자
   규칙은 stopRules.ts. 시계(requestAnimationFrame) 하나가 동물의 자리만 옮김 */
export function StopGo({ onExit, stage }: { onExit: () => void; stage?: number }) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
export default StopGo
const BOT = 'cherry'
let lastPrize = ''
const prizeOf = (not: string[]) => { const p = shuffle([...ANIMALS.filter((a) => a.easy && a.track === 'land'), ...PG.stop.map(animal)].filter((a) => a.id !== lastPrize && !not.includes(a.id)))[0].id; lastPrize = p; return p }
function Round({ onExit, onAgain, stage: fixed }: { onExit: () => void; onAgain: () => void; stage?: number }) {
  const plan = useMemo(() => makeStop(fixed ?? areaStage('en')), []) // eslint-disable-line react-hooks/exhaustive-deps
  const prize = useMemo(() => prizeOf(plan.ids), [plan])
  const alive = useAlive(), res = useRef<Result[]>([]), { fin, finish, lost, lose } = useFinish(res, 'pg:stop')
  const box = useRef<HTMLDivElement>(null), walk = useRef<(HTMLSpanElement | null)[]>([]), bot = useRef<BotHandle>(null), game = useRef<StopGame | null>(null), fingers = useRef(new Map<number, number>())
  const [mode, setMode] = useState<Mode>('say'), [go, setGo] = useState(-1), [used, setUsed] = useState(0), [pos, setPos] = useState(0), [look, setLook] = useState(true), [big, setBig] = useState(''), [demo, setDemo] = useState(-1), [wow, setWow] = useState(''), [hops, setHops] = useState([0, 0]), [end, setEnd] = useState<'' | 'won' | 'run'>(''), [laugh, setLaugh] = useState(0)
  const live = () => alive() && !!game.current
  const cmdSay = (press = false) => { const g = game.current; if (!g || g.mode === 'stop' || g.mode === 'hold') return Promise.resolve(); const i = g.i; return talk(g.cmd.say, () => live() && g.i === i && g.mode !== 'stop' && g.mode !== 'hold' && g.mode !== 'end', press) }
  const face = (f: 'joy' | 'wow' | 'think') => setTimeout(() => bot.current?.face(f), 30)
  const pop = (t: string) => { setWow(t); setTimeout(() => setWow(''), 800) }
  useEffect(() => {
    let raf = 0, last = 0, off = false, cell = 0
    const size = () => { const w = box.current?.querySelector<HTMLElement>('[data-lane]')?.clientWidth ?? 0; cell = w * 0.095 }
    size(); window.addEventListener('resize', size)
    const g = (game.current = new StopGame(plan.cmds, {
      say: (c) => { setHops([0, 0]); setDemo(-1); setLook(false); setBig(c.say.at(-1)![0]); void (async () => { await cmdSay(); if (live() && c.kind === 'fake') g.said() })() },
      stop: () => { setBig('Stop!'); setDemo(-1); setLook(true); face('wow'); sfx.whoosh(); void talk([['Stop!', 'en']], live, true).then(() => { if (live()) g.said() }) },
      turn: () => { void (async () => { await hush(450); if (live()) { setBig(''); g.next() } })() },
      back: () => { if (!g.cmd || g.mode === 'fake') { setLook(true); face('wow') } pop('Oops!'); sfx.tong(); void talk([['Oops!', 'en']], live, true) },
      laugh: () => { setLaugh((n) => n + 1); sfx.boing(); sfx.sparkle() },
      wrong: (lane) => { pop('?'); setHops([lane + 1, Date.now()]); sfx.tong(); void talk([[`I can ${ABLE[animal(plan.ids[lane]).track]}!`, 'en']] as Say[], live, true); void cmdSay() },
      hop: (lane, n) => { setHops([lane + 1, n]); sfx.boing() },
      short: () => { pop('Oops!'); sfx.tong(); void talk([['Oops!', 'en']], live, true) },
      demo: () => setDemo(Math.max(0, g.cmd.lane)),
      again: () => void withAuto('idle', () => cmdSay()),
      ok: (c, first, quick) => { setDemo(-1); if (!c.skill) return; if (!quick) recordAnswer({ skill: c.skill, item: c.item, firstTry: first, game: 'pg-stop' }); res.current.push({ skill: c.skill, item: c.item, firstTry: first }) },
      end: (won) => void (async () => {
        setDemo(-1); setLook(true)
        if (won) { setEnd('won'); setBig('Hooray!'); face('joy'); sfx.sparkle(); await sleep(150); void bot.current?.act('cheer'); await Promise.all([talk([['Hooray!', 'en']], live, true), sleep(2200)]); await hush(200); if (alive()) finish(); return }
        /* 로봇이 상자를 안고 탈것으로 변신해 달아남 */
        setBig(''); await sleep(400); await Promise.race([bot.current?.to('ride'), sleep(1900)]); if (!alive()) return
        setEnd('run'); sfx.whoosh(); await sleep(1300); if (alive()) lose()
      })(),
    }))
    if (import.meta.env.MODE === 'check' || import.meta.env.DEV) (window as unknown as { __stop?: unknown }).__stop = g
    warm([['Stop!', 'en'], ['Oops!', 'en'], ...plan.cmds.flatMap((c) => c.say)])
    void (async () => { await sleep(300); if (firstToday('pg-stop32')) await withAuto('first', () => talk([[SAY.how, 'ko']], live)); if (!off) g.begin() })()
    let was = '', x = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (document.hidden || isHeld() || !present()) return
      if (!['say', 'rest', 'end'].includes(g.mode)) g.step(dt)
      const key = [g.mode, g.moving, g.used, g.pos].join(); if (key !== was) { was = key; setMode(g.mode); setGo(g.moving); setUsed(g.used); setPos(g.pos) }
      /* 달리는 친구가 앞서고, 나머지는 조금 늦게 따라감 */
      const to = g.pos + g.part; x += Math.abs(to - x) < 0.01 ? to - x : Math.sign(to - x) * Math.min(Math.abs(to - x), dt * 2.2)
      walk.current.forEach((el, k) => { if (el) el.style.transform = `translateX(${(k === g.moving || g.moving < 0 ? x : Math.max(g.pos, x - 0.5)) * cell}px)` })
    }
    raf = requestAnimationFrame(loop)
    return () => { off = true; game.current = null; drop(); cancelAnimationFrame(raf); window.removeEventListener('resize', size) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (fin) return <Done onAgain={onAgain} onExit={onExit} />
  if (lost) return <Lost onAgain={onAgain} onExit={onExit}><span className={css.away}><SnackBot id={BOT} form="ride" face="joy" /><Pic e="🎁" /></span><PalPic id={plan.ids[0]} face="wow" /></Lost>
  const up = (id: number) => { fingers.current.delete(id); const l = [...fingers.current.values()]; if (l.length) { if (game.current) game.current.held = l.at(-1)! } else game.current?.release() }
  const edge = mode === 'go' || mode === 'jump' ? 'go' : mode === 'stop' || mode === 'hold' ? 'stop' : ''
  return (
    <div className={css.room + ' ' + css.sg} data-pg="stop" data-mode={mode} data-pos={pos} data-i={used} data-lanes={plan.ids.length} data-edge={edge}>
      <div className={css.sgTop}>
        <div className={css.stars} aria-label={`기회 ${RULE.turns - used}번`}>{Array.from({ length: RULE.turns }, (_, k) => <span key={k} data-on={k < RULE.turns - used ? '' : undefined}><Pic e="👣" /></span>)}</div>
        <b className={css.sgBig} data-big="" lang="en">{big}</b>
      </div>
      <div className={css.lanes} ref={box}>
        {plan.ids.map((id, k) => <div key={id} className={css.lane} data-lane={k} data-want={game.current?.cmd?.lane === k ? '' : undefined}
          onPointerDown={(e) => { fingers.current.set(e.pointerId, k); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } game.current?.press(k) }} onPointerUp={(e) => up(e.pointerId)} onPointerCancel={(e) => up(e.pointerId)}>
          <TrackBg track={animal(id).track} zoom={plan.ids.length > 1 ? 1.65 : 1} />
          <span className={css.steps}>{Array.from({ length: RULE.cells }, (_, c) => <i key={c} data-on={c < pos ? '' : undefined} />)}</span>
          <span className={css.sneak} ref={(el) => { walk.current[k] = el }}><span key={hops[0] === k + 1 || (mode === 'jump' && hops[0]) ? hops[1] : 0} data-hop={hops[0] === k + 1 || (mode === 'jump' && hops[0]) ? '' : undefined}><AnimalPal id={id} motion={end === 'won' ? 'cheer' : go === k ? 'go' : 'idle'} face={wow === 'Oops!' ? 'wow' : 'happy'} /></span></span>
          {demo === k && <span className={css.finger} data-keep-anim=""><Pic e="👆" /></span>}
        </div>)}
        <div className={css.boss} data-run={end === 'run' ? '' : undefined}>
          <span key={(look ? 'b' : 'r') + laugh} className={css.turn} data-back={look ? undefined : ''} data-laugh={!look && laugh ? '' : undefined}><SnackBot ref={bot} id={BOT} form={look ? 'bot' : 'ride'} face={laugh && !look ? 'joy' : 'happy'} /></span>
          <span className={css.chest}><Pic e="🎁" /></span>
        </div>
        {wow && <span className={css.wow} lang="en">{wow}</span>}
        {mode === 'jump' && hops[1] > 0 && <span className={css.dots}>{Array.from({ length: Math.min(6, hops[1]) }, (_, k) => <i key={k} />)}</span>}
      </div>
      {end === 'won' && <div className={css.cheer}><span className={css.prize}><AnimalPal id={prize} motion="cheer" face="joy" /><Pic e="🎁" /></span></div>}
      <ListenButton onTap={() => void cmdSay(true)} />
    </div>
  )
}
