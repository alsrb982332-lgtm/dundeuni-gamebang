import { useEffect, useRef, useState } from 'react'
import { isBabyRoom } from '../../shared/room'
import { ListenButton } from '../../shared/ListenButton'
import { guestsOf, type GameProps } from '../registry'
import { useSettings } from '../../shared/settings'
import { Tap } from '../../shared/Tap'
import { registerLines, goThenSay, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { cry, crySound, cryWord, saysEn, type Critter } from '../../shared/critters'
import { noteUse } from '../../parent/usage'
import { voiceFx } from '../../shared/voiceFx'
import { PartIcon } from '../monster-maker/MonsterArt'
import { headRecipe } from '../monster-lab/SvgMonster'
import { LookPic } from '../monster-lab/Cards'
import { checkSeq, makeMemory, makeQuiz, meetKo, MEMORY_LENS, poolOf, rightEn, rightKo, wrongKo, type Mode } from './logic'
import { Actor } from '../../shared/actor/Actor'
import { TitleFriend } from '../../shared/actor/Live'
import type { Who } from '../../shared/actor/moves'
import { useClay } from '../../shared/art/clay'
import VOICE from './data/voice.json'
import { BabySounds } from './BabySounds'
import css from './sound.module.css'

/* 👂 누구 소리일까? (상상 놀이 안) — 16차 (2026-12-08) 새로 만듦
   소리를 듣고 노는 놀이 4가지. 규칙은 logic.ts, 울음소리는 src/shared/critters.ts
   - 틀려도 벌 없음: 누른 친구가 자기 소리를 들려주고 「다시 들어 볼까?」
   - 한 판(5문제 · 기억 4판)이 끝나면 축하하고 멈춤 (다음 판은 저절로 시작하지 않음)
   - 공룡 소리는 「상상한 소리」라고 알려 줌 */
registerLines(VOICE, '누구 소리일까?')

const NAMES: Record<Mode, string> = { animal: '동물 소리 맞히기', dino: '공룡·괴물 소리', memory: '소리 기억 놀이', choir: '동물 합창단' }
type Screen = { s: 'menu' } | { s: 'play'; mode: Mode; n: number } | { s: 'done'; mode: Mode; met: Critter[] }

export default function SoundQuiz(p: GameProps) { return isBabyRoom() ? <BabySounds {...p} /> : <Quizzes {...p} /> }
function Quizzes({ openGuest }: GameProps) {
  const [screen, setScreen] = useState<Screen>({ s: 'menu' })
  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const done = (mode: Mode) => (met: Critter[]) => go({ s: 'done', mode, met })
  return (
    <div className={css.root}>
      {screen.s === 'menu' && <Menu onGuest={openGuest ? (id) => { stopVoice(); openGuest(id) } : undefined} onPick={(mode) => { unlockAudio(); noteUse('sound-quiz', mode, NAMES[mode]); go({ s: 'play', mode, n: Date.now() }) }} />}
      {screen.s === 'play' && (screen.mode === 'animal' || screen.mode === 'dino') && <Quiz key={screen.n} mode={screen.mode} onDone={done(screen.mode)} />}
      {screen.s === 'play' && screen.mode === 'memory' && <Memory key={screen.n} onDone={done('memory')} />}
      {screen.s === 'play' && screen.mode === 'choir' && <Choir key={screen.n} onBack={() => go({ s: 'menu' })} />}
      {screen.s === 'done' && <Done met={screen.met} onAgain={() => go({ s: 'play', mode: screen.mode, n: Date.now() })} onMenu={() => go({ s: 'menu' })} />}
    </div>
  )
}

/** 친구 그림 (괴물은 괴물 그림판 머리). 15차 E: 형 방 공룡은 움직이는 배우 — on 이면 소리에 맞춰 포효 */
const DINO_WHO: Record<string, Who> = { trex: 'dino:50', longneck: 'dino:26', herbi: 'dino:71', raptor: 'dino:60', ptero: 'dino:98', sea: 'dino:94' }
function Pic({ c, on }: { c: Critter; on?: boolean }) {
  const clay = useClay()
  if (clay && c.kind === 'dino' && DINO_WHO[c.id]) return <Actor who={DINO_WHO[c.id]} play={on ? 'roar' : undefined} playKey={on ? 1 : 0} onTap="none" mouth={false} className={css.dinoAct} />
  const mon = c.head ? headRecipe(c.head) : undefined
  if (mon) return <span className={css.monPic}><LookPic look={mon} className={css.monCv} /></span> /* 16차: 형 방은 새 점토 괴물 */
  if (c.head) return <span className={css.monPic}><PartIcon slot="head" id={c.head} /></span>
  return <span className={css.emoji} aria-hidden="true">{c.pic}</span>
}

/* ---------- 고르기 ---------- */
const MENU: { mode: Mode; pic: string; sub: string; kc: string }[] = [
  { mode: 'animal', pic: '🐮', sub: '듣고 맞혀요', kc: '#5DBB6B' },
  { mode: 'dino', pic: '🦖', sub: '상상한 소리', kc: '#E58F3E' },
  { mode: 'memory', pic: '🧠', sub: '순서대로 눌러요', kc: '#5C9FDA' },
  { mode: 'choir', pic: '🎶', sub: '마음대로 노래', kc: '#DE7BA8' },
]
/* 19차: 이 놀이 안에 들어가는 놀이 (동생 방: 아기 댄스파티 · 아기 매직미러) */
const DOOR_PIC: Record<string, string> = { 'dance-party': '💃', 'magic-mirror': '🤳' }
function Menu({ onPick, onGuest }: { onPick: (m: Mode) => void; onGuest?: (id: string) => void }) {
  const alive = useAlive()
  const app = useSettings()
  const doors = onGuest ? guestsOf('sound-quiz').filter((g) => !app.gamesOff.includes(g.id)) : []
  useEffect(() => { const t = setTimeout(() => void say('sq_hello'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className={css.page}>
      <h1 className={css.title}><TitleFriend play="nod" />👂 누구 소리일까?</h1>
      <div className={css.menu}>
        {MENU.filter((m) => !isBabyRoom() || m.mode === 'animal' || m.mode === 'choir').map((m) => ( /* 18차: 동생 방 = 동물 소리 · 합창단만 */
          <Tap key={m.mode} className={css.menuBtn} style={{ ['--kc' as string]: m.kc }} aria-label={NAMES[m.mode]}
            onTap={() => { sfx.pop(); stopVoice(); void goThenSay(() => { if (alive()) onPick(m.mode) }, 'sq_' + m.mode) }}>
            <span className={css.menuPic} aria-hidden="true">{m.pic}</span>
            <b>{NAMES[m.mode]}</b>
            <small>{m.sub}</small>
          </Tap>
        ))}
        {doors.map((g) => (
          <Tap key={g.id} className={css.menuBtn} style={{ ['--kc' as string]: g.color }} aria-label={g.name}
            onTap={() => { sfx.pop(); stopVoice(); void goThenSay(() => { if (alive()) onGuest?.(g.id) }, 'game_' + g.id, { text: isBabyRoom() ? '아기 ' + g.name : g.name }) }}>
            <span className={css.menuPic} aria-hidden="true">{DOOR_PIC[g.id] ?? '✨'}</span>
            <b>{isBabyRoom() ? '아기 ' + g.name : g.name}</b>
          </Tap>
        ))}
      </div>
    </div>
  )
}

/* ---------- 동물 소리 맞히기 · 공룡·괴물 소리 ---------- */
function Quiz({ mode, onDone }: { mode: 'animal' | 'dino'; onDone: (met: Critter[]) => void }) {
  const alive = useAlive()
  const qs = useRef(makeQuiz(mode, Math.random, undefined, isBabyRoom() ? 2 : 4)).current /* 18차: 동생 방은 보기 2개 */
  const [n, setN] = useState(0)
  const [busy, setBusy] = useState(true)
  const [dim, setDim] = useState<string[]>([])
  const [hit, setHit] = useState<string | null>(null)
  const [wave, setWave] = useState(0)
  const q = qs[n]

  const listen = async (first: boolean) => {
    setBusy(true)
    if (first) { await say(n === 0 && mode === 'dino' ? 'sq_dino_intro' : n === 0 ? 'sq_listen' : 'sq_next'); if (!alive()) return }
    setWave((w) => w + 1)
    await cry(q.answer)
    if (alive()) setBusy(false)
  }
  useEffect(() => { setDim([]); setHit(null); const t = setTimeout(() => void listen(true), 400); return () => clearTimeout(t) }, [n]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (c: Critter) => {
    if (busy || hit) return
    if (c.id === q.answer.id) {
      setHit(c.id); setBusy(true)
      sfx.ding(); void voiceFx('dingdong')
      celebrate('stars', { origin: document.getElementById('sq-' + c.id), big: false })
      if (c.kind === 'dino' && useClay()) { crySound(c); await sleep(Math.min(c.ms, 1100)); if (!alive()) return } /* 정답 공룡이 자기 소리로 포효 */
      await say('sq_right', { text: rightKo(c) }); if (!alive()) return
      if (c.kind !== 'monster') { await say('sq_right_en', { text: rightEn(c), lang: 'en-US' }); if (!alive()) return }
      await sleep(500); if (!alive()) return
      if (n + 1 >= qs.length) { celebrate({ big: true }); await say('sq_done'); if (alive()) onDone(qs.map((x) => x.answer)); return }
      setN(n + 1)
    } else {
      /* 틀려도 벌 없음: 누른 친구가 자기 소리를 들려주고, 정답 소리를 한 번 더 */
      setBusy(true); setDim((d) => [...d, c.id])
      await cry(c); if (!alive()) return
      await say('sq_wrong', { text: wrongKo(c) }); if (!alive()) return
      await listen(false)
    }
  }

  return (
    <div className={css.page}>
      <Dots n={n} total={qs.length} />
      {/* 33번 2-4: 들려주는 동안 카드는 흐리게·귀가 통통 → 끝나면 한꺼번에 밝아짐. 다시 듣기는 오른쪽 위 큰 단추 */}
      <span key={wave} className={css.earNow} data-on={busy && !hit ? '' : undefined} aria-hidden="true">👂</span>
      <ListenButton onTap={() => { if (!busy && !hit) void listen(false) }} />
      <div data-wait={busy && !hit ? '' : undefined} className={css.options + (q.options.length === 4 ? ' ' + css.four : '')}>
        {q.options.map((c) => (
          <Tap key={n + c.id} id={'sq-' + c.id} className={css.opt + (dim.includes(c.id) ? ' ' + css.dim : '') + (hit === c.id ? ' ' + css.hit : '')}
            aria-label={c.ko} onTap={() => void pick(c)}>
            <Pic c={c} on={hit === c.id} />
            <span className={css.name}>{c.ko}<small lang="en">{c.en}</small></span>
          </Tap>
        ))}
      </div>
    </div>
  )
}

function Dots({ n, total }: { n: number; total: number }) {
  return <div className={css.dots} aria-label={`${total}개 중 ${n + 1}번째`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < n ? css.dotOn : i === n ? css.dotNow : ''} />)}</div>
}

/* ---------- 소리 기억 놀이 ---------- */
function Memory({ onDone }: { onDone: (met: Critter[]) => void }) {
  const alive = useAlive()
  const rounds = useRef(MEMORY_LENS.map((l) => makeMemory(l))).current
  const [r, setR] = useState(0)
  const [lit, setLit] = useState<string | null>(null)
  const [taps, setTaps] = useState<string[]>([])
  const [turn, setTurn] = useState(false)
  const [miss, setMiss] = useState(0)
  /* 22차: 아직 듣는 차례일 때 눌러도 카드가 까딱 (소리는 안 냄 — 들려주는 차례와 섞이지 않게) */
  const [poke, setPoke] = useState('')
  const m = rounds[r]

  const playSeq = async (intro?: string) => {
    setTurn(false); setTaps([])
    if (intro) { await say(intro); if (!alive()) return }
    await sleep(300)
    for (const c of m.seq) {
      if (!alive()) return
      setLit(c.id)
      crySound(c)
      await sleep(Math.min(c.ms, 1100) + 350)
      setLit(null)
      await sleep(250)
    }
    if (!alive()) return
    await say('sq_mem_turn')
    if (alive()) setTurn(true)
  }
  useEffect(() => { setMiss(0); const t = setTimeout(() => void playSeq(r === 0 ? 'sq_mem_intro' : m.seq.length > rounds[r - 1].seq.length ? 'sq_mem_more' : undefined), 400); return () => clearTimeout(t) }, [r]) // eslint-disable-line react-hooks/exhaustive-deps

  const tap = async (c: Critter) => {
    if (!turn) { setPoke(''); requestAnimationFrame(() => alive() && setPoke(c.id)); return }
    crySound(c)
    setLit(c.id); setTimeout(() => alive() && setLit((x) => (x === c.id ? null : x)), 450)
    const next = [...taps, c.id]
    const res = checkSeq(m.seq, next)
    setTaps(next)
    if (res === 'go') return
    setTurn(false)
    await sleep(700); if (!alive()) return
    if (res === 'no') { setMiss((x) => x + 1); await playSeq('sq_mem_retry'); return }
    sfx.ding()
    celebrate('stars', { big: false })
    await say('sq_mem_ok'); if (!alive()) return
    if (r + 1 >= rounds.length) { celebrate({ big: true }); await say('sq_done'); if (alive()) onDone(rounds.flatMap((x) => x.seq)); return }
    setR(r + 1)
  }
  /* 두 번 넘게 헷갈리면 다음에 누를 친구가 살짝 반짝 (힌트) */
  const hint = turn && miss >= 2 ? m.seq[taps.length]?.id : undefined

  return (
    <div className={css.page}>
      <Dots n={r} total={rounds.length} />
      <div className={css.seqRow} aria-label="들은 순서">
        {m.seq.map((c, i) => <span key={i} className={css.seqDot + (i < taps.length ? ' ' + css.seqOn : '')}>{i < taps.length ? <Pic c={c} /> : i + 1}</span>)}
      </div>
      <div className={css.options}>
        {m.options.map((c) => (
          <Tap key={r + c.id} className={css.opt + (lit === c.id ? ' ' + css.lit : '') + (hint === c.id ? ' ' + css.hint : '') + (poke === c.id && lit !== c.id ? ' ' + css.poke : '')}
            aria-label={c.ko} onTap={() => void tap(c)}>
            <Pic c={c} on={lit === c.id} />
            <span className={css.name}>{c.ko}<small lang="en">{c.en}</small></span>
          </Tap>
        ))}
      </div>
      <Tap className={css.ear} aria-label="다시 듣기" disabled={!turn} onTap={() => void playSeq()}>
        <span className={css.earIc}>👂</span><span>다시 듣기</span>
      </Tap>
    </div>
  )
}

/* ---------- 동물 합창단 (마음대로) ---------- */
function Choir({ onBack }: { onBack: () => void }) {
  const alive = useAlive()
  const all = useRef(poolOf('choir')).current
  /* 21차 3장: 두 쪽으로 나눔 (가로에서 「놀이 고르기」가 잘리지 않게) */
  const [page, setPage] = useState(0)
  const per = Math.ceil(all.length / 2), pool = all.slice(page * per, page * per + per)
  const [en, setEn] = useState(false)
  const [lit, setLit] = useState<string | null>(null)
  const [band, setBand] = useState<Critter[]>([])
  const [singing, setSinging] = useState(false)
  useEffect(() => { const t = setTimeout(() => void say('sq_choir'), 300); return () => clearTimeout(t) }, [])

  const tap = (c: Critter) => {
    if (singing) return
    setLit(c.id)
    setBand((b) => [...b.filter((x) => x.id !== c.id), c].slice(-5))
    void (async () => {
      crySound(c)
      await sleep(Math.min(c.ms, 1000))
      if (!alive()) return
      if (en) await say('sq_says', { text: saysEn(c), lang: 'en-US' })
      else await say('sq_meet', { text: meetKo(c) })
      if (alive()) setLit((x) => (x === c.id ? null : x))
    })()
  }
  /* 다 같이: 누른 친구들(최대 5)이 차례로 울고 → 축하 가락 */
  const sing = async () => {
    if (singing) return
    if (!band.length) { void say('sq_choir_pick'); return }
    setSinging(true)
    await say('sq_choir_sing')
    for (let k = 0; k < 2; k++) {
      for (const c of band) {
        if (!alive()) return
        setLit(c.id)
        crySound(c)
        await sleep(Math.min(c.ms, 900) + 150)
      }
    }
    if (!alive()) return
    setLit(null)
    celebrate('confetti', { big: false, sound: true })
    for (const c of band) { if (!alive()) return; await cryWord(c, en ? 'en' : 'ko') }
    if (alive()) setSinging(false)
  }
  return (
    <div className={css.page}>
      <div className={css.choirTop}>
        <Tap className={css.lang} aria-label={en ? '우리말로' : '영어로'} onTap={() => { const v = !en; setEn(v); void say(v ? 'sq_en' : 'sq_ko') }}>
          {en ? '🇰🇷 우리말로' : '🔤 영어로'}
        </Tap>
        <Tap className={css.sing} aria-label="다 같이 노래" disabled={singing} onTap={() => void sing()}>🎶 다 같이!</Tap>
      </div>
      <div className={css.band} aria-label="합창단">
        {band.length ? band.map((c) => <span key={c.id} className={css.bandOne + (lit === c.id ? ' ' + css.lit : '')}><Pic c={c} /></span>) : <span className={css.bandHint}>친구를 누르면 여기 모여요</span>}
      </div>
      <div className={css.grid}>
        {pool.map((c) => (
          <Tap key={c.id} className={css.cell + (lit === c.id ? ' ' + css.lit : '')} aria-label={c.ko} onTap={() => tap(c)}>
            <Pic c={c} />
            <span className={css.name}>{en ? c.en : c.ko}<small>{en ? c.ko : c.en}</small></span>
          </Tap>
        ))}
      </div>
      <div className={css.choirTop}>
        <Tap className={css.back} onTap={onBack}>◀ 놀이 고르기</Tap>
        <Tap className={css.back} aria-label="다른 친구들" onTap={() => { sfx.pop(); setPage((p) => 1 - p) }}>{page ? '⬅️' : '➡️'} 다른 친구들</Tap>
      </div>
    </div>
  )
}

/* ---------- 다 했어 ---------- */
function Done({ met, onAgain, onMenu }: { met: Critter[]; onAgain: () => void; onMenu: () => void }) {
  const uniq = met.filter((c, i) => met.findIndex((x) => x.id === c.id) === i)
  return (
    <div className={css.page}>
      <h2 className={css.title}>🎉 소리 탐정!</h2>
      <p className={css.doneSub}>오늘 만난 친구를 누르면 다시 울어요</p>
      <div className={css.met}>
        {uniq.map((c) => (
          <Tap key={c.id} className={css.metOne} aria-label={c.ko} onTap={() => void cry(c)}>
            <Pic c={c} /><span className={css.name}>{c.ko}<small lang="en">{c.en}</small></span>
          </Tap>
        ))}
      </div>
      <div className={css.doneBtns}>
        <Tap className={css.bigBtn} onTap={onAgain}>🔁 한 번 더</Tap>
        <Tap className={css.bigBtn} onTap={onMenu}>다른 놀이</Tap>
      </div>
    </div>
  )
}
