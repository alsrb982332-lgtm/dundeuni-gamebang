import { useEffect, type ReactNode } from 'react'
import { freshAsk } from '../listenGate'
import { ListenButton } from '../ListenButton'
import { SceneBg, type Scene } from '../SceneBg'
import css from './baby.module.css'

/* 17차 C-3: 아기 방 놀이 화면 틀 (고르기 판 QuizRun 이 아닌 놀이용) — 왼쪽 위 집·뒤로(틀 밖), 오른쪽 위 듣기 140px, 가운데 장면, 아래 누르는 것 */
export function BabyStage({ scene = 'field', onListen, wiggle, stage, children }: { scene?: Scene; onListen?: () => void; wiggle?: boolean; stage: ReactNode; children?: ReactNode }) {
  useEffect(() => { freshAsk() }, [])
  return (
    <div className={css.stageWrap}>
      <SceneBg scene={scene} />
      {onListen && <ListenButton wiggle={wiggle} onTap={onListen} />}
      <div className={css.stageBox}>{stage}</div>
      {children && <div className={css.stageCards}>{children}</div>}
    </div>
  )
}
