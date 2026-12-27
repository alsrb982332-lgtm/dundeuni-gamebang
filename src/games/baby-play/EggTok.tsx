import { useMemo, useState } from 'react'
import { useComplete } from '../../shared/useComplete'
import { say } from '../../shared/useVoice'
import { EggPlay } from '../english-town/courses/egg-pop/EggPlay'
import { babyRound, eggStore } from '../english-town/courses/egg-pop/rounds'
import { Round, type PlayProps } from './Round'
import { todayWords } from './Words'

/* 20번 🥚 알 톡톡 (동생 방) — 두 줄, 3문제, 우리말로 묻고 영어는 듣기만. 처음엔 알이 내려오지 않고 기다림 */
export function EggTok({ onExit, onDone }: PlayProps) {
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [fin, setFin] = useState(false)
  const round = useMemo(() => babyRound(todayWords()), [k])
  if (fin) return <Round.End onAgain={() => { setFin(false); setK(k + 1) }} onExit={onExit} />
  return (
    <EggPlay key={k} round={round} baby onFinish={(_, allFirst) => {
      /* 두 판을 내리 첫 번에 다 맞히면 다음 판부터 천천히 내려옴 (틀리면 다시 기다림) */
      eggStore.set((s) => ({ ...s, slowOk: allFirst ? s.slowOk + 1 : 0 }))
      complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') })
      setFin(true); onDone?.([])
    }} />
  )
}
