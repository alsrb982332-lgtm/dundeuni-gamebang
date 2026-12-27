import { useMemo } from 'react'
import { growMyDino } from '../../../../shared/myDino'
import { useComplete } from '../../../../shared/useComplete'
import { finishPlay } from '../../progress'
import type { Word } from '../../logic'
import type { PlayProps } from '../../index'
import { EggPlay } from './EggPlay'
import { makeRound, sawDino } from './rounds'

/* 🥚 알 팡팡 (형 방, 영어 마을의 집) — 자기 단계에서 바로 시작. 다음 판은 저절로 시작하지 않음 */
export default function EggPop({ onDone }: PlayProps) {
  const complete = useComplete()
  const round = useMemo(() => makeRound(), [])
  return (
    <EggPlay round={round} onFinish={(met) => {
      sawDino(round.dino); growMyDino('dino')
      finishPlay('hyeong', 'eggpop')
      complete({ type: 'confetti', big: true, sound: 'clap' })
      const words = round.step === 4 ? met.filter((w) => !w.short).map((w) => w.word) : met.map((w) => w.word)
      onDone(words.filter((w): w is Word => !!w))
    }} />
  )
}
