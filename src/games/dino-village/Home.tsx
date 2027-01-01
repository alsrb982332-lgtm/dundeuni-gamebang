import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { P, type PairId } from './lines'
import { sayPair } from './pair'
import { clampStage, heroes, koFirst, makeHome, PLACE_PIC, ROUND, type HomeQ, type Road } from './rules'
import { lastHeroes, setLast } from './store'
import { calm, Dino, DinoStill, Done, Hand, Listen, PairText, press, sleep, Stars, useAsk, useDemo, useFinish, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 4-4: 아기 공룡아, 집에 가자 — 갈림길에서 말을 듣고 길을 누름. 다섯 번 가면 엄마 (엄마와 아기는 같은 공룡, 크기만 다름) */
const AT: Record<Road['dir'], [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
export default function Home({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive()
  const qs = useMemo(() => makeHome(stage, (pool, n) => nextItems('en', n, { pool, game: 'dv-home' })), []) // eslint-disable-line react-hooks/exhaustive-deps
  const baby = useMemo(() => { const [d] = heroes(1, lastHeroes('home')); setLast('home', [d]); return d }, [])
  const [i, setI] = useState(0), { fin, finish } = useFinish()
  if (fin) return <Done who={baby} onAgain={onAgain} onExit={onExit} />
  return <div className={css.room} data-dv="home" data-i={i}><Stars n={ROUND} at={i} /><Cross key={i} i={i} q={qs[i]} next={qs[i + 1]} baby={baby} live={live} onDone={() => { if (i + 1 >= ROUND) finish(); else setI(i + 1) }} /></div>
}
function Cross({ i, q, next, baby, live, onDone }: { i: number; q: HomeQ; next?: HomeQ; baby: number; live: () => boolean; onDone: () => void }) {
  const d = useWalker(), me = useRef<HTMLDivElement>(null), [mom, setMom] = useState<Road['dir'] | null>(null), last = i === ROUND - 1, once = useRef(false)
  const ask = useAsk({ k: 'w' + i, say: q.say, koFirst: koFirst(i), active: true, game: 'home', lead: i === 0 ? ['w.start'] : undefined, skill: q.skill, item: q.item, next: [next?.say, last ? 'w.mom' : undefined] })
  const demo = useDemo('home', ask.done || i > 0)
  useEffect(() => { void d.w.act('nod') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  /** 그 길 쪽으로 (part = 얼마나) 갔다가 — back 이면 돌아옴 */
  const walk = async (dir: Road['dir'], part: number, ms: number, back = false) => {
    const el = me.current; if (!el) return
    const box = el.parentElement!.getBoundingClientRect(), [x, y] = AT[dir], to = `translate(${x * box.width * 0.33 * part}px,${y * box.height * 0.32 * part}px)`
    d.w.face(x < 0); void d.w.act('walk')
    if (!back) el.style.transform = to
    if (calm() || !el.animate) { await sleep(300); return }
    el.animate(back ? [{ transform: 'none' }, { transform: to, offset: 0.4 }, { transform: to, offset: 0.6 }, { transform: 'none' }] : [{ transform: 'none' }, { transform: to }], { duration: ms, easing: 'linear' })
    await sleep(ms)
  }
  const pick = async (r: Road) => {
    if (!ask.can(r.id)) return
    if (r.id !== q.ans) { ask.wrong(r.id, () => press(r.name)); void walk(r.dir, 0.3, 1100, true).then(() => { if (live()) void d.w.act('tilt') }); return }
    if (once.current) return
    once.current = true; ask.right(); sfx.pop()
    if (last) setMom(r.dir)
    const said = press(r.name); await walk(r.dir, last ? 0.62 : 1, 1200)
    await said
    if (!live()) return
    if (last) { sfx.sparkle(); d.w.rest('smile'); void d.w.act('laugh'); await sayPair('w.mom'); if (!live()) return; await sleep(300) }
    if (live()) onDone()
  }
  return <>
    <div className={css.cross} data-locked={ask.lock ? '' : undefined}>
      {q.roads.map((r) => <i key={'p' + r.id} className={css.path} data-dir={r.dir} />)}
      {q.roads.map((r) => (
        <Tap key={r.id} className={css.road} data-dir={r.dir} data-paced="" data-opt={r.id} data-ok={r.id === q.ans ? '' : undefined} data-off={ask.off.has(r.id) ? '' : undefined} data-hint={ask.hint && r.id === q.ans ? '' : undefined} data-right={ask.done && r.id === q.ans ? '' : undefined} aria-label={P[r.name as PairId][1]} onTap={() => void pick(r)}>
          {mom === r.dir ? <DinoStill no={baby} cell={4} className={css.mom} style={{ transform: r.dir === 'right' || r.dir === 'up' ? 'scaleX(-1)' : undefined }} />
            : r.place ? <span className={css.place} data-size={r.size} data-color={r.color}><Pic e={PLACE_PIC[r.place]} /></span> : <span className={css.place} data-plain=""><Pic e={['🌿', '🌿', '🌿', '🌿'][0]} /></span>}
          {mom !== r.dir && <Arrow dir={r.dir} />}
          {demo && r.id === q.ans && !ask.lock && <Hand />}
        </Tap>
      ))}
      <div ref={me} className={css.babyBox}><Dino no={baby} walker={d} className={css.baby} /></div>
    </div>
    <PairText />
    <Listen q={ask} />
  </>
}
const Arrow = ({ dir }: { dir: Road['dir'] }) => <svg viewBox="0 0 100 100" className={css.arrow} data-dir={dir} data-raw="" aria-hidden="true"><path d="M50 12 L86 54 L64 54 L64 88 L36 88 L36 54 L14 54 Z" fill="#fff" stroke="#E58F3E" strokeWidth="8" strokeLinejoin="round" /></svg>
