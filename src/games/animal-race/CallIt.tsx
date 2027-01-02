import { useEffect, useRef, useState } from 'react'
import { AnimalPal } from '../../shared/art/characters/animalpals/AnimalPal'
import { Pic } from '../../shared/art/Pic'
import { callLine, cheerLine, firstWord, fullLine, isPal } from '../../shared/learn/firstWords'
import { sleep } from '../../shared/storage'
import { Both } from './Panel'
import { hush, talk } from './say'
import css from './race.module.css'

/* 33번 2-1 ③: 한 판에 한 번, 마지막에 「상어야 헤엄쳐! 하고 불러 볼까? Swim, shark!」
   3초 기다림 (말하지 않아도 됨. 녹음·채점 없음) → 그림이 지나가며 「The shark is swimming!」 */
export function CallIt({ en, onDone }: { en: string; onDone: () => void }) {
  const w = firstWord(en), [go, setGo] = useState(false), on = useRef(true), fin = useRef(onDone); fin.current = onDone
  useEffect(() => {
    on.current = true; const live = () => on.current
    void (async () => {
      if (!w) return fin.current()
      await hush(200); await talk([callLine(w), cheerLine(w)], live); await sleep(3000); if (!live()) return
      setGo(true); await Promise.all([talk([fullLine(w)], live), sleep(1900)]); await hush(200); if (live()) fin.current()
    })()
    return () => { on.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!w) return null
  return <div className={css.call} data-call={en} data-go={go ? '' : undefined}>
    <span className={css.callArt}>{isPal(w) ? <AnimalPal id={w.en} motion={go ? 'go' : 'idle'} face="joy" className={css.callPal} /> : <Pic e={w.e!} />}</span>
    <Both s={cheerLine(w)[0].replace('!', '').toLowerCase()} />
  </div>
}
