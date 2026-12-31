import { useRef, useState } from 'react'

/* 25번 1-4: 말하는 동안 그림판 위쪽에 큰 영어 글자 (56px 이상) — 상상도화지·괴물 연구소·색칠하기가 같이 씀
   감싸는 상자가 position: relative 여야 함. 방금 붙인 것을 가리지 않는 쪽(side)에 띄움 */
export type Side = 'left' | 'mid' | 'right'
type Word = { t: string; side: Side; k: number }
/** 「Two lions!」 → 「two lions」 (문장은 그대로) */
export const bigText = (en: string) => (/^(I |I'|Ferris|Welcome)/.test(en) ? en : en[0].toLowerCase() + en.slice(1)).replace(/!$/, (m) => (/^I/.test(en) ? m : ''))
export function useBigWord() {
  const [word, setWord] = useState<Word | null>(null)
  const n = useRef(0)
  /** said = 말이 끝나는 때. 소리가 없어도 0.9초는 보임 */
  const show = (t: string, said?: Promise<unknown> | null, side: Side = 'mid') => {
    const k = ++n.current
    if (!t) return setWord(null)
    setWord({ t, side, k })
    void Promise.all([said, new Promise((r) => setTimeout(r, 900))]).then(() => setTimeout(() => { if (k === n.current) setWord(null) }, 250), () => undefined)
  }
  return { word, show }
}
export const BigWord = ({ word }: { word: Word | null }) => (word ? <div key={word.k} className="dd-bigword" data-bigword="" data-side={word.side} lang="en" aria-hidden="true"><span>{word.t}</span></div> : null)
