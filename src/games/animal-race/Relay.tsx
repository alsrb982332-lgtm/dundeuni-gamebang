import { useEffect, useRef, useState } from 'react'
import { AnimalPal, AnimalPals, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { useComplete } from '../../shared/useComplete'
import { useAlive } from '../../shared/useAlive'
import { hearWord } from '../../shared/heardWords'
import { usePace } from '../../shared/pace'
import { motionLevel } from '../../shared/actor/engine'
import { sfx } from '../../shared/sfx'
import { isHeld, withAuto } from '../../shared/audioBus'
import { sleep } from '../../shared/storage'
import { lineFor, noteMatch, points, quietEnd, reorder, useListen } from '../../shared/fair'
import { useHelp, warm } from '../snack-bots/talk'
import { drop, hush, talk } from './say'
import { Race } from './engine'
import { makeScene } from './scene.js'
import { animal, FAIR, isNth, N, PLACE, up, type Say } from './lines'
import { bugMates } from './bugs'
import { bugGame, easyRound, hardEn } from './easy'
import { CallIt } from './CallIt'
import { friends, note, question, WIN_AT, type Q } from './quiz'
import { Done, FairPanel } from './Panel'
import { countTo, Steps } from './Steps'
import type { Sheet, Track } from '../../shared/art/characters/animalpals/animalpals.js'
import css from './race.module.css'

/* 31번 의뢰서 2장 (2027-01-02, 형 방): 동물 이어달리기 — 땅 → 바다 → 하늘, 나라마다 문 2개, 마지막은 수 징검다리
   규칙은 shared/fair.ts(듣고 나서 누르기·자리 섞기·같이 풀기·점수), 달리기는 engine.ts, 문제는 quiz.ts 그대로
   친구 가(파랑)는 문마다 1.5점, 친구 나(빨강)는 1점을 얻는 것으로 치고, 앞뒤 자리와 순위는 점수로 정함 */
export type RelayEnd = { /** 마지막 구간에 들어온 순서 */ ids: string[]; won: boolean }
const PER_LEG = 2, TOTAL = 6, HOPS = countTo(1).length
const bake = async (ids: string[], px: number) => { const out: { go: Sheet; idle: Sheet }[] = []; for (const id of ids) { const [go, idle] = await Promise.all([AnimalPals.sheet(id, 'go', { size: px, n: 12 }), AnimalPals.sheet(id, 'idle', { size: px, n: 6 })]); out.push({ go, idle }) } return out }
export const speed = () => (import.meta.env.MODE === 'check' ? (window as unknown as { __raceSpeed?: number }).__raceSpeed ?? 1 : 1)

export function Relay({ team, round, bugs = false, onDone }: { team: string[]; round: number; /** 34번: 곤충 팀 (풀밭 → 연못 → 하늘) */ bugs?: boolean; onDone: (r: RelayEnd) => void }) {
  const cv = useRef<HTMLCanvasElement>(null), race = useRef<Race | null>(null), on = useRef(true), faces = useRef<(HTMLDivElement | null)[]>([])
  const [line] = useState(() => lineFor('race', WIN_AT)), score = useRef(0)
  const [leg, setLeg] = useState(0), [mates, setMates] = useState<string[]>([]), [passed, setPassed] = useState(0), [big, setBig] = useState(''), [swap, setSwap] = useState(false)
  const [q, setQ] = useState<Q | null>(null), [last, setLast] = useState<Q | null>(null), [right, setRight] = useState(false), [order, setOrder] = useState([0, 1, 2, 3])
  const [help, setHelp] = useState(false), [together, setTogether] = useState(false), [hit, setHit] = useState(0), [steps, setSteps] = useState(false)
  const st = useRef({ gate: 0, miss: 0, ko: false, t0: 0, busy: false, step: 0, both: false })
  const listen = useListen(), complete = useComplete()
  /* 33번: 여섯 문제를 미리 만들어 두고 말을 먼저 받아 둠. 부모가 단계를 높게 정해 두었으면 예전 문제 */
  const [easy] = useState(() => (bugs ? bugGame(round, team) : hardEn() ? null : easyRound(round))), best = useRef('')
  const [beat, setBeat] = useState(2)
  const [call, setCall] = useState<{ en: string; then: () => void } | null>(null)
  const ahead = (g: number) => { const n = easy?.[g]; if (n) warm([...n.say, ...n.yes, ...n.opts.map((o) => [o.say, 'en'] as Say), ...(n.more ?? [])]) }
  const track = animal(team[leg]).track as Track, live = () => on.current
  const same = () => { const s = st.current.step; return () => on.current && st.current.step === s && !st.current.busy }

  /** 문제 말. 이야기 셈은 그림이 말에 맞춰 바뀜 (사과 다섯 개 → 냠냠 → 몇 개 남았지) */
  const tell = async (q: Q, ok: () => boolean, press = false) => {
    if (q.ask.t !== 'sum' || !q.ask.tale) return talk(q.say, ok, press)
    for (let k = 0; k < 3; k++) {
      if (!ok()) return
      setBeat(k); if (k === 1) for (let j = 0; j < q.ask.b; j++) setTimeout(() => { if (ok()) { if (q.ask.t === 'sum' && q.ask.op === '-') sfx.nyam(); else sfx.pop() } }, 150 + j * 450)
      await Promise.all([talk([q.say[k]], ok, press && !k), sleep(k === 1 ? 500 + q.ask.b * 450 : 300)])
    }
  }
  const openGate = (i: number) => {
    const g = leg * PER_LEG + i, s = st.current
    const nq = easy?.[g] ?? question(g, round, race.current?.run.map((x) => x.id) ?? team, leg * PER_LEG)
    Object.assign(s, { gate: g, miss: 0, ko: false, t0: performance.now(), busy: false, both: false }); s.step++
    setOrder([0, 1, 2, 3]); setHelp(false); setTogether(false); setHit(0); setRight(false); setBig(''); setQ(nq)
    /* 문제 말이 먼저, 다른 소리는 그 뒤에 받음 */
    setBeat(0); void listen.lock(tell(nq, same())).then(() => { warm([...nq.yes, ...nq.opts.map((o) => [o.say, 'en'] as Say)]); ahead(g + 1) })
  }
  /* ---------- 경주 준비 + 시계 ---------- */
  useEffect(() => {
    on.current = true
    let raf = 0, stop = false, t0 = 0, slow = 0, shown = ''
    const scene = makeScene(cv.current!), calm = motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    ahead(leg * PER_LEG)
    const pals = bugs ? bugMates(team[leg], track) : friends(team[leg], 2), ids = [team[leg], ...pals]; setMates(pals)
    const r: Race & { still?: boolean } = new Race({
      track, ids, gates: PER_LEG, from: leg * PER_LEG, sprint: HOPS, last: leg === team.length - 1, fair: { score: score.current, rates: [line / TOTAL, 1], first: leg ? 14 : 24 },
      on: {
        gate: openGate, star: () => sfx.pop(), whoosh: () => sfx.whoosh(), count: () => undefined,
        sprint: () => { setLast(null); setSteps(true) },
        finish: () => { void (async () => {
          const won = score.current >= line
          await hush(150); if (!live()) return
          noteMatch('race', won); setBig('Finish!'); if (won) complete({ type: 'confetti', big: true, sound: 'clap' }); else quietEnd()
          await sleep(won ? 900 : 200); await Promise.all([talk([['Finish!', 'en']], live), sleep(1400)]); await hush(400); if (!live()) return
          const end = () => { if (live()) onDone({ ids: r.order(), won }) }
          if (best.current) { setBig(''); setCall({ en: best.current, then: end }) } else end()
        })() },
        leg: () => { setSwap(true); void (async () => { await hush(0); if (!live()) return; sfx.ding(); await Promise.all([talk([[up(animal(team[leg + 1]).en) + '!', 'en']], live), sleep(1900)]); await hush(300); if (live()) { setSwap(false); setLeg(leg + 1) } })() },
      },
    })
    r.pond = bugs && track === 'sea' /* 크기를 재기(scene.size) 전에 */
    r.still = calm; r.plain = calm; race.current = r
    if (import.meta.env.MODE === 'check' || import.meta.env.DEV) Object.assign(window, { __race: r, __score: score })
    const size = () => scene.size(r)
    size(); window.addEventListener('resize', size)
    void (async () => {
      const sh = await bake(ids, Math.min(280, scene.px())); if (stop) return
      r.run.forEach((x, i) => Object.assign(x, sh[i])); size(); r.mode = 'wait'
      if (leg === 0) for (const w of ['Ready?', 'Set?', 'Go!']) { if (stop) return; setBig(w); if (w === 'Go!') { sfx.ding(); r.mode = 'run' } await talk([[w, 'en']], live) }
      else { r.mode = 'run'; setBig('Go!'); await talk([['Go!', 'en']], live) }
      if (!stop && r.mode === 'run') setBig('')
    })()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const ms = now - t0; t0 = now
      if (document.hidden || r.mode === 'load' || ms > 1000 || isHeld()) return
      slow = ms > 45 ? slow + 1 : Math.max(0, slow - 0.25); if (slow > 25) r.lite = true
      const dt = Math.min(0.05, ms / 1000)
      for (let j = speed(); j > 0; j--) r.step(dt)
      scene.draw(r)
      /* 진행 막대: 내 동물 + 친구 둘 (앞뒤 간격은 크게 보이게) */
      const p = r.run.map((x, i) => Math.round(10 * Math.max(7, Math.min(93, 5 + ((leg + r.progress) / team.length) * 86 + (i ? (x.x - r.me.x) * 12 : 0)))) / 10)
      /* 친구 둘의 얼굴은 겹치지 않게 (앞선 쪽은 그대로, 뒤진 쪽을 조금 더 뒤로) */
      const gap = 5600 / Math.max(300, (cv.current?.clientWidth ?? 720) /* 33번: 끝나서 화면이 바뀌는 순간에는 없음 */ - 420), [hi, lo] = p[1] >= p[2] ? [1, 2] : [2, 1]; p[lo] = Math.min(p[lo], p[hi] - gap); if (p[lo] < 6) { p[lo] = 6; p[hi] = Math.max(p[hi], 6 + gap) }
      const key = p.join()
      if (key !== shown) { shown = key; p.forEach((v, i) => { const e = faces.current[i]; if (e) e.style.left = v + '%' }) }
    }
    raf = requestAnimationFrame(loop)
    return () => { stop = true; on.current = false; drop(); cancelAnimationFrame(raf); window.removeEventListener('resize', size); for (const x of r.run) for (const s of [x.go, x.idle]) if (s) s.canvas.width = s.canvas.height = 0; scene.clear(); race.current = null }
  }, [leg]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 답 ---------- */
  /** 같이 풀기: 정답 한 장만. 셈은 그림을 하나씩 짚으며 세고, 다른 문제는 답 문장 */
  const solve = (q: Q) => {
    const s = st.current; s.both = true; s.step++; const ok = same()
    setBig(''); setHelp(true); setTogether(true); setBeat(2)
    const n = q.ask.t === 'sum' ? +q.opts[q.ok].v : 0
    void listen.lock((async () => { await talk([[FAIR.together, 'ko']], ok); if (!n) return talk(q.yes, ok); for (let i = 1; i <= n && ok(); i++) { setHit(i); await talk([[N(i) + '!', 'en']], ok) } })(), n ? 5000 + 1500 * n : undefined)
  }
  const wrong = async (q: Q, k: number) => {
    const s = st.current; s.miss++; s.step++; const ok = same()
    listen.close(); sfx.tong(); setBig('Oops!'); race.current?.bump(s.miss)
    await talk([['Oops!', 'en'], [q.opts[k].say, 'en']], ok, true)
    if (!ok()) return
    if (s.miss >= 2) return solve(q)
    setBig(''); setHelp(true); setOrder(reorder); void listen.lock(tell(q, ok))
  }
  const pick = (k: number) => {
    const s = st.current
    if (!q || s.busy || !listen.open()) return
    if (k !== q.ok) return void wrong(q, k)
    s.step++; s.busy = true; listen.close(); sfx.ding(); setRight(true); if (q.heard ?? q.word) hearWord((q.heard ?? q.word)!)
    const pts = points(s.miss, s.both), g = race.current?.gates[race.current.i]; if (g) g.open = 0.01
    if (q.more && s.miss === 0) best.current = q.first ?? ''
    score.current += pts; note(q, s.miss === 0 && !s.ko && !s.both, performance.now() - s.t0 < 1000)
    const said = talk(s.both ? [[q.opts[k].say, 'en']] : q.yes, live, true)
    void Promise.all([said, sleep(900)]).then(() => sleep(450)).then(() => {
      if (!live()) return
      setLast(q); setPassed(s.gate + 1); setQ(null)
      const r = race.current; if (r) { r.fair!.score = score.current; r.pass(pts === 2, pts > 0) }
      void talk(q.more && !s.both ? q.more : [['Go, go, go!', 'en']], live)
    })
  }
  useHelp(12, `${passed}-${q ? 1 : 0}-${together ? 1 : 0}-${st.current.miss}`, !!q && !right && listen.ready, (n) => {
    const s = st.current; if (!q || s.busy) return
    if (s.both) return void talk([[q.opts[q.ok].say, 'en']], same())
    if (n === 1) void talk(q.say, same()); else if (n === 2) { s.ko = true; setHelp(true); void talk([q.help], same()) } else solve(q)
  })
  const again = () => {
    const s = st.current; if (!q || s.busy) return
    if (listen.open()) return void talk(s.both ? q.yes : q.say, same(), true)
    if (!s.both && race.current && big !== 'Oops!') { s.step++; void listen.lock(tell(q, same(), true)) }
  }
  const inv = { land: '#76bd5b', sea: bugs ? '#8fcf6e' : '#f4dca6', sky: '#a9d2ff' }[track]
  return (
    <div className={css.race} data-race={track} data-gate={passed} data-asking={q ? '' : undefined} style={{ background: inv }}>
      <canvas ref={cv} className={css.cv} data-canvas="" onPointerDown={() => { const r = race.current; if (r?.mode === 'run' && r.jump()) sfx.boing() }} />
      <div className={css.bar} aria-hidden="true">
        {Array.from({ length: TOTAL }, (_, k) => { const L = Math.floor(k / PER_LEG), R0 = (k % PER_LEG + 1) / (PER_LEG + 1); return <i key={k} data-on={k < passed ? '' : undefined} style={{ left: 5 + ((L + R0) / team.length) * 86 + '%' }} /> })}
        <span className={css.flag}><Pic e="🏁" /></span>
        {mates.map((id, i) => <div key={i} ref={(e) => { faces.current[i + 1] = e }} className={css.mate} data-side={i ? 'red' : 'blue'}><PalPic id={id} /></div>)}
        <div ref={(e) => { faces.current[0] = e }} className={css.mine}><PalPic id={team[leg]} /></div>
      </div>
      {big && <div className={css.word} data-big="" lang="en">{big}</div>}
      {steps ? <Steps dir={1} intro={[FAIR.steps, 'ko']} onHop={(n, v) => { setBig(N(n) + '!'); race.current?.hop(String(n), v) }} onDone={(pts) => { score.current += pts; setSteps(false); setBig(''); race.current?.close(pts) }} />
        : <>{q ? <FairPanel q={q} order={order} ready={listen.ready} help={help} right={right} together={together} hit={hit} beat={beat} onPick={pick} /> : <Done q={last} />}<ListenButton onTap={again} /></>}
      {call && <CallIt en={call.en} onDone={call.then} />}
      {swap && <div className={css.swap} data-swap=""><AnimalPal id={team[leg]} motion="cheer" face="joy" className={css.swapPal} /><span className={css.baton}><Pic e="⭐" /></span><AnimalPal id={team[leg + 1]} motion="go" face="joy" className={css.swapPal} /></div>}
    </div>
  )
}

/* ---------- 시상대: 하늘 구간에 들어온 순서대로 「누가 일등이지?」 ---------- */
export function RelayPodium({ end, team, onAgain }: { end: RelayEnd; team: string[]; onAgain: () => void }) {
  const { ids, won } = end, me = team[2], alive = useAlive(), pace = usePace(), { word, show } = useBigWord()
  const [k, setK] = useState(0), done = k >= ids.length, text = done ? (won ? FAIR.we : FAIR.again) : PLACE[k].ko, leave = useRef(false)
  const ask = (t = text, press = false) => talk([[t, 'ko']], alive, press)
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => ask()), 500); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (id: string) => {
    if (!pace.open() || leave.current) return
    const at = ids.indexOf(id), yes = at === k, next = yes ? (k + 1 < ids.length ? PLACE[k + 1].ko : won ? FAIR.we : FAIR.again) : done ? '' : text
    const t = at <= k ? isNth(id, at) : up(animal(id).en) + '!'
    if (yes) { sfx.ding(); setK(k + 1) } else sfx.tong()
    hearWord(animal(id).en); const said = talk([[t, 'en']], alive, true); show(t, said); void pace.hold(said); if (next) void ask(next)
  }
  const out = async () => { if (leave.current) return; leave.current = true; sfx.pop(); await hush(100); if (alive()) onAgain() }
  return (
    <div className={css.room} data-step="podium" data-order={ids.join()} data-won={won ? '' : undefined}>
      <h1 className={css.h1}>{text}</h1>
      {won && done && <div className={css.mates}>{team.slice(0, 2).map((id) => <PalPic key={id} id={id} motion="cheer" t={0.1} face="joy" />)}</div>}
      <div className={css.stand}>
        {[ids[1], ids[0], ids[2]].map((id) => { const at = ids.indexOf(id), ok = at < k, clap = !won && id === me; return (
          <Tap key={id} className={css.st} data-paced="" data-pal={id} data-me={id === me ? '' : undefined} data-ok={at === k ? '' : undefined} data-got={ok ? '' : undefined} aria-label={animal(id).ko} onTap={() => tap(id)}>
            {clap && <span className={css.clap}><Pic e="👏" /></span>}
            <AnimalPal id={id} motion={ok && !clap ? 'cheer' : 'idle'} face={ok || clap ? 'joy' : 'happy'} className={css.stArt} />
            <b style={{ height: [24, 17, 12][at] + 'vh' }}>{at + 1}<span lang="en">{ok ? PLACE[at].id : ''}</span></b>
          </Tap>) })}
      </div>
      <nav className={css.nav} data-wait={done ? undefined : ''}>
        <Tap className={css.goBtn + (won ? '' : ' ' + css.hopBtn)} data-again="" aria-label="한 번 더" onTap={() => void out()}><Pic e="🔁" /><span>한 번 더</span></Tap>
      </nav>
      <BigWord word={word} />
      <ListenButton onTap={() => void ask(text, true)} />
    </div>
  )
}
