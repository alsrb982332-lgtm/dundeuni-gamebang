import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimalPals, PalPic, type Sheet } from '../../shared/art/characters/animalpals/AnimalPal'
import { ListenButton } from '../../shared/ListenButton'
import { LearnEmbed, type Result } from '../../shared/learn/Quiz'
import { areaStage } from '../../shared/learn/engine'
import { isHeld, withAuto } from '../../shared/audioBus'
import { Tap } from '../../shared/Tap'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { animal, up } from '../animal-race/lines'
import { SAY, type Say } from './lines'
import { apart, LEN, makeMarch, walkers } from './marchRules'
import { Done, drop, hush, sleep, Stars, talk, TrackBg, useFinish, useQuiz, useSkip } from './kit'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 28번 6장: 동물 행진대 — 규칙대로 선 줄의 빈자리 찾기 → 북소리에 맞춰 왼쪽으로 행진. 마지막은 대장 놀이(기록 안 함) */
const nm = (id: string): Say => [up(animal(id).en) + '!', 'en']
const STEP = 0.85 /* 옆 동물과 15% 겹침 */
/* 걷는 그림은 종류마다 한 장만 굽고, 다음 문제 것은 지금 문제를 푸는 동안 */
function useSheets() {
  const m = useRef(new Map<string, Promise<Sheet>>())
  useEffect(() => () => { for (const p of m.current.values()) void p.then((s) => { s.canvas.width = s.canvas.height = 0 }); m.current.clear() }, [])
  return {
    get: (id: string) => { let p = m.current.get(id); if (!p) m.current.set(id, (p = AnimalPals.sheet(id, 'go', { size: 200, n: 12 }))); return p },
    keep: (ids: string[]) => { for (const [id, p] of m.current) if (!ids.includes(id)) { m.current.delete(id); void p.then((s) => { s.canvas.width = s.canvas.height = 0 }) } },
  }
}
export function March({ onExit, stage }: { onExit: () => void; stage?: number }) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
export default March
function Round({ onExit, onAgain, stage: fixed }: { onExit: () => void; onAgain: () => void; stage?: number }) {
  const embed = !!useContext(LearnEmbed), total = 5, quizN = embed ? 5 : 4
  const rows = useMemo(() => makeMarch(fixed ?? areaStage('think'), quizN), []) // eslint-disable-line react-hooks/exhaustive-deps
  const res = useRef<Result[]>([]), { fin, finish } = useFinish(res), skip = useSkip(), sheets = useSheets()
  const [i, setI] = useState(0), [stand, setStand] = useState(0), [hop, setHop] = useState(-1), [put, setPut] = useState(false), [walk, setWalk] = useState(false)
  const r = rows[Math.min(i, rows.length - 1)], lead = i >= quizN, naming = useRef(0)
  /** 줄의 처음부터 이름 부르기 → 묻기. 중간에 답을 누르면 거기서 그만 */
  const call = async (press: boolean) => {
    const g = ++naming.current, on = () => q.live() && g === naming.current
    for (let k = 0; k < LEN; k++) {
      if (k === r.hole) { setStand((s) => Math.max(s, k + 1)); continue }
      const said = talk([nm(r.seq[k])], on, press && k === 0)
      if (k && !on()) return
      await Promise.resolve(); setStand((s) => Math.max(s, k + 1)); setHop(k); await said
      if (!on()) return
    }
    setHop(-1); await talk([[r.hole === LEN - 1 ? SAY.next : SAY.here, 'ko']], on)
  }
  const q = useQuiz({ id: 'm' + i, ask: [], help: [], active: !lead && !fin, play: call, skill: 'think.pattern', item: r.pat + ':' + r.unit.join('.'), game: 'pg-march' }, res)
  useEffect(() => { setStand(0); setPut(false); setWalk(false); const nx = rows[i + 1]; sheets.keep([...r.unit, ...(nx?.unit ?? [])]); if (!lead) { r.unit.forEach(sheets.get); const t = setTimeout(() => nx?.unit.forEach(sheets.get), 1500); return () => clearTimeout(t) } }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { if (i + 1 >= total) finish(); else setI(i + 1) }
  const pick = async (id: string) => {
    if (!q.can(id)) return
    if (id !== r.ans) { q.wrong(id, [nm(id)]); return }
    naming.current++; q.right(); setStand(LEN); setPut(true); setHop(r.hole); sfx.boing()
    const go = skip.arm(), at = i
    await Promise.race([go, (async () => { await talk([nm(id)], q.alive, true); await sleep(200); if (!q.alive() || at !== i) return; setWalk(true); void talk([[SAY.go, 'ko']], q.alive); await sleep(2600); await hush(0) })()])
    if (q.alive()) { drop(); next() }
  }
  if (fin) return <Done onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.room} data-pg="march" data-i={i} data-right={q.done ? '' : undefined} onPointerDown={skip.press}>
      <TrackBg track={r.track} />
      <Stars n={total} at={i} />
      {lead ? <Leader key="lead" sheets={sheets} track={r.track} onDone={next} /> : <>
        <div className={css.field}>
          <div className={css.row} data-walk={walk ? '' : undefined}>
            {r.seq.map((id, k) => <span key={k} className={css.stand} data-in={k < stand ? '' : undefined} data-hop={hop === k ? '' : undefined} data-band={q.misses >= 2 ? Math.floor(k / r.unit.length) % 2 : undefined}>
              {k === r.hole && !put ? <i className={css.hole} data-keep-anim="">?</i> : <PalPic id={id} />}
            </span>)}
          </div>
          {walk && <Parade ids={r.seq} get={sheets.get} />}
        </div>
        <div className={css.opts}>{r.opts.map((id) => <Tap key={id} className={css.opt} data-paced="" data-opt={id} data-ok={id === r.ans ? '' : undefined} data-off={q.off.has(id) ? '' : undefined} data-hint={q.hint && id === r.ans ? '' : undefined} aria-label={animal(id).ko} onTap={() => void pick(id)}><PalPic id={id} /></Tap>)}</div>
        <ListenButton wiggle={q.hint} onTap={() => { if (!q.done) void call(true) }} />
      </>}
    </div>
  )
}
/** 모두 왼쪽으로 걸어 나감 (캔버스 하나, 그림을 뒤집어 왼쪽을 봄) */
function Parade({ ids, get }: { ids: string[]; get: (id: string) => Promise<Sheet> }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, r = c.getBoundingClientRect(), D = Math.min(1.5, devicePixelRatio || 1), cx = c.getContext('2d')!
    c.width = r.width * D; c.height = r.height * D
    let raf = 0, t = 0, last = 0, beat = 0, sh: Sheet[] | null = null
    void Promise.all(ids.map(get)).then((l) => { sh = l })
    const el = c.parentElement!.querySelector<HTMLElement>('[data-walk] > span')!, A = el.offsetWidth, x0 = el.getBoundingClientRect().left - r.left, top = el.getBoundingClientRect().top - r.top
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!sh || isHeld()) return
      t += dt; if (t >= beat) { sfx.stamp(); beat += 0.42 }
      const go = (r.width + A) * Math.pow(Math.min(1, t / 2.5), 1.25), z = (A * 400) / 280
      cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, r.width, r.height)
      sh.forEach((s, k) => {
        const x = x0 + k * A * STEP - go + A / 2; if (x < -A || !s.canvas.width) return
        const f = Math.floor(((t * 1000) / s.ms + k * 0.13) * s.n) % s.n
        cx.save(); cx.translate(x, top - (54 * A) / 280 - Math.abs(Math.sin(t * 7.5 + k)) * 6); cx.scale(-1, 1); cx.drawImage(s.canvas, f * s.size, 0, s.size, s.size, -z / 2, 0, z, z); cx.restore()
      })
      c.dataset.on = ''
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); c.width = c.height = 0 }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={cv} className={css.parade} data-parade="" />
}
/* ---------- 대장 놀이: 두 친구를 골라 앞의 세 자리를 마음대로 → 로봇이 같은 규칙으로 이어 줌 ---------- */
function Leader({ sheets, track, onDone }: { sheets: ReturnType<typeof useSheets>; track: Track; onDone: () => void }) {
  const cards = useMemo(() => apart(shuffle(walkers(track)), 4), [track]), on = useRef(true), busy = useRef(false)
  const [two, setTwo] = useState<string[]>([]), [line, setLine] = useState<string[]>([]), [walk, setWalk] = useState(false)
  const ask = (press = false) => talk([[SAY.leader, 'ko']], () => on.current, press)
  useEffect(() => { on.current = true; const t = setTimeout(() => void withAuto('first', () => ask()), 300); return () => { on.current = false; clearTimeout(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const ready = two.length === 2
  const tap = async (id: string) => {
    if (busy.current) return
    sfx.pop()
    if (!ready) { if (two.includes(id)) return; void sheets.get(id); setTwo([...two, id]); void talk([nm(id)], () => on.current, true); return }
    const l = [...line, id]; setLine(l); void talk([nm(id)], () => on.current, true)
    if (l.length < 3) return
    busy.current = true; await hush(150)
    for (let k = 0; k < 3; k++) { if (!on.current) return; setLine((x) => [...x, l[k]]); sfx.boing(); await talk([nm(l[k])], () => on.current) }
    if (!on.current) return
    await sleep(200); setWalk(true); void talk([[SAY.go, 'ko']], () => on.current); await sleep(2700); await hush(0); if (on.current) onDone()
  }
  return <>
    <div className={css.field} data-leader="">
      <div className={css.row} data-walk={walk ? '' : undefined}>{Array.from({ length: LEN }, (_, k) => <span key={k} className={css.stand} data-in="" data-hop={line.length - 1 === k ? '' : undefined}>{line[k] ? <PalPic id={line[k]} /> : <i className={css.hole} data-dim={k > 2 || !ready ? '' : undefined} />}</span>)}</div>
      {walk && <Parade ids={line} get={sheets.get} />}
    </div>
    <div className={css.opts}>{(ready ? two : cards).map((id) => <Tap key={id} className={css.opt} data-opt={id} data-free="" data-hint={two.includes(id) && !ready ? '' : undefined} aria-label={animal(id).ko} onTap={() => void tap(id)}><PalPic id={id} /></Tap>)}</div>
    <ListenButton onTap={() => { if (!busy.current) void ask(true) }} />
  </>
}
