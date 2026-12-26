import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react'
import type { GameProps } from '../registry'
import { LearnEmbed } from '../../shared/learn/Quiz'
import { WaitDun } from '../../shared/actor/Live'
import { Pic } from '../../shared/art/Pic'
import { stopVoice } from '../../shared/useVoice'
import { useAlive } from '../../shared/useAlive'
import { useGo } from '../../kids-mode/BackGuard'
import { noteUse } from '../../parent/usage'
import type { PlayProps } from '../baby-play/Round'
import { PATH_PICS, pathNext, pathStep } from './store'
import css from './path.module.css'

/* 17차 C-2 「오늘의 놀이 길」: 말(3문제) → 수·모양(3문제, 날마다 다른 놀이) → 공룡나라에서 한 판. 설명 없이 바로 첫 문제 */
const W = (n: 'Find' | 'Errand') => lazy(() => import('../baby-play/Words').then((m) => ({ default: m[n] })))
const N = (n: 'Many' | 'Same' | 'Color' | 'Shape') => lazy(() => import('../baby-play/Nums').then((m) => ({ default: m[n] })))
const WORD: LazyExoticComponent<ComponentType<PlayProps>>[] = [W('Find'), W('Find'), W('Errand')]
const NUM: LazyExoticComponent<ComponentType<PlayProps>>[] = [N('Many'), N('Same'), N('Color'), N('Shape')]
const dayNo = () => Math.floor(Date.now() / 86400000)

export default function PlayPath({ onExit }: GameProps) {
  const alive = useAlive()
  const go = useGo()
  /* 다 한 뒤 다시 들어와도 처음부터 한 번 더 할 수 있음 */
  const [step, setStep] = useState(() => { const s = pathStep(); return s >= 2 ? (s === 2 ? 2 : 0) : s })
  const moved = useRef(false)
  useEffect(() => { noteUse('play-path', String(step), '오늘의 놀이 길') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step === 2 && !moved.current) { moved.current = true; stopVoice(); go('/play/dino') } }, [step]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { if (!alive()) return; pathNext(step); setStep(step + 1) }
  const C = step === 0 ? WORD[dayNo() % WORD.length] : NUM[dayNo() % NUM.length]
  return (
    <>
      {step < 2 && (
        <LearnEmbed.Provider value={{ done: next }}>
          <Suspense fallback={<WaitDun />}><C key={step} onExit={onExit} /></Suspense>
        </LearnEmbed.Provider>
      )}
      <div className={css.bar} aria-hidden="true">{PATH_PICS.map((e, k) => <span key={k} className={css.dot + (k === step ? ' ' + css.now : k < step ? ' ' + css.done : '')}><Pic e={k < step ? '⭐' : e} /></span>)}</div>
    </>
  )
}
