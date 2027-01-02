import { useEffect, useRef, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { withAuto } from '../../shared/audioBus'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { Pic } from '../../shared/art/Pic'
import { freshAsk } from '../../shared/listenGate'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { sfx } from '../../shared/sfx'
import { createStore, shuffle, sleep } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { say } from '../../shared/useVoice'
import { hush, talk } from '../animal-race/say'
import { animal } from '../animal-race/lines'
import { Hidden } from './Hidden'
import { LAND, PEEK, peekAsk, type Cover } from './lines'
import room from './playground.module.css'
import css from './peek.module.css'

/* 33번 2-7 까꿍 숨바꼭질 (동생 방, 「동물 소리 놀이」 안) — 두 곳(상자·나무)에 한 마리. 맞으면 까꿍 하고 춤, 빈 곳이면 나비 + 「여기 없네!」 + 귀 까딱.
   세 번이면 끝, 셋이 같이 춤. 지는 것 없음. 세 판을 한 뒤에는 숨는 곳이 셋 */
const store = createStore<{ version: 1; n: number }>('peek', { version: 1, n: 0 })
const N = 3
export function Peek() { const [k, setK] = useState(0); return <Round key={k} onAgain={() => setK(k + 1)} /> }
export default Peek
function Round({ onAgain }: { onAgain: () => void }) {
  const alive = useAlive(), complete = useComplete()
  const [set] = useState(() => { const at: Cover[] = store.get().n >= 3 ? ['box', 'tree', 'house'] : ['box', 'tree']; return { at, ids: shuffle(LAND.map((a) => a.id)).slice(0, N), hide: Array.from({ length: N }, () => at[Math.floor(Math.random() * at.length)]) } })
  const [k, setK] = useState(0), [ph, setPh] = useState<'show' | 'find' | 'found' | 'fin'>('show'), [fly, setFly] = useState<{ at: Cover; n: number } | null>(null), [wig, setWig] = useState(false), busy = useRef(false)
  const id = set.ids[k], ko = animal(id).ko, here = set.hide[k]
  const ask = (press = false) => talk([[peekAsk(ko), 'ko']], alive, press)
  const wiggle = async () => { for (let j = 0; j < 4; j++) { if (!alive()) return; setWig(j % 2 === 0); await sleep(300) } setWig(false) }
  useEffect(() => {
    let on = true; const ok = () => on && alive()
    busy.current = true; setPh('show'); setFly(null); freshAsk()
    void (async () => {
      await sleep(350); if (!ok()) return
      await withAuto('first', () => talk([...(k ? [] : [[PEEK.name, 'ko'] as [string, 'ko']]), [ko + '!', 'ko']], ok)); await hush(450); if (!ok()) return
      sfx.whoosh(); setPh('find'); freshAsk(); await sleep(450); if (!ok()) return
      await withAuto('first', () => ask()); busy.current = false
    })()
    return () => { on = false }
  }, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  useIdle(() => { if (!busy.current) { void withAuto('repeat', () => ask()); void wiggle() } }, [k, ph, fly?.n], ph === 'find')
  const tap = async (at: Cover) => {
    if (busy.current || ph !== 'find') return
    busy.current = true; sfx.pop()
    if (at !== here) {
      setFly((f) => ({ at, n: (f?.n ?? 0) + 1 }))
      await talk([[PEEK.none, 'ko']], alive, true); if (!alive()) return
      await wiggle(); busy.current = false; return
    }
    setPh('found'); await talk([[PEEK.boo, 'ko'], [ko + '!', 'ko']], alive, true); await Promise.all([hush(700), sleep(1500)]); if (!alive()) return
    if (k + 1 < N) { setK(k + 1); return }
    store.set((s) => ({ ...s, n: s.n + 1 })); setPh('fin'); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') })
  }
  return (
    <div className={room.room + ' ' + css.peek} data-peek={ph} data-k={k}>
      <SceneBg scene="field" />
      {ph === 'show' && <div className={css.big}><AnimalPal id={id} motion="idle" face="joy" /></div>}
      {(ph === 'find' || ph === 'found') && <div className={css.spots} data-n={set.at.length}>{set.at.map((at) => (
        <Tap key={at} className={css.spot} data-hear={ph === 'find' && !fly ? '' : undefined} data-opt="" data-at={at} data-ok={at === here ? '' : undefined} aria-label="여기" onTap={() => void tap(at)}>
          <Hidden id={at === here && ph === 'find' ? id : undefined} at={at} up out={wig} />
          {at === here && ph === 'found' && <span className={css.out}><AnimalPal id={id} motion="go" face="joy" /></span>}
          {fly?.at === at && <span key={fly.n} className={css.fly}><PalPic id="butterfly" motion="go" /></span>}
        </Tap>))}</div>}
      {ph === 'fin' && <div className={css.fin}>
        <div className={css.row}>{set.ids.map((x) => <span key={x}><AnimalPal id={x} motion="go" face="joy" /></span>)}</div>
        <Tap className={babyCss.arrow} aria-label="한 번 더" onTap={() => { sfx.pop(); onAgain() }}><Pic e="🔁" className={babyCss.arrowPic} /></Tap>
      </div>}
      {ph !== 'fin' && <ListenButton onTap={() => { if (!busy.current) void ask(true) }} />}
    </div>
  )
}
