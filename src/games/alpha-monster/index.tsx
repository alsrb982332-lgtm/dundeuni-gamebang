import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { registerLines, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { FOODS, id, lines, makeRound, ROUND_LEN, WORDS, type Round, type Word } from './logic'
import { Muncher, type Mood } from './Muncher'
import { findLevelNow, finishRound, recordFed, recordFound } from './progress'
import css from './alpha.module.css'
import VOICE from './data/voice.json'

/* 🍽️ 알파벳 몬스터 — 배고픈 몬스터에게 첫 글자가 맞는 음식을 끌어다 먹여 주기 · 몬스터가 말한 그림 찾아 주기 (상상 놀이 안)
   기준: 추가 개발 앱/08_알파벳몬스터_개발계획서.md (2026-12-03 새로 만듦, 1차 범위 + 찾아 주기 3단계)
   - 놀이 화면에는 글자 없이 그림만, 몬스터 말은 영어 (부모 설정 「목소리 녹음」에서 부모 목소리로 바꿀 수 있음)
   - 틀려도 벌 없음: 음식을 퉤 뱉고 그 음식 이름을 알려 줌, 두 번 틀리면 정답이 살짝 흔들림
   - 5개 = 한 판 (배 게이지), 다 먹으면 춤 + 스티커. 다음 판은 저절로 시작하지 않음 */
registerLines(VOICE, '알파벳 몬스터')
registerLines(lines(), '알파벳 몬스터 (영어)', 'en-US')

type Mode = 'feed' | 'find'
type Screen = { s: 'menu' } | { s: 'play'; mode: Mode; n: number } | { s: 'done'; mode: Mode }

export default function AlphaMonster(_: GameProps) {
  const [screen, setScreen] = useState<Screen>({ s: 'menu' })
  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  return (
    <div className={css.root}>
      {screen.s === 'menu' && <Menu onPick={(mode) => { unlockAudio(); go({ s: 'play', mode, n: Date.now() }) }} />}
      {screen.s === 'play' && screen.mode === 'feed' && <Feed key={screen.n} onDone={() => go({ s: 'done', mode: 'feed' })} />}
      {screen.s === 'play' && screen.mode === 'find' && <Find key={screen.n} onDone={() => go({ s: 'done', mode: 'find' })} />}
      {screen.s === 'done' && <Done onAgain={() => go({ s: 'play', mode: screen.mode, n: Date.now() })} onMenu={() => go({ s: 'menu' })} />}
    </div>
  )
}

/* ---------- 처음 화면 ---------- */
function Menu({ onPick }: { onPick: (m: Mode) => void }) {
  const [mood, setMood] = useState<Mood>('idle')
  useEffect(() => { const t = setTimeout(() => void say('am_hello'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className={css.menu}>
      <Tap className={css.menuMon} aria-label="알파벳 몬스터" onTap={() => { sfx.boing(); setMood('hungry'); void say('am_hungry'); setTimeout(() => setMood('idle'), 1800) }}>
        <Muncher mood={mood} />
      </Tap>
      <div className={css.menuRow}>
        <Tap className={css.modeBtn} aria-label="밥 주기" onTap={() => onPick('feed')}>
          <span className={css.modePic}>🍌<span className={css.arrow}>➜</span>😋</span><span className={css.modeLabel}>밥 주기</span>
        </Tap>
        <Tap className={css.modeBtn + ' ' + css.modeFind} aria-label="찾아 주기" onTap={() => onPick('find')}>
          <span className={css.modePic}>🔍🐶</span><span className={css.modeLabel}>찾아 주기</span>
        </Tap>
      </div>
    </div>
  )
}

/* 배 게이지 (5칸) */
function Gauge({ items }: { items: string[] }) {
  return (
    <div className={css.gauge} aria-label={`${items.length}개`}>
      {Array.from({ length: ROUND_LEN }, (_, i) => <span key={i} className={css.slot + (items[i] ? ' ' + css.slotOn : '')}>{items[i] ?? ''}</span>)}
    </div>
  )
}

/* ---------- ① 먹이 주기 ---------- */
function Feed({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const [round, setRound] = useState<Round>(() => makeRound(FOODS))
  const recent = useRef<string[]>([round.target.l])
  const [eaten, setEaten] = useState<string[]>([])
  const [mood, setMood] = useState<Mood>('hungry')
  const [gone, setGone] = useState<string | null>(null)
  const [wrongN, setWrongN] = useState(0)
  const [spit, setSpit] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const busy = useRef(false)
  const mouth = useRef<SVGRectElement>(null)
  const start = useRef<{ id: string; x: number; y: number; cx: number; cy: number; pid: number; moved: boolean } | null>(null)

  const ask = (r: Round) => say('am_feed_' + r.target.l)
  useEffect(() => {
    void (async () => {
      await say('am_hungry'); if (!alive()) return
      setMood('open')
      await ask(round)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const mouthBox = () => {
    const r = mouth.current?.getBoundingClientRect()
    if (!r) return null
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    return { cx, cy, w: r.width * 1.5, h: r.height * 1.5 }
  }

  const give = async (w: Word) => {
    if (busy.current) return
    busy.current = true
    stopVoice()
    if (w.l === round.target.l) {
      setGone(id(w)); setMood('chew'); sfx.nyam(); recordFed()
      await say('am_yum_' + id(w)); if (!alive()) return
      const next = [...eaten, w.e]
      setEaten(next)
      if (next.length >= ROUND_LEN) { onDone(); return }
      await sleep(300); if (!alive()) return
      const r = makeRound(FOODS, recent.current)
      recent.current = [...recent.current, r.target.l].slice(-4)
      setRound(r); setGone(null); setWrongN(0); setMood('open')
      busy.current = false
      await ask(r)
    } else {
      setMood('yuck'); setSpit(id(w)); sfx.boing()
      setWrongN((n) => n + 1)
      await say('am_yuck_' + id(w)); if (!alive()) return
      setSpit(null); setMood('open')
      busy.current = false
    }
  }

  const down = (e: RPE<HTMLButtonElement>, w: Word) => {
    if (busy.current || start.current) return
    const r = e.currentTarget.getBoundingClientRect()
    start.current = { id: id(w), x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, pid: e.pointerId, moved: false }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    sfx.pop()
    setDrag({ id: id(w), dx: 0, dy: -24 })
  }
  const move = (e: RPE<HTMLButtonElement>) => {
    const st = start.current
    if (!st || st.pid !== e.pointerId) return
    const dx = e.clientX - st.x, dy = e.clientY - st.y
    if (!st.moved && Math.hypot(dx, dy) > 12) st.moved = true
    setDrag({ id: st.id, dx, dy: dy - 40 })
    const m = mouthBox()
    if (m && !busy.current) {
      const near = Math.hypot(st.cx + dx - m.cx, st.cy + dy - 40 - m.cy) < Math.max(m.w, m.h)
      setMood((o) => (o === 'open' || o === 'expect' ? (near ? 'expect' : 'open') : o))
    }
  }
  const up = (e: RPE<HTMLButtonElement>, w: Word) => {
    const st = start.current
    if (!st || st.pid !== e.pointerId) return
    start.current = null
    setDrag(null)
    setMood((o) => (o === 'expect' ? 'open' : o))
    if (!st.moved) return void give(w) /* 눌러도 먹여 줌 (어린 동생용) */
    const m = mouthBox()
    const x = st.cx + (e.clientX - st.x), y = st.cy + (e.clientY - st.y) - 40
    if (m && Math.abs(x - m.cx) < m.w / 2 && Math.abs(y - m.cy) < m.h / 2) void give(w)
  }

  return (
    <div className={css.play}>
      <Gauge items={eaten} />
      <Tap className={css.replay} aria-label="다시 듣기" onTap={() => { if (!busy.current) void ask(round) }}>🔊</Tap>
      <div className={css.stage}><Muncher ref={mouth} mood={mood} className={css.bigMon} /></div>
      <div className={css.foods}>
        {round.options.map((w) => {
          const k = id(w)
          const d = drag?.id === k ? drag : null
          return (
            <button key={k} type="button" aria-label={w.w}
              className={[css.food, d && css.dragging, gone === k && css.gone, spit === k && css.spit, wrongN >= 2 && w.l === round.target.l && gone !== k && css.hint].filter(Boolean).join(' ')}
              style={d ? { transform: `translate(${d.dx}px, ${d.dy}px) scale(1.15)` } : undefined}
              onPointerDown={(e) => down(e, w)} onPointerMove={move} onPointerUp={(e) => up(e, w)}
              onPointerCancel={() => { start.current = null; setDrag(null) }}>
              {w.e}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- ② 찾아 주기 ---------- */
function Find({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const [round, setRound] = useState<Round>(() => makeRound(WORDS))
  const recent = useRef<string[]>([round.target.l])
  const [found, setFound] = useState<string[]>([])
  const [mood, setMood] = useState<Mood>('idle')
  const [shake, setShake] = useState<{ k: string; n: number } | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const first = useRef(true)
  const busy = useRef(false)

  const ask = (r: Round) => {
    const lv = findLevelNow()
    return say(lv >= 3 ? 'am_f3_' + r.target.l : lv === 2 ? 'am_f2_' + id(r.target) : 'am_f1_' + id(r.target))
  }
  useEffect(() => { const t = setTimeout(() => void ask(round), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (w: Word) => {
    if (busy.current) return
    stopVoice()
    if (w.l === round.target.l) {
      busy.current = true
      setRight(id(w)); setMood('clap'); sfx.ding()
      recordFound(first.current)
      await say('am_yes_' + id(w)); if (!alive()) return
      const next = [...found, w.e]
      setFound(next)
      if (next.length >= ROUND_LEN) { onDone(); return }
      await sleep(250); if (!alive()) return
      const r = makeRound(WORDS, recent.current)
      recent.current = [...recent.current, r.target.l].slice(-5)
      first.current = true
      setRound(r); setRight(null); setMood('idle')
      busy.current = false
      await ask(r)
    } else {
      first.current = false
      setShake({ k: id(w), n: Date.now() }); setMood('tilt'); sfx.hmm()
      await say('am_no_' + id(w)); if (!alive()) return
      setMood('idle')
    }
  }

  return (
    <div className={css.play}>
      <Gauge items={found} />
      <Tap className={css.replay} aria-label="다시 듣기" onTap={() => { if (!busy.current) void ask(round) }}>🔊</Tap>
      <div className={css.findTop}><Muncher mood={mood} className={css.smallMon} /></div>
      <div className={css.cards}>
        {round.options.map((w) => {
          const k = id(w)
          return (
            <Tap key={k + (shake?.k === k ? shake.n : '')} aria-label={w.w}
              className={[css.card, shake?.k === k && css.shake, right === k && css.right].filter(Boolean).join(' ')}
              onTap={() => void pick(w)}>{w.e}</Tap>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- 한 판 끝: 배부름 춤 + 스티커 ---------- */
function Done({ onAgain, onMenu }: { onAgain: () => void; onMenu: () => void }) {
  const alive = useAlive()
  const [btns, setBtns] = useState(false)
  useEffect(() => {
    finishRound()
    sfx.fanfare()
    setTimeout(() => alive() && celebrate({ big: false, sound: false }), 200)
    void (async () => {
      await say('am_full'); if (!alive()) return
      await say('am_done'); if (!alive()) return
      setBtns(true)
    })()
    const t = setTimeout(() => alive() && setBtns(true), 6000)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.done}>
      <Muncher mood="full" className={css.doneMon} />
      <div className={css.doneRow + (btns ? ' ' + css.show : '')}>
        {btns && <>
          <Tap className="big-btn" onTap={onAgain}>🔁 또 하기</Tap>
          <Tap className="big-btn soft" onTap={onMenu}>🍽️ 처음으로</Tap>
        </>}
      </div>
    </div>
  )
}
