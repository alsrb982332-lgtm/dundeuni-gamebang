import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { blankPic, bookQuiz, shelf, splitBlank, tokens, wordByEn as wordOf, type Book } from '../../course'
import { englishSettings, finishPlay, noteBook, recordWord, type KidId, useKid } from '../../progress'
import { hushEnglish, sayEn, sayKo, sayWord } from '../../voice'
import { BalloonArt, Speaker, WordPic } from '../../ui'
import type { Word } from '../../logic'
import type { PlayProps } from '../../index'
import { Dots, NextBtn, Pic, readAlong, Sentence } from '../common'
import css from '../courses.module.css'

/* 📚 과정 C: 그림책 도서관 (Pattern Readers)
   책장 → 읽는 방법(들려줘 · 같이 읽자 · 내가 읽을래) → 한 쪽에 문장 하나 → 「책 속 단어 찾기」 3문제 → 스티커
   - 들려줘: 자동으로 읽으며 낱말마다 불이 켜짐. 쪽 넘기기는 아이가 ▶
   - 같이 읽자: 앞부분(I see a)은 앱이 읽고, 빈칸 낱말은 그림을 누르면 읽힘
   - 내가 읽을래: 글자만 나옴 → 낱말을 누르면 그 낱말만 읽어 줌. 그림은 ❓ 카드를 누르면 보임
   - 아기 모드(동생): 레벨 1 책 · 들려줘만 · 퀴즈 없음
   - 다 읽은 책은 책장에 읽은 횟수만큼 별 (책 레벨 2·3 은 앞 레벨 책을 2권 읽으면 열림 — 부모 설정에서 모두 열기) */
type Mode = 'listen' | 'together' | 'self'
type Stage = { s: 'shelf' } | { s: 'mode'; b: Book } | { s: 'read'; b: Book; m: Mode } | { s: 'quiz'; b: Book }

export default function Library({ who, onDone }: PlayProps) {
  const k: KidId = who === 'both' ? 'hyeong' : who
  const baby = k === 'dong'
  const [st, setSt] = useState<Stage>({ s: 'shelf' })
  const met = useRef<Word[]>([])
  const finish = (b: Book) => {
    noteBook(k, b.id)
    finishPlay(k, 'library')
    onDone(met.current)
  }
  if (st.s === 'shelf') return <Shelf kid={k} baby={baby} onPick={(b) => { if (baby) setSt({ s: 'read', b, m: 'listen' }); else setSt({ s: 'mode', b }) }} />
  if (st.s === 'mode') return <ModePick b={st.b} onPick={(m) => setSt({ s: 'read', b: st.b, m })} />
  if (st.s === 'read') return <Reader b={st.b} m={st.m} kid={k} onEnd={() => (baby ? finish(st.b) : setSt({ s: 'quiz', b: st.b }))} met={met.current} />
  return <Quiz b={st.b} kid={k} met={met.current} onEnd={() => finish(st.b)} />
}

/* ---------- 책장 ---------- */
function Shelf({ kid, baby, onPick }: { kid: KidId; baby: boolean; onPick: (b: Book) => void }) {
  const read = useKid(kid).books
  const all = englishSettings.use().books === 'all'
  useEffect(() => { const t = setTimeout(() => void sayKo('et_lib_pick'), 300); return () => clearTimeout(t) }, [])
  const rows = shelf(read).filter((r) => !baby || r.level === 1)
  return (
    <div className={css.page + ' ' + css.libBg}>
      <h2 className={css.title}>📚 그림책 도서관</h2>
      <div className={css.shelf}>
        {rows.map((r) => (
          <div key={r.level} className={css.shelfRow}>
            <span className={css.shelfLv}>{'⭐'.repeat(r.level)}</span>
            <div className={css.shelfBooks}>
              {r.books.map((b) => {
                const open = all || r.open
                const n = read[b.id] ?? 0
                return (
                  <Tap key={b.id} className={css.cover + (open ? '' : ' ' + css.locked)} style={{ '--bk': b.color } as CSSProperties} aria-label={b.title}
                    onTap={() => { sfx.pop(); if (open) onPick(b); else void sayKo('et_lib_locked') }}>
                    <Pic tok={b.cover} kid={kid} className={css.coverPic} />
                    <span className={css.coverTitle} lang="en">{b.title}</span>
                    {open ? n > 0 && <span className={css.coverStars}>{'⭐'.repeat(Math.min(5, n))}</span> : <span className={css.lock}>🔒</span>}
                  </Tap>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- 읽는 방법 ---------- */
function ModePick({ b, onPick }: { b: Book; onPick: (m: Mode) => void }) {
  const alive = useAlive()
  useEffect(() => { void (async () => { await sleep(250); if (alive()) await sayEn(b.title + '!'); if (alive()) await sayKo('et_lib_mode') })() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const M: [Mode, string, string][] = [['listen', '👂', '들려줘'], ['together', '🤝', '같이 읽자'], ['self', '👆', '내가 읽을래']]
  return (
    <div className={css.page + ' ' + css.libBg} style={{ '--bk': b.color } as CSSProperties}>
      <div className={css.bigCover}><Pic tok={b.cover} className={css.bigCoverPic} /><span lang="en">{b.title}</span></div>
      <div className={css.modes}>
        {M.map(([m, ic, name]) => (
          <Tap key={m} className={css.mode} onTap={() => { sfx.pop(); hushEnglish(); onPick(m) }} aria-label={name}>
            <span className={css.modeIc}>{ic}</span><span>{name}</span>
          </Tap>
        ))}
      </div>
    </div>
  )
}

/* ---------- 읽기 ---------- */
function Reader({ b, m, kid, onEnd, met }: { b: Book; m: Mode; kid: KidId; onEnd: () => void; met: Word[] }) {
  const alive = useAlive()
  const [i, setI] = useState(0)
  const [lit, setLit] = useState(-1)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(m !== 'self')
  const [got, setGot] = useState(m !== 'together')
  const p = b.pages[i]
  const last = i === b.pages.length - 1
  const blank = splitBlank(p)
  const toks = tokens(p.t)
  const blankAt = toks.findIndex((x) => x.key === p.blank.toLowerCase())
  const key = `etb_${b.id}_${i}`

  const play = async () => {
    setReady(false)
    if (m === 'listen') { await readAlong(p.t, setLit, alive, { key }); if (alive()) setReady(true); return }
    if (m === 'together') {
      if (blank.before) await readAlong(blank.before, setLit, alive)
      if (alive()) setReady(false)
      return
    }
    setReady(true)
  }
  useEffect(() => {
    setLit(-1); setShown(m !== 'self'); setGot(m !== 'together')
    const t = setTimeout(() => void (async () => {
      if (i === 0 && m !== 'listen') await sayKo(m === 'together' ? 'et_lib_together_tip' : 'et_lib_self_tip')
      if (alive()) await play()
      if (last && alive()) sfx.sparkle()
    })(), 350)
    return () => { clearTimeout(t); hushEnglish() }
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  /* 같이 읽자: 빈칸 그림을 누르면 그 낱말 → 문장 전체 */
  const tapBlank = async () => {
    if (got) return
    setGot(true)
    sfx.ding()
    celebrate('stars', { origin: document.querySelector('[data-blank]') })
    setLit(blankAt)
    await sayEn(blank.blank.replace(/[^a-z' -]/gi, ''))
    if (!alive()) return
    await sleep(300)
    await readAlong(p.t, setLit, alive, { key })
    if (alive()) setReady(true)
  }
  const next = () => {
    hushEnglish()
    if (last) { if (p.blank) noteMet(met, p.blank); onEnd(); return }
    noteMet(met, p.blank)
    setI(i + 1)
  }

  return (
    <div className={css.page + ' ' + css.bookBg} style={{ '--bk': b.color } as CSSProperties}>
      <Speaker onTap={() => void (m === 'together' && !got ? play() : readAlong(p.t, setLit, alive, { key }).then(() => { if (alive() && m !== 'together') setReady(true) }))} />
      <Dots n={b.pages.length} i={i + 1} />
      <div className={css.bookPage} key={i}>
        <div className={css.art + (p.big ? ' ' + css.artBig : '')}>
          {shown
            ? p.art.map((a, j) => <Pic key={j} tok={a} kid={kid} className={css.artPic + (last ? ' ' + css.twist : '')} style={{ animationDelay: j * 120 + 'ms' }} />)
            : <Tap className={css.peek} aria-label="그림 보기" onTap={() => { sfx.pop(); setShown(true) }}>❓</Tap>}
        </div>
        <Sentence text={p.t} lit={lit} big hide={m === 'together' && !got ? blankAt : undefined}
          onWord={(j) => { setLit(j); if (m === 'self') setReady(true) }} />
        {m === 'together' && !got && blankAt >= 0 && (
          <Tap className={css.blankCard} data-blank aria-label={p.blank} onTap={() => void tapBlank()}>
            <WordPic pic={blankPic(p)} className={css.blankPic} />
            <span className={css.tapHint}>👆</span>
          </Tap>
        )}
      </div>
      <div className={css.pageNav}>
        {i > 0 ? <Tap className={css.navBtn} aria-label="앞 쪽" onTap={() => { hushEnglish(); setI(i - 1) }}>◀</Tap> : <span className={css.navSpace} />}
        <NextBtn show={ready || m === 'self'} last={last} onTap={next} label={last ? '끝! 📕' : '▶'} />
      </div>
    </div>
  )
}
const noteMet = (met: Word[], en: string) => { const w = wordOf(en); if (w && !met.some((x) => x.id === w.id)) met.push(w) }

/* ---------- 책 속 단어 찾기 (풍선 3개) ---------- */
function Quiz({ b, kid, met, onEnd }: { b: Book; kid: KidId; met: Word[]; onEnd: () => void }) {
  const alive = useAlive()
  const qs = useRef(bookQuiz(b)).current
  const [i, setI] = useState(0)
  const [pop, setPop] = useState<string | null>(null)
  const [wob, setWob] = useState('')
  const tries = useRef(0)
  const busy = useRef(false)
  const q = qs[i]
  const ask = () => q && sayEn(`Find the ${q.answer.en}!`)
  useEffect(() => {
    if (!q) { onEnd(); return }
    void (async () => { await sleep(300); if (i === 0) await sayKo('et_lib_quiz'); if (alive()) await ask() })()
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null
  const tap = async (w: Word, el: HTMLElement | null) => {
    if (busy.current) return
    if (w.id !== q.answer.id) {
      tries.current++
      sfx.boing(); setWob(w.id + Date.now())
      await sayWord(w)
      return
    }
    busy.current = true
    setPop(w.id); sfx.pop(); celebrate('stars', { origin: el })
    recordWord(kid, w.id, tries.current === 0)
    if (!met.some((x) => x.id === w.id)) met.push(w)
    await sayWord(w)
    await sleep(500)
    if (!alive()) return
    tries.current = 0; busy.current = false; setPop(null)
    if (i + 1 >= qs.length) { onEnd(); return }
    setI(i + 1)
  }
  return (
    <div className={css.page + ' ' + css.libBg}>
      <Speaker onTap={() => void ask()} />
      <Dots n={qs.length} i={i} />
      <p className={css.ask} lang="en">Find the <b>{q.answer.en}</b>!</p>
      <div className={css.quizRow} key={i}>
        {q.options.map((w, j) => (
          <Tap key={w.id} className={css.quizBalloon + (wob.startsWith(w.id) ? ' ' + css.wob : '')} style={{ animationDelay: j * 140 + 'ms' }} aria-label={w.en}
            onTap={(e) => void tap(w, (e?.currentTarget as HTMLElement) ?? null)}>
            <BalloonArt color={['#FFB3B8', '#B5E3F7', '#C8EBB5'][j % 3]} popped={pop === w.id}><WordPic pic={w.pic} className={css.qPic} /></BalloonArt>
            <span className={css.en} lang="en">{w.en}</span>
          </Tap>
        ))}
      </div>
    </div>
  )
}
