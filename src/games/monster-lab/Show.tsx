import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SceneBg } from '../../shared/SceneBg'
import { ListenButton } from '../../shared/ListenButton'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { sfx } from '../../shared/sfx'
import { stopVoice } from '../../shared/useVoice'
import { MonsterView, type MonsterHandle } from './MonsterView'
import type { Recipe } from './recipe'
import { introEn } from './talk'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { isBabyRoom } from '../../shared/room'
import css from './lab.module.css'

/** 합체 → 완성한 괴물과 노는 화면. 누르면 반응은 두 번까지(15차 규칙), 합체 중에 누르면 건너뜀 */
export function Show({ recipe, name, born, onIntro, children, back }: { recipe: Recipe; name?: string; born?: boolean; onIntro?: () => void; children?: ReactNode; back?: ReactNode }) {
  const alive = useAlive()
  const complete = useComplete()
  const m = useRef<MonsterHandle>(null)
  const pieces = useRef(introEn(recipe, isBabyRoom()).map((t) => ({ t, lang: 'en-US' })))
  const big = useBigWord()
  const [ready, setReady] = useState(!born)
  useEffect(() => { const h = document.documentElement; h.dataset.comp = 'high'; return () => { delete h.dataset.comp } }, [])
  const intro = async () => { void m.current?.hello(); await m.current?.say(pieces.current, big.show) }
  useEffect(() => {
    let on = true
    const run = async () => {
      if (born) {
        sfx.boing()
        await m.current?.merge(() => complete({ type: 'confetti', big: true, sound: 'clap' }))
        if (!on || !alive()) return
        setReady(true)
      }
      await intro()
      if (on && alive()) onIntro?.()
    }
    const t = setTimeout(() => void run(), 60)
    return () => { on = false; clearTimeout(t) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.show} onPointerDown={ready ? undefined : () => m.current?.skip()}>
      <SceneBg scene="field" />
      {back}
      {ready && <ListenButton onTap={() => { stopVoice(); void intro() }} />}
      <div className={css.showStage}><BigWord word={big.word} /><MonsterView ref={m} recipe={recipe} react={ready} onText={big.show} className={css.mon} label="완성한 괴물" /></div>
      <div className={css.showName} data-on={ready ? '' : undefined}>{name}</div>
      <div className={css.showBtns}>{ready && children}</div>
    </div>
  )
}
