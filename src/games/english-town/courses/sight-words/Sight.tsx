import { onRepeat } from '../../../../shared/audioBus'
import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { fillFrame, SIGHT_GAMES, sightRound, type SightQ } from '../../course'
import { finishPlay, kid, recordWord, setKidLevel, type KidId } from '../../progress'
import { hushEnglish, sayEn, sayKo } from '../../voice'
import { Drag, Speaker } from '../../ui'
import type { Word } from '../../logic'
import type { PlayProps } from '../../index'
import { Dots, Pic, readAlong, Sentence } from '../common'
import { Eye as PEye } from '../../../../shared/art/parts'
import css from '../courses.module.css'

/* 👀 과정 D: 자주 보는 단어 (Sight Words) — I, see, the, my … 20개를 모양째로
   한 판(5문제)에 놀이 하나, 판마다 돌아가며: 🎣 단어 낚시 → 🚃 문장 칸 채우기 → 🃏 반짝 카드
   맞히면 그 단어가 들어간 문장 + 장면 그림을 읽어 줌 (글자에 불). 별 기록은 sw-<단어> (09번 규칙: 첫 번 +1, 틀려도 안 깎임) */
const TOTAL = 5
const say1 = (w: Word) => sayEn(w.en === 'I' ? 'I' : w.en)

export default function Sight({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const game = useRef(SIGHT_GAMES[kid(k).sightAt % SIGHT_GAMES.length]).current
  const qs = useRef(sightRound(game, kid(k).words)).current
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'ask' | 'show' | 'hide' | 'good'>(game === 'flash' ? 'show' : 'ask')
  const [lit, setLit] = useState(-1)
  const [wob, setWob] = useState('')
  const tries = useRef(0)
  const busy = useRef(false)
  const met = useRef<Word[]>([])
  const q: SightQ = qs[i]
  const T = q.target

  const ask = async () => {
    if (game === 'fish') return sayEn(`Find "${T.en}"!`)
    if (game === 'frame') return sayEn(q.frame!.text.replace('___', '…'))
    return sayEn('Find the same word!')
  }
  useEffect(() => {
    busy.current = false; tries.current = 0; setLit(-1)
    void (async () => {
      await sleep(300)
      if (!alive()) return
      if (i === 0) await sayKo('et_sight_' + game)
      if (!alive()) return
      if (game === 'flash') {
        setPhase('show')
        await say1(T)
        await sleep(1500)
        if (!alive()) return
        sfx.click()
        setPhase('hide')
      } else setPhase('ask')
      if (alive()) await ask()
    })()
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const good = async (el: Element | null) => {
    busy.current = true
    hushEnglish()
    sfx.ding()
    celebrate('stars', { origin: el })
    recordWord(k, T.id, tries.current === 0)
    met.current.push(T)
    setPhase('good')
    await say1(T)
    if (!alive()) return
    await sleep(250)
    await readAlong(game === 'frame' ? fillFrame(q.frame!) : T.sentence ?? T.en, setLit, alive)
    if (!alive()) return
    await sleep(600)
    if (!alive()) return
    if (i + 1 >= TOTAL) {
      setKidLevel(k, { sightAt: kid(k).sightAt + 1 })
      finishPlay(k, 'sight')
      onDone(met.current)
      return
    }
    setI(i + 1)
  }
  const miss = (w: Word) => {
    tries.current++
    sfx.boing()
    setWob(w.id + ':' + Date.now())
    void say1(w)
  }
  const pick = (w: Word, el: Element | null) => {
    if (busy.current || phase === 'show') return
    if (w.id === T.id) void good(el)
    else miss(w)
  }
  /* 22차 4-3: 같은 물고기를 자꾸 누르면 말 대신 맞는 것이 통통 */
  useEffect(() => onRepeat(() => { setWob(''); setTimeout(() => setWob(T.id + ':' + Date.now()), 20) }), [T.id])
  const sentence = game === 'frame' ? fillFrame(q.frame!) : T.sentence ?? T.en
  const scene = game === 'frame' ? q.frame!.pic : T.scene ?? ''

  return (
    <div className={css.page + ' ' + (game === 'fish' ? css.pondBg : game === 'frame' ? css.trainBg2 : css.cardBg)}>
      <Speaker onTap={() => void ask()} />
      <Dots n={TOTAL} i={i} />
      {phase === 'good' ? (
        <div className={css.sceneBox} key={'g' + i}>
          <Pic tok={scene} className={css.scenePic} />
          <Sentence text={sentence} lit={lit} big />
        </div>
      ) : game === 'fish' ? (
        <>
          <p className={css.ask} lang="en">Find <b>{T.en}</b>!</p>
          <div className={css.pond} key={i}>
            {q.options.map((w, j) => (
              <Tap key={w.id} data-anim-scope="" className={css.fish + (wob.startsWith(w.id + ':') ? ' ' + css.wob : '')} style={{ animationDelay: j * -1.3 + 's' }} aria-label={w.en}
                onTap={(e) => pick(w, (e?.currentTarget as Element) ?? null)}>
                <svg viewBox="0 0 200 100" aria-hidden="true" data-probe-skip="">
                  <path d="M150 50 L196 18 L190 50 L196 82 Z" fill={FISH[j % 4]} stroke="#3B3651" strokeWidth="5" strokeLinejoin="round" />
                  <ellipse cx="88" cy="50" rx="78" ry="44" fill={FISH[j % 4]} stroke="#3B3651" strokeWidth="5" />
                  <PEye cx={34} cy={40} r={8} />
                </svg>
                <span className={css.fishWord} lang="en">{w.en}</span>
              </Tap>
            ))}
          </div>
        </>
      ) : game === 'frame' ? (
        <>
          <div className={css.sceneBox}>
            <Pic tok={scene} className={css.scenePicSm} />
            <p className={css.frame} lang="en">
              {q.frame!.text.split('___').map((part, j) => j === 0 ? <span key={j}>{part}</span> : <span key={j}><span className={css.slot} data-drop="slot">?</span>{part}</span>)}
            </p>
          </div>
          <div className={css.cards} key={i}>
            {q.options.map((w) => (
              <Drag key={w.id} label={w.en} className={css.wcard + (wob.startsWith(w.id + ':') ? ' ' + css.wob : '')}
                onTap={() => pick(w, document.querySelector('[data-drop="slot"]'))}
                onDrop={(t) => { if (t !== 'slot' || busy.current) return false; pick(w, document.querySelector('[data-drop="slot"]')); return w.id === T.id }}>
                <span lang="en">{w.en}</span>
              </Drag>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className={css.flashBox}>
            <div className={css.flash + (phase === 'hide' ? ' ' + css.flipped : '')}>
              <span className={css.flashFront} lang="en">{T.en}</span>
              <span className={css.flashBack}>⭐</span>
            </div>
          </div>
          <div className={css.cards} key={i}>
            {phase === 'hide' && q.options.map((w) => (
              <Tap key={w.id} className={css.wcard + (wob.startsWith(w.id + ':') ? ' ' + css.wob : '')} aria-label={w.en} onTap={(e) => pick(w, (e?.currentTarget as Element) ?? null)}>
                <span lang="en">{w.en}</span>
              </Tap>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
const FISH = ['#FFB38A', '#9FD8F0', '#FFE08A', '#C8B5F0']
