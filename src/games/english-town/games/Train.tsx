import { useEffect, useRef, useState } from 'react'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { confusable, fitsTrain, pickWords, platform, shuffleR, TRAIN_ORDER, trainCars, trainLetter, up, type Word } from '../logic'
import { recordAnswer } from '../../../shared/learn/engine'
import { Tap } from '../../../shared/Tap'
import { finishPlay, kid, recordWord, setKidLevel, type KidId } from '../progress'
import { hasPhonicsSound, hushEnglish, sayEn, sayKo, sayPhonics, sayWord } from '../voice'
import { Drag, Speaker, WordPic } from '../ui'
import { poolFor, statsOf } from '../play'
import type { PlayProps } from '../index'
import css from '../english.module.css'
import { sayPhrase } from '../phrases'
import { TrainStation } from './TrainStation'
import { createStore } from '../../../shared/storage'
const beat = createStore<{ version: 1; seen: string[] }>('enBeat', { version: 1, seen: [] })

/* 🚂 놀이 2: 알파벳 기차 칙칙폭폭 (Phonics Train)
   기차 칸의 글자(대문자+소문자 Bb)와 첫소리가 같은 그림을 끌어다 태우기 → 칸 3개를 채우면 출발 → 스티커
   글자 순서: s a t p i n → m d g o c k → 나머지 (phonics.json)
   첫소리(/b/)는 녹음이 있어야 정확함 — 없으면 「B… bear」처럼 대표 낱말로 대신 (voice.ts sayPhonics)
   틀린 그림: 「Cat. /k/ /k/ cat!」 하고 승강장으로 살살 돌아감 · 아기 모드: 글자 없이 눌러서 태우기만 */

/* 23차 (2026-12-25): 형 방은 먼저 알파벳 기차역(기차 5대) → 「기차에 태우기 놀이」 */
export default function Train(props: PlayProps) {
  const baby = props.who === 'dong'
  const [go, setGo] = useState(baby)
  const l = TRAIN_ORDER[kid(props.who === 'both' ? 'hyeong' : props.who).trainAt % TRAIN_ORDER.length]
  return go ? <TrainPlay {...props} /> : <TrainStation start={l} onGo={() => setGo(true)} />
}

function TrainPlay({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const baby = k === 'dong'
  const letter = useRef(trainLetter(TRAIN_ORDER[kid(k).trainAt % TRAIN_ORDER.length])).current
  const babyWords = useRef(pickWords(poolFor(true), statsOf('dong'), 6)).current
  const cars = baby ? 3 : trainCars(letter)
  const [boarded, setBoarded] = useState<Word[]>([])
  const [cards, setCards] = useState<Word[]>(() => (baby ? babyWords.slice(0, 3) : platform(letter, [])))
  const [going, setGoing] = useState(false)
  const [shake, setShake] = useState('')
  const tries = useRef<Record<string, number>>({})
  const busy = useRef(false)
  const wrongSeq = useRef(0)
  const U = letter.l.toUpperCase()

  const intro = async () => {
    if (baby) return void (await sayKo('et_train_baby'))
    await sayKo('et_train_intro', { L: U })
    if (!alive()) return
    await sayEn(`${U}, ${U}!`)
    if (!alive()) return
    /* 19차 4-3 소리 세 박자: 손뼉에 맞춰 「s, s, sun!」 (새 글자를 처음 만날 때 한 번, 그 뒤엔 예전처럼 소리 두 번 + 낱말) */
    const w0 = letter.words[0]
    if (hasPhonicsSound(letter.l) && w0 && !beat.get().seen.includes(letter.l)) {
      beat.set((b) => ({ ...b, seen: [...b.seen, letter.l] }))
      for (const step of [0, 1, 2]) { sfx.clap(); await (step < 2 ? sayPhonics(letter.l) : sayWord(w0)); if (!alive()) return; await sleep(250) }
    } else if (hasPhonicsSound(letter.l)) { await sayPhonics(letter.l); if (!alive()) return; await sleep(200); await sayPhonics(letter.l); if (!alive()) return }
    await sayEn(letter.words.slice(0, 3).map((w) => w.en).join(', ') + '!')
    if (!alive()) return
    await sayKo(letter.end ? 'et_train_board_end' : 'et_train_board')
  }
  useEffect(() => { const t = setTimeout(() => void intro(), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const board = async (w: Word) => {
    busy.current = true
    hushEnglish()
    sfx.ding()
    const nb = [...boarded, w]
    setBoarded(nb)
    if (!baby) recordWord(k, w.id, !tries.current[w.id])
    celebrate('stars', { origin: document.querySelector('[data-drop="train"]') })
    await sayWord(w)
    if (!alive()) return
    if (nb.length >= cars && !baby && !askedL.current) {
      /* 19차 4-3: 떠나기 전에 「S 어디 있지?」 — 글자 이름(en.letter.name) */
      askedL.current = true; setCards([]); busy.current = false
      setLetters(shuffleR([U, ...shuffleR('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((x) => !confusable(x.toLowerCase(), letter.l) && x !== U), Math.random).slice(0, 3)], Math.random))
      await sayKo('et_train_where', { L: U })
      return
    }
    if (nb.length >= cars) await depart(nb)
    else setCards(baby ? shuffleR(babyWords.filter((x) => !nb.includes(x)), Math.random).slice(0, 3) : platform(letter, nb.map((x) => x.id)))
    busy.current = false
  }
  const askedL = useRef(false), lMiss = useRef(0)
  const [letters, setLetters] = useState<string[]>([])
  const [lDim, setLDim] = useState<string[]>([])
  const pickL = async (x: string) => {
    if (busy.current || lDim.includes(x)) return
    if (x !== U) { lMiss.current++; sfx.boing(); setLDim([...lDim, x]); await sayKo('et_train_where', { L: U }); return }
    busy.current = true; sfx.ding()
    recordAnswer({ skill: 'en.letter.name', item: U, firstTry: lMiss.current === 0, game: 'et-train' })
    await sayEn(`${U}, ${U}!`)
    setLetters([])
    if (alive()) await depart(boarded)
  }
  const depart = async (nb: Word[]) => {
    {
      setCards([])
      await sleep(300)
      setGoing(true)
      sfx.whoosh()
      await sayPhrase("Let's go!"); await sayKo('et_train_go')
      await sleep(1600)
      if (!alive()) return
      if (!baby) setKidLevel(k, { trainAt: kid(k).trainAt + 1 })
      finishPlay(k, 'train')
      onDone(nb)
    }
  }

  const wrong = async (w: Word) => {
    tries.current[w.id] = (tries.current[w.id] ?? 0) + 1
    setShake(w.id + Date.now())
    sfx.boing()
    /* 틀린 그림 소리를 내는 동안에도 다음 그림을 태울 수 있음 */
    const my = ++wrongSeq.current
    const ok = () => alive() && my === wrongSeq.current && !busy.current
    const l = w.en[0].toLowerCase()
    await sayEn(up(w.en) + '.')
    if (ok() && hasPhonicsSound(l)) { await sayPhonics(l); if (ok()) await sayPhonics(l) }
    if (ok()) await sayEn(w.en + '!')
  }

  return (
    <div className={css.play + ' ' + css.trainBg}>
      <Speaker onTap={() => void intro()} />
      <div className={css.signRow}>
        {!baby && <span className={css.sign} lang="en">{U}<small>{letter.l}</small></span>}
      </div>
      <div className={css.track}>
        <div className={css.train + (going ? ' ' + css.going : '')} data-drop="train">
          <div className={css.engine}>
            <svg viewBox="0 0 160 120" aria-hidden="true">
              <rect x="70" y="10" width="22" height="30" rx="4" fill="#F07C6C" stroke="#3B3651" strokeWidth="4" />
              <rect x="10" y="30" width="80" height="62" rx="10" fill="#7CC9D8" stroke="#3B3651" strokeWidth="4" />
              <rect x="86" y="44" width="64" height="48" rx="10" fill="#F2B84B" stroke="#3B3651" strokeWidth="4" />
              <rect x="22" y="40" width="32" height="26" rx="6" fill="#fff" stroke="#3B3651" strokeWidth="3.5" />
              <circle cx="36" cy="100" r="15" fill="#3B3651" /><circle cx="36" cy="100" r="6" fill="#fff" />
              <circle cx="116" cy="100" r="15" fill="#3B3651" /><circle cx="116" cy="100" r="6" fill="#fff" />
            </svg>
            {!baby && <span className={css.engineSign} lang="en">{U}{letter.l}</span>}
          </div>
          {Array.from({ length: cars }, (_, c) => (
            <div key={c} className={css.car + (boarded[c] ? ' ' + css.carOn : '')}>
              {boarded[c] ? <WordPic pic={boarded[c].pic} className={css.carPic} /> : <span className={css.carEmpty}>{baby ? '🙂' : U}</span>}
              <i className={css.wheel} /><i className={css.wheel} />
            </div>
          ))}
        </div>
      </div>
      {letters.length > 0 && <div className={css.platform}>{letters.map((x) => <Tap key={x} lang="en" className={css.pcard + ' ' + css.letterPick + (lDim.includes(x) ? ' ' + css.letterOff : '')} onTap={() => void pickL(x)}>{x}</Tap>)}</div>}
      <div className={css.platform + (cards.length === 4 ? ' ' + css.platform4 : '')}>
        {cards.map((w) => (
          <Drag key={w.id} label={w.en} className={css.pcard + (shake.startsWith(w.id) ? ' ' + css.wob : '')}
            onTap={() => { if (busy.current) return; if (baby) void board(w); else void sayWord(w) }}
            onDrop={(t) => {
              if (busy.current || t !== 'train') return false
              if (baby || fitsTrain(w, letter)) { void board(w); return true }
              void wrong(w)
              return false
            }}>
            <WordPic pic={w.pic} className={css.pcardPic} />
            <span className={css.en} lang="en">{w.en}</span>
          </Drag>
        ))}
      </div>
    </div>
  )
}
