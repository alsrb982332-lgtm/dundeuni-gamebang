import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { firstToday } from '../../shared/onceToday'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { TitleFriend, WaitDun } from '../../shared/actor/Live'
import { registerLines, goThenSay, say, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { areaStage, readsKo } from '../../shared/learn/engine'
import { noteUse } from '../../parent/usage'
import { themeOfWeek } from './data'
import { HouseArt } from './HouseArt'
import { doneToday, htStore, markHouse, type HouseId } from './store'
import VOICE from './data/voice.json'
import css from './hangul.module.css'
import { notePlay, suggestOther } from '../../shared/learn/repeat'
import { useLearnClock } from '../../shared/learn/learnClock'

/* 13번 의뢰서 B (2026-12-25): 「한글 마을」 — 형 방 메인 카드 (따라 쓰기는 마을 안 맨 앞 「✏️ 쓰기 집」)
   집 6채: 쓰기 집 · 낱말 시장 · 표현말 놀이터 · 문장 기차 · 말놀이 연못 · 심부름 가게 (28번)
   오늘 갈 길: 한글 단계에 맞는 집 3채 (다녀오면 별) · 이번 주 주제 (12주 돌기 — 오늘의 학습도 같은 주제)
   모든 문제는 학습 엔진(src/shared/learn)으로 고르고 기록 */
registerLines(VOICE, '한글 마을')

const Market = lazy(() => import('./QuizHouses').then((m) => ({ default: m.Market })))
const Expr = lazy(() => import('./QuizHouses').then((m) => ({ default: m.Expr })))
const Pond = lazy(() => import('./QuizHouses').then((m) => ({ default: m.Pond })))
const Factory = lazy(() => import('./BuildHouses').then((m) => ({ default: m.Factory })))
const Bridge = lazy(() => import('./BuildHouses').then((m) => ({ default: m.Bridge })))
const TrainH = lazy(() => import('./Train').then((m) => ({ default: m.Train })))
const Errand = lazy(() => import('../num-think/Plus').then((m) => ({ default: ({ onExit }: { onExit: () => void }) => <m.PlusPlay game="errand" onExit={onExit} /> })))

/* 28번 (2027-01-01): 글자 공장·받침 다리는 로봇·동물 놀이터의 「변신! 글자 로봇」으로 옮겨 감 — 지도에서만 숨기고 코드·기록은 남겨 둠 */
const MOVED: HouseId[] = ['factory', 'bridge']
export const HOUSES = ([
  { id: 'write', name: '쓰기 집', color: '#7FB5E8' },
  { id: 'market', name: '낱말 시장', color: '#F7A8B8' },
  { id: 'expr', name: '표현말 놀이터', color: '#FFD66B' },
  { id: 'factory', name: '글자 공장', color: '#9CCFDA' },
  { id: 'bridge', name: '받침 다리', color: '#F3C38F' },
  { id: 'train', name: '문장 기차', color: '#F47C7C' },
  { id: 'pond', name: '말놀이 연못', color: '#9CCB7E' },
  { id: 'errand', name: '심부름 가게', color: '#C9A7E8' }, /* 18차 4번: 동생 방 심부름의 형 버전 (그림 → 한글 → 영어) */
] as { id: HouseId; name: string; color: string }[]).filter((h) => !MOVED.includes(h.id))
const COMP: Partial<Record<HouseId, ComponentType<{ onExit: () => void }>>> = { market: Market, expr: Expr, pond: Pond, factory: Factory, bridge: Bridge, train: TrainH, errand: Errand }
/** 오늘 갈 길 (한글 단계별) */
export const todayPath = (st = readsKo() ? areaStage('ko') : 1): HouseId[] => (st <= 1 ? ['market', 'expr', 'pond'] : st === 2 ? ['market', 'expr', 'train'] : st === 3 ? ['market', 'train', 'pond'] : ['expr', 'train', 'pond'])

export default function HangulTown({ openGuest }: GameProps) {
  useLearnClock() /* 19차 4-5: 하루 학습 시간 */
  const tip = suggestOther(['ht-market', 'ht-expr', 'ht-train', 'ht-pond'])
  const alive = useAlive()
  const [house, setHouse] = useState<HouseId | null>(null)
  htStore.use()
  const done = doneToday()
  const path = todayPath()
  const theme = themeOfWeek()
  useEffect(() => { if (!house) { const t = setTimeout(() => void say(firstToday('ht_hi') ? 'ht_hi' : 'ht_hi2'), 400); return () => clearTimeout(t) } }, [house])
  const open = async (h: HouseId) => {
    sfx.pop(); stopVoice()
    noteUse('hangul-town', h, HOUSES.find((x) => x.id === h)!.name); notePlay('ht-' + h)
    if (h === 'write') { markHouse('write'); await goThenSay(() => { if (alive()) openGuest?.('trace') }, 'ht_h_' + h); return }
    await goThenSay(() => { if (alive()) setHouse(h) }, 'ht_h_' + h)
  }
  const back = () => { if (house) markHouse(house); stopVoice(); setHouse(null) }
  if (house) {
    const C = COMP[house]!
    return (
      <div className={css.town}>
        <Tap className={css.mapBtn} aria-label="마을 지도로" onTap={back}>🗺️</Tap>
        <Suspense fallback={<WaitDun />}><C onExit={back} /></Suspense>
      </div>
    )
  }
  return (
    <div className={css.town}>
      <header className={css.mapTop}>
        <h1 className={css.title}><TitleFriend />한글 마을</h1>
        <span className={css.week} aria-label={'이번 주 주제 ' + theme.name}>이번 주 {theme.pic} {theme.name}</span>
      </header>
      <section className={css.path} data-same-pic="" aria-label="오늘 갈 길">
        <span className={css.pathLabel}>오늘 갈 길</span>
        {path.map((h, i) => (
          <Tap key={h} className={css.step + (done.includes(h) ? ' ' + css.stepDone : '')} onTap={() => void open(h)}>
            <b>{i + 1}</b><HouseArt id={h} className={css.stepArt} />{done.includes(h) && <span className={css.star}>⭐</span>}
          </Tap>
        ))}
      </section>
      <main className={css.map}>
        {/* 19차 4-5: 같은 집 3판째면 글자 놀이 다른 집을 반짝 */}
        {HOUSES.map((h) => (
          <Tap key={h.id} className={css.house + (tip === 'ht-' + h.id ? ' ' + css.tip : '')} style={{ ['--hc' as string]: h.color }} onTap={() => void open(h.id)}>
            <HouseArt id={h.id} className={css.houseArt} />
            <span className={css.houseName}>{h.name}</span>
            {done.includes(h.id) && <span className={css.star}>⭐</span>}
          </Tap>
        ))}
      </main>
    </div>
  )
}
