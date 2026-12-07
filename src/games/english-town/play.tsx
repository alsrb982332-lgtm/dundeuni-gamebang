import { useEffect, useState } from 'react'
import { Friend, PALETTE } from '../../shared/art/Art'
import { nameOf, useSettings } from '../../shared/settings'
import { englishSettings, englishStore, type KidId, type Who } from './progress'
import { WORD_LIST, type Word } from './logic'
import css from './english.module.css'

/* 놀이 화면 공통: 단어 목록 · 차례 · 말풍선 */

/** 이 아이가 쓸 단어 (부모가 끈 단어 빼고). 아기 모드는 동물·과일(음식) 쉬운 단어만 */
export function poolFor(baby: boolean, cats?: string[]): Word[] {
  const off = englishSettings.get().off
  const list = WORD_LIST.filter((w) => !off.includes(w.id) && (!cats || cats.includes(w.category)))
  if (!baby) return list.length >= 4 ? list : WORD_LIST
  const b = list.filter((w) => (w.category === 'animal' || w.category === 'food') && w.level === 1 && !w.pic.includes(':'))
  return b.length >= 3 ? b : WORD_LIST.filter((w) => w.category === 'animal' && w.level === 1)
}
export const statsOf = (k: KidId) => englishStore.get().kids[k].words
/** 둘이 번갈아: 짝수 번째는 형, 홀수 번째는 동생(아기 모드 난이도) */
export const turnOf = (who: Who, i: number): KidId => (who === 'both' ? (i % 2 === 0 ? 'hyeong' : 'dong') : who)

/** 「동생 차례!」 표시 (둘이 번갈아 할 때만) */
export function TurnBanner({ kid }: { kid: KidId }) {
  const app = useSettings()
  const a = app.avatars[kid]
  return (
    <div className={css.turn} key={kid}>
      <Friend kind={a.kind} color={PALETTE[a.color]} mood="happy" className={css.turnPic} />
      <span>{nameOf(app, kid)} 차례!</span>
    </div>
  )
}

/** 영어 문장 말풍선 (글자는 보조 — 소리와 함께 보여 줌) */
export function Bubble({ text, hi }: { text: string; hi?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => setN((x) => x + 1), [text])
  const esc = hi ? hi.replace(/[.*+?^$|()[\]{}\\]/g, '\\$&') : ''
  const parts = hi ? text.split(new RegExp('(\\b' + esc + '\\b)', 'i')) : [text]
  return (
    <div className={css.bubbleWrap} aria-live="polite">
      {text && <p key={n} className={css.bubble} lang="en">{parts.map((p, i) => (i % 2 ? <b key={i} className={css.hl}>{p}</b> : <span key={i}>{p}</span>))}</p>}
    </div>
  )
}
