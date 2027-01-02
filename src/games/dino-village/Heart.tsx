import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { areaStage } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { P, type PairId } from './lines'
import { sayPair } from './pair'
import { clampStage, DEED_PIC, deedMiss, FEEL, heroes, koFirst, makeHeart, type Deed, type Feel, type HeartQ } from './rules'
import { lastHeroes, setLast } from './store'
import { Cap, Cards, Dino, DinoStill, Done, Listen, PairText, press, sleep, Stars, useAsk, useDemo, useFinish, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 5-1: 공룡 마음 날씨 — 장면(우리말 먼저) → 마음 고르기(기록 안 함) → 도와주기 → 해가 뜸. 한 판 = 장면 3개 */
/** 마음마다 보여 줄 동작 칸 (1 눈 감기 · 2 깜짝 · 3 포효 · 4 활짝 · 5 울기) */
const CELL: Record<Feel, number> = { 'm.happy': 4, 'm.sad': 5, 'm.angry': 3, 'm.scared': 1, 'm.surprised': 2 }
const REST = { 'm.happy': 'smile', 'm.sad': 'cry', 'm.angry': 'basic', 'm.scared': 'sleep', 'm.surprised': 'basic' } as const
/** 처음부터 친구가 옆에 있는 장면 (친구가 놀러 옴 · 장난감을 가져감 · 새치기) */
const WITH = ['m.s.friend', 'm.s.toy', 'm.s.line']
export default function Heart({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive(), qs = useMemo(() => makeHeart(stage), []) // eslint-disable-line react-hooks/exhaustive-deps
  const who = useMemo(() => { const l = heroes(4, lastHeroes('heart')); setLast('heart', l.slice(0, 3)); return l }, [])
  const [i, setI] = useState(0), { fin, finish } = useFinish()
  if (fin) return <Done who={who[0]} onAgain={onAgain} onExit={onExit} />
  return <div className={css.room} data-dv="heart" data-i={i}><Stars n={3} at={i} /><Scene key={i} i={i} q={qs[i]} hero={who[i]} pal={who[3]} stage={stage} live={live} onDone={() => { if (i + 1 >= qs.length) finish(); else setI(i + 1) }} /></div>
}
function Scene({ i, q, hero, pal, stage, live, onDone }: { i: number; q: HeartQ; hero: number; pal: number; stage: number; live: () => boolean; onDone: () => void }) {
  const { scene } = q, [step, setStep] = useState<'feel' | 'deed'>('feel'), [sun, setSun] = useState(scene.feel === 'm.happy'), [knew, setKnew] = useState(false), [friend, setFriend] = useState(WITH.includes(scene.say)), [given, setGiven] = useState(false)
  const d = useWalker(), f = useWalker(), deed = step === 'deed', k = i * 2 + (deed ? 1 : 0), once = useRef('')
  const ask = useAsk(deed
    ? { k: 'd' + i, say: scene.good, koFirst: koFirst(k), active: true, game: 'heart', skill: 'en.word.listen', item: P[scene.good][0].toLowerCase().replace(/[^a-z ]/g, ''), next: ['m.sunny'] }
    : { k: 'f' + i, say: 'm.how', koFirst: koFirst(k), active: true, game: 'heart', lead: stage === 4 ? [scene.say, scene.feel] : [scene.say], leadKo: true, item: scene.feel.slice(2), next: [scene.feel, scene.good] })
  const demo = useDemo('heart', ask.done || k > 0)
  useEffect(() => { void d.w.act(scene.feel === 'm.happy' ? 'cheer' : scene.feel === 'm.surprised' ? 'surprise' : scene.feel === 'm.angry' ? 'no' : 'tilt'); if (friend) { f.w.face(true); f.w.rest(scene.say === 'm.s.friend' ? 'smile' : 'basic') } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const feel = async (x: Feel) => {
    if (x !== scene.feel) { ask.wrong(x, () => press(x)); return }
    if (once.current) return
    once.current = 'feel'; ask.right(); setKnew(true); sfx.pop()
    d.w.rest(REST[x]); void d.w.act(x === 'm.happy' ? 'laugh' : x === 'm.sad' ? 'cry' : x === 'm.angry' ? 'roar' : x === 'm.scared' ? 'no' : 'surprise')
    await press(x); if (live()) setStep('deed')
  }
  const help = async (x: Deed) => {
    if (x !== scene.good) { ask.wrong(x, () => press(deedMiss(scene))); return }
    if (once.current === 'deed') return
    once.current = 'deed'; ask.right(); sfx.pop()
    const said = press(x as PairId)
    if (!friend) { setFriend(true); await sleep(30); f.w.face(true); void f.w.to(0, 900, 1.8) } else void f.w.act('nod')
    await sleep(700); if (!live()) return
    setGiven(true); if (x === 'm.a.clap') sfx.clap(); else sfx.sparkle()
    await said; if (!live()) return
    setSun(true); d.w.rest('smile'); f.w.rest('smile'); void d.w.act('laugh'); void f.w.act('cheer')
    await sayPair(scene.feel === 'm.happy' ? 'wow' : 'm.sunny'); await sleep(250); if (live()) onDone()
  }
  const dark = scene.say === 'm.s.dark' || scene.say === 'm.s.thunder'
  return <>
    <div className={css.stage}>
      <SceneBg scene={scene.say === 'm.s.dark' ? 'room' : 'field'} />
      <div className={css.gray} data-dark={dark ? '' : undefined} data-sun={sun ? '' : undefined} />
      <PairText />
      <span key={sun ? 's' : 'w'} className={css.weather}><Pic e={sun ? '☀️' : knew ? FEEL[scene.feel].weather : '☁️'} /></span>
      <Dino no={hero} walker={d} className={css.hero} />
      {!(scene.pic === 'dino') && <span className={css.thing} data-at={given ? 'mid' : WITH.includes(scene.say) ? 'pal' : scene.say === 'm.s.balloon' ? 'up' : 'down'}><Pic e={given ? DEED_PIC[scene.good] : scene.pic} /></span>}
      {given && scene.pic === 'dino' && <span className={css.thing} data-at="mid"><Pic e={DEED_PIC[scene.good]} /></span>}
      {friend && <Dino no={pal} walker={f} className={css.pal} />}
    </div>
    {deed ? <Cards q={ask} opts={q.deeds} ans={scene.good} onPick={(x) => void help(x)} label={(x) => P[x][1]} wide={stage > 2} draw={(x) => stage === 4 ? <><Word text={P[x][0]} big /><Pic e={DEED_PIC[x]} className={css.optTiny} /></> : <><Pic e={DEED_PIC[x]} className={css.optPic} /><Cap id={x} /></>} />
      : <Cards q={ask} opts={q.feels} ans={scene.feel} demo={demo} onPick={(x) => void feel(x)} label={(x) => P[x][1]} draw={(x) => stage === 4 ? <><Word text={P[x][0].replace("I'm ", '').replace('!', '')} big /><Pic e={FEEL[x].weather} className={css.optTiny} /></> : <span className={css.face}><Pic e={FEEL[x].weather} className={css.faceSky} /><DinoStill no={hero} cell={CELL[x]} className={css.faceDino} /><Word text={P[x][0].replace("I'm ", '').replace('!', '')} ko={P[x][1].replace('!', '')} /></span>} />}
    <Listen q={ask} />
  </>
}
const Word = ({ text, big, ko }: { text: string; big?: boolean; ko?: string }) => <b lang="en" data-big={big ? '' : undefined}>{text}{ko && <small lang="ko">{ko}</small>}</b>
