import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { WaitDun } from '../../shared/actor/Live'
import { guestsOf, type GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { SceneBg } from '../../shared/SceneBg'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { useSettings } from '../../shared/settings'
import { cry, crySound, cryWord, type Critter } from '../../shared/critters'
import type { Q } from '../../shared/learn/Quiz'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { sleep } from '../../shared/storage'
import { noteUse } from '../../parent/usage'
import { Round } from '../baby-play/Round'
import { todayTwo } from '../baby-play/todayTwo'
import { babyQuiz, CHOIR_PER, poolOf } from './logic'
import css from './sound.module.css'

/* 17차 D-4 동물 소리 놀이 (동생 방): 소리 맞히기(보기 2개·3문제·구별하기 쉬운 짝만) · 합창단(한 화면 6마리) · 아기 댄스파티 */
const AnimalRace = lazy(() => import('../animal-race')) /* 27번 */
const Peek = lazy(() => import('../playground/Peek')) /* 33번 2-7 */
const art = (c: Critter) => <Pic e={c.pic} />
export function BabySounds({ openGuest }: GameProps) {
  const [cur, setCur] = useState<string | null>(null)
  const app = useSettings()
  const doors = openGuest ? guestsOf('sound-quiz').filter((g) => !app.gamesOff.includes(g.id)) : []
  const back = () => { stopVoice(); setCur(null) }
  if (cur === 'animal') return <><Quiz onExit={back} /><BackButton onTap={back} /></>
  if (cur === 'choir') return <><Choir /><BackButton onTap={back} /></>
  if (cur === 'race') return <><Suspense fallback={<WaitDun />}><AnimalRace onExit={back} /></Suspense><BackButton onTap={back} /></>
  if (cur === 'peek') return <><Suspense fallback={<WaitDun />}><Peek /></Suspense><BackButton onTap={back} /></>
  const items = [{ id: 'animal', name: '누구 소리?', art: <CardPics e={['🐮', '🐥']} /> }, { id: 'choir', name: '동물 합창단', art: <CardPics e={['🐶', '🐱']} /> }, { id: 'race', name: '동물 달리기', art: <CardPics e={['🦁', '🐰']} /> }, { id: 'peek', name: '까꿍 숨바꼭질', art: <CardPics e={['🌳', '🐰']} /> }, ...doors.map((g) => ({ id: g.id, name: g.name, art: <CardPics e={['🎵']} /> }))]
  return <BabyMenu title="동물 소리 놀이" items={items} onOpen={(id) => {
    if (doors.some((g) => g.id === id)) { openGuest?.(id); return }
    noteUse('sound-quiz', id, id === 'animal' ? '동물 소리 맞히기' : id === 'race' ? '동물 달리기' : id === 'peek' ? '까꿍 숨바꼭질' : '동물 합창단'); setCur(id)
  }} />
}
function Quiz({ onExit }: { onExit: () => void }) {
  return <Round onExit={onExit} game="sound-quiz" make={() => babyQuiz(Math.random, 3, todayTwo()).map(({ answer, options }): Q => ({
    skill: 'sound', item: answer.id, noRecord: true, ask: () => cry(answer), ans: answer.id, cols: 2, nameOf: (id) => options.find((o) => o.id === id)!.ko,
    opts: options.map((c) => ({ id: c.id, label: c.ko, en: c.en, pic: art(c) })), after: () => sayText(answer.ko + '!'),
  }))} />
}
/** 합창단: 누르는 것이 놀이라 몇 번이든 소리가 남 */
function Choir() {
  const alive = useAlive()
  const complete = useComplete()
  const pool = useMemo(() => poolOf('choir').filter((c) => c.kind === 'animal'), [])
  const pages = Math.ceil(pool.length / CHOIR_PER)
  const [page, setPage] = useState(0)
  const [en, setEn] = useState(false)
  const [lit, setLit] = useState<Record<string, number>>({})
  const [singing, setSinging] = useState(false)
  const last = useRef(0)
  useEffect(() => { const t = setTimeout(() => void say('sq_choir'), 350); return () => clearTimeout(t) }, [])
  const hop = (id: string) => setLit((l) => ({ ...l, [id]: (l[id] ?? 0) + 1 }))
  const tap = async (c: Critter) => {
    if (singing) return
    const my = ++last.current
    hop(c.id); stopVoice(); crySound(c)
    await sleep(Math.min(c.ms, 700)); if (!alive() || my !== last.current) return
    void cryWord(c, en ? 'en' : 'ko')
  }
  const list = pool.slice(page * CHOIR_PER, page * CHOIR_PER + CHOIR_PER)
  const sing = async () => {
    if (singing) return
    setSinging(true); last.current++; stopVoice()
    for (const c of list) { if (!alive()) return; hop(c.id); crySound(c); await sleep(Math.min(c.ms, 700) + 120) }
    if (!alive()) return
    complete({ type: 'confetti', big: false, sound: 'clap' }); setSinging(false)
  }
  const turn = (d: number) => { sfx.pop(); stopVoice(); last.current++; setPage((p) => (p + d + pages) % pages) }
  return (
    <div className={babyCss.menu}>
      <SceneBg scene="field" />
      <div className={css.bTop}>
        <Tap className={css.bLang} aria-label={en ? '우리말로' : '영어로'} onTap={() => { const v = !en; setEn(v); sfx.pop(); void say(v ? 'sq_en' : 'sq_ko') }}><Pic e={en ? '🇰🇷' : '🔤'} /><b>{en ? '우리말' : '영어로'}</b></Tap>
      </div>
      <main className={css.bGrid}>
        {list.map((c) => (
          <Tap key={c.id} className={babyCss.card} aria-label={c.ko} data-choir="" onTap={() => void tap(c)}>
            <span key={lit[c.id] ?? 0} className={babyCss.cardArt + (lit[c.id] ? ' ' + css.bHop : '')}>{art(c)}</span><span className={babyCss.cardName}>{en ? c.en : c.ko} <small style={{ fontSize: 25, color: '#6B6480' }}>{en ? c.ko : c.en}</small></span>
          </Tap>
        ))}
      </main>
      <nav className={babyCss.pager}>
        <Tap className={babyCss.arrow} aria-label="앞 동물" onTap={() => turn(-1)}><Pic e="⬅️" className={babyCss.arrowPic} /></Tap>
        <Tap className={babyCss.arrow} aria-label="다 같이 노래" onTap={() => void sing()}><Pic e="🎵" className={babyCss.arrowPic} /></Tap>
        <Tap className={babyCss.arrow} aria-label="다음 동물" onTap={() => turn(1)}><Pic e="➡️" className={babyCss.arrowPic} /></Tap>
      </nav>
    </div>
  )
}
