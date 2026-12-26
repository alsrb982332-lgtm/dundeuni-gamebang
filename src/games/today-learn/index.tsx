import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { registerLines, say, stopVoice } from '../../shared/useVoice'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { flushStores } from '../../shared/storage'
import { LearnEmbed, type Result } from '../../shared/learn/Quiz'
import { areaStage, placed, setPlaced, skillById, type Area } from '../../shared/learn/engine'
import { resetClock } from '../../shared/mission'
import { noteUse } from '../../parent/usage'
import { themeOfWeek } from '../hangul-town/data'
import { mathDay } from '../num-think'
import { STEPS, tlStore, todayState } from './store'
import { stepLabel } from './Band'
import { Pic } from '../../shared/art/Pic'
import { growMyDino } from '../../shared/myDino'
import { MyDinoThumb } from '../../app/MyDino'
import VOICE from './voice.json'
import css from './today.module.css'

/* 13번 의뢰서 F (2026-12-26): 「오늘의 학습」 — 형 방 메인 위 띠. 10~15분: 한글 → 수·생각(요일마다 번갈아) → 영어 → 놀이
   - 칸마다 5~6문제 (그 영역 단계에 맞는 놀이 하나 — 학습 엔진이 문제를 고름). 이번 주 주제는 한글 마을과 같음
   - 영역을 처음 하면 첫 5문제로 단계를 정함 (배치) · 연속 기록(스트릭) 없음 · 안에서 쓰기는 하지 않음
   - 이름 쓰기 미션 뒤에 열리고, 하는 동안 쓰기 미션 시계는 멈춤 (끝나면 시계를 처음부터) · 끝나면 「오늘은 여기까지!」 */
registerLines(VOICE, '오늘의 학습')

const L = <T,>(f: () => Promise<{ default: T }>) => lazy(f as () => Promise<{ default: ComponentType<Record<string, unknown>> }>)
const KO: ComponentType<{ onExit: () => void }>[] = [
  lazy(() => import('../hangul-town/QuizHouses').then((m) => ({ default: m.Market }))),
  lazy(() => import('../hangul-town/QuizHouses').then((m) => ({ default: m.Expr }))),
  lazy(() => import('../hangul-town/QuizHouses').then((m) => ({ default: m.Pond }))),
]
const NUM: ComponentType[] = ['MoreLess', 'Bus', 'Ordinal', 'Story', 'Measure'].map((n) => lazy(() => import('../num-think/Num').then((m) => ({ default: (m as unknown as Record<string, ComponentType>)[n] }))))
const THINK: ComponentType[] = ['Sort', 'Pattern', 'Cause', 'Clue'].map((n) => lazy(() => import('../num-think/Think').then((m) => ({ default: (m as unknown as Record<string, ComponentType>)[n] }))))
const Spell = L(() => import('../english-town/courses/spelling/SpellShop'))
const Balloon = L(() => import('../english-town/games/Balloon'))
void L

const dayNo = () => Math.floor(Date.now() / 86400000)
/** 한글 놀이: 단계 1~2 = 낱말 시장·표현말, 3~4 = 표현말·말놀이 연못 (날마다 번갈아) */
const koPick = (st: number) => (st <= 2 ? [0, 1] : [1, 2])[dayNo() % 2]

export default function TodayLearn({ onExit }: GameProps) {
  const alive = useAlive()
  const complete = useComplete()
  const t = tlStore.use()
  const st = todayState(t)
  const math = mathDay()
  const area: Area | null = st.step === 'ko' ? 'ko' : st.step === 'mt' ? (math ? 'num' : 'think') : st.step === 'en' ? 'en' : null
  const [go, setGo] = useState(false)
  const theme = themeOfWeek()
  useEffect(() => { noteUse('today-learn', st.step, '오늘 하면 재밌는 놀이') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setGo(false)
    const tm = setTimeout(() => void (async () => {
      if (st.step === 'play') { complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('tl_end') }); return }
      await say(st.step === 'ko' && !t.started ? 'tl_hi' : 'tl_' + (area ?? 'play'))
      if (!alive()) return
      if (area && !placed(area)) await say('tl_place')
      if (alive()) setGo(true)
    })(), 500)
    return () => clearTimeout(tm)
  }, [st.step]) // eslint-disable-line react-hooks/exhaustive-deps

  /** 한 칸 끝: 처음이면 첫 5문제로 단계 정하기 → 다음 칸 */
  const next = (r: Result[]) => {
    if (area && !placed(area)) {
      const base = areaStage(area)
      const first5 = r.slice(0, 5)
      const ok = first5.filter((x) => x.firstTry).length
      const hi = Math.max(base, ...first5.map((x) => skillById(x.skill)?.stage ?? base))
      setPlaced(area, (ok >= 4 ? Math.min(4, hi + (hi === base ? 1 : 0)) : ok <= 2 ? Math.max(1, base - 1) : base) as 1 | 2 | 3 | 4)
    }
    stopVoice()
    const i = STEPS.indexOf(st.step)
    const nx = STEPS[i + 1] ?? 'play'
    tlStore.set((s) => ({ ...s, day: st.day, step: nx, started: true, done: nx === 'play' }))
    if (nx === 'play') { resetClock(); growMyDino('learn'); void flushStores() } /* 13차 H: 오늘의 학습을 끝내면 내 공룡이 자람 */
  }
  const body = useMemo(() => {
    if (!area) return null
    const stg = areaStage(area)
    if (area === 'ko') { const C = KO[koPick(stg)]; return <C onExit={() => next([])} /> }
    if (area === 'num') { const C = NUM[dayNo() % NUM.length]; return <C /> }
    if (area === 'think') { const C = THINK[dayNo() % THINK.length]; return <C /> }
    const C = stg <= 1 ? Balloon : Spell
    return <C who="hyeong" onDone={() => next([])} />
  }, [st.step, go]) // eslint-disable-line react-hooks/exhaustive-deps

  const bar = (
    <div className={css.bar}>
      <span className={css.week}>이번 주 {theme.pic} {theme.name}</span>
      <span className={css.steps}>
        {STEPS.map((s, k) => (
          <span key={s} className={css.step + (s === st.step ? ' ' + css.now : STEPS.indexOf(st.step) > k ? ' ' + css.done : '')}>
            <Pic e={STEPS.indexOf(st.step) > k ? '⭐' : stepLabel(s)[0]} className={css.stepPic} />{stepLabel(s)[1]}
          </span>
        ))}
      </span>
    </div>
  )
  if (st.step === 'play') {
    return (
      <div className={css.room}>
        {bar}
        <div className={css.end}>
          <Dundeuni face="cheer" className={css.endPic} />
          <p className={css.endText}>오늘은 여기까지!</p>
          <p className={css.endDino}><MyDinoThumb className={css.endDinoPic} /> 내 공룡도 쑥 자랐어!</p>
          <Tap className="big-btn" onTap={() => { stopVoice(); onExit() }}>🎮 놀러 가기</Tap>
        </div>
      </div>
    )
  }
  return (
    <div className={css.room}>
      {bar}
      <div className={css.play}>
        {go ? (
          <LearnEmbed.Provider value={{ done: next }}>
            <Suspense fallback={<div className={css.wait}><Dundeuni face="cheer" className={css.endPic} /></div>}>{body}</Suspense>
          </LearnEmbed.Provider>
        ) : (
          <div className={css.wait}><Dundeuni face="joy" className={css.endPic} /><p className={css.endText}>{area === 'ko' ? '한글' : area === 'num' ? '수 놀이' : area === 'think' ? '생각 놀이' : '영어'}</p></div>
        )}
      </div>
    </div>
  )
}
