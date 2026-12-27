import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { firstToday } from '../../shared/onceToday'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { TitleFriend, WaitDun } from '../../shared/actor/Live'
import { registerLines, goThenSay, say, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { noteUse } from '../../parent/usage'
import { todayKey } from '../../shared/storage'
import VOICE from './voice.json'
import css from './numthink.module.css'
import type { PlusGame } from './plusData'
import { notePlay, suggestOther } from '../../shared/learn/repeat'
import { useLearnClock } from '../../shared/learn/learnClock'

/* 13번 의뢰서 C (2026-12-25): 「수·생각 놀이터」 — 형 방 메인 카드 (예전 「블록 놀이」 카드를 넓힘, 블록 놀이 5개는 안쪽 첫 칸)
   수: 하나 더 하나 덜 · 열 칸 버스 · 몇 번째 줄 · 이야기 셈 · 재어 보기
   생각: 끼리끼리 상자 · 규칙 목걸이 · 왜 그럴까 · 단서 탐정 · 다리 놓기 + 하루 하나 「오늘의 생각 질문」
   문제는 학습 엔진의 수·생각 단계로 어려워지고, 맞힌 것은 recordAnswer 로 기록 (Quiz.tsx) */
registerLines(VOICE, '수·생각 놀이터')

const L = (name: string) => lazy(() => (name in NEW19 ? import('./More19') : name in NUM ? import('./Num') : import('./Think')).then((m) => ({ default: (m as unknown as Record<string, ComponentType>)[name] })))
const NUM = { MoreLess: 1, Bus: 1, Ordinal: 1, Story: 1, Measure: 1 }
const NEW19 = { Stones: 1, Share: 1 } /* 19차 4-3 새 놀이 */
type Id = 'stones' | 'share' | 'more' | 'bus' | 'ord' | 'story' | 'measure' | 'sort' | 'pattern' | 'cause' | 'clue' | 'plan' | 'open'
const GAMES: Record<Id, { comp: string; pic: string; name: string }> = {
  stones: { comp: 'Stones', pic: '🪨', name: '숫자 징검다리' },
  share: { comp: 'Share', pic: '🍓', name: '하나씩 나눠 주기' },
  more: { comp: 'MoreLess', pic: '🍪', name: '하나 더 하나 덜' },
  bus: { comp: 'Bus', pic: '🚌', name: '열 칸 버스' },
  ord: { comp: 'Ordinal', pic: '🚩', name: '몇 번째 줄' },
  story: { comp: 'Story', pic: '🍎', name: '이야기 셈' },
  measure: { comp: 'Measure', pic: '⚖️', name: '재어 보기' },
  sort: { comp: 'Sort', pic: '📦', name: '끼리끼리 상자' },
  pattern: { comp: 'Pattern', pic: '📿', name: '규칙 목걸이' },
  cause: { comp: 'Cause', pic: '🤔', name: '왜 그럴까' },
  clue: { comp: 'Clue', pic: '🔍', name: '단서 탐정' },
  plan: { comp: 'Plan', pic: '🪵' /* 14차 E-3.4: 금문교 대신 다리 놓을 나무 */, name: '다리 놓기' },
  open: { comp: 'OpenQ', pic: '💭', name: '오늘의 생각 질문' },
}
const COMP = Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, L(g.comp)])) as unknown as Record<Id, ComponentType>
const NUM_IDS: Id[] = ['share', 'stones', 'more', 'bus', 'ord', 'story', 'measure']
const THINK_IDS: Id[] = ['sort', 'pattern', 'cause', 'clue', 'plan']
/** 요일마다 수(월·수·금)·생각(화·목·토) 번갈아 먼저 보여 줌 — 오늘의 학습과 같은 규칙 */
const PlusPlay = lazy(() => import('./Plus').then((m) => ({ default: m.PlusPlay })))
const PLUS: { id: PlusGame; pic: string; name: string }[] = [{ id: 'color', pic: '🧺', name: '색깔 바구니' }, { id: 'shape', pic: '🔺', name: '모양 쏙' }, { id: 'same', pic: '🧦', name: '똑같은 것' }]
export const mathDay = (d = new Date()) => d.getDay() % 2 === 1

export default function NumThink({ openGuest }: GameProps) {
  useLearnClock() /* 19차 4-5: 하루 학습 시간 */
  const alive = useAlive()
  const [cur, setCur] = useState<Id | null>(null)
  const [openDone, setOpenDone] = useState(false)
  const [plus, setPlus] = useState<PlusGame | null>(null)
  useEffect(() => { const f = () => { stopVoice(); setCur(null) }; window.addEventListener('nt:back', f); return () => window.removeEventListener('nt:back', f) }, [])
  useEffect(() => {
    if (cur) return
    void import('./Think').then((m) => { const o = m.ntStore.get().open; setOpenDone(o.day === todayKey() && o.done) })
    const t = setTimeout(() => void say(firstToday('nt_hi') ? 'nt_hi' : 'nt_hi2'), 400); return () => clearTimeout(t)
  }, [cur])
  const open = async (id: Id | 'blocks') => {
    sfx.pop(); stopVoice()
    if (id === 'blocks') { noteUse('num-think', 'blocks', '블록 놀이'); await goThenSay(() => { if (alive()) openGuest?.('blocks') }, 'nt_blocks'); return }
    noteUse('num-think', id, GAMES[id].name); notePlay(id)
    await goThenSay(() => { if (alive()) setCur(id) }, 'nt_' + id)
  }
  if (plus) return (
    <div className={css.room}>
      <Tap className={css.homeBtn} aria-label="놀이터로" onTap={() => { stopVoice(); setPlus(null) }}>🎪</Tap>
      <Suspense fallback={<WaitDun />}><PlusPlay game={plus} onExit={() => { stopVoice(); setPlus(null) }} /></Suspense>
    </div>
  )
  if (cur) {
    const C = COMP[cur]
    return (
      <div className={css.room}>
        <Tap className={css.homeBtn} aria-label="놀이터로" onTap={() => { stopVoice(); setCur(null) }}>🎪</Tap>
        <Suspense fallback={<WaitDun />}><C /></Suspense>
      </div>
    )
  }
  const tip = suggestOther(NUM_IDS as string[]) ?? suggestOther(THINK_IDS as string[]) /* 19차 4-5: 같은 놀이 3판째면 다른 놀이를 반짝 */
  const card = (id: Id) => (
    <Tap key={id} className={css.card + (tip === id ? ' ' + css.tip : '')} onTap={() => void open(id)}>
      <span className={css.cardPic}>{GAMES[id].pic}</span><span className={css.cardName}>{GAMES[id].name}</span>
    </Tap>
  )
  const secNum = (
    <section key="num" className={css.sec + ' ' + css.secNum} aria-label="수 놀이">
      <h2>🔢 수 놀이</h2>
      <div className={css.grid}>
        <Tap className={css.card + ' ' + css.blocks} onTap={() => void open('blocks')}><span className={css.cardPic}>🧱</span><span className={css.cardName}>블록 놀이</span></Tap>
        {NUM_IDS.map(card)}
      </div>
    </section>
  )
  const secThink = (
    <section key="think" className={css.sec + ' ' + css.secThink} aria-label="생각 놀이">
      <h2>💡 생각 놀이</h2>
      <div className={css.grid}>
        {THINK_IDS.map(card)}
        <Tap className={css.card + ' ' + css.openCard + (openDone ? ' ' + css.openDone : '')} onTap={() => void open('open')}><span className={css.cardPic}>💭</span><span className={css.cardName}>오늘의 생각 질문</span>{openDone && <span className={css.star}>⭐</span>}</Tap>
      </div>
    </section>
  )
  return (
    <div className={css.room}>
      <h1 className={css.title}><TitleFriend />수·생각 놀이터</h1>
      <main className={css.secs}>{mathDay() ? [secNum, secThink] : [secThink, secNum]}
        {/* 18차 4번: 동생 방 놀이의 형 버전 (3단계) */}
        <section className={css.sec + ' ' + css.secPlus} aria-label="더 놀기">
          <h2>🧸 더 놀기</h2>
          <div className={css.grid}>{PLUS.map((p) => <Tap key={p.id} className={css.card} onTap={() => { sfx.pop(); stopVoice(); noteUse('num-think', 'plus-' + p.id, p.name); setPlus(p.id) }}><span className={css.cardPic}>{p.pic}</span><span className={css.cardName}>{p.name}</span></Tap>)}</div>
        </section>
      </main>
    </div>
  )
}
