import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { noteUse } from '../../parent/usage'
import { WaitDun } from '../../shared/actor/Live'
import { Pic } from '../../shared/art/Pic'
import { BotPic } from '../../shared/art/characters/snackbots/SnackBot'
import { withAuto } from '../../shared/audioBus'
import { useLearnClock } from '../../shared/learn/learnClock'
import { notePlay, suggestOther } from '../../shared/learn/repeat'
import { growMyDino } from '../../shared/myDino'
import { markPlayed, playedStore, playedToday } from '../../shared/playedToday'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import type { PairId } from './lines'
import { canPress, hushAll, sayPair, warmPairs } from './pair'
import { markTried, villageStore } from './store'
import { DinoStill, type PlayProps } from './kit'
import { FootPrint } from './art'
import css from './dino-village.module.css'

/* 29번 의뢰서 (2027-01-01, 형 방): 공룡 마을 — 메인의 「마음·습관 놀이」 자리. 놀이 6개가 한 화면에 (세로 2칸, 가로 3칸), 오른쪽 위는 공룡 박물관 */
type Id = 'hospital' | 'foot' | 'bones' | 'home' | 'heart' | 'clean'
type Info = { id: Id; name: ReactNode; label: string; say: PairId; tint: string; art: ReactNode; comp: ComponentType<PlayProps> }
const L = (f: () => Promise<{ default: ComponentType<PlayProps> }>) => lazy(f)
const ALL: Info[] = [
  { id: 'hospital', name: <>뒤죽박죽<br />공룡 병원</>, label: '뒤죽박죽 공룡 병원', say: 't.hospital', tint: 'pink', comp: L(() => import('./Hospital')), art: <><DinoStill no={26} cell={5} className={css.a1} /><Pic e="🩹" className={css.aSide} /></> },
  { id: 'foot', name: <>알을 찾아라,<br />공룡 탐정</>, label: '알을 찾아라, 공룡 탐정', say: 't.steps', tint: 'sand', comp: L(() => import('./Foot')), art: <><DinoStill no={80} className={css.a2} /><FootPrint kind="sharp3" className={css.aFoot} /><Pic e="🥚" className={css.aEgg} /></> },
  { id: 'bones', name: '파라, 와플!', label: '파라, 와플!', say: 't.bones', tint: 'sand', comp: L(() => import('./Bones')), art: <><span className={css.aBot}><BotPic id="waffle" form="ride" face="joy" /></span><Pic e="🦴" className={css.aBone} /></> },
  { id: 'home', name: <>엄마한테<br />가는 지도</>, label: '엄마한테 가는 지도', say: 't.home', tint: 'grass', comp: L(() => import('./Home')), art: <><Pic e="🗺️" className={css.aMap} /><DinoStill no={71} cell={4} className={css.aMom} /><DinoStill no={71} className={css.aBaby} /></> },
  { id: 'heart', name: '공룡 마음 날씨', label: '공룡 마음 날씨', say: 't.heart', tint: 'sky', comp: L(() => import('./Heart')), art: <><i className={css.aRain} /><Pic e="☀️" className={css.aSun} /><Pic e="🌧️" className={css.aCloud} /><DinoStill no={77} cell={4} className={css.a3} /></> },
  { id: 'clean', name: '반짝반짝 아기 공룡', label: '반짝반짝 아기 공룡', say: 't.clean', tint: 'mint', comp: L(() => import('./Clean')), art: <><DinoStill no={50} cell={4} className={css.a1} /><Pic e="🪥" className={css.aSide} /><Pic e="🫧" className={css.aBub} /></> },
]
/** 지금 열린 놀이 (아직 안 만든 놀이는 아예 없음) */
const OPEN: Id[] = ['hospital', 'foot', 'bones', 'home', 'heart', 'clean']
export const CARDS = ALL.filter((g) => OPEN.includes(g.id))
const Museum = L(() => import('./Museum'))

export default function DinoVillage(_: GameProps) {
  useLearnClock()
  const [cur, setCur] = useState<Id | 'museum' | null>(null), now = useRef(cur); now.current = cur
  useEffect(() => () => hushAll(), [])
  /* 한 판 끝(큰 축하) → 오늘 한 놀이 별 · 내 공룡 · 새 놀이 반짝이 떼기 */
  useEffect(() => {
    const f = (e: Event) => { const id = now.current; if (!id || id === 'museum' || !(e as CustomEvent).detail?.big) return; markPlayed('dv:' + id); growMyDino('dino'); markTried(id) }
    window.addEventListener('dd:praise', f); return () => window.removeEventListener('dd:praise', f)
  }, [])
  useEffect(() => { if (cur) return; warmPairs(CARDS.map((g) => g.say)); const t = setTimeout(() => void withAuto('hello', () => sayPair('village', { first: 'ko' })), 400); return () => clearTimeout(t) }, [cur])
  const open = (id: Id | 'museum', say: PairId, name: string) => { if (!canPress()) return; sfx.pop(); noteUse('dino-village', id, name); if (id !== 'museum') notePlay('dv-' + id); void sayPair(say, { first: 'ko', press: true }); setCur(id) }
  const back = () => { hushAll(); setCur(null) }
  if (cur) {
    const C = cur === 'museum' ? Museum : CARDS.find((g) => g.id === cur)!.comp
    return <div className={css.wrap}><Tap className={css.backBtn} aria-label="공룡 마을로" onTap={back}><Pic e="🌋" /></Tap><Suspense fallback={<WaitDun />}><C onExit={back} /></Suspense></div>
  }
  return <Hub onOpen={open} />
}
function Hub({ onOpen }: { onOpen: (id: Id | 'museum', say: PairId, name: string) => void }) {
  const tried = villageStore.use().tried, [hop, setHop] = useState(0)
  playedStore.use()
  const done = playedToday(), tip = suggestOther(CARDS.map((g) => 'dv-' + g.id))
  /* 한 번에 한 장만 살짝 통통 (같은 놀이를 세 번째 하려 하면 권하는 카드만) */
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setHop((n) => n + 1) }, 2600); return () => clearInterval(t) }, [])
  return (
    <div className={css.hub} data-dv="hub" data-menu="">
      <h1 className={css.h1}>공룡 마을</h1>
      <Tap className={css.museumBtn} data-id="museum" aria-label="공룡 박물관" onTap={() => onOpen('museum', 't.museum', '공룡 박물관')}><Pic e="🏛️" /></Tap>
      <div className={css.grid} data-n={CARDS.length}>
        {CARDS.map((g, k) => <Tap key={g.id} className={css.play} data-id={g.id} data-hop={(tip ? tip === 'dv-' + g.id && hop % 2 === 0 : hop % CARDS.length === k) ? '' : undefined} data-tip={tip === 'dv-' + g.id ? '' : undefined} aria-label={g.label} onTap={() => onOpen(g.id, g.say, g.label)}>
          <span className={css.art} data-tint={g.tint} data-raw="">{g.art}</span>
          <b>{g.name}</b>
          {done.includes('dv:' + g.id) && <span className={css.did}><Pic e="⭐" /></span>}
          {!tried.includes(g.id) && <span className={css.fresh}><Pic e="✨" /></span>}
        </Tap>)}
      </div>
    </div>
  )
}
