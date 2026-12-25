import { useState, type CSSProperties } from 'react'
import { Tap } from '../../../shared/Tap'
import { Dundeuni } from '../../../shared/Dundeuni'
import { PALETTE } from '../../../shared/art/Art'
import { LiveFriend as Friend } from '../../../shared/actor/Live'
import { useSettings } from '../../../shared/settings'
import { sleep } from '../../../shared/storage'
import { picOf, tokens, wordByEn } from '../course'
import { hushEnglish, sayEn, sayWord } from '../voice'
import { WordPic } from '../ui'
import type { KidId } from '../progress'
import css from './courses.module.css'

/* 확장 과정 공통 부품: 그림 이름표 · 함께 읽기(낱말마다 불 켜기) */

/** 그림 이름표 하나: 낱말 id · 이모지 · dun(든든이) · me(노는 아이 아바타) */
export function Pic({ tok, kid = 'hyeong', className, style }: { tok: string; kid?: KidId; className?: string; style?: CSSProperties }) {
  const app = useSettings()
  const p = picOf(tok)
  if (p === 'dun') return <Dundeuni face="joy" className={(className ?? '') + ' ' + css.dunPic} style={style} />
  if (p === 'me') { const a = app.avatars[kid]; return <Friend kind={a.kind} color={PALETTE[a.color]} mood="happy" className={className} /> }
  return <WordPic pic={p} className={className} style={style} />
}

/** 대략 얼마 동안 읽을지 (기계 목소리 boundary 이벤트는 태블릿마다 달라서 글자 수로 어림) */
const est = (w: string, slow: boolean) => (140 + w.replace(/[^a-z]/gi, '').length * 62) * (slow ? 1.45 : 1)

/** 문장을 읽으며 낱말마다 차례로 불을 켬 (onWord(i), 다 읽으면 -1) */
export async function readAlong(text: string, onWord: (i: number) => void, alive: () => boolean, o: { slow?: boolean; key?: string } = {}) {
  const toks = tokens(text)
  let stop = false
  const timer = (async () => {
    await sleep(180)
    for (let i = 0; i < toks.length && !stop && alive(); i++) {
      onWord(i)
      await sleep(est(toks[i].w, !!o.slow))
    }
  })()
  await sayEn(text, { slow: o.slow, key: o.key })
  stop = true
  await timer.catch(() => undefined)
  if (alive()) onWord(-1)
}

/** 영어 문장 (낱말을 누르면 그 낱말만 읽어 줌). lit = 불 켜진 낱말 번호 */
export function Sentence({ text, lit = -1, big, onWord, hide }: { text: string; lit?: number; big?: boolean; onWord?: (i: number) => void; hide?: number }) {
  const toks = tokens(text)
  return (
    <p className={css.sentence + (big ? ' ' + css.sentenceBig : '')} lang="en">
      {toks.map((t, i) => (
        <Tap key={i} className={css.tok + (i === lit ? ' ' + css.tokOn : '') + (i === hide ? ' ' + css.tokBlank : '')} aria-label={t.key}
          onTap={() => { if (i === hide) return; onWord?.(i); void sayToken(t.key) }}>
          {i === hide ? ' '.repeat(Math.max(3, t.w.length)) : t.w}
        </Tap>
      ))}
    </p>
  )
}
/** 낱말 하나 읽기 (낱말 녹음이 있으면 그 녹음) */
export function sayToken(key: string) {
  hushEnglish()
  const w = wordByEn(key)
  if (w && w.category !== 'sight' && w.en.toLowerCase() === key) return sayWord(w)
  return sayEn(key === 'i' ? 'I' : key)
}

/** 다 듣고 나서 나오는 「다음」 버튼 */
export function NextBtn({ show, last, onTap, label }: { show: boolean; last?: boolean; onTap: () => void; label?: string }) {
  const [busy, setBusy] = useState(false)
  if (!show) return <div className={css.nextSpace} />
  return (
    <Tap className={css.next} onTap={() => { if (busy) return; setBusy(true); onTap(); setTimeout(() => setBusy(false), 600) }}>
      {label ?? (last ? '다 했어! 👍' : '다음 ▶')}
    </Tap>
  )
}

/** 진행 점 (n 개 중 i 개 함) */
export const Dots = ({ n, i }: { n: number; i: number }) => (
  <div className={css.dots}>{Array.from({ length: n }, (_, j) => <i key={j} className={j < i ? css.dotOn : ''} />)}</div>
)
