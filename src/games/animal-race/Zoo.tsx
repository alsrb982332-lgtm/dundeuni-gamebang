import { useEffect, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { withAuto } from '../../shared/audioBus'
import { hearWord } from '../../shared/heardWords'
import { usePace } from '../../shared/pace'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { ANIMALS, BUGS, up, ZOO } from './lines'
import { medalStore } from './medals'
import { talk } from './say'
import css from './race.module.css'

/* 33번 2-5: 메달 동물원 — 땅·바다·하늘 세 쪽 + 34번 곤충·연못 쪽. 모은 친구는 누르면 폴짝 + 「Lion! 사자!」, 못 모은 친구는 그림자와 「?」 */
const PAGES = ['land', 'sea', 'sky', 'bug'] as const, TAB = { land: '🌳', sea: '🌊', sky: '☁️', bug: '🐞' }
type Page = (typeof PAGES)[number]
export function Zoo({ onBack }: { onBack: () => void }) {
  const alive = useAlive(), pace = usePace(), { word, show } = useBigWord(), { got } = medalStore.use()
  const [t, setT] = useState<Page>('land'), list = t === 'bug' ? BUGS : ANIMALS.filter((a) => a.track === t), [hop, setHop] = useState({ id: '', n: 0 })
  const hi = (press = false) => talk([[ZOO.name, 'ko']], alive, press)
  useEffect(() => { const x = setTimeout(() => void withAuto('first', () => hi()), 350); return () => clearTimeout(x) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (id: string, en: string, ko: string) => {
    if (!got.includes(id)) { sfx.pop(); return }
    if (!pace.open()) return
    sfx.pop(); setHop((h) => ({ id, n: h.n + 1 })); hearWord(en)
    const said = talk([[up(en) + '!', 'en'], [ko + '!', 'ko']], alive, true); show(up(en) + '!', said); void pace.hold(said)
  }
  return (
    <div className={css.room} data-step="zoo" data-t={t}>
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>메달 동물원</h1>
      <div className={css.grid} data-n={list.length} data-zoo="">
        {list.map((a) => { const on = got.includes(a.id); return (
          <Tap key={a.id} className={css.pal} data-paced="" data-pal={a.id} data-got={on ? '' : undefined} aria-label={on ? a.ko : '아직 못 만난 친구'} onTap={() => tap(a.id, a.en, a.ko)}>
            {on && <span className={css.medal}><Pic e="🥇" /></span>}
            <span key={hop.id === a.id ? hop.n : 0} className={css.zooArt} data-hop={hop.id === a.id ? '' : undefined}>{hop.id === a.id ? <AnimalPal id={a.id} motion="go" face="joy" /> : <PalPic id={a.id} />}</span>
            <b>{on ? a.ko : '?'}</b>
          </Tap>) })}
      </div>
      <nav className={css.nav}>
        {PAGES.map((p) => <Tap key={p} className={css.navBtn} data-on={p === t ? '' : undefined} aria-label={{ land: '땅', sea: '바다', sky: '하늘', bug: '곤충과 연못' }[p]} onTap={() => { sfx.pop(); setT(p); setHop({ id: '', n: 0 }) }}><Pic e={TAB[p]} /></Tap>)}
        <Tap className={css.goBtn} data-back="" onTap={() => { sfx.pop(); onBack() }}><Pic e="🏁" /><span>달리러 가기</span></Tap>
      </nav>
      <BigWord word={word} />
      <ListenButton onTap={() => void hi(true)} />
    </div>
  )
}
