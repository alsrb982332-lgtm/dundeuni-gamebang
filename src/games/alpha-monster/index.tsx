import { ListenButton } from '../../shared/ListenButton'
import { useEffect, useRef, useState, type PointerEvent as RPE, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { isSpeaking, premadeURL, registerLines, say, stopVoice, textKey } from '../../shared/useVoice'
import { kidConfig } from '../../shared/kidConfig'
import { markWord, seeWord } from '../../shared/learnWords'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import {
  FEED_LETTER, FEED_WORD, FIND1, FIND3, FOODS, SOUND, WORDS, ROUND_LEN,
  feedKey, find1Key, find3Key, id, item, lines, makeRound, nextScene, replyKey, sceneGroup, sceneOptions, scenes, vcount, vkey,
  type Round, type Scene, type Word,
} from './logic'
import { easyEn } from '../../shared/learn/engine'
import { englishSettings } from '../english-town/progress'
import { Muncher, type Mood } from './Muncher'
import { findLevelNow, finishRound, recordFed, recordFound, recordTalk } from './progress'
import css from './alpha.module.css'
import VOICE from './data/voice.json'

/* 🍽️ 알파벳 몬스터 — 배고픈 몬스터에게 첫 글자가 맞는 음식 먹여 주기 · 몬스터가 말한 그림 찾아 주기 · 같이 놀기(생활 대화) (상상 놀이 안)
   기준: 추가 개발 앱/08_알파벳몬스터_개발계획서.md (2026-12-03 새로 만듦, 1차 범위 + 찾아 주기 3단계)
   - 몬스터 말은 영어 (부모 설정 「목소리 녹음」에서 부모 목소리로 바꿀 수 있음)
   - 틀려도 벌 없음: 음식을 퉤 뱉고 그 음식 이름을 알려 줌, 두 번 틀리면 정답이 살짝 흔들림
   - 5개 = 한 판 (배 게이지), 다 하면 춤 + 스티커. 다음 판은 저절로 시작하지 않음
   10차 (2026-12-06): 몬스터가 하는 영어 문장을 말풍선 글자로 크게 보여 줌 (정답 낱말·글자는 색으로 강조),
   보기 그림 아래에 낱말 (첫 글자 색), 밥 주기 보기 6개 · 찾아 주기 2단계부터 6개, 말 여러 가지, 「같이 놀기」 추가 */
const LINES = lines()
registerLines(VOICE, '알파벳 몬스터')
registerLines(LINES, '알파벳 몬스터 (영어)', 'en-US')
const SCENES = scenes()
const rndOf = (n: number) => Math.floor(Math.random() * n)

type Mode = 'feed' | 'find' | 'talk'
type Screen = { s: 'menu' } | { s: 'play'; mode: Mode; n: number } | { s: 'done'; mode: Mode }

export default function AlphaMonster(_: GameProps) {
  const [screen, setScreen] = useState<Screen>({ s: 'menu' })
  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const done = (mode: Mode) => () => go({ s: 'done', mode })
  return (
    <div className={css.root}>
      {screen.s === 'menu' && <Menu onPick={(mode) => { unlockAudio(); go({ s: 'play', mode, n: Date.now() }) }} />}
      {screen.s === 'play' && screen.mode === 'feed' && <Feed key={screen.n} onDone={done('feed')} />}
      {screen.s === 'play' && screen.mode === 'find' && <Find key={screen.n} onDone={done('find')} />}
      {screen.s === 'play' && screen.mode === 'talk' && <Talk key={screen.n} onDone={done('talk')} />}
      {screen.s === 'done' && <Done mode={screen.mode} onAgain={() => go({ s: 'play', mode: screen.mode, n: Date.now() })} onMenu={() => go({ s: 'menu' })} />}
    </div>
  )
}

/* ---------- 말풍선 글자 ---------- */
type Hi = { words?: string[]; letter?: string }
type Cap = { t: string; hi?: Hi; n: number }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** 강조할 낱말(대소문자 무시)·글자(혼자 있는 대문자)를 색 글자로 */
function highlight(text: string, hi?: Hi): { t: string; h: boolean }[] {
  let parts: { t: string; h: boolean }[] = [{ t: text, h: false }]
  const split = (re: RegExp) => {
    parts = parts.flatMap((p) => (p.h ? [p] : p.t.split(re).map((t, i) => ({ t, h: i % 2 === 1 })))).filter((p) => p.t)
  }
  const words = (hi?.words ?? []).filter(Boolean).sort((a, b) => b.length - a.length)
  if (words.length) split(new RegExp(`\\b(${words.map(esc).join('|')})\\b`, 'gi'))
  if (hi?.letter) split(new RegExp(`(?<![A-Za-z'])(${esc(hi.letter)})(?![A-Za-z'])`, 'g'))
  return parts
}
function Caption({ cap }: { cap: Cap | null }) {
  const nodes: ReactNode[] = cap ? highlight(cap.t, cap.hi).map((p, i) => (p.h ? <b key={i} className={css.hl}>{p.t}</b> : <span key={i}>{p.t}</span>)) : []
  return (
    <div className={css.cap} aria-live="polite">
      {cap && <p key={cap.n} className={css.capText} lang="en">{nodes}</p>}
    </div>
  )
}
/** 말하면서 말풍선에 그 문장을 보여 줌 */
function useSpeak() {
  const [cap, setCap] = useState<Cap | null>(null)
  const speak = (key: string, hi?: Hi) => {
    setCap({ t: LINES[key] ?? key, hi, n: Date.now() })
    return say(key)
  }
  return [cap, speak] as const
}
/** 그림 아래 낱말: 첫 글자 색 */
function Label({ w, first = true }: { w: Word; first?: boolean }) {
  return <span className={css.word} lang="en">{first ? <><b className={css.first}>{w.w[0]}</b>{w.w.slice(1)}</> : w.w}</span>
}
const soundHi = (w: Word): Hi => ({ words: [w.w, SOUND[w.l]] })

/* ---------- 처음 화면 ---------- */
function Menu({ onPick }: { onPick: (m: Mode) => void }) {
  const [mood, setMood] = useState<Mood>('idle')
  const [cap, speak] = useSpeak()
  useEffect(() => { const t = setTimeout(() => void say('am_hello'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className={css.menu}>
      <Caption cap={cap} />
      <Tap className={css.menuMon} data-probe-skip="" aria-label="알파벳 몬스터" onTap={() => {
        sfx.boing(); setMood('clap')
        void speak(vkey('poke', rndOf(vcount('poke'))))
        setTimeout(() => setMood('idle'), 1500)
      }}>
        <Muncher mood={mood} />
      </Tap>
      <div className={css.menuRow}>
        <Tap className={css.modeBtn} aria-label="밥 주기" onTap={() => onPick('feed')}>
          <span className={css.modePic}>🍌<span className={css.arrow}>➜</span>😋</span><span className={css.modeLabel}>밥 주기</span>
        </Tap>
        <Tap className={css.modeBtn + ' ' + css.modeFind} aria-label="찾아 주기" onTap={() => onPick('find')}>
          <span className={css.modePic}>🔍🐶</span><span className={css.modeLabel}>찾아 주기</span>
        </Tap>
        {/* 33번: 긴 영어 문장이라 쉬게 함 (부모 설정 「쉬는 놀이」에서 켬) */}
        {englishSettings.get().showRest && <Tap className={css.modeBtn + ' ' + css.modeTalk} aria-label="같이 놀기" onTap={() => onPick('talk')}>
          <span className={css.modePic}>💬🐰</span><span className={css.modeLabel}>같이 놀기</span>
        </Tap>}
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
function Replay({ onTap }: { onTap: () => void }) {
  return <ListenButton onTap={onTap} />
}

/* 23차 (형 방 수정의뢰서 요청 10): 틀렸을 때·가만히 있을 때 도와주기 — 숫자는 kidConfig().coach
   1번 틀림 「음~ 다시 들어 봐!」+ 요청 / 2번 요청 + 보기 하나 줄임 / 3번 요청 + 정답 반짝 / 8초 가만히 → 요청 (최대 2번) */
function useCoach(ask: () => Promise<unknown>, busy: { current: boolean }, key: string) {
  const alive = useAlive()
  const [wrong, setWrong] = useState(0)
  const last = useRef(Date.now())
  const idleN = useRef(0)
  const askRef = useRef(ask); askRef.current = ask
  useEffect(() => { setWrong(0); idleN.current = 0; last.current = Date.now() }, [key])
  useEffect(() => {
    const touch = () => { last.current = Date.now() }
    window.addEventListener('pointerdown', touch, true)
    const t = setInterval(() => {
      const c = kidConfig().coach
      if (busy.current || isSpeaking()) { last.current = Date.now(); return }
      if (idleN.current >= c.idleMax || Date.now() - last.current < c.idleMs) return
      idleN.current++; last.current = Date.now()
      void askRef.current()
    }, 500)
    return () => { clearInterval(t); window.removeEventListener('pointerdown', touch, true) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  /** 틀린 말이 끝난 뒤 부름 → 몇 번째인지 돌려줌 */
  const missed = async () => {
    const n = wrong + 1
    setWrong(n)
    if (n === 1) {
      const t = (VOICE as Record<string, string>).am_again
      await say(premadeURL(textKey(t)) ? 'am_again' : 'am_again2')
      if (!alive()) return n
    }
    await askRef.current()
    return n
  }
  const c = kidConfig().coach
  return { wrong, missed, cut: wrong >= c.removeAt, glow: wrong >= c.glowAt }
}
/** 보기 하나 줄이기: 정답이 아닌 것 중 하나 (문제마다 같은 것) */
const cutOne = (opts: Word[], target: (w: Word) => boolean) => opts.filter((w) => !target(w)).sort((a, b) => id(a).localeCompare(id(b)))[0]
/** 찾을 글자·낱말 말풍선 (화면에 계속) */
function Target({ text }: { text: string }) {
  const pair = /^([A-Z]) ([a-z])$/.exec(text)
  return text ? <span className={css.target} lang="en" aria-hidden="true"><b key={text}>{pair ? <>{pair[1]} <small style={{ fontSize: '.72em' }}>{pair[2]}</small></> : text}</b></span> : null
}
const letterOf = (l: string) => l.toUpperCase() + ' ' + l.toLowerCase()

/* ---------- ① 먹이 주기 ---------- */
type FeedQ = Round & { ask: string; hi: Hi }
/** 묻기: 글자로(「B 로 시작하는 것」 3가지) 또는 낱말로(「바나나 주세요」 2가지), 보기 6개 */
function feedQ(recent: string[]): FeedQ {
  if (easyEn()) { const r = makeRound(FOODS, recent, Math.random, 4); return { ...r, ask: 'am_one_' + id(r.target), hi: { words: [r.target.w] } } }
  const r = makeRound(FOODS, recent, Math.random, 6)
  if (Math.random() < 0.6) return { ...r, ask: feedKey(r.target, 'l', rndOf(FEED_LETTER)), hi: { letter: r.target.l } }
  return { ...r, ask: feedKey(r.target, 'w', rndOf(FEED_WORD)), hi: { words: [r.target.w] } }
}
function Feed({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const [round, setRound] = useState<FeedQ>(() => feedQ([]))
  const recent = useRef<string[]>([round.target.l])
  const [eaten, setEaten] = useState<string[]>([])
  const [mood, setMood] = useState<Mood>('hungry')
  const [gone, setGone] = useState<string | null>(null)
  const [spit, setSpit] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const [cap, speak] = useSpeak()
  const busy = useRef(false)
  const mouth = useRef<SVGRectElement>(null)
  const start = useRef<{ id: string; x: number; y: number; cx: number; cy: number; pid: number; moved: boolean } | null>(null)

  const ask = (r: FeedQ) => speak(r.ask, r.hi)
  const coach = useCoach(() => ask(round), busy, id(round.target) + round.ask)
  useEffect(() => {
    void (async () => {
      await (easyEn() ? say('am_hungryko') : speak(vkey('hungry', rndOf(vcount('hungry'))))); if (!alive()) return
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
      seeWord(w.w.toLowerCase(), 'alpha'); markWord(w.w.toLowerCase(), coach.wrong === 0)
      if (!easyEn()) { await speak(vkey('thanks', rndOf(vcount('thanks')))); if (!alive()) return }
      await speak((easyEn() ? 'am_one_' : 'am_yum_') + id(w), soundHi(w)); if (!alive()) return
      const next = [...eaten, w.e]
      setEaten(next)
      if (next.length >= ROUND_LEN) { onDone(); return }
      await sleep(300); if (!alive()) return
      const r = feedQ(recent.current)
      recent.current = [...recent.current, r.target.l].slice(-4)
      setRound(r); setGone(null); setMood('open')
      busy.current = false
      await ask(r)
    } else {
      setMood('yuck'); setSpit(id(w)); sfx.boing()
      await speak((easyEn() ? 'am_one_' : 'am_yuck_') + id(w), { words: [w.w] }); if (!alive()) return
      setSpit(null); setMood('open')
      busy.current = false
      await coach.missed()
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
      <Replay onTap={() => { if (!busy.current) void ask(round) }} />
      <Caption cap={cap} />
      <div className={css.stage}>
        <Tap className={css.monTap} data-probe-skip="" aria-label="다시 듣기" onTap={() => { if (!busy.current) void ask(round) }}><Muncher ref={mouth} mood={mood} className={css.bigMon} /></Tap>
        <Target text={round.hi.letter ? letterOf(round.target.l) : round.target.w} />
      </div>
      <div className={css.foods}>
        {round.options.filter((w) => !(coach.cut && w === cutOne(round.options, (x) => x.l === round.target.l))).map((w) => {
          const k = id(w)
          const d = drag?.id === k ? drag : null
          return (
            <button key={k} type="button" aria-label={w.w}
              className={[css.food, d && css.dragging, gone === k && css.gone, spit === k && css.spit, coach.glow && w.l === round.target.l && gone !== k && css.hint].filter(Boolean).join(' ')}
              style={d ? { transform: `translate(${d.dx}px, ${d.dy}px) scale(1.12)` } : undefined}
              onPointerDown={(e) => down(e, w)} onPointerMove={move} onPointerUp={(e) => up(e, w)}
              onPointerCancel={() => { start.current = null; setDrag(null) }}>
              <span className={css.pic}>{w.e}</span>
              <Label w={w} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- ② 찾아 주기 ---------- */
type FindQ = Round & { ask: string; hi: Hi }
function findQ(recent: string[]): FindQ {
  if (easyEn()) { const r = makeRound(WORDS, recent, Math.random, 4); return { ...r, ask: 'am_one_' + id(r.target), hi: { words: [r.target.w] } } }
  const lv = findLevelNow()
  const r = makeRound(WORDS, recent, Math.random, lv >= 2 ? 6 : 4)
  const w = r.target
  if (lv >= 3) return { ...r, ask: find3Key(w.l, rndOf(FIND3)), hi: { words: [SOUND[w.l]] } }
  if (lv === 2) return { ...r, ask: 'am_f2_' + id(w), hi: soundHi(w) }
  return { ...r, ask: find1Key(w, rndOf(FIND1)), hi: { words: [w.w] } }
}
function Find({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const [round, setRound] = useState<FindQ>(() => findQ([]))
  const recent = useRef<string[]>([round.target.l])
  const [found, setFound] = useState<string[]>([])
  const [mood, setMood] = useState<Mood>('idle')
  const [shake, setShake] = useState<{ k: string; n: number } | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const [cap, speak] = useSpeak()
  const first = useRef(true)
  const busy = useRef(false)

  const ask = (r: FindQ) => speak(r.ask, r.hi)
  const coach = useCoach(() => ask(round), busy, id(round.target) + round.ask)
  useEffect(() => { const t = setTimeout(() => void ask(round), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (w: Word) => {
    if (busy.current) return
    stopVoice()
    if (w.l === round.target.l) {
      busy.current = true
      setRight(id(w)); setMood('clap'); sfx.ding()
      recordFound(first.current)
      seeWord(w.w.toLowerCase(), 'alpha'); markWord(w.w.toLowerCase(), first.current)
      if (!easyEn() && Math.random() < 0.5) { await speak(vkey('good', rndOf(vcount('good')))); if (!alive()) return }
      await speak((easyEn() ? 'am_one_' : 'am_yes_') + id(w), soundHi(w)); if (!alive()) return
      const next = [...found, w.e]
      setFound(next)
      if (next.length >= ROUND_LEN) { onDone(); return }
      await sleep(250); if (!alive()) return
      const r = findQ(recent.current)
      recent.current = [...recent.current, r.target.l].slice(-5)
      first.current = true
      setRound(r); setRight(null); setMood('idle')
      busy.current = false
      await ask(r)
    } else {
      first.current = false
      setShake({ k: id(w), n: Date.now() }); setMood('tilt'); sfx.hmm()
      await speak((easyEn() ? 'am_one_' : 'am_no_') + id(w), { words: [w.w] }); if (!alive()) return
      setMood('idle')
      await coach.missed()
    }
  }
  const cut = coach.cut ? cutOne(round.options, (x) => x.l === round.target.l) : null

  return (
    <div className={css.play}>
      <Gauge items={found} />
      <Replay onTap={() => { if (!busy.current) void ask(round) }} />
      <Caption cap={cap} />
      <div className={css.findTop}>
        <Tap className={css.monTap} data-probe-skip="" aria-label="다시 듣기" onTap={() => { if (!busy.current) void ask(round) }}><Muncher mood={mood} className={css.smallMon} /></Tap>
        <Target text={round.hi.words?.[0] === round.target.w ? round.target.w : letterOf(round.target.l)} />
      </div>
      <div className={css.cards + (round.options.length > 4 ? ' ' + css.cards6 : '')}>
        {round.options.filter((w) => w !== cut).map((w) => {
          const k = id(w)
          return (
            <Tap key={k + (shake?.k === k ? shake.n : '')} aria-label={w.w}
              className={[css.card, shake?.k === k && css.shake, right === k && css.right, coach.glow && w.l === round.target.l && right !== k && css.hint].filter(Boolean).join(' ')}
              onTap={() => void pick(w)}>
              <span className={css.pic}>{w.e}</span>
              <Label w={w} />
            </Tap>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- ③ 같이 놀기 (생활 대화) ---------- */
type TalkQ = { scene: Scene; options: Word[] }
function talkQ(recent: string[]): TalkQ {
  const scene = nextScene(SCENES, recent)
  return { scene, options: sceneOptions(scene) }
}
const hiOf = (s: Scene): Hi | undefined => {
  if (s.kind !== 'pick' || !s.target) return undefined
  const w = item(s.target)
  return { words: [w.w, w.w.replace(/s$/, '')] }
}
function Talk({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const [q, setQ] = useState<TalkQ>(() => talkQ([]))
  const recent = useRef<string[]>([sceneGroup(q.scene)])
  const [got, setGot] = useState<string[]>([])
  const [mood, setMood] = useState<Mood>('idle')
  const [shake, setShake] = useState<{ k: string; n: number } | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const [cap, speak] = useSpeak()
  const busy = useRef(false)

  const ask = (t: TalkQ) => speak(t.scene.ask, hiOf(t.scene))
  const coach = useCoach(() => ask(q), busy, q.scene.id)
  useEffect(() => { const t = setTimeout(() => void ask(q), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (w: Word) => {
    if (busy.current) return
    stopVoice()
    const s = q.scene
    if (s.kind === 'open' || id(w) === s.target) {
      busy.current = true
      setRight(id(w)); setMood(s.mood?.[id(w)] ?? 'clap'); sfx.ding(); recordTalk()
      await speak(replyKey(s, w), { words: [w.w] }); if (!alive()) return
      const next = [...got, w.e]
      setGot(next)
      if (next.length >= ROUND_LEN) { onDone(); return }
      await sleep(300); if (!alive()) return
      const n = talkQ(recent.current)
      recent.current = [...recent.current, sceneGroup(n.scene)].slice(-4)
      setQ(n); setRight(null); setMood('idle')
      busy.current = false
      await ask(n)
    } else {
      setShake({ k: id(w), n: Date.now() }); setMood('tilt'); sfx.hmm()
      await speak('am_no_' + id(w), { words: [w.w] }); if (!alive()) return
      setMood('idle')
      await coach.missed()
    }
  }
  const isT = (x: Word) => id(x) === q.scene.target
  const cut = coach.cut && q.scene.kind === 'pick' ? cutOne(q.options, isT) : null

  return (
    <div className={css.play}>
      <Gauge items={got} />
      <Replay onTap={() => { if (!busy.current) void ask(q) }} />
      <Caption cap={cap} />
      <div className={css.findTop + (q.scene.guest ? ' ' + css.withGuest : '')}>
        <Tap className={css.monTap} data-probe-skip="" aria-label="다시 듣기" onTap={() => { if (!busy.current) void ask(q) }}><Muncher mood={mood} className={css.smallMon} /></Tap>
        {q.scene.kind === 'pick' && q.scene.target && <Target text={item(q.scene.target).w} />}
        {q.scene.guest && <span key={q.scene.id} className={css.guest} aria-hidden="true">{q.scene.guest}</span>}
      </div>
      <div className={css.cards}>
        {q.options.filter((w) => w !== cut).map((w) => {
          const k = id(w)
          return (
            <Tap key={k + (shake?.k === k ? shake.n : '')} aria-label={w.w}
              className={[css.card, shake?.k === k && css.shake, right === k && css.right, coach.glow && q.scene.kind === 'pick' && isT(w) && right !== k && css.hint].filter(Boolean).join(' ')}
              onTap={() => void pick(w)}>
              <span className={css.pic}>{w.e}</span>
              <Label w={w} first={false} />
            </Tap>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- 한 판 끝: 배부름 춤 + 스티커 ---------- */
function Done({ mode, onAgain, onMenu }: { mode: Mode; onAgain: () => void; onMenu: () => void }) {
  const alive = useAlive()
  const [btns, setBtns] = useState(false)
  const [cap, speak] = useSpeak()
  useEffect(() => {
    finishRound()
    sfx.fanfare()
    setTimeout(() => alive() && celebrate({ big: false, sound: false }), 200)
    void (async () => {
      await speak(vkey('done', mode === 'feed' ? 0 : mode === 'find' ? 1 : 2)); if (!alive()) return
      await say(mode === 'feed' ? 'am_done' : 'am_done2'); if (!alive()) return
      setBtns(true)
    })()
    const t = setTimeout(() => alive() && setBtns(true), 7000)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.done}>
      <Caption cap={cap} />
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
