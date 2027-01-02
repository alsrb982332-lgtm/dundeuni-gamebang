import { enOf } from '../../shared/spell'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import { BabyStage } from '../../shared/baby/BabyStage'
import { useIdle } from '../../shared/baby/useIdle'
import { Actor } from '../../shared/actor/Actor'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { Finish } from '../../shared/learn/Quiz'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { createStore, pick, shuffle, sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { FEELS, heartRound, type Feel } from './baby'
import { addStar, moveLegacyStars } from './progress'
import css from './baby-heart.module.css'

/* 17차 D-7 아기 마음 날씨 (동생 방): 친구 마음 · 표정 놀이 · 풍선 숨쉬기. 별 스티커는 예전과 같은 칸에 이어서 모음 */
const babyHeart = createStore<{ version: 1; good: number }>('babyHeart', { version: 1, good: 0 })
type S = 'home' | 'heart' | 'face' | 'breathe'
export default function BabyHeart(_: GameProps) {
  const [scr, setScr] = useState<S>('home')
  const [run, setRun] = useState(0)
  useEffect(() => { moveLegacyStars() }, [])
  const home = () => { stopVoice(); setScr('home') }
  const P = { onAgain: () => setRun((r) => r + 1), onExit: home }
  if (scr !== 'home') return <>{scr === 'heart' ? <Hearts key={run} {...P} /> : scr === 'face' ? <Faces key={run} {...P} /> : <Balloon key={run} {...P} />}<BackButton onTap={home} /></>
  return <BabyMenu title="마음 날씨" who="maeumi" intro="bh_hi" items={[
    { id: 'heart', name: '친구 마음', art: <CardPics e={['🐰', '😢']} /> },
    { id: 'face', name: '표정 놀이', art: <CardPics e={['😄', '😢']} /> },
    { id: 'breathe', name: '풍선 후~', art: <CardPics e={['🎈']} /> },
  ]} onOpen={(id) => { noteUse('maeum-nalssi', 'baby-' + id, { heart: '친구 마음', face: '표정 놀이', breathe: '풍선 숨쉬기' }[id]!); setRun((r) => r + 1); setScr(id as S) }} />
}

const FeelCard = ({ f, on, glow, point, no }: { f: Feel; on: () => void; glow?: boolean; point?: boolean; no?: boolean }) => (
  <Tap className={[css.card, glow ? css.glow : '', no ? css.no : ''].join(' ')} data-opt="" data-hear="" aria-label={FEELS[f].name} onTap={on}>
    <Pic e={FEELS[f].face} className={css.face} /><span className={css.name}>{FEELS[f].name} <small lang="en">{enOf(FEELS[f].name)}</small></span>
    {point && <Pic e="👆" className={css.finger} />}
  </Tap>
)

/** 고르기 한 문제의 공통 규칙: 틀리면 고른 것 이름 + 맞는 것이 통통, 두 번 틀리면 같이 누르기 */
function usePick(ans: Feel, onRight: (first: boolean) => void) {
  const alive = useAlive()
  const [glow, setGlow] = useState(false)
  const [no, setNo] = useState<Feel | null>(null)
  const miss = useRef(0), busy = useRef(false)
  const choose = async (f: Feel) => {
    if (busy.current) return
    stopVoice()
    if (f === ans) { busy.current = true; onRight(miss.current === 0); return }
    miss.current++; sfx.boing(); setGlow(false); setNo(f)
    if (miss.current >= 2) busy.current = true
    await sayText(FEELS[f].name + '!'); if (!alive()) return
    setNo(null); setGlow(true)
    if (miss.current < 2) return
    void say('bb_together'); await sleep(1500); if (alive()) onRight(false)
  }
  return { choose, glow, no }
}

function Hearts({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  const items = useMemo(() => heartRound(babyHeart.get().good), [])
  const [i, setI] = useState(0)
  if (i >= items.length) return <Finish onAgain={onAgain} onExit={onExit} />
  return <Heart key={i} it={items[i]} onDone={() => { if (i + 1 >= items.length) addStar('dong'); setI(i + 1) }} />
}
function Heart({ it, onDone }: { it: ReturnType<typeof heartRound>[number]; onDone: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const F = FEELS[it.scn.feel]
  const [st, setSt] = useState<'ask' | 'same' | 'hug' | 'ok'>('ask')
  const ask = async () => { await sayText(it.scn.say); if (alive()) void say('bh_ask') }
  useEffect(() => { const t = setTimeout(() => void ask(), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const end = async (line: string) => {
    setSt('ok'); complete({ type: 'hearts', sound: 'clap' }); void say(line)
    await sleep(2400); if (alive()) onDone()
  }
  const { choose, glow, no } = usePick(it.scn.feel, async (first) => {
    if (first) babyHeart.set((s) => ({ ...s, good: s.good + 1 }))
    setSt('same'); sfx.ding()
    await sayText(F.right); await sleep(500); if (!alive()) return
    if (it.scn.feel === 'happy') { void end('bh_yay'); return }
    setSt('hug'); void say('bh_hug')
  })
  const hug = () => { if (st === 'hug') { stopVoice(); sfx.sparkle(); void end('bh_thanks') } }
  const idle = useIdle((k) => { if (k === 1) void (st === 'hug' ? say('bh_hug') : ask()) }, [st], st === 'ask' || st === 'hug')
  const ok = st === 'ok'
  return (
    <BabyStage scene="room" onListen={() => { stopVoice(); void (st === 'hug' ? say('bh_hug') : ask()) }} wiggle={idle === 1} stage={
      <div className={css.stage}>
        <div className={css.who}><Actor key={ok ? 'ok' : 'a'} who={it.who} onTap="none" rest={ok ? 'smile' : F.rest} play={ok ? 'laugh' : F.act} style={{ width: '100%', height: '100%' }} /></div>
        {!ok && <Pic e={it.scn.prop} className={css.prop} />}
        {/* 고른 기분을 마음이가 따라 함 */}
        {st !== 'ask' && <div className={css.mimic}><Actor key={st} who="maeumi" onTap="none" rest={ok ? 'smile' : F.rest} play={ok ? 'cheer' : F.act} style={{ width: '100%', height: '100%' }} /></div>}
        {ok && <Pic e="💛" className={css.heart} />}
      </div>}>
      {st === 'ask' ? it.opts.map((f) => <FeelCard key={f} f={f} on={() => void choose(f)} glow={glow && f === it.scn.feel} no={no === f} point={idle === 2 && f === it.scn.feel} />)
        : st === 'hug' ? <Tap className={[css.card, css.glow].join(' ')} data-opt="" data-hear="" aria-label="안아 줘" onTap={hug}><Pic e="🤗" className={css.face} /><span className={css.name}>안아 줘 <small lang="en">{enOf('안아 줘')}</small></span>{idle === 2 && <Pic e="👆" className={css.finger} />}</Tap> : <span className={css.hold} />}
    </BabyStage>
  )
}

function Faces({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  const list = useMemo<Feel[]>(() => { const g = babyHeart.get().good; return shuffle<Feel>(['happy', 'sad', g >= 6 ? 'scared' : pick<Feel>(['happy', 'sad'])]) }, [])
  const [i, setI] = useState(0)
  if (i >= list.length) return <Finish onAgain={onAgain} onExit={onExit} />
  return <Face key={i} f={list[i]} onDone={() => setI(i + 1)} />
}
function Face({ f, onDone }: { f: Feel; onDone: () => void }) {
  const alive = useAlive()
  const opts = useMemo<Feel[]>(() => shuffle([f, f === 'happy' ? 'sad' : 'happy']), [f])
  const [ok, setOk] = useState(false)
  useEffect(() => { const t = setTimeout(() => void say('bh_face'), 350); return () => clearTimeout(t) }, [])
  const { choose, glow, no } = usePick(f, async () => {
    setOk(true); sfx.ding(); celebrate('stars')
    await sayText(FEELS[f].right); await sleep(700); if (alive()) onDone()
  })
  const idle = useIdle((k) => { if (k === 1) void say('bh_face') }, [ok], !ok)
  return (
    <BabyStage scene="field" onListen={() => { stopVoice(); void say('bh_face') }} wiggle={idle === 1} stage={
      <div className={css.stage}><div className={css.whoBig}><Actor key={ok ? 1 : 0} who="maeumi" onTap="none" rest={FEELS[f].rest} play={FEELS[f].act} style={{ width: '100%', height: '100%' }} /></div></div>}>
      {opts.map((x) => <FeelCard key={x} f={x} on={() => void choose(x)} glow={(glow || ok) && x === f} no={no === x} point={idle === 2 && x === f} />)}
    </BabyStage>
  )
}

/** 풍선 숨쉬기 3번: 저절로 흐르고, 풍선을 누르면 반짝 (누르지 않아도 끝까지) */
function Balloon({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const [big, setBig] = useState(false)
  const [fin, setFin] = useState(false)
  useEffect(() => {
    let gone = false
    void (async () => {
      await sleep(400); if (gone) return
      await say('br_hi'); if (gone) return
      for (let i = 0; i < 3; i++) for (const b of [true, false]) { setBig(b); void say(b ? 'br_in' : 'br_out'); await sleep(3200); if (gone) return }
      complete({ type: 'stars' }); await say('br_done'); await sleep(500)
      if (!gone && alive()) setFin(true)
    })()
    return () => { gone = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  return (
    <BabyStage scene="field" stage={
      <div className={css.stage}>
        <Tap className={css.balloon} aria-label="풍선" onTap={(e) => { sfx.pop(); celebrate('sparkle', { origin: e?.currentTarget as Element }) }}><Pic e="🎈" className={[css.bal, big ? css.big : ''].join(' ')} /></Tap>
        <div className={css.mimic}><Actor key={big ? 1 : 0} who="maeumi" onTap="none" rest={big ? 'basic' : 'smile'} play="nod" style={{ width: '100%', height: '100%' }} /></div>
      </div>} />
  )
}
