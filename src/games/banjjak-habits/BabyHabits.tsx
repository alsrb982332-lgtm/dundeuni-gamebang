import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import { BabyStage } from '../../shared/baby/BabyStage'
import { useIdle } from '../../shared/baby/useIdle'
import { Actor } from '../../shared/actor/Actor'
import { Pic } from '../../shared/art/Pic'
import type { Scene } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { Finish, type Q } from '../../shared/learn/Quiz'
import { playSfx, sfx } from '../../shared/sfx'
import { shuffle, sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { Round } from '../baby-play/Round'
import { ACTS, babySteps, BINS, pic } from './baby'
import { HABITS, type Habit } from './data/habits'
import { isOn, moveLegacyStars, useProgress } from './progress'
import h from '../maeum-nalssi/baby-heart.module.css'
import css from './baby-habits.module.css'

/* 17차 D-7 아기 습관 놀이 (동생 방): 카드 4장씩 고르기 → 2~3단계, 다음 카드가 통통, 한 번 누르면 든든이가 그 동작. 정리 놀이는 통 2개
   스티커는 예전과 같은 칸(습관 이름표)에 이어서 모음, 부모가 끈 습관은 안 나옴 */
export default function BabyHabits(_: GameProps) {
  const { settings, add } = useProgress()
  const [cur, setCur] = useState<string | null>(null)
  const [run, setRun] = useState(0)
  useEffect(() => { moveLegacyStars() }, [])
  const list = HABITS.filter((x) => isOn(settings, x.id))
  const back = () => { stopVoice(); setCur(null) }
  const hb = list.find((x) => x.id === cur)
  if (cur === 'sort') return <><Sort onExit={back} /><BackButton onTap={back} /></>
  if (hb) return <><Steps key={run} hb={hb} onStar={() => add(hb.id)} onAgain={() => setRun((r) => r + 1)} onExit={back} /><BackButton onTap={back} /></>
  return <BabyMenu title="습관 놀이" scene="room" intro="bt_hi" items={[...list.slice(0, 3).map(item), { id: 'sort', name: '정리 놀이', art: <CardPics e={['🧸', '🚗']} /> }, ...list.slice(3).map(item)]}
    onOpen={(id) => { noteUse('banjjak-habits', 'baby-' + id, id === 'sort' ? '정리 놀이' : HABITS.find((x) => x.id === id)!.name); setRun((r) => r + 1); setCur(id) }} />
}
const item = (x: Habit) => ({ id: x.id, name: x.name, art: <CardPics e={[pic(x.icon)]} /> })
const SCENE: Record<string, Scene> = { entrance: 'field', night: 'night', kitchen: 'market' }

function Steps({ hb, onStar, onAgain, onExit }: { hb: Habit; onStar: () => void; onAgain: () => void; onExit: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const steps = useMemo(() => babySteps(hb), [hb])
  const [n, setN] = useState(0)
  const [doing, setDoing] = useState<number | null>(null)
  const [hop, setHop] = useState(0)
  const [fin, setFin] = useState(false)
  const busy = useRef(false), miss = useRef(0)
  const next = steps[n]
  const ask = () => next && sayText(next.word)
  useEffect(() => { const t = setTimeout(() => void say('bt_go'), 350); return () => clearTimeout(t) }, [])
  const idle = useIdle((k) => { if (k === 1) void ask() }, [n, doing], !fin && doing === null)
  const run = async (i: number) => {
    busy.current = true; miss.current = 0; setDoing(i); stopVoice(); playSfx(steps[i].sfx)
    void sayText(steps[i].word); await sleep(2000); if (!alive()) return
    setDoing(null); setN(i + 1); busy.current = false
    if (i + 1 < steps.length) { setHop((x) => x + 1); return }
    busy.current = true; onStar(); complete({ type: 'confetti', big: true, sound: 'clap' }); void say('bt_done')
    await sleep(2200); if (alive()) setFin(true)
  }
  const tap = async (i: number) => {
    if (busy.current) return
    if (i === n) { void run(i); return }
    /* 이미 한 것을 누르면 다시 한 번 그 이름만, 아직인 것을 누르면 다음 카드가 통통 (두 번이면 같이) */
    stopVoice(); sfx.boing(); void sayText(steps[i].word)
    if (i < n) return
    miss.current++; setHop((x) => x + 1)
    if (miss.current >= 2) { busy.current = true; await sleep(1200); if (!alive()) return; void say('bb_together'); await sleep(1400); if (alive()) void run(n) }
  }
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  const d = doing === null ? null : steps[doing]
  return (
    <BabyStage scene={SCENE[hb.scene] ?? 'room'} onListen={() => { stopVoice(); void ask() }} wiggle={idle === 1} stage={
      <div className={h.stage}>
        <div className={h.who}><Actor who="dundun" onTap="none" rest={d?.act === 'sleep' ? 'sleep' : n >= steps.length ? 'smile' : 'basic'} play={d ? ACTS[d.act] ?? 'clap' : undefined} playKey={doing ?? -1} style={{ width: '100%', height: '100%' }} /></div>
        {d && <Pic key={d.id} e={d.e} className={css.act} />}
        {d && (d.act === 'pour' || d.act === 'bubbles') && [0, 1, 2].map((k) => <Pic key={k} e={d.act === 'pour' ? '💧' : '🫧'} className={d.act === 'pour' ? css.drop : css.bub} style={{ left: 28 + k * 18 + '%', animationDelay: k * 0.18 + 's' }} />)}
      </div>}>
      {/* 카드는 늘 2장: 지금 할 것과 그다음 (마지막엔 방금 한 것과) */}
      {steps.map((s, i) => { const from = Math.max(0, Math.min(n, steps.length - 2)); return i >= from && i < from + 2 && (

        <Tap key={s.id + (i === n ? hop : '')} className={[h.card, css.step, i < n ? css.done : '', i === n && doing === null ? h.glow : ''].join(' ')} data-opt="" aria-label={s.word} onTap={() => void tap(i)}>
          <Pic e={s.e} className={h.face} /><span className={h.name}>{s.word.replace('!', '')}</span>
          {i < n && <Pic e="⭐" className={css.star} />}
          {idle === 2 && i === n && <Pic e="👆" className={h.finger} />}
        </Tap>
      ) })}
    </BabyStage>
  )
}

function Sort({ onExit }: { onExit: () => void }) {
  return <Round onExit={onExit} game="bt-sort" scene="room" make={() => shuffle([...BINS, shuffle(BINS)[0]]).map((b, i): Q => {
    const it = b.items[(i + Math.floor(Math.random() * 3)) % 3]
    return { skill: 'think.baby.same', item: b.id + i, noRecord: true, top: <Pic e={it} className={css.thing} />, ask: () => say('bz_put'), ans: b.id, cols: 2, after: () => sayText(b.w + '!'),
      opts: BINS.map((x) => ({ id: x.id, word: x.w, pic: <span className={css.bin}><Pic e="🧺" className={css.basket} /><Pic e={x.e} className={css.mark} /></span> })), nameOf: (id) => BINS.find((x) => x.id === id)!.w }
  })} />
}
