import { useEffect, useRef, useState } from 'react'
import { AnimalPal, AnimalPals, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { ListenButton } from '../../shared/ListenButton'
import { usePace } from '../../shared/pace'
import { useComplete } from '../../shared/useComplete'
import { hearWord } from '../../shared/heardWords'
import { motionLevel } from '../../shared/actor/engine'
import { Pic } from '../../shared/art/Pic'
import { sfx } from '../../shared/sfx'
import { isHeld } from '../../shared/audioBus'
import { sleep } from '../../shared/storage'
import { useHelp, warm } from '../snack-bots/talk'
import { drop, hush, talk, talking } from './say'
import { Race } from './engine'
import { makeScene } from './scene.js'
import { animal, COURSE, N, imA, NUM, WHO, type Say } from './lines'
import { ME } from './traits'
import { friends, note, question, type Q } from './quiz'
import { Done, Panel } from './Panel'
import type { Sheet, Track } from '../../shared/art/characters/animalpals/animalpals.js'
import css from './race.module.css'

/* 27번 2장: 경주 한 판 — 캔버스 하나·시계(requestAnimationFrame) 하나. 규칙은 engine.ts, 그림은 scene.js, 문제는 quiz.ts
   team 이 1마리면 그곳의 경주(문 5개 · 동생 방 3개), 3마리면 땅 → 바다 → 하늘 이어달리기(문 2개씩 · 동생 방 1개씩) */
type Run = { ids: string[]; win: string }
const bake = async (ids: string[], px: number) => { const out: { go: Sheet; idle: Sheet }[] = []; for (const id of ids) { const [go, idle] = await Promise.all([AnimalPals.sheet(id, 'go', { size: px, n: 12 }), AnimalPals.sheet(id, 'idle', { size: px, n: 6 })]); out.push({ go, idle }) } return out }
const speed = () => (import.meta.env.MODE === 'check' ? (window as unknown as { __raceSpeed?: number }).__raceSpeed ?? 1 : 1)

export function RaceView({ team, baby, round, sprintN, onDone, winner }: { team: string[]; baby: boolean; round: number; sprintN: number; winner: (ids: string[], round: number) => string; onDone: (r: Run) => void }) {
  const relay = team.length > 1, per = relay ? (baby ? 1 : 2) : baby ? 3 : 5, total = per * team.length
  const cv = useRef<HTMLCanvasElement>(null), race = useRef<Race | null>(null), on = useRef(true), me = useRef<HTMLDivElement>(null)
  const [leg, setLeg] = useState(0), [passed, setPassed] = useState(0), [big, setBig] = useState(''), [swap, setSwap] = useState(false)
  const [q, setQ] = useState<Q | null>(null), [last, setLast] = useState<Q | null>(null), [right, setRight] = useState(false)
  const [off, setOff] = useState<Set<number>>(new Set()), [hint, setHint] = useState(false), [help, setHelp] = useState(false), [btn, setBtn] = useState<'' | 'move' | 'go'>('')
  const st = useRef({ miss: 0, ko: false, t0: 0, busy: false, gate: 0, pend: 0 })
  const pace = usePace(), complete = useComplete()
  const track = animal(team[leg]).track as Track, live = () => on.current

  /** 문제 말: 앞말이 끝난 뒤에. 듣기 버튼을 누르면 바로 */
  const ask = (q: Q, press = false) => { const g = st.current.gate; return talk(q.say, () => on.current && !st.current.busy && st.current.gate === g, press) }
  const openGate = (i: number) => {
    const g = leg * per + i; st.current.gate = g
    if (baby) { setBtn('move'); setBig(COURSE[track].move); void talk([[COURSE[track].move, 'en'], [COURSE[track].moveKo, 'ko']], () => on.current && race.current?.mode === 'ask' && race.current.i === i); return }
    const nq = question(g, round, race.current?.run.map((x) => x.id) ?? team, leg * per)
    Object.assign(st.current, { miss: 0, ko: false, t0: performance.now(), busy: false })
    setOff(new Set()); setHint(false); setHelp(false); setRight(false); setQ(nq); setBig('')
    warm([...nq.yes, ...nq.opts.map((o) => [o.say, 'en'] as Say)])
    void ask(nq)
  }
  /* ---------- 경주 준비 + 시계 ---------- */
  useEffect(() => {
    on.current = true
    let raf = 0, stop = false, t0 = 0, slow = 0, shown = -1
    const canvas = cv.current!, scene = makeScene(canvas), calm = motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    const pals = friends(team[leg], baby ? 1 : 2), ids = [team[leg], ...pals], win = relay ? ids[0] : winner(ids, round)
    const r: Race & { still?: boolean } = new Race({
      track, ids, gates: per, from: leg * per, sprint: sprintN, last: leg === team.length - 1, baby, win,
      on: {
        gate: openGate, star: () => sfx.pop(), whoosh: () => sfx.whoosh(),
        sprint: () => { st.current.pend = 0; warm(Array.from({ length: sprintN }, (_, k) => [N(k + 1) + '!', 'en'] as Say)); setBtn('go'); setLast(null); void talk([[baby ? 'Go!' : `Count to ${NUM[sprintN]}!`, 'en']], live) },
        count: (n) => { const t = N(n) + '!'; setBig(t); void talk([[t, 'en']], live); if (n === sprintN) setBtn('') },
        finish: () => { void (async () => { await hush(150); if (!live()) return; setBig('Finish!'); complete({ type: 'confetti', big: true, sound: 'clap' }); await sleep(900); await Promise.all([talk([['Finish!', 'en']], live), sleep(1400)]); await hush(400); if (live()) onDone({ ids: relay ? team : r.order(), win: r.win }) })() },
        leg: () => { setSwap(true); void (async () => { await hush(0); if (!live()) return; sfx.ding(); await Promise.all([talk([[imA(animal(team[leg + 1])), 'en'], [ME[team[leg + 1]], 'en']], live), sleep(1900)]); await hush(300); if (live()) { setSwap(false); setLeg(leg + 1) } })() },
      },
    })
    r.still = calm; r.plain = calm; race.current = r
    if (import.meta.env.MODE === 'check' || import.meta.env.DEV) (window as unknown as { __race?: unknown }).__race = r
    const size = () => scene.size(r)
    size(); window.addEventListener('resize', size)
    void (async () => {
      const sh = await bake(ids, relay ? Math.min(280, scene.px()) : scene.px()); if (stop) return
      r.run.forEach((x, i) => Object.assign(x, sh[i])); size(); r.mode = 'wait'
      if (leg === 0) for (const w of ['Ready?', 'Set?', 'Go!']) { if (stop) return; setBig(w); if (w === 'Go!') { sfx.ding(); r.mode = 'run' } await talk([[w, 'en']], live) }
      else { r.mode = 'run'; setBig('Go!'); await talk([['Go!', 'en']], live) }
      if (!stop && r.mode === 'run') setBig('')
    })()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const ms = now - t0; t0 = now
      if (document.hidden || r.mode === 'load' || ms > 1000 || isHeld()) return
      const s = st.current
      if (s.pend && r.mode === 'sprint' && (!talking() || now - s.pend > 4000)) { s.pend = 0; r.push() }
      /* 느린 태블릿이면 먼지·물방울부터 뺌 */
      slow = ms > 45 ? slow + 1 : Math.max(0, slow - 0.25); if (slow > 25) r.lite = true
      const k = speed(), dt = Math.min(0.05, ms / 1000)
      for (let j = 0; j < k; j++) r.step(dt)
      scene.draw(r)
      const p = Math.round(((leg + r.progress) / team.length) * 200); if (p !== shown && me.current) { shown = p; me.current.style.left = 5 + p * 0.43 + '%' }
    }
    raf = requestAnimationFrame(loop)
    return () => { stop = true; on.current = false; drop(); cancelAnimationFrame(raf); window.removeEventListener('resize', size); for (const x of r.run) for (const s of [x.go, x.idle]) if (s) s.canvas.width = s.canvas.height = 0; scene.clear(); race.current = null }
  }, [leg]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 답 ---------- */
  const pass = (first: boolean) => { setPassed(st.current.gate + 1); setQ(null); race.current?.pass(first); if (!baby) void talk([['Go, go, go!', 'en']], live) }
  const pick = (k: number) => {
    const s = st.current
    if (!q || s.busy || off.has(k) || !pace.open()) return
    const o = q.opts[k]
    if (k !== q.ok) {
      s.miss++; sfx.tong(); setOff((x) => new Set(x).add(k)); setHelp(true); if (s.miss >= 2) setHint(true)
      void pace.hold(talk([[o.say, 'en']], live, true)); void ask(q)
      return
    }
    s.busy = true; sfx.ding(); setRight(true); setHint(false); if (q.heard ?? q.word) hearWord((q.heard ?? q.word)!)
    const first = s.miss === 0 && !s.ko, g = race.current?.gates[race.current.i]; if (g) g.open = 0.01
    note(q, first, performance.now() - s.t0 < 1000)
    /* 맞힌 말이 끝까지 나온 뒤에 문이 열리고 달림 */
    const said = talk(q.yes, live, true); void pace.hold(said, { board: true })
    void Promise.all([said, sleep(900)]).then(() => sleep(450)).then(() => { if (live()) { setLast(q); pass(first) } })
  }
  const press = () => {
    const r = race.current; if (!r) return
    if (r.mode === 'run') { if (r.jump()) sfx.boing(); return }
    if (r.mode === 'sprint') { /* 앞 수를 끝까지 들은 뒤에 다음 수로: 먼저 누른 것은 하나만 기억해 둠 */ st.current.pend ||= performance.now(); return }
    if (r.mode === 'ask' && baby && btn) { setBtn(''); setBig(''); r.me.vy = 3.3; r.me.y = 0.001; r.run.slice(1).forEach((x) => { x.hop = 0.25 }); if (!talking()) void talk([[COURSE[track].move, 'en']], live); pass(true) }
  }
  useHelp(baby ? 8 : 12, `${leg}-${passed}-${btn}-${q ? 1 : 0}`, !right && (!!q || btn === 'move'), (n) => {
    if (baby) return press()
    if (!q || st.current.busy) return
    if (n === 1) void ask(q); else if (n === 2) { st.current.ko = true; setHelp(true); void talk([q.help], live) } else setHint(true)
  })
  const inv = { land: '#76bd5b', sea: '#f4dca6', sky: '#a9d2ff' }[track]
  return (
    <div className={css.race} data-race={track} data-baby={baby ? '' : undefined} data-gate={passed} data-asking={q || btn === 'move' ? '' : undefined} style={{ background: inv }}>
      <canvas ref={cv} className={css.cv} data-canvas="" onPointerDown={press} />
      <div className={css.bar} aria-hidden="true">
        {Array.from({ length: total }, (_, k) => { const L = Math.floor(k / per), R0 = (k % per + 1) / (per + 1); return <i key={k} data-on={k < passed ? '' : undefined} style={{ left: 5 + ((L + R0) / team.length) * 86 + '%' }} /> })}
        <span className={css.flag}><Pic e="🏁" /></span>
        <div ref={me} className={css.mine}><PalPic id={team[leg]} /></div>
      </div>
      {big && <div className={css.word} data-big="" lang="en">{big}</div>}
      {!baby && (q ? <Panel q={q} off={off} hint={hint} help={help} right={right} onPick={pick} /> : btn ? null : <Done q={last} />)}
      {btn && <button type="button" className={css.tapBtn} data-tap="" data-keep-anim="" aria-label={btn === 'go' ? '달리기' : COURSE[track].moveKo} onPointerDown={press}>{btn === 'go' ? 'Go!' : COURSE[track].move}</button>}
      {swap && <div className={css.swap} data-swap=""><AnimalPal id={team[leg]} motion="cheer" face="joy" className={css.swapPal} /><span className={css.baton}><Pic e="⭐" /></span><AnimalPal id={team[leg + 1]} motion="go" face="joy" className={css.swapPal} /></div>}
      <ListenButton wiggle={hint} onTap={() => { if (q && !st.current.busy) void ask(q, true); else if (btn === 'move') void talk([[COURSE[track].move, 'en']], live, true); else if (btn === 'go') void talk([[WHO.go, 'ko']], live, true) }} />
    </div>
  )
}
