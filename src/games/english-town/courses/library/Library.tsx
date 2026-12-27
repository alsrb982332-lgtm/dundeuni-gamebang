import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { say } from '../../../../shared/useVoice'
import { critter, crySound, cryWord } from '../../../../shared/critters'
import { english } from '../../../../shared/numerals'
import { Dundeuni } from '../../../../shared/Dundeuni'
import { blankTok, bookQuiz, shelf, splitBlank, tokens, wordByEn as wordOf, type Book, type Page } from '../../course'
import { englishSettings, finishPlay, noteBook, recordWord, type KidId, useKid } from '../../progress'
import { hasWord, word, type Word } from '../../logic'
import { hushEnglish, sayEn, sayKo, sayWord } from '../../voice'
import { BalloonArt, Speaker, WordPic } from '../../ui'
import type { PlayProps } from '../../index'
import { Dots, NextBtn, Pic, readAlong, Sentence } from '../common'
import { SceneBg, type Scene as BgScene } from '../../../../shared/SceneBg'
/* 19차 5장: 하늘·땅 두 칸 대신 다른 놀이와 같은 장면 배경(SceneBg) + 얼굴만 있던 동물은 몸이 있는 그림으로 */
const BG: Record<string, BgScene> = { meadow: 'field', farm: 'field', park: 'field', garden: 'field', road: 'field', sky: 'field', rain: 'field', snow: 'field', pond: 'river', night: 'night', kitchen: 'room', room: 'room', party: 'room', sea: 'sea' }
const BODY: Record<string, string> = { '🐶': '🐕', '🐱': '🐈', '🐮': '🐄', '🐷': '🐖', '🐰': '🐇', '🐭': '🐁', '🐴': '🐎', '🐔': '🐓', '🐵': '🐒', '🐯': '🐅' }
import css from '../courses.module.css'

/* 📚 과정 C: 그림책 도서관 — 18차(2026-12-08, 부모 요청 「허접하다, 더 재밌고 유익하게」) 「살아 있는 그림책」으로 새로 만듦
   책장 → 읽는 방법(들려줘 · 같이 읽자 · 내가 읽을래) → 한 쪽씩 → 「책 속 친구 찾기」 → 스티커
   쪽마다
   - 배경(scene: 들판·연못·부엌·밤하늘 …) 위에 그림
   - 영어 문장 → 우리말(부모 설정 「한국어 뜻」이 켜져 있으면 들려줌, 글자는 늘 작게)
   - 만지기 놀이(do): 덮개 열기(까꿍) · 하나씩 세기 · 먹여 주기 · 건네주기 · 따라 하기(몸 놀이) · 눌러서 바뀌기(색칠·씨앗·날씨) · 재우기 · 출발!
     놀이를 하면 ▶ (안 해도 12초 뒤엔 ▶ — 막히지 않게)
   - 동물 그림을 누르면 울음소리 + 영어 흉내말(Moo!), 낱말 그림은 그 낱말을 읽어 줌
   - 들려줘: 자동으로 읽으며 낱말마다 불 · 같이 읽자: 앞부분은 앱이, 빈칸은 그림을 누르면 · 내가 읽을래: 저절로 읽지 않음(낱말을 누르면 읽어 줌)
   - 아기 모드(동생): 레벨 1 책 · 들려줘만 · 퀴즈 없음
   - 다 읽은 책은 책장에 읽은 횟수만큼 별 (책 레벨 2·3 은 앞 레벨 책을 2권 읽으면 열림 — 부모 설정에서 모두 열기) */
type Mode = 'listen' | 'together' | 'self'
type Stage = { s: 'shelf' } | { s: 'mode'; b: Book } | { s: 'read'; b: Book; m: Mode } | { s: 'quiz'; b: Book }

const sayKoText = (text: string) => say('__ko__', { text, lang: 'ko-KR' })
const up = (s: string) => s[0].toUpperCase() + s.slice(1)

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
  if (st.s === 'read') return <Reader b={st.b} m={st.m} kid={k} onEnd={() => (baby || bookQuiz(st.b).length < 2 ? finish(st.b) : setSt({ s: 'quiz', b: st.b }))} met={met.current} />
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
                    {b.ko && <span className={css.coverKo}>{b.ko}</span>}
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
  useEffect(() => {
    void (async () => {
      await sleep(250)
      if (alive()) await sayEn(b.title)
      if (alive() && b.ko && englishSettings.get().koMeaning) await sayKoText(b.ko)
      if (alive()) await sayKo('et_lib_mode')
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const M: [Mode, string, string][] = [['listen', '👂', '들려줘'], ['together', '🤝', '같이 읽자'], ['self', '👆', '내가 읽을래']]
  return (
    <div className={css.page + ' ' + css.libBg} style={{ '--bk': b.color } as CSSProperties}>
      <div className={css.bigCover}><Pic tok={b.cover} className={css.bigCoverPic} /><span lang="en">{b.title}</span>{b.ko && <small className={css.coverKo}>{b.ko}</small>}</div>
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
/** 놀이마다 처음 한 번만 하는 안내 (한국어) */
const DO_TIP: Record<string, string> = { flap: 'et_lib_flap', count: 'et_lib_count', feed: 'et_lib_feed', give: 'et_lib_give', magic: 'et_lib_magic', sleep: 'et_lib_sleep', zoom: 'et_lib_zoom' }

function Reader({ b, m, kid, onEnd, met }: { b: Book; m: Mode; kid: KidId; onEnd: () => void; met: Word[] }) {
  const alive = useAlive()
  const [i, setI] = useState(0)
  const p: Page = b.pages[i]
  const last = i === b.pages.length - 1
  const [open, setOpen] = useState(!p.q) // 덮개 열었나 (질문 쪽)
  const [lit, setLit] = useState(-1)
  const [read, setRead] = useState(false) // 이 쪽 문장을 다 읽었나 (▶ 조건)
  const [got, setGot] = useState(m !== 'together') // 같이 읽자: 빈칸 그림을 눌렀나
  const [done, setDone] = useState(!p.do) // 만지기 놀이를 했나
  const [late, setLate] = useState(false) // 놀이를 안 해도 ▶ (12초 뒤)
  const [hits, setHits] = useState<number[]>([]) // 누른 그림 (세기·먹이기·재우기·출발)
  const [nope, setNope] = useState('')
  const [flyFlap, setFlyFlap] = useState(false)
  const run = useRef(0)
  const doneRef = useRef(!p.do)
  const tips = useRef(new Set<string>())
  const ko = englishSettings.get().koMeaning
  const key = `etb_${b.id}_${i}`
  const scene = p.scene ?? b.scene ?? 'meadow'
  const art = p.into && done ? p.into : p.art
  const text = open ? p.t : p.q!
  const blank = splitBlank(p)
  const blankAt = tokens(p.t).findIndex((x) => x.key === p.blank.toLowerCase())
  const together = m === 'together' && open && !got && blankAt >= 0

  const live = (my: number) => () => alive() && run.current === my
  const tip = async (name: string, ok: () => boolean) => {
    if (tips.current.has(name) || !ok()) return
    tips.current.add(name)
    await sayKo(DO_TIP[name])
  }
  /** 문장을 다 읽은 뒤: 우리말 → 만지기 놀이 안내 */
  const afterRead = async (my: number) => {
    const ok = live(my)
    if (ko && p.ko && ok()) await sayKoText(p.ko)
    if (!ok()) return
    setRead(true)
    if (p.do && !doneRef.current) {
      if (p.do === 'act') { if (p.doKo) await sayKoText(p.doKo) } else await tip(p.do, ok)
      if (ok()) window.setTimeout(() => { if (ok()) setLate(true) }, 12000)
    }
  }
  /** 본문(t) 읽기 — 모드에 따라 */
  const body = async (my: number) => {
    const ok = live(my)
    if (m === 'self') { setRead(true); if (p.do && !doneRef.current) { if (p.do === 'act' && p.doKo) await sayKoText(p.doKo); else await tip(p.do, ok) } return }
    if (m === 'together' && blankAt >= 0) { if (blank.before) await readAlong(blank.before, setLit, ok); return } /* 빈칸 그림을 누를 때까지 기다림 */
    await readAlong(p.t, setLit, ok, { key })
    if (ok()) await afterRead(my)
  }

  useEffect(() => {
    const my = ++run.current
    const ok = live(my)
    setOpen(!p.q); setLit(-1); setRead(false); setGot(m !== 'together'); setDone(!p.do); doneRef.current = !p.do
    setLate(false); setHits([]); setNope(''); setFlyFlap(false)
    const t = setTimeout(() => void (async () => {
      if (i === 0 && m === 'together') await sayKo('et_lib_together_tip')
      if (i === 0 && m === 'self') await sayKo('et_lib_self_tip')
      if (!ok()) return
      if (p.q) {
        if (m !== 'self') await readAlong(p.q, setLit, ok, { key: key + '_q' })
        if (ko && p.qko && ok()) await sayKoText(p.qko)
        await tip('flap', ok)
        return /* 덮개를 누를 때까지 */
      }
      await body(my)
      if (last && ok()) sfx.sparkle()
    })(), 350)
    return () => { clearTimeout(t); run.current++; hushEnglish() }
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  /* 까꿍: 덮개 열기 → 그림 → 본문 */
  const tapFlap = async () => {
    if (open) return
    hushEnglish()
    const my = ++run.current
    sfx.click(); setFlyFlap(true); setOpen(true); setLit(-1)
    celebrate('stars', { origin: document.querySelector('[data-stage]') })
    const c = critter(p.art[0])
    if (c) crySound(c); else sfx.sparkle()
    await sleep(c ? Math.min(c.ms, 900) : 500)
    if (live(my)()) await body(my)
  }
  /* 같이 읽자: 빈칸 그림을 누르면 그 낱말 → 문장 전체 */
  const tapBlank = async () => {
    if (got) return
    const my = ++run.current
    const ok = live(my)
    setGot(true)
    sfx.ding()
    celebrate('stars', { origin: document.querySelector('[data-blank]') })
    setLit(blankAt)
    await sayEn(blank.blank.replace(/[^a-z' -]/gi, ''))
    if (!ok()) return
    await sleep(300)
    await readAlong(p.t, setLit, ok, { key })
    if (ok()) await afterRead(my)
  }
  const finishDo = (good = true) => {
    if (doneRef.current) return
    doneRef.current = true
    setDone(true)
    if (good) { sfx.ding(); celebrate('stars', { origin: document.querySelector('[data-stage]') }) }
    if (m === 'self') setRead(true)
  }
  /* 그림 누르기: 만지기 놀이 중이면 놀이, 아니면 울음소리·낱말 */
  const tapArt = async (j: number) => {
    if (!open) { void tapFlap(); return }
    const tok = art[j]
    if (p.do && !doneRef.current && p.do !== 'act') {
      if (p.do === 'magic') { sfx.sparkle(); finishDo(); return }
      if ((p.do === 'feed' || p.do === 'give') && j === 0) { sfx.pop(); return } /* 든든이 자신 */
      if (hits.includes(j)) return
      if (p.no) { /* 양말은 안 먹어요 · 소는 안 가요 */
        sfx.boing(); setNope(j + ':' + Date.now())
        const c = critter(tok); if (c) { crySound(c) }
        finishDo(false)
        return
      }
      const next = [...hits, j]
      setHits(next)
      const need = p.do === 'feed' || p.do === 'give' ? art.length - 1 : p.do === 'zoom' ? 1 : art.length
      if (p.do === 'count') { sfx.pop(); void sayEn(up(english(next.length)) + '!') }
      else if (p.do === 'feed') sfx.nyam()
      else if (p.do === 'give') sfx.pop()
      else if (p.do === 'sleep') sfx.hmm()
      else if (p.do === 'zoom') sfx.whoosh()
      if (next.length >= need) { if (p.do === 'zoom') await sleep(900); finishDo() }
      return
    }
    const c = critter(tok)
    if (c) { crySound(c); await sleep(Math.min(c.ms, 900)); if (alive()) await cryWord(c, 'en') }
    else if (hasWord(tok)) void sayWord(word(tok))
    else sfx.pop()
  }
  const didAct = () => { sfx.clap(); finishDo() }
  const next = () => {
    hushEnglish()
    noteMet(met, p.blank)
    for (const a of art) if (hasWord(a)) noteMet(met, word(a).en)
    if (last) { onEnd(); return }
    setI(i + 1)
  }
  const replay = () => {
    const my = ++run.current
    const ok = live(my)
    if (!open) { void readAlong(p.q!, setLit, ok, { key: key + '_q' }); return }
    if (together) { void (async () => { if (blank.before) await readAlong(blank.before, setLit, ok) })(); return }
    void (async () => { await readAlong(p.t, setLit, ok, { key }); if (ok()) await afterRead(my) })()
  }
  const showNext = open && (read || m === 'self') && got && (done || late)
  const tapHint = open && p.do && !done && p.do !== 'act' && (read || m === 'self')
  const itemClass = (j: number) => {
    let c = css.artPic
    if (last && open) c += ' ' + css.twist
    if (p.gray && !done) c += ' ' + css.gray
    if (p.do === 'act' && open) c += ' ' + (css['act_' + p.act] ?? '')
    if (hits.includes(j)) c += ' ' + (p.do === 'feed' || p.do === 'give' ? css.eaten : p.do === 'sleep' ? css.slept : p.do === 'zoom' ? css.zoom : '')
    if (nope.startsWith(j + ':')) c += ' ' + css.nope
    if (tapHint && !hits.includes(j) && !((p.do === 'feed' || p.do === 'give') && j === 0)) c += ' ' + css.tapMe
    return c
  }

  return (
    <div className={css.page + ' ' + css.bookBg} style={{ '--bk': b.color } as CSSProperties}>
      <Speaker onTap={replay} />
      <Dots n={b.pages.length} i={i + 1} />
      <div className={css.bookPage} key={i}>
        <div className={css.stage + ' ' + (css['sc_' + scene] ?? '') + ' ' + css['n' + Math.min(open ? art.length : 1, 3)] + (p.big ? ' ' + css.artBig : '')} data-stage>
          <SceneBg scene={BG[scene] ?? 'field'} />
          {!open ? (
            <Tap className={css.flap} aria-label="열어 보기" onTap={() => void tapFlap()}>
              <span aria-hidden="true">{p.flap}</span><span className={css.tapHint}>👆</span>
            </Tap>
          ) : (
            <>
              {flyFlap && <span className={css.flapGone} aria-hidden="true">{p.flap}</span>}
              {art.map((a, j) => (
                <Tap key={j + a + (done ? 'd' : '')} className={css.artItem} aria-label={a} data-art={j} onTap={() => void tapArt(j)} style={{ animationDelay: j * 120 + 'ms' }}>
                  {a === 'dun'
                    ? <Dundeuni face={p.do === 'act' && p.act === 'sleep' ? 'sleep' : hits.length || (done && p.do) ? 'cheer' : 'joy'} className={itemClass(j) + ' ' + css.stageDun} />
                    : <Pic tok={BODY[a] ?? a} kid={kid} className={itemClass(j)} />}
                  {p.do === 'count' && hits.includes(j) && <span className={css.countBadge}>{hits.indexOf(j) + 1}</span>}
                  {p.do === 'sleep' && hits.includes(j) && <span className={css.zzz} aria-hidden="true">💤</span>}
                </Tap>
              ))}
            </>
          )}
        </div>
        <Sentence text={text} lit={lit} big hide={together ? blankAt : undefined}
          onWord={(j) => { setLit(j); if (m === 'self' && open) setRead(true) }} />
        {(open ? p.ko : p.qko) && <Tap className={css.koLine} aria-label="우리말" onTap={() => void sayKoText((open ? p.ko : p.qko)!)}>{open ? p.ko : p.qko}</Tap>}
        {together && (
          <Tap className={css.blankCard} data-blank aria-label={p.blank} onTap={() => void tapBlank()}>
            <Pic tok={blankTok(p)} kid={kid} className={css.blankPic} />
            <span className={css.tapHint}>👆</span>
          </Tap>
        )}
        {open && got && p.do === 'act' && !done && (read || m === 'self') && (
          <Tap className={css.didBtn} onTap={didAct} aria-label="했어">👍 했어!</Tap>
        )}
      </div>
      <div className={css.pageNav}>
        {i > 0 ? <Tap className={css.navBtn} aria-label="앞 쪽" onTap={() => { hushEnglish(); setI(i - 1) }}>◀</Tap> : <span className={css.navSpace} />}
        <NextBtn show={showNext} last={last} onTap={next} label={last ? '끝! 📕' : '▶'} />
      </div>
    </div>
  )
}
const noteMet = (met: Word[], en: string) => { const w = wordOf(en); if (w && w.category !== 'sight' && !met.some((x) => x.id === w.id)) met.push(w) }

/* ---------- 책 속 친구 찾기 (풍선 3개) ---------- */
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
