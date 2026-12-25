import { useEffect, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { useAlive } from '../../../shared/useAlive'
import { noteUse } from '../../../parent/usage'
import { word, type Word } from '../logic'
import { sayEn, sayKo } from '../voice'
import { say } from '../../../shared/useVoice'
import { WordPic } from '../ui'
import css from '../english.module.css'

/* 🚉 알파벳 기차역 (형 방 수정의뢰서 2026-12-25 요청 9)
   한 화면에 기차 5대 (A~E, F~J …), 기차마다 글자 + 낱말 카드(그림·영어·한글)
   누르면 「W, watermelon!」 → 「수박은 watermelon!」 (여러 대를 연달아 눌러도 소리 관리자가 겹치지 않게 — 마지막 것만 이어서)
   낱말: 의뢰서 표, 없는 것은 영어 마을에 있는 낱말(I = iguana, V = violin) */
export const STATION_WORDS: Record<string, string> = {
  a: 'apple', b: 'banana', c: 'cat', d: 'dog', e: 'elephant', f: 'fish', g: 'grape', h: 'hat', i: 'iguana', j: 'juice', k: 'kite', l: 'lion', m: 'moon',
  n: 'nose', o: 'octopus', p: 'pig', q: 'queen', r: 'rabbit', s: 'sun', t: 'tiger', u: 'umbrella', v: 'violin', w: 'watermelon', x: 'fox', y: 'yoyo', z: 'zebra',
}
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
const PER = 5
const hasJong = (s: string) => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 !== 0 }
/** 「수박은」 · 「사과는」 (collect-lines 도 같은 규칙) */
export const koTopic = (ko: string) => ko + (hasJong(ko) ? '은' : '는')
export const stationLine = (l: string, w: Word) => ({ en: `${l.toUpperCase()}, ${w.en}!`, ko: koTopic(w.ko), en2: `${w.en}!` })

export function TrainStation({ start, onGo }: { start: string; onGo: () => void }) {
  const alive = useAlive()
  const [page, setPage] = useState(() => Math.floor(Math.max(0, LETTERS.indexOf(start)) / PER))
  const [lit, setLit] = useState('')
  const pages = Math.ceil(LETTERS.length / PER)
  const list = LETTERS.slice(page * PER, page * PER + PER)
  useEffect(() => { void sayKo('et_station_hi') }, [])
  const read = async (l: string) => {
    const w = word(STATION_WORDS[l])
    setLit(l)
    noteUse('english-town', 'station', '알파벳 기차역')
    const s = stationLine(l, w)
    await sayEn(s.en)
    if (!alive()) return
    await say('__ko__', { text: s.ko, lang: 'ko-KR' })
    if (!alive()) return
    await sayEn(s.en2)
    if (alive()) setLit((x) => (x === l ? '' : x))
  }
  return (
    <div className={css.play + ' ' + css.trainBg + ' ' + css.station}>
      <div className={css.stationRow}>
        {list.map((l) => {
          const w = word(STATION_WORDS[l])
          return (
            <Tap key={l} className={css.stTrain + (lit === l ? ' ' + css.stLit : '')} aria-label={`${l.toUpperCase()} ${w.en} ${w.ko}`} onTap={() => void read(l)}>
              <span className={css.stLetter} lang="en">{l.toUpperCase()}<small>{l}</small></span>
              <span className={css.stCard}>
                <WordPic pic={w.pic} className={css.stPic} />
                <span className={css.stEn} lang="en">{w.en}</span>
                <span className={css.stKo}>{w.ko}</span>
              </span>
              <span className={css.stWheels} aria-hidden="true"><i /><i /></span>
            </Tap>
          )
        })}
      </div>
      <div className={css.stNav}>
        <Tap className={css.stArrow} aria-label="앞 기차들" disabled={page === 0} onTap={() => setPage((p) => Math.max(0, p - 1))}>◀</Tap>
        <span className={css.stDots} aria-hidden="true">{Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? css.on : ''} />)}</span>
        <Tap className={css.stArrow} aria-label="다음 기차들" disabled={page >= pages - 1} onTap={() => setPage((p) => Math.min(pages - 1, p + 1))}>▶</Tap>
      </div>
      <Tap className={'big-btn ' + css.stGo} onTap={onGo}>🚂 기차에 태우기 놀이</Tap>
    </div>
  )
}
