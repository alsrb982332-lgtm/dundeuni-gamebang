import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimalPals, PalPic, type Sheet } from '../../shared/art/characters/animalpals/AnimalPal'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage } from '../../shared/learn/engine'
import { isHeld, withAuto } from '../../shared/audioBus'
import { Tap } from '../../shared/Tap'
import { useAlive } from '../../shared/useAlive'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { animal, up } from '../animal-race/lines'
import { SAY, type Say } from './lines'
import { apart, LEN, makeMarch, MARCH_N, walkers, type Row } from './marchRules'
import { Done, hush, Lost, sleep, talk, TrackBg, useFinish, useQuiz } from './kit'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 32번 2-5: 흔들흔들 다리 행진 (28번 동물 행진대를 바꿈) — 빈자리 찾기 2 + 잘못 선 친구 찾기 2. 처음에 맞힐 때마다 널빤지 하나
   세 장 이상이면 북소리에 맞춰 모두 건너고 상으로 대장 놀이(기록 안 함), 모자라면 차례로 풍덩 */
const NEED = 3
const nm = (id: string): Say => [up(animal(id).en) + '!', 'en']
/** 그림 밑 영어 글자 — 줄에서는 소문자만(칸이 좁음), 카드에서는 대문자 + 소문자. 긴 낱말은 칸에 맞게 작게 */
const Name = ({ id, big }: { id: string; big?: boolean }) => { const t = animal(id).en, n = Math.max(5, ...t.split(' ').map((w) => w.length)); return <b className={css.nm} lang="en" data-name="" style={{ '--n': n } as CSSProperties}>{big && <span>{t.toUpperCase()}</span>}<small>{t}</small></b> }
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
export function March({ onExit, stage }: { onExit: () => void; stage?: number }) { const [r, setR] = useState({ n: 0, carry: [] as Row[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
export default March
function Round({ onExit, onAgain, carry, stage: fixed }: { onExit: () => void; onAgain: (carry: Row[]) => void; carry: Row[]; stage?: number }) {
  const res = useRef<Result[]>([]), { fin, finish, lost, lose, easy, embed } = useFinish(res, 'pg:march'), alive = useAlive(), sheets = useSheets()
  const rows = useMemo(() => makeMarch(fixed ?? areaStage('think'), { carry, size: easy ? 3 : 4 }), []) // eslint-disable-line react-hooks/exhaustive-deps
  /* 건너는 친구들: 땅에서 걷는 줄이 늘 하나는 있음 */
  const team = useMemo(() => { const r = rows.find((x) => x.track === 'land') ?? rows[0]; return r.seq.map((id, k) => (r.k === 'odd' && k === r.hole ? r.right! : id)) }, [rows])
  const [i, setI] = useState(0), [got, setGot] = useState<number[]>([]), [step, setStep] = useState<'ask' | 'cross' | 'lead' | 'splash'>('ask')
  useEffect(() => { if (i === MARCH_N - 1) team.forEach((id) => void sheets.get(id)) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = async (hit: boolean) => {
    const mine = hit ? [...got, i] : got
    if (hit) { setGot(mine); sfx.thunk() }
    if (i + 1 < MARCH_N) { setI(i + 1); return }
    await sleep(600); await hush(0); if (!alive()) return
    if (mine.length < NEED) { setStep('splash'); return }
    setStep('cross'); void talk([[SAY.cross, 'ko']], alive)
  }
  const crossed = async () => { await hush(200); if (!alive()) return; if (embed) finish(); else setStep('lead') }
  if (fin) return <Done onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(rows.filter((_, k) => !got.includes(k)))} onExit={onExit}><PalPic id={team[0]} face="wow" /><Pic e="💦" /></Lost>
  const r = rows[i]
  return (
    <div className={css.room} data-pg="march" data-i={step === 'ask' ? i : MARCH_N} data-step={step} data-k={r.k}>
      {step !== 'lead' && <div className={css.planks} aria-label={`널빤지 ${got.length}장`}>{rows.map((_, k) => <i key={k} data-on={k < got.length ? '' : undefined} />)}</div>}
      {step === 'lead' ? <><TrackBg track="land" /><Leader sheets={sheets} track="land" onDone={finish} /></>
        : step === 'ask' ? <One key={i} n={i} r={r} easy={easy} res={res} onNext={(hit) => void next(hit)} />
          : <Bridge n={got.length} ids={team} get={sheets.get} fall={step === 'splash'} onDone={step === 'splash' ? () => { if (alive()) lose() } : () => void crossed()} />}
    </div>
  )
}
/** 문제 하나: 줄의 처음부터 이름 부르기 → 묻기. 빈자리는 아래 카드에서, 잘못 선 친구는 줄에서 바로 누름 */
function One({ n, r, easy, res, onNext }: { n: number; r: Row; easy: boolean; res: { current: Result[] }; onNext: (hit: boolean) => void }) {
  const odd = r.k === 'odd', [stand, setStand] = useState(0), [hop, setHop] = useState(-1), [put, setPut] = useState(false), naming = useRef(0)
  const call = async (press: boolean) => {
    const g = ++naming.current, on = () => q.live() && g === naming.current
    for (let k = 0; k < LEN; k++) {
      if (k === r.hole && !odd) { setStand((s) => Math.max(s, k + 1)); continue }
      const said = talk([nm(r.seq[k])], on, press && k === 0)
      if (k && !on()) return
      await Promise.resolve(); setStand((s) => Math.max(s, k + 1)); setHop(k); await said
      if (!on()) return
    }
    setHop(-1); await talk([[odd ? SAY.odd : r.hole === LEN - 1 ? SAY.next : SAY.here, 'ko']], on)
  }
  const q = useQuiz({ id: 'm' + n, ask: [], help: [], active: true, play: call, skill: 'think.pattern', item: (odd ? 'odd:' : r.pat + ':') + r.unit.join('.'), game: 'pg-march', fair: { n: odd ? LEN : r.opts.length, reveal: [nm(r.ans)], twice: easy, onLost: () => onNext(false) } }, res)
  const pick = async (id: string, k: number) => {
    if (!q.can(id)) return
    if (odd ? k !== r.hole : id !== r.ans) { naming.current++; setHop(-1); q.wrong(id, [nm(id)]); return }
    naming.current++; const hit = q.right(); setStand(LEN); setPut(true); setHop(r.hole); sfx.boing()
    await Promise.all([talk([nm(odd ? r.right! : r.ans)], q.alive, true), sleep(1200)]); if (q.alive()) onNext(hit)
  }
  const glow = (k: number) => (q.hint && k === r.hole ? '' : undefined)
  return <>
    <TrackBg track={r.track} />
    <div className={css.field} data-odd={odd ? '' : undefined}>
      <div className={css.row}>
        {r.seq.map((id, k) => { const show = k === r.hole && put ? (odd ? r.right! : r.ans) : id, p = { className: css.stand, 'data-in': k < stand ? '' : undefined, 'data-hop': hop === k ? '' : undefined }
          return odd ? <Tap key={k} {...p} data-paced="" data-opt={k} data-ok={k === r.hole ? '' : undefined} data-wait={q.shut ? '' : undefined} data-hint={glow(k)} aria-label={animal(id).ko} onTap={() => void pick(id, k)}><PalPic id={show} /><Name id={show} /></Tap>
            : <span key={k} {...p}>{k === r.hole && !put ? <i className={css.hole} data-keep-anim="">?</i> : <><PalPic id={show} /><Name id={show} /></>}</span> })}
      </div>
    </div>
    {!odd && <div className={css.opts} data-n={r.opts.length} data-shut={q.shut ? '' : undefined}>{q.mix(r.opts).map((id) => <Tap key={id} className={css.opt} data-paced="" data-opt={id} data-ok={id === r.ans ? '' : undefined} data-hint={q.hint && id === r.ans ? '' : undefined} aria-label={q.shut ? '카드' : animal(id).ko} onTap={() => void pick(id, -1)}><PalPic id={id} /><Name id={id} big /></Tap>)}</div>}
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done && !q.shut) void call(true) }} />
  </>
}
/** 마지막 한 번: 흔들흔들 다리. 널빤지가 모자라면(fall) 차례로 풍덩 빠져 헤엄쳐 나옴 */
function Bridge({ n, ids, get, fall, onDone }: { n: number; ids: string[]; get: (id: string) => Promise<Sheet>; fall: boolean; onDone: () => void }) {
  const done = useRef(onDone); done.current = onDone
  useEffect(() => {
    if (!fall) return
    const t = [1250, 1850, 2450].map((ms) => setTimeout(() => sfx.water(), ms)), e = setTimeout(() => done.current(), 4700)
    return () => { t.forEach(clearTimeout); clearTimeout(e) }
  }, [fall])
  return <div className={css.river}>
    <div className={css.bank} /><div className={css.bank} data-r="" />
    <div className={css.deck} data-sway={fall ? undefined : ''}>{Array.from({ length: MARCH_N }, (_, k) => <i key={k} data-on={k >= MARCH_N - n ? '' : undefined} />)}</div>
    {fall ? ids.slice(0, 3).map((id, k) => <span key={k} className={css.faller} style={{ '--gx': `${18 + (3.5 - n) * 16}vw`, animationDelay: `${k * 0.6}s` } as CSSProperties}><PalPic id={id} face="wow" /><Pic e="💦" /></span>)
      : <div className={css.field}><div className={css.row} data-walk="">{ids.map((_, k) => <span key={k} className={css.stand} />)}</div><Parade ids={ids} get={get} cross onDone={() => done.current()} /></div>}
  </div>
}
/** 모두 왼쪽으로 걸어 나감 (캔버스 하나, 그림을 뒤집어 왼쪽을 봄) */
function Parade({ ids, get, cross, onDone }: { ids: string[]; get: (id: string) => Promise<Sheet>; /** 오른쪽 밖에서 들어와 다리를 건넘 */ cross?: boolean; onDone?: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, r = c.getBoundingClientRect(), D = Math.min(1.5, devicePixelRatio || 1), cx = c.getContext('2d')!
    c.width = r.width * D; c.height = r.height * D
    let over = false, raf = 0, t = 0, last = 0, beat = 0, sh: Sheet[] | null = null
    void Promise.all(ids.map(get)).then((l) => { sh = l })
    const el = c.parentElement!.querySelector<HTMLElement>('[data-walk] > span')!, A = el.offsetWidth, x0 = cross ? r.width : el.getBoundingClientRect().left - r.left, top = el.getBoundingClientRect().top - r.top
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!sh || isHeld()) return
      t += dt; if (t >= beat) { sfx.stamp(); beat += 0.42 }
      if (cross && t > 5 && !over) { over = true; onDone?.() }
      const go = cross ? (r.width + A * LEN) * Math.min(1, t / 5) : (r.width + A) * Math.pow(Math.min(1, t / 2.5), 1.25), z = (A * 400) / 280
      cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, r.width, r.height)
      sh.forEach((s, k) => {
        const x = x0 + k * A * STEP - go + A / 2; if (x < -A || !s.canvas.width) return
        const f = Math.floor(((t * 1000) / s.ms + k * 0.13) * s.n) % s.n
        cx.save(); cx.translate(x, top - (54 * A) / 280 - Math.abs(Math.sin(t * 7.5 + k)) * 6); cx.scale(-1, 1); cx.drawImage(s.canvas, f * s.size, 0, s.size, s.size, -z / 2, 0, z, z); cx.restore()
      })
      c.dataset.on = ''
    }
    raf = requestAnimationFrame(loop)
    /* 그림을 못 받아도 멈추지 않게 */
    const late = cross ? setTimeout(() => { if (!over) { over = true; onDone?.() } }, 12000) : 0
    return () => { clearTimeout(late); cancelAnimationFrame(raf); c.width = c.height = 0 }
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
      <div className={css.row} data-walk={walk ? '' : undefined}>{Array.from({ length: LEN }, (_, k) => <span key={k} className={css.stand} data-in="" data-hop={line.length - 1 === k ? '' : undefined}>{line[k] ? <><PalPic id={line[k]} /><Name id={line[k]} /></> : <i className={css.hole} data-dim={k > 2 || !ready ? '' : undefined} />}</span>)}</div>
      {walk && <Parade ids={line} get={sheets.get} />}
    </div>
    <div className={css.opts}>{(ready ? two : cards).map((id) => <Tap key={id} className={css.opt} data-opt={id} data-free="" data-hint={two.includes(id) && !ready ? '' : undefined} aria-label={animal(id).ko} onTap={() => void tap(id)}><PalPic id={id} /><Name id={id} big /></Tap>)}</div>
    <ListenButton onTap={() => { if (!busy.current) void ask(true) }} />
  </>
}
