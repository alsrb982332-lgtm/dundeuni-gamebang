import { lazy, Suspense, useState, type ComponentType, type LazyExoticComponent } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import { WaitDun } from '../../shared/actor/Live'
import { stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import type { PlayProps } from './Round'

/* 17차 C: 아기 말놀이(5 — 20번 알 톡톡) · 아기 수·모양 놀이(6 — 26번 로봇 공놀이) 고르는 화면 — 큰 카드 4장씩 */
type P = { id: string; name: string; e: string[]; C: LazyExoticComponent<ComponentType<PlayProps>> }
export const WORD_PLAYS: P[] = [
  { id: 'find', name: '어디 있지?', e: ['🍎', '🐶'], C: lazy(() => import('./Words').then((m) => ({ default: m.Find }))) },
  { id: 'mim', name: '흉내말 톡톡', e: ['🐰', '🌧️'], C: lazy(() => import('./Words').then((m) => ({ default: m.Mim }))) },
  { id: 'two', name: '둘이 붙어요', e: ['🐻', '👟'], C: lazy(() => import('./Words').then((m) => ({ default: m.Two }))) },
  { id: 'todo', name: '심부름', e: ['🥛', '🐻'], C: lazy(() => import('./Words').then((m) => ({ default: m.Errand }))) },
  { id: 'egg', name: '알 톡톡', e: ['🥚', '⭐'], C: lazy(() => import('./EggTok').then((m) => ({ default: m.EggTok }))) },
]
export const NUM_PLAYS: P[] = [
  { id: 'bots', name: '로봇 공놀이', e: ['⚽', '🧺'], C: lazy(() => import('../snack-bots').then((m) => ({ default: m.SnackBotsGame as ComponentType<PlayProps> }))) }, /* 26번 */
  { id: 'count', name: '하나, 둘!', e: ['🍪', '🍪'], C: lazy(() => import('./Nums').then((m) => ({ default: m.Count }))) },
  { id: 'many', name: '많다 적다', e: ['🍓', '🍇'], C: lazy(() => import('./Nums').then((m) => ({ default: m.Many }))) },
  { id: 'same', name: '똑같은 것', e: ['🧦', '🧦'], C: lazy(() => import('./Nums').then((m) => ({ default: m.Same }))) },
  { id: 'color', name: '색깔 바구니', e: ['🔴', '🧺'], C: lazy(() => import('./Nums').then((m) => ({ default: m.Color }))) },
  { id: 'shape', name: '모양 쏙', e: ['🟡', '🔺'], C: lazy(() => import('./Nums').then((m) => ({ default: m.Shape }))) },
]
function Hub({ game, title, plays, scene }: { game: string; title: string; plays: P[]; scene: 'market' | 'field' }) {
  const [cur, setCur] = useState<string | null>(null)
  const p = plays.find((x) => x.id === cur)
  const back = () => { stopVoice(); setCur(null) }
  if (p) return <><Suspense fallback={<WaitDun />}><p.C key={p.id} onExit={back} /></Suspense><BackButton onTap={back} /></>
  return <BabyMenu title={title} scene={scene} items={plays.map((x) => ({ id: x.id, name: x.name, art: <CardPics e={[...new Set(x.e)].length === 1 ? [x.e[0]] : x.e} /> }))}
    onOpen={(id) => { noteUse(game, id, plays.find((x) => x.id === id)!.name); setCur(id) }} />
}
export function BabyWords(_: GameProps) { return <Hub game="baby-words" title="아기 말놀이" plays={WORD_PLAYS} scene="market" /> }
export function BabyNums(_: GameProps) { return <Hub game="baby-nums" title="아기 수·모양 놀이" plays={NUM_PLAYS} scene="field" /> }
