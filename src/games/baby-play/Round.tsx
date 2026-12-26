import { useContext, useMemo, useState } from 'react'
import { Finish, LearnEmbed, QuizRun, type Buddy, type Q, type Result } from '../../shared/learn/Quiz'
import type { Scene } from '../../shared/SceneBg'

/* 17차: 아기 놀이 한 판(3번) — 고르기 판은 형 방과 같은 QuizRun 을 씀. 「오늘의 놀이 길」 안에서는 끝나면 다음 칸으로(onDone) */
export type PlayProps = { onExit: () => void; onDone?: (r: Result[]) => void }
export function Round({ make, game, buddy, scene, onExit, onDone }: PlayProps & { make: () => Q[]; game: string; buddy?: Buddy; scene?: Scene }) {
  const [k, setK] = useState(0)
  const qs = useMemo(make, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  return <QuizRun key={k} qs={qs} game={game} buddy={buddy} scene={scene} onExit={onExit} onAgain={() => setK(k + 1)} onDone={onDone} />
}
/** 고르기 판이 아닌 놀이의 끝 화면 (놀이 길 안에서는 버튼 없이) */
Round.End = function End({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  return useContext(LearnEmbed) ? <Finish onExit={onExit} bare /> : <Finish onAgain={onAgain} onExit={onExit} />
}
/* effects-ok-file: onDone 은 화면만 넘김 — 축하는 QuizRun(공통 완료 훅)이 함 */
