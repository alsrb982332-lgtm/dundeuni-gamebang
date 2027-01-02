import { enOf } from '../../../shared/spell'
import { useEffect, useRef, useState } from 'react'
import { ListenButton } from '../../../shared/ListenButton'
import { Tap } from '../../../shared/Tap'
import { Pic } from '../../../shared/art/Pic'
import { useIdle } from '../../../shared/baby/useIdle'
import { Finish } from '../../../shared/learn/Quiz'
import { shuffle } from '../../../shared/storage'
import { sfx } from '../../../shared/sfx'
import { useAlive } from '../../../shared/useAlive'
import { useComplete } from '../../../shared/useComplete'
import { say, sayText, stopVoice } from '../../../shared/useVoice'
import { noteUse } from '../../../parent/usage'
import { BABY_FISH } from '../baby'
import { finishRound, meetFish } from './progress'
import css from './baby-fishing.module.css'

/* 17차 D-6 아기 낚시: 물고기를 톡 누르면 잡혀서 양동이로 쏙. 세 마리면 끝 (놓치기·부탁·영어 없음). 만난 친구는 예전 수족관 기록에 그대로 이어짐 */
const LANES = 4, GOAL = 3
type F = { k: number; f: (typeof BABY_FISH)[number]; x: number; left: boolean; got: boolean }
const at = (i: number) => 6 + ((i * 37 + Math.floor(Math.random() * 30)) % 62)
export default function BabyFishing({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState(0)
  return <Pond key={run} onAgain={() => setRun((r) => r + 1)} onExit={onExit} />
}
function Pond({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const deck = useRef(shuffle(BABY_FISH))
  const key = useRef(0)
  const next = (i: number): F => { const f = deck.current.shift()!; deck.current.push(f); return { k: ++key.current, f, x: at(i), left: Math.random() < 0.5, got: false } }
  const [sea, setSea] = useState<F[]>(() => Array.from({ length: LANES }, (_, i) => next(i)))
  const [caught, setCaught] = useState<F['f'][]>([])
  const [fin, setFin] = useState(false)
  const n = useRef(0)
  useEffect(() => {
    noteUse('sangsang-dohwaji', 'baby-fishing', '물고기 톡톡')
    const a = setTimeout(() => void say('bf_go'), 350)
    /* 천천히 왔다 갔다 (끝없는 움직임 대신 4초마다 자리만 옮김) */
    const swim = () => setSea((s) => s.map((o, i) => { if (o.got) return o; const x = at(i + Math.floor(Math.random() * 5)); return { ...o, x, left: x < o.x } }))
    const s0 = setTimeout(swim, 60), t = setInterval(swim, 4200)
    return () => { clearTimeout(a); clearTimeout(s0); clearInterval(t) }
  }, [])
  const idle = useIdle((k) => { if (k === 1) void say('bf_go') }, [caught.length], !fin)
  const tap = (i: number) => {
    const o = sea[i]
    if (o.got || n.current >= GOAL) return
    n.current++
    const c = n.current
    setSea((s) => s.map((x, j) => (j === i ? { ...x, got: true } : x)))
    sfx.water(); stopVoice(); void sayText(o.f.w + '!')
    meetFish('dong', o.f.id)
    setTimeout(() => {
      if (!alive()) return
      setCaught((l) => [...l, o.f]); sfx.pop()
      if (c < GOAL) { setSea((s) => s.map((x, j) => (j === i ? next(i) : x))); return }
      complete({ type: 'confetti', big: true, sound: 'clap' })
      finishRound('dong', 'dong', { caught: GOAL, trash: 0, missions: 0, firstTry: 0, misses: 0 })
      setTimeout(() => alive() && setFin(true), 1500)
    }, 700)
  }
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.pond}>
      <div className={css.sea} aria-hidden="true"><Pic e="🐚" className={css.shell} /><Pic e="🌿" className={css.weed} /><Pic e="🌿" className={css.weed2} /></div>
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void say('bf_go') }} />
      <div className={css.water}>
        {sea.map((o, i) => (
          <Tap key={o.k} className={[css.fish, o.got ? css.got : ''].join(' ')} data-fish="" aria-label={o.f.w} style={{ left: o.x + '%', top: i * 25 + '%' }} onTap={() => tap(i)}>
            <Pic e={o.f.e} className={[css.pic, o.left ? '' : css.flip].join(' ')} />
            <span className={css.nm}>{o.f.w} <small lang="en">{enOf(o.f.w)}</small></span>
            {idle === 2 && i === 0 && <Pic e="👆" className={css.finger} />}
          </Tap>
        ))}
      </div>
      <div className={css.bucket}>
        <div className={css.in}>{caught.map((f, i) => <Pic key={i} e={f.e} className={css.mini} />)}</div>
        <Pic e="🪣" className={css.pail} />
      </div>
    </div>
  )
}
