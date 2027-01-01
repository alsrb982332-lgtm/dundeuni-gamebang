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

const L = (name: string) => lazy(() => (name === 'SnackBotsGame' ? import('../snack-bots') : name === 'AnimalRace' ? import('../animal-race') : name in NEW19 ? import('./More19') : name in NUM ? import('./Num') : import('./Think')).then((m) => ({ default: (m as unknown as Record<string, ComponentType>)[name] })))
const NUM = { MoreLess: 1, Bus: 1, Ordinal: 1, Story: 1, Measure: 1 }
const NEW19 = { Stones: 1, Share: 1 } /* 19차 4-3 새 놀이 */
type Id = 'bots' | 'race' | 'stones' | 'share' | 'more' | 'bus' | 'ord' | 'story' | 'measure' | 'sort' | 'pattern' | 'cause' | 'clue' | 'plan' | 'open'
const GAMES: Record<Id, { comp: string; pic: string; name: string }> = {
  bots: { comp: 'SnackBotsGame', pic: '⚽', name: '로봇 공놀이' }, /* 26번 */
  race: { comp: 'AnimalRace', pic: '🦁', name: '동물 달리기' }, /* 27번 */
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
const COMP = Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, L(g.comp)])) as unknown as Record<Id, ComponentType<{ onExit: () => void }>>
const NUM_IDS: Id[] = ['bots', 'race', 'share', 'stones', 'more', 'bus', 'ord', 'story', 'measure']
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
        <Suspense fallback={<WaitDun />}><C onExit={() => { stopVoice(); setCur(null) }} /></Suspense>
      </div>
    )
  }
  const tip = suggestOther(NUM_IDS as string[]) ?? suggestOther(THINK_IDS as string[]) /* 19차 4-5: 같은 놀이 3판째면 다른 놀이를 반짝 */
  return <Menu tip={tip} openDone={openDone} onOpen={(id) => void open(id)} onPlus={(p) => { sfx.pop(); stopVoice(); noteUse('num-think', 'plus-' + p.id, p.name); setPlus(p.id) }} />
}

/* 21차 1-1: 놀이 17개를 한 화면에 넣지 않음 — 위 큰 단추 3개(수 놀이·생각 놀이·더 놀기)로 고른 묶음만.
   한 쪽에 8장까지(세로 2칸 × 4줄 · 가로 4칸 × 2줄), 넘치면 카드를 줄이지 않고 화살표로 넘김. 처음엔 오늘 할 놀이가 있는 묶음 */
type Card = { key: string; pic: string; name: string; cls?: string; star?: boolean; tap: () => void }
type Group = 'num' | 'think' | 'plus'
export const PAGE = 8
export const pagesOf = <T,>(l: T[]): T[][] => Array.from({ length: Math.max(1, Math.ceil(l.length / PAGE)) }, (_, k) => l.slice(k * PAGE, k * PAGE + PAGE))
let lastGroup: Group | null = null
function Menu({ tip, openDone, onOpen, onPlus }: { tip?: string | null; openDone: boolean; onOpen: (id: Id | 'blocks') => void; onPlus: (p: (typeof PLUS)[number]) => void }) {
  const [g, setG] = useState<Group>(() => (tip ? ((NUM_IDS as string[]).includes(tip) ? 'num' : 'think') : lastGroup ?? (mathDay() ? 'num' : 'think')))
  const [page, setPage] = useState(0)
  const one = (id: Id): Card => ({ key: id, pic: GAMES[id].pic, name: GAMES[id].name, cls: tip === id ? css.tip : id === 'open' ? css.openCard : '', star: id === 'open' && openDone, tap: () => onOpen(id) })
  const all: Record<Group, Card[]> = {
    num: [{ key: 'blocks', pic: '🧱', name: '블록 놀이', cls: css.blocks, tap: () => onOpen('blocks') }, ...NUM_IDS.map(one)],
    think: [...THINK_IDS.map(one), one('open')],
    plus: PLUS.map((p) => ({ key: p.id, pic: p.pic, name: p.name, tap: () => onPlus(p) })),
  }
  const more = (globalThis as { __ntMore?: number }).__ntMore ?? 0 /* 점검용 (check:cover): 놀이가 20개로 늘어도 안 겹치는지 */
  const list = more ? [...all[g], ...Array.from({ length: Math.max(0, more - all[g].length) }, (_, k) => ({ ...all[g][k % all[g].length], key: 'x' + k }))] : all[g]
  const pages = pagesOf(list), at = Math.min(page, pages.length - 1)
  const pick = (x: Group) => { sfx.pop(); lastGroup = x; setG(x); setPage(0) }
  return (
    <div className={css.room}>
      <h1 className={css.title}><TitleFriend />수·생각 놀이터</h1>
      <main className={css.secs}>
        <div className={css.tabs} role="tablist">
          {([['num', '🔢', '수 놀이'], ['think', '💡', '생각 놀이'], ['plus', '🧸', '더 놀기']] as [Group, string, string][]).map(([id, pic, name]) => (
            <Tap key={id} role="tab" aria-selected={g === id} data-g={id} className={css.tab + (g === id ? ' ' + css.tabOn : '')} onTap={() => pick(id)}><span className={css.tabPic}>{pic}</span><span>{name}</span></Tap>
          ))}
        </div>
        <section className={css.sec} data-g={g} aria-label={g === 'num' ? '수 놀이' : g === 'think' ? '생각 놀이' : '더 놀기'}>
          <div className={css.grid}>
            {pages[at].map((c) => (
              <Tap key={c.key} className={css.card + (c.cls ? ' ' + c.cls : '')} onTap={c.tap}>
                <span className={css.cardPic}>{c.pic}</span><span className={css.cardName}>{c.name}</span>{c.star && <span className={css.star}>⭐</span>}
              </Tap>
            ))}
          </div>
          {pages.length > 1 && <div className={css.pager}>
            <Tap className={css.pageBtn} aria-label="앞 쪽" disabled={at === 0} onTap={() => { sfx.pop(); setPage(at - 1) }}>⬅️</Tap>
            <span className={css.dotsRow}>{pages.map((_, k) => <i key={k} className={k === at ? css.now : ''} />)}</span>
            <Tap className={css.pageBtn} aria-label="다음 쪽" disabled={at === pages.length - 1} onTap={() => { sfx.pop(); setPage(at + 1) }}>➡️</Tap>
          </div>}
        </section>
      </main>
    </div>
  )
}
