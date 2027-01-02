import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { noteUse } from '../../parent/usage'
import { PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { Ball, BotPic } from '../../shared/art/characters/snackbots/SnackBot'
import { Pic } from '../../shared/art/Pic'
import { withAuto } from '../../shared/audioBus'
import { WaitDun } from '../../shared/actor/Live'
import { notePlay, suggestOther } from '../../shared/learn/repeat'
import { useLearnClock } from '../../shared/learn/learnClock'
import { growMyDino } from '../../shared/myDino'
import { markPlayed, playedStore, playedToday } from '../../shared/playedToday'
import { createStore } from '../../shared/storage'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { useAlive } from '../../shared/useAlive'
import { goThenSay, say, stopVoice } from '../../shared/useVoice'
import { Hidden } from './Hidden'
import { SAY } from './lines'
import css from './playground.module.css'

/* 28번 의뢰서 (2027-01-01, 형 방): 로봇·동물 놀이터 — 메인 첫 자리. 동물 달리기·로봇 공놀이(26·27번, 수·생각 놀이터에서 옮겨 옴) + 새 놀이
   카드는 모두 한 화면에 (세로 2칸, 가로 3칸 — 4장이면 2칸), 크기가 같음. 새 놀이는 한 판 할 때까지 반짝이 */
type Id = 'race' | 'bots' | 'letter' | 'hide' | 'stop' | 'march'
type Info = { id: Id; name: string; line: string; tint: string; fresh?: boolean; art: ReactNode; comp: ComponentType<{ onExit: () => void }> }
const L = (f: () => Promise<{ default: ComponentType<{ onExit: () => void }> }>) => lazy(f)
export const CARDS: Info[] = [
  { id: 'race', name: '동물·곤충 이어달리기', line: '동물·곤충 이어달리기!', tint: 'sky', comp: L(() => import('../animal-race')), art: <span className={css.aRelay}>{['lion', 'ladybug', 'dolphin'].map((id) => <PalPic key={id} id={id} motion="go" t={0.15} face="joy" />)}</span> },
  { id: 'bots', name: '로봇 슛 대결', line: '로봇 슛 대결!', tint: 'grass', comp: L(() => import('../snack-bots')), art: <><span className={css.aGoal}><svg viewBox="0 0 200 190" aria-hidden="true"><path d="M50 24V178M80 24V178M110 24V178M140 24V178M24 54H176M24 86H176M24 118H176M24 150H176" stroke="#b9cbe0" strokeWidth="4" /><path d="M20 182V20H180V182" fill="none" stroke="#8fa3bb" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round" /><path d="M20 182V20H180V182" fill="none" stroke="#fff" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" /></svg></span><span className={css.aKick}><BotPic id="mango" face="joy" /></span><span className={css.aShot}><Ball color="red" /></span></> },
  { id: 'letter', name: '로봇 충전소', line: SAY.letter, tint: 'sun', fresh: true, comp: L(() => import('./Letter')), art: <><span className={css.a1}><BotPic id="berry" face="joy" /></span><span className={css.aTile}>가</span><span className={css.aCharge}><Pic e="🔋" /></span></> },
  { id: 'hide', name: '살금살금 숨바꼭질', line: SAY.hide, tint: 'grass', fresh: true, comp: L(() => import('./Hide')), art: <><span className={css.aHide}><Hidden id="rabbit" at="box" /></span><span className={css.aTorch}><Pic e="🔦" /></span></> },
  { id: 'stop', name: '로봇이 돌아본다!', line: SAY.stop, tint: 'pink', fresh: true, comp: L(() => import('./StopGo')), art: <><span className={css.aFox}><PalPic id="fox" motion="go" t={0.15} /></span><span className={css.aLook}><BotPic id="cherry" face="wow" /></span><span className={css.aGift}><Pic e="🎁" /></span></> },
  { id: 'march', name: '흔들흔들 다리 행진', line: SAY.march, tint: 'lilac', fresh: true, comp: L(() => import('./March')), art: <><i className={css.aDeck} /><span className={css.aRow}>{['panda', 'lion', 'panda'].map((id, k) => <PalPic key={k} id={id} motion="go" t={0.15 + k * 0.3} />)}</span></> },
]
export const pgStore = createStore<{ version: 1; tried: string[] }>('playground', { version: 1, tried: [] })

export default function Playground(_: GameProps) {
  useLearnClock()
  const alive = useAlive(), [cur, setCur] = useState<Id | null>(null), now = useRef(cur); now.current = cur
  /* 한 판 끝(큰 축하) → 오늘 한 놀이 별 · 내 공룡 · 새 놀이 반짝이 떼기 */
  useEffect(() => {
    const f = (e: Event) => { const id = now.current; if (!id || !(e as CustomEvent).detail?.big) return; markPlayed('pg:' + id); growMyDino('dino'); if (!pgStore.get().tried.includes(id)) pgStore.set((s) => ({ ...s, tried: [...s.tried, id] })) }
    window.addEventListener('dd:praise', f); return () => window.removeEventListener('dd:praise', f)
  }, [])
  useEffect(() => { if (cur) return; const t = setTimeout(() => void withAuto('hello', () => say('pg_hub', { text: SAY.hub })), 400); return () => clearTimeout(t) }, [cur])
  const open = async (g: Info) => { sfx.pop(); stopVoice(); noteUse('playground', g.id, g.name); notePlay(g.id); await goThenSay(() => { if (alive()) setCur(g.id) }, 'pg_' + g.id, { text: g.line }) }
  const back = () => { stopVoice(); setCur(null) }
  if (cur) {
    const C = CARDS.find((g) => g.id === cur)!.comp
    return <div className={css.wrap}><Tap className={css.backBtn} aria-label="놀이터로" onTap={back}>🎪</Tap><Suspense fallback={<WaitDun />}><C onExit={back} /></Suspense></div>
  }
  return <Hub onOpen={(g) => void open(g)} />
}
function Hub({ onOpen }: { onOpen: (g: Info) => void }) {
  const tried = pgStore.use().tried, [hop, setHop] = useState(0)
  playedStore.use()
  const done = playedToday(), tip = suggestOther(CARDS.map((g) => g.id))
  /* 한 번에 한 장만 살짝 통통 (같은 놀이를 세 번째 하려 하면 권하는 카드만) */
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setHop((n) => n + 1) }, 2600); return () => clearInterval(t) }, [])
  return (
    <div className={css.hub} data-pg="hub" data-menu="">
      <h1 className={css.h1}>로봇·동물 놀이터</h1>
      <div className={css.grid} data-n={CARDS.length}>
        {CARDS.map((g, k) => <Tap key={g.id} className={css.play} data-id={g.id} data-hop={(tip ? tip === g.id && hop % 2 === 0 : hop % CARDS.length === k) ? '' : undefined} data-tip={tip === g.id ? '' : undefined} aria-label={g.name} onTap={() => onOpen(g)}>
          <span className={css.art} data-tint={g.tint} data-raw="">{g.art}</span>
          <b>{g.name}</b>
          {done.includes('pg:' + g.id) && <span className={css.did}><Pic e="⭐" /></span>}
          {g.fresh && !tried.includes(g.id) && <span className={css.fresh}><Pic e="✨" /></span>}
        </Tap>)}
      </div>
    </div>
  )
}
/** 메인 카드 그림: 망고 로봇과 사자 */
export const PgArt = ({ style }: { style?: CSSProperties }) => <span className={css.mainArt} style={style} data-raw=""><BotPic id="mango" face="joy" /><PalPic id="lion" motion="cheer" t={0.1} face="joy" /></span>
