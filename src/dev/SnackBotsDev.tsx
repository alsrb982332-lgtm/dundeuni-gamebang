import { useEffect, useRef, useState } from 'react'
import { BotPic, SnackBot, SnackBots, type BotFace, type BotHandle, type BotId } from '../shared/art/characters/snackbots/SnackBot'
import { SceneBg } from '../shared/SceneBg'
import { Catch } from '../games/snack-bots/Catch'
import { Run } from '../games/snack-bots/Run'
import { makeRound, missionKo, type Play, type Stage } from '../games/snack-bots/rounds'
import css from '../games/snack-bots/bots.module.css'

/* 26번 점검 화면
   #/dev/snackbots           10대 × 모습 2 × 표정 5 (멈춘 그림)
   #/dev/snackbots-one-<id>  움직이는 로봇 하나 (check:bots 가 __bot 으로 변신·동작을 부름)
   #/dev/snackbots-run-<놀이>-<로봇>-<단계>  한 판만 (check:ball) — 끝나면 data-end */
const FACES: BotFace[] = ['happy', 'joy', 'wow', 'think', 'sleep']
export default function SnackBotsDev({ page }: { page: string }) {
  const [, kind, a, b, c] = page.split('-')
  if (kind === 'one') return <One key={a} id={a as BotId} />
  if (kind === 'run') return <Play1 key={page} play={a as Play} id={b as BotId} stage={+c as Stage} />
  return <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#EAF4FF' }}>{SnackBots.list.map((x) => <div key={x.id} style={{ display: 'flex', alignItems: 'center' }}><b style={{ width: 70 }}>{x.ko}</b>{(['bot', 'ride'] as const).flatMap((f) => FACES.map((face) => <BotPic key={f + face} id={x.id} form={f} face={face} className="snk" />))}</div>)}<style>{'.snk{width:9.2vw;height:9.2vw;display:block}.snk svg{width:100%;height:100%}'}</style></div>
}
function One({ id }: { id: BotId }) {
  const ref = useRef<BotHandle | null>(null)
  useEffect(() => { (window as unknown as { __bot?: unknown }).__bot = ref }, [])
  return <div style={{ position: 'fixed', inset: 0, background: '#EAF4FF' }}><style>{'.snk1,.snk1 svg{width:600px;height:600px}'}</style><SnackBot ref={ref} id={id} talks className="snk1" /></div>
}
function Play1({ play, id, stage }: { play: Play; id: BotId; stage: Stage }) {
  const bot = useRef<BotHandle | null>(null)
  const [end, setEnd] = useState(false), [ms] = useState(() => (play === 'catch' ? [] : makeRound(id, play, stage)))
  if (end) return <div data-end="" />
  const lead = play === 'rescue' && stage ? [[missionKo(id), 'ko'] as ['공', 'ko']] : []
  return <div className={css.room}><SceneBg scene="field" />{play === 'catch' ? <Catch id={id} stage={stage} lead={[]} bot={bot} onDone={() => setEnd(true)} /> : <Run id={id} play={play} stage={stage} missions={ms} form={play === 'rescue' ? 'ride' : 'bot'} lead={lead as never} bot={bot} onDone={() => setEnd(true)} />}</div>
}
