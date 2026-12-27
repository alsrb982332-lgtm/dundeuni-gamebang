import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react'
import { Tap } from '../../../shared/Tap'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { CVC, letterCards, LOWER, pickWords, starsOf, traceStep, UPPER, up, word, type Word } from '../logic'
import { englishSettings, finishPlay, kid, noteTraced, recordWord, type KidId } from '../progress'
import { hasPhonicsSound, hushEnglish, sayEn, sayKo, sayPhonics, sayWord } from '../voice'
import { Drag, Speaker, starPath, WordPic } from '../ui'
import { statsOf } from '../play'
import type { PlayProps } from '../index'
import css from '../english.module.css'

/* ⭐ 놀이 4: 별 잇기 글자 놀이 (Star Trace & Spell)
   ① 밤하늘의 별을 1번부터 손가락으로 이어 글자 쓰기 (획순 화살표·시작 별 깜빡임, 조금 벗어나도 통과) → 그 단어 그림 별자리로 변신 「C! /k/ — cat!」
   ② 첫 글자 채우기: 그림 아래 _AT + 글자 카드 3장 → 맞는 글자를 빈칸에 → 「C-A-T, cat!」
   3글자 낱말 3개 = 한 판 → 스티커. 대문자를 2번 쓴 글자는 소문자로
   아기 모드: 손가락으로 아무 데나 그리면 별이 반짝 → 별자리 동물 */
const TOTAL = 3

export default function Star({ who, onDone }: PlayProps) {
  const k: KidId = who === 'both' ? 'hyeong' : who
  if (k === 'dong') return <BabySky onDone={onDone} />
  return <Spell k={k} onDone={onDone} />
}

function Spell({ k, onDone }: { k: KidId; onDone: (w: Word[]) => void }) {
  const alive = useAlive()
  const off = englishSettings.get().off
  const words = useRef(pickWords(CVC.filter((w) => !off.includes(w.id)).length >= 3 ? CVC.filter((w) => !off.includes(w.id)) : CVC, statsOf(k), TOTAL)).current
  const [n, setN] = useState(0)
  const [phase, setPhase] = useState<'trace' | 'fill'>('trace')
  const w = words[n]
  const next = async () => {
    if (n + 1 >= TOTAL) { finishPlay(k, 'star'); onDone(words); return }
    setPhase('trace')
    setN(n + 1)
  }
  return (
    <div className={css.play + ' ' + css.nightBg}>
      <div className={css.dots}>{Array.from({ length: TOTAL }, (_, j) => <i key={j} className={j < n ? css.dotOn : ''} />)}</div>
      {phase === 'trace'
        ? <Trace key={'t' + n} k={k} w={w} first={n === 0} onDone={() => { if (alive()) setPhase('fill') }} />
        : <Fill key={'f' + n} k={k} w={w} onDone={() => void next()} />}
    </div>
  )
}

/* ---------- ① 별 잇기 ---------- */
function Trace({ k, w, first, onDone }: { k: KidId; w: Word; first: boolean; onDone: () => void }) {
  const alive = useAlive()
  const U = w.en[0].toUpperCase()
  const lower = (kid(k).traced[U] ?? 0) >= 2
  const ch = lower ? U.toLowerCase() : U
  const strokes = useMemo(() => (lower ? LOWER[ch] : UPPER[ch]).map((s) => starsOf(s)), [ch, lower])
  const [si, setSi] = useState(0) // 지금 획
  const [lit, setLit] = useState(0) // 지금 획에서 켜진 별
  const [finished, setFinished] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const st = useRef({ si: 0, lit: 0, down: false })

  const intro = async () => {
    if (first) await sayKo('et_star_intro')
    if (alive()) await sayEn(`${ch}!`)
  }
  useEffect(() => { const t = setTimeout(() => void intro(), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pt = (e: RPE<SVGSVGElement>): [number, number] => {
    const r = svg.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]
  }
  const move = (e: RPE<SVGSVGElement>) => {
    const s = st.current
    if (!s.down || finished) return
    const stars = strokes[s.si]
    const nl = traceStep(stars, s.lit, pt(e))
    if (nl === s.lit) return
    if (nl > s.lit && s.lit === 0) sfx.pop()
    s.lit = nl
    if (nl >= stars.length) {
      sfx.sparkle()
      if (s.si + 1 >= strokes.length) { setLit(nl); void complete(); return }
      s.si++; s.lit = 0
      setSi(s.si); setLit(0)
      return
    }
    setLit(nl)
  }
  const complete = async () => {
    setFinished(true)
    hushEnglish()
    noteTraced(k, ch)
    celebrate('stars', { origin: svg.current, big: true })
    await sleep(900)
    if (!alive()) return
    await sayEn(`${ch}!`)
    if (alive() && hasPhonicsSound(U.toLowerCase())) await sayPhonics(U.toLowerCase())
    if (alive()) await sayWord(w)
    if (!alive()) return
    await sleep(500)
    if (alive()) onDone()
  }

  const cur = strokes[si]
  const nextStar = cur?.[lit]
  const after = cur?.[Math.min(lit + 1, cur.length - 1)]
  const ang = nextStar && after ? (Math.atan2(after[1] - nextStar[1], after[0] - nextStar[0]) * 180) / Math.PI : 0

  return (
    <>
      <Speaker onTap={() => void intro()} />
      <div className={css.traceWrap}>
        <svg ref={svg} viewBox="0 0 100 100" className={css.traceSvg}
          onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } st.current.down = true; move(e) }}
          onPointerMove={move}
          onPointerUp={() => { st.current.down = false }}
          onPointerCancel={() => { st.current.down = false }}>
          {/* 연한 글자 길 */}
          {(lower ? LOWER[ch] : UPPER[ch]).map((s, j) => <polyline key={'g' + j} points={s.map((p) => p.join(',')).join(' ')} className={css.guide} />)}
          {/* 이은 선 */}
          {strokes.map((stars, j) => {
            const n = j < si || finished ? stars.length : j === si ? lit : 0
            return n > 1 ? <polyline key={'l' + j} points={stars.slice(0, n).map((p) => p.join(',')).join(' ')} className={css.starLine} /> : null
          })}
          {/* 별 */}
          {strokes.map((stars, j) => stars.map((p, m) => {
            const on = j < si || finished || (j === si && m < lit)
            const isNext = !finished && j === si && m === lit
            return <path key={j + '-' + m} data-anim-scope={isNext ? '' : undefined} d={starPath(isNext ? 4.6 : 3.2)} transform={`translate(${p[0]} ${p[1]})`} className={on ? css.starOn : isNext ? css.starNext : css.starOff} />
          }))}
          {/* 획순 화살표 */}
          {!finished && nextStar && lit < cur.length - 1 && (
            <g transform={`translate(${nextStar[0]} ${nextStar[1]}) rotate(${ang})`} className={css.arrow}><path d="M7 0 L15 0 M11 -4 L15 0 L11 4" /></g>
          )}
          {finished && <text x="84" y="26" className={css.constEmoji + " " + css.constSmall} textAnchor="middle">{w.pic}</text>}
        </svg>
        <p className={css.traceLetter} lang="en">{ch}</p>
      </div>
    </>
  )
}

/* ---------- ② 첫 글자 채우기 ---------- */
function Fill({ k, w, onDone }: { k: KidId; w: Word; onDone: () => void }) {
  const alive = useAlive()
  const L = w.en.toUpperCase().split('')
  const cards = useRef(letterCards(w)).current
  const [filled, setFilled] = useState(false)
  const [spell, setSpell] = useState(-1)
  const tries = useRef(0)
  const busy = useRef(false)

  const intro = async () => {
    await sayKo('et_star_fill')
    if (alive()) await sayWord(w)
  }
  useEffect(() => { const t = setTimeout(() => void intro(), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const put = async (c: string) => {
    if (busy.current || filled) return false
    if (c !== L[0]) {
      /* 틀린 글자: 말하는 동안에도 다른 카드를 넣어 볼 수 있음 */
      tries.current++
      sfx.boing()
      void sayEn(`${c}… ${up(w.en)}!`)
      return false
    }
    busy.current = true
    hushEnglish()
    setFilled(true)
    sfx.ding()
    recordWord(k, w.id, tries.current === 0)
    celebrate('stars', { origin: document.querySelector('[data-drop="slot"]') })
    /* 한 글자씩 짚으며 C-A-T, cat! */
    for (let i = 0; i < L.length; i++) {
      if (!alive()) return true
      setSpell(i)
      await sayEn(L[i] + '!')
      await sleep(120)
    }
    if (!alive()) return true
    setSpell(-1)
    await sayWord(w)
    await sleep(600)
    if (alive()) onDone()
    return true
  }

  return (
    <>
      <Speaker onTap={() => void intro()} />
      <div className={css.fill}>
        <WordPic pic={w.pic} className={css.fillPic} />
        <div className={css.slots} lang="en">
          {L.map((c, i) => (
            <span key={i} data-drop={i === 0 ? 'slot' : undefined} className={css.slot + (i === 0 && !filled ? ' ' + css.slotEmpty : '') + (spell === i ? ' ' + css.slotSpell : '')}>
              {i === 0 && !filled ? '' : c}
            </span>
          ))}
        </div>
        <div className={css.letterCards}>
          {cards.filter((c) => !(filled && c === L[0])).map((c) => (
            <Drag key={c} label={c} className={css.letterCard} onTap={() => void put(c)}
              onDrop={(t) => { if (t !== 'slot' || busy.current || filled) return false; void put(c); return c === L[0] }}>
              <span lang="en">{c}</span>
            </Drag>
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- 아기 모드: 아무 데나 그려도 별이 반짝 ---------- */
const BABY_ANIMALS = ['cat', 'dog', 'fish', 'bird', 'rabbit', 'duck', 'bear', 'lion']
function BabySky({ onDone }: { onDone: (w: Word[]) => void }) {
  const alive = useAlive()
  const [dots, setDots] = useState<[number, number, number][]>([])
  const [reveal, setReveal] = useState<Word | null>(null)
  const [round, setRound] = useState(0)
  const met = useRef<Word[]>([])
  const svg = useRef<SVGSVGElement>(null)
  const last = useRef<[number, number] | null>(null)
  useEffect(() => { const t = setTimeout(() => void sayKo('et_star_baby'), 300); return () => clearTimeout(t) }, [])
  const add = (e: RPE<SVGSVGElement>) => {
    if (reveal) return
    const r = svg.current!.getBoundingClientRect()
    const p: [number, number] = [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 140]
    if (last.current && Math.hypot(p[0] - last.current[0], p[1] - last.current[1]) < 6) return
    last.current = p
    setDots((d) => [...d.slice(-90), [p[0], p[1], Date.now() % 1000]])
    if (Math.random() < 0.3) sfx.pop()
  }
  const show = async () => {
    const w = word(BABY_ANIMALS[Math.floor(Math.random() * BABY_ANIMALS.length)])
    met.current.push(w)
    setReveal(w)
    celebrate('stars', { big: true })
    await sayKo('et_star_baby_done')
    if (alive()) await sayWord(w)
  }
  return (
    <div className={css.play + ' ' + css.nightBg}>
      <svg ref={svg} viewBox="0 0 100 140" className={css.babySky}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } last.current = null; add(e) }}
        onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') add(e) }}>
        {dots.map(([x, y, s], i) => <path key={i} d={starPath(2.6 + (s % 3) * 0.6)} transform={`translate(${x} ${y})`} className={css.babyStar} />)}
        {reveal && <text x="50" y="80" textAnchor="middle" className={css.constEmoji}>{reveal.pic}</text>}
      </svg>
      {!reveal && dots.length > 25 && <Tap className={css.bigBtn + ' ' + css.floatBtn} onTap={() => void show()}>✨ 별자리 보기</Tap>}
      {reveal && (
        <Tap className={css.bigBtn + ' ' + css.floatBtn} onTap={() => {
          if (round + 1 >= 2) { finishPlay('dong', 'star'); onDone(met.current); return }
          setRound(round + 1); setDots([]); setReveal(null)
        }}>{round + 1 >= 2 ? '다 했어! 👍' : '또 그리기 ✏️'}</Tap>
      )}
    </div>
  )
}
