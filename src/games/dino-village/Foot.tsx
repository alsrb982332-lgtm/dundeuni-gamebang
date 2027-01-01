import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { roarSound } from '../../shared/actor/react'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { FootPrint, PRINT } from './art'
import type { PairId } from './lines'
import { canPress, sayName, sayPair } from './pair'
import { clampStage, footOf, koFirst, makeFoot, ROUND, type FootQ } from './rules'
import { lastHeroes, setLast } from './store'
import { Cards, Dino, DinoStill, Done, Listen, PairText, press, sleep, Stars, useAsk, useDemo, useFinish, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 4-2: 누구 발자국? — 생김새를 듣고 발자국 주인을 찾음. 세 번째 문제 뒤에 발자국 세기 한 번 */
export default function Foot({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive()
  const qs = useMemo(() => { const l = makeFoot(stage, lastHeroes('foot'), (pool, n) => nextItems('en', n, { pool, game: 'dv-foot' })); setLast('foot', [l[ROUND - 1].ans]); return l }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), [count, setCount] = useState(false), { fin, finish } = useFinish(), q = qs[i]
  const next = () => { setCount(false); if (i + 1 >= ROUND) finish(); else setI(i + 1) }
  if (fin) return <Done who={qs[ROUND - 1].ans} onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.room} data-dv="foot" data-i={i} data-mode={count ? 'count' : 'play'}><Stars n={ROUND} at={i} />
      {count ? <Count n={q.count} kind={PRINT[q.ans]} live={live} onDone={next} /> : <One key={i} i={i} q={q} next={qs[i + 1]} stage={stage} live={live} onDone={() => { if (q.count) setCount(true); else next() }} />}
    </div>
  )
}
/** 그 공룡의 생김새 짝 (1단계는 크고 작음) */
const nameOf = (q: FootQ, no: number, stage: number): PairId => (stage === 1 ? (q.size[no] === 1 ? 'big' : 'little') : (`f.${footOf(no).key}` as PairId))
function One({ i, q, next, stage, live, onDone }: { i: number; q: FootQ; next?: FootQ; stage: number; live: () => boolean; onDone: () => void }) {
  const [steps, setSteps] = useState(0), [come, setCome] = useState(false), d = useWalker(), once = useRef(false)
  const ask = useAsk({ k: 's' + i, say: q.say, koFirst: koFirst(i), active: steps >= (i === 0 ? 1 : 3), game: 'foot', lead: i === 0 ? ['f.stomp', 'f.who'] : undefined, skill: q.skill, item: q.item, next: ['f.me', nameOf(q, q.ans, stage), next?.say] })
  const demo = useDemo('foot', ask.done || i > 0)
  useEffect(() => { const t = [1, 2, 3].map((n) => setTimeout(() => { setSteps(n); sfx.stamp() }, i === 0 ? n * 420 : n * 160)); return () => t.forEach(clearTimeout) }, [i])
  const pick = async (no: number) => {
    if (no !== q.ans) { ask.wrong(String(no), () => press(nameOf(q, no, stage))); return }
    if (once.current) return
    once.current = true; ask.right(); sfx.pop(); setCome(true)
    const first = press(nameOf(q, no, stage))
    await sleep(40); await d.w.to(0, 1100, -2.6); await first; if (!live()) return
    void d.w.act('roar'); void roarSound(null, `dino:${no}`, false); await sleep(900)
    await sayPair('f.me'); if (!live()) return
    await sayName(footOf(no).name); if (!live()) return
    void d.w.act('laugh'); await sleep(350); if (live()) onDone()
  }
  const z = stage === 1 && q.size[q.ans] !== 1 ? 0.6 : 1
  return <>
    <div className={css.stage} data-sand="">
      <SceneBg scene="volcano" />
      <div className={css.prints}>{[0, 1, 2].map((n) => <span key={n} data-in={n < steps ? '' : undefined} style={{ transform: `rotate(90deg) scale(${z})` }}><FootPrint kind={PRINT[q.ans]} /></span>)}</div>
      <PairText />
      {come && <Dino no={q.ans} walker={d} className={css.owner} style={{ transform: 'translateX(-260%)', ...(z < 1 ? { width: '26%', height: '30%' } : {}) }} />}
    </div>
    <Cards q={ask} opts={q.opts} ans={q.ans} demo={demo} onPick={(n) => void pick(n)} label={(n) => footOf(n).name} draw={(n) => <span className={css.still} style={q.size[n] ? { transform: `scale(${q.size[n]})` } : undefined}><DinoStill no={n} /></span>} />
    <Listen q={ask} />
  </>
}
/** 발자국 세기: 하나씩 누르면 「One! 하나!」 (답을 고르지 않음) */
function Count({ n, kind, live, onDone }: { n: number; kind: keyof typeof PK; live: () => boolean; onDone: () => void }) {
  const [hit, setHit] = useState<number[]>([]), busy = useRef(false)
  const tap = async (k: number) => {
    if (busy.current || hit.includes(k) || !canPress()) return
    const l = [...hit, k]; setHit(l); sfx.stamp(); busy.current = l.length === n
    const said = press(`n${l.length}` as PairId)
    if (l.length < n) return
    await said; await sleep(300); if (live()) onDone()
  }
  return <div className={css.countBox} data-sand=""><SceneBg scene="volcano" /><PairText />
    <div className={css.countRow} data-n={n}>{Array.from({ length: n }, (_, k) => <Tap key={k} className={css.print} data-opt={'p' + k} data-free={hit.includes(k) ? undefined : ''} data-hit={hit.includes(k) ? '' : undefined} aria-label={'발자국 ' + (k + 1)} onTap={() => void tap(k)}><FootPrint kind={kind} />{hit.includes(k) && <b>{hit.indexOf(k) + 1}</b>}{!hit.length && k === 0 && <span className={css.hand}><Pic e="👆" /></span>}</Tap>)}</div>
  </div>
}
const PK = { sharp3: 1, blunt3: 1, round: 1, hoof: 1 }
