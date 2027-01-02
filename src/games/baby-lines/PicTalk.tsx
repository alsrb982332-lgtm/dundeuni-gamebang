import { enOf } from '../../shared/spell'
import { useEffect, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import babyCss from '../../shared/baby/baby.module.css'
import { withAuto } from '../../shared/audioBus'
import { freshAsk } from '../../shared/listenGate'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
import { sayText, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { BWORDS, T } from '../baby-play/data'
import css from './lines.module.css'

/* 2027-01-02 부모: 「동생은 만 2세라 쓰기는 아직 말이 안 됨 — 그림을 보고 그게 뭔지 소리로 알려 주는 수준」
   → 선 긋기·이름 쓰기 대신 그림 하나를 크게 보여 주고 이름을 들려줌. 누르면 통통 + 한 번 더. 맞고 틀림·끝 없음 */
export function PicTalk() {
  const [list, setList] = useState(() => shuffle(BWORDS)), [k, setK] = useState(0), [hop, setHop] = useState(0), on = useRef(true)
  const w = list[k], tell = () => sayText(T.word(w.w))
  useEffect(() => { on.current = true; noteUse('trace', 'pictalk', '이게 뭐야?'); return () => { on.current = false; stopVoice() } }, [])
  useEffect(() => { freshAsk(); const t = setTimeout(() => void withAuto('first', tell), k ? 350 : 1100); return () => clearTimeout(t) }, [w]) // eslint-disable-line react-hooks/exhaustive-deps
  const turn = (d: number) => { sfx.pop(); setHop(0); if (k + d >= list.length || k + d < 0) { setList(shuffle(BWORDS)); setK(0) } else setK(k + d) }
  return (
    <div className={css.talk} data-pictalk={w.w}>
      <SceneBg scene="field" />
      <ListenButton onTap={() => { stopVoice(); void tell() }} />
      <Tap className={css.talkPic} data-hear="" aria-label={w.w} onTap={() => { setHop(hop + 1); stopVoice(); void tell() }}><span key={hop} data-hop={hop ? '' : undefined}><Pic e={w.e} /></span><b>{w.w}<small lang="en">{enOf(w.w)}</small></b></Tap>
      <nav className={css.talkNav}>
        <Tap className={babyCss.arrow} data-hear="" aria-label="앞 그림" onTap={() => turn(-1)}><Pic e="⬅️" className={babyCss.arrowPic} /></Tap>
        <Tap className={babyCss.arrow} data-hear="" data-next="" aria-label="다음 그림" onTap={() => turn(1)}><Pic e="➡️" className={babyCss.arrowPic} /></Tap>
      </nav>
    </div>
  )
}
