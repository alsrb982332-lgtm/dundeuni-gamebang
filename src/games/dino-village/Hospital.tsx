import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { P, type PairId } from './lines'
import { sayPair } from './pair'
import { clampStage, koFirst, makeHospital, ROUND, TOOL_PIC, type HospitalQ } from './rules'
import { lastHeroes, markHelped, setLast } from './store'
import { Cards, Dino, Done, Listen, PairText, press, Stars, useAsk, useDemo, useFinish, useFly, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 4-1: 공룡 병원 — 아픈 공룡이 걸어 들어와 말하면 알맞은 것을 골라 줌 → 기운이 나서 웃음 */
export default function Hospital({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive()
  const qs = useMemo(() => { const l = makeHospital(stage, lastHeroes('hospital'), (pool, n) => nextItems('en', n, { pool, game: 'dv-hospital' })); setLast('hospital', l.map((q) => q.dino)); return l }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), { fin, finish } = useFinish(), q = qs[i]
  if (fin) return <Done who={qs[ROUND - 1].dino} onAgain={onAgain} onExit={onExit} />
  return <div className={css.room} data-dv="hospital" data-i={i}><Stars n={ROUND} at={i} /><One key={i} i={i} q={q} next={qs[i + 1]} stage={stage} live={live} onDone={() => { if (i + 1 >= ROUND) finish(); else setI(i + 1) }} /></div>
}
function One({ i, q, next, stage, live, onDone }: { i: number; q: HospitalQ; next?: HospitalQ; stage: number; live: () => boolean; onDone: () => void }) {
  const [here, setHere] = useState(false), [well, setWell] = useState(false), d = useWalker(), fly = useFly()
  const ask = useAsk({ k: 'h' + i, say: q.say, koFirst: koFirst(i), active: here, game: 'hospital', lead: i === 0 ? ['h.start'] : undefined, skill: q.skill, item: q.item, next: [q.ans, 'thanks', next?.say] })
  const demo = useDemo('hospital', ask.done || i > 0), once = useRef(false)
  useEffect(() => { d.w.rest('cry'); void d.w.to(0, 1100, -2.2).then(() => { if (live()) { setHere(true); void d.w.act('cry') } }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (t: HospitalQ['ans'], el: HTMLElement) => {
    if (t !== q.ans) { ask.wrong(t, () => press(t as PairId)); return }
    if (once.current) return
    once.current = true; ask.right(); sfx.pop()
    const said = press(t as PairId)
    await fly.go(<Pic e={TOOL_PIC[t]} />, el, d.w.el())
    if (!live()) return
    const food = ['water', 'leaves', 'meat', 'fish'].includes(t)
    if (food) sfx.nyam(); else sfx.sparkle()
    d.w.rest(t === 'bed' ? 'sleep' : 'smile'); setWell(true); markHelped(q.dino)
    void d.w.act(food ? 'eat' : 'nod'); await said
    if (!live()) return
    d.w.rest('smile'); void d.w.act('laugh')
    await sayPair(i % 2 ? 'better' : 'thanks')
    if (!live()) return
    await d.w.to(3, 800); if (live()) onDone()
  }
  return <>
    <div className={css.stage}>
      <SceneBg scene={i % 2 ? 'field' : 'volcano'} />
      <div className={css.pale} data-well={well ? '' : undefined} />
      <PairText bubble pic={stage === 1 ? TOOL_PIC[q.ans] : undefined} />
      <Dino no={q.dino} walker={d} className={css.patient}>{q.ans === 'bandage' && !well && <span className={css.aid}><Pic e="🩹" /></span>}</Dino>
    </div>
    <Cards q={ask} opts={q.opts} ans={q.ans} demo={demo} onPick={(t, el) => void pick(t, el)} label={(t) => P[t as PairId][1]} draw={(t) => <><Pic e={TOOL_PIC[t]} className={css.optPic} />{stage === 4 && <b lang="en">{P[t as PairId][0].replace('!', '')}</b>}</>} />
    <Listen q={ask} />
    {fly.node}
  </>
}
