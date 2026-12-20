import { useMemo, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { nameOf, useSettings } from '../../../shared/settings'
import { CVC, LOWER, UPPER, WORD_LIST, word, hasWord, a as article, type Word } from '../logic'
import { weekWords } from '../course'
import { englishStore, freshKid, type KidId } from '../progress'
import { LINE_ART } from './LineArt'
import css from './print.module.css'

/* 🖨️ 종이 활동지 (부모 설정 → 영어 마을 → 활동지 인쇄) — A4 흑백 기준, 브라우저 인쇄로 출력
   1 알파벳 따라 쓰기(대·소문자 점선 + 시작점 번호 + 그 글자 낱말) · 2 단어 따라 쓰기(그림 + 3글자 단어 점선)
   3 색칠하고 말하기(선 그림 + 「I see a ___.」) · 4 이번 주 단어 카드 8장(잘라서 냉장고에)
   내용: 이번 주(7일)에 앱에서 만난 낱말·글자. 직접 고르기도 됨 */
type Kind = 'abc' | 'word' | 'color' | 'cards'
const KINDS: [Kind, string][] = [['abc', '알파벳 따라 쓰기'], ['word', '단어 따라 쓰기'], ['color', '색칠하고 말하기'], ['cards', '이번 주 단어 카드']]

type Pt = [number, number]
const path = (s: Pt[]) => 'M' + s.map((p) => p.join(' ')).join(' L')

export default function PrintSheets({ onClose }: { onClose: () => void }) {
  const app = useSettings()
  const pr = englishStore.use()
  const [k, setK] = useState<KidId>('hyeong')
  const [kinds, setKinds] = useState<Kind[]>(['abc', 'word', 'color', 'cards'])
  const [pick, setPick] = useState<string[] | null>(null)
  const kd = { ...freshKid(), ...pr.kids[k] }
  const auto = useMemo(() => weekWords(kd.seenDay).filter((id) => hasWord(id) && WORD_LIST.some((w) => w.id === id)).map(word), [kd.seenDay])
  const fallback = WORD_LIST.filter((w) => w.level === 1 && !w.pic.includes(':')).slice(0, 8)
  const words: Word[] = pick ? pick.map(word) : auto.length >= 4 ? auto : [...auto, ...fallback.filter((w) => !auto.includes(w))].slice(0, 8)
  const letters = [...new Set(words.map((w) => w.en[0].toLowerCase()))].filter((l) => UPPER[l.toUpperCase()] && LOWER[l]).slice(0, 4)
  const cvc = [...words.filter((w) => w.cvc), ...CVC.filter((w) => !words.includes(w))].slice(0, 6)
  const colorW = words.find((w) => w.id in LINE_ART) ?? word('cat')
  const cards = [...words, ...fallback.filter((w) => !words.includes(w))].slice(0, 8)
  const toggle = (kd2: Kind) => setKinds(kinds.includes(kd2) ? kinds.filter((x) => x !== kd2) : [...kinds, kd2])

  return (
    <div className={css.root} data-raw="">
      <div className={css.bar}>
        <b>🖨️ 활동지 인쇄</b>
        <div className="seg">{(['hyeong', 'dong'] as KidId[]).map((x) => <Tap key={x} aria-pressed={x === k} onTap={() => { setK(x); setPick(null) }}>{nameOf(app, x)}</Tap>)}</div>
        <div className="toggles">
          {KINDS.map(([id, name]) => <Tap key={id} className="toggle" aria-pressed={kinds.includes(id)} onTap={() => toggle(id)}><span className="box">{kinds.includes(id) ? '✔' : ''}</span><span>{name}</span></Tap>)}
        </div>
        <p className="note">{pick ? '직접 고른 낱말로 만들어요.' : auto.length ? `이번 주에 만난 낱말 ${auto.length}개로 만들어요.` : '이번 주 기록이 아직 적어서 쉬운 낱말로 채웠어요.'} 낱말을 눌러 직접 고를 수도 있어요.</p>
        <div className={css.pickRow}>
          {WORD_LIST.filter((w) => !w.pic.includes(':') || w.cvc).map((w) => {
            const on = words.some((x) => x.id === w.id)
            return <Tap key={w.id} className={css.chip + (on ? ' ' + css.chipOn : '')} onTap={() => { const cur = pick ?? words.map((x) => x.id); setPick(on ? cur.filter((x) => x !== w.id) : [...cur, w.id].slice(-8)) }}>{w.pic.includes(':') ? '' : w.pic}{w.en}</Tap>
          })}
          {pick && <Tap className={css.chip} onTap={() => setPick(null)}>↺ 이번 주로</Tap>}
        </div>
        <div className={css.barBtns}>
          <Tap className="toolbtn" onTap={() => window.print()}>🖨️ 인쇄하기 (A4)</Tap>
          <Tap className="toolbtn" onTap={onClose}>닫기</Tap>
        </div>
      </div>

      <div className={css.printArea}>
        {kinds.includes('abc') && (
          <section className={css.sheet}>
            <h2>Trace the letters <small>알파벳 따라 쓰기</small></h2>
            {letters.map((l) => {
              const w = words.find((x) => x.en[0].toLowerCase() === l)!
              return (
                <div key={l} className={css.abcRow}>
                  {[l.toUpperCase(), l].map((ch, ci) => (
                    <div key={ch + ci} className={css.letterSet}>
                      {[0, 1, 2].map((r) => (
                        <svg key={r} viewBox="0 0 100 100" className={css.letterBox}>
                          <path d="M0 14 H100 M0 86 H100" stroke="#999" strokeWidth="1" />
                          <path d="M0 50 H100" stroke="#bbb" strokeWidth="1" strokeDasharray="4 4" />
                          {(ci === 0 ? UPPER[ch] : LOWER[ch]).map((s, si) => (
                            <g key={si}>
                              <path d={path(s as Pt[])} fill="none" stroke={r === 0 ? '#000' : '#777'} strokeWidth={r === 0 ? 5 : 3} strokeDasharray={r === 0 ? undefined : '3 5'} strokeLinecap="round" strokeLinejoin="round" />
                              {r < 2 && <><circle cx={(s as Pt[])[0][0]} cy={(s as Pt[])[0][1]} r="4.5" fill="#000" /><text x={(s as Pt[])[0][0] + 5} y={(s as Pt[])[0][1] - 4} fontSize="9" fill="#000">{si + 1}</text></>}
                            </g>
                          ))}
                        </svg>
                      ))}
                    </div>
                  ))}
                  <div className={css.abcWord}><span className={css.gray}>{w.pic}</span><span>{w.en}</span></div>
                </div>
              )
            })}
            <Foot />
          </section>
        )}
        {kinds.includes('word') && (
          <section className={css.sheet}>
            <h2>Trace the words <small>단어 따라 쓰기</small></h2>
            {cvc.map((w) => (
              <div key={w.id} className={css.wordRow}>
                <span className={css.gray + ' ' + css.wordPic}>{w.pic}</span>
                {[0, 1, 2].map((r) => (
                  <svg key={r} viewBox="0 0 180 70" className={css.wordBox}>
                    <path d="M0 10 H180 M0 60 H180" stroke="#999" strokeWidth="1" /><path d="M0 35 H180" stroke="#bbb" strokeWidth="1" strokeDasharray="4 4" />
                    <text x="90" y="58" textAnchor="middle" fontSize="60" fontFamily="Jua, sans-serif" fill={r === 0 ? '#000' : 'none'} stroke={r === 0 ? 'none' : '#666'} strokeWidth="1.6" strokeDasharray="4 3">{w.en}</text>
                  </svg>
                ))}
              </div>
            ))}
            <Foot />
          </section>
        )}
        {kinds.includes('color') && (
          <section className={css.sheet}>
            <h2>Color and say <small>색칠하고 말하기</small></h2>
            <svg viewBox="0 0 200 200" className={css.colorArt}>{LINE_ART[colorW.id]}</svg>
            <p className={css.colorSay}>I see {article(colorW)}<span className={css.blankLine}>{colorW.en}</span>.</p>
            <p className={css.tip}>색칠하면서 영어로 말해 봐요: 「I see {article(colorW)}{colorW.en}.」</p>
            <Foot />
          </section>
        )}
        {kinds.includes('cards') && (
          <section className={css.sheet}>
            <h2>My word cards <small>이번 주 단어 카드 — 점선을 따라 잘라요</small></h2>
            <div className={css.cards}>
              {cards.map((w) => (
                <div key={w.id} className={css.card}>
                  <span className={css.gray + ' ' + css.cardPic}>{w.pic.startsWith('num:') ? w.pic.slice(4) : w.pic.includes(':') ? '■' : w.pic}</span>
                  <span className={css.cardWord}>{w.en}</span>
                </div>
              ))}
            </div>
            <Foot />
          </section>
        )}
      </div>
    </div>
  )
}
const Foot = () => <p className={css.foot}>든든 영어 마을 · 활동지</p>
