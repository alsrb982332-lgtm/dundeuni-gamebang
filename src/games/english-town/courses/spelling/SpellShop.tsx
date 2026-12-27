import { ListenButton } from '../../../../shared/ListenButton'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../../../../shared/Tap'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { useComplete } from '../../../../shared/useComplete'
import { kidConfig } from '../../../../shared/kidConfig'
import { recordAnswer } from '../../../../shared/learn/engine'
import { Choices, retryKey } from '../../../../shared/learn/Quiz'
import { finishPlay, type KidId } from '../../progress'
import { WORD_LIST, EXTRA_LIST, type Word } from '../../logic'
import { hushEnglish, sayEn, sayKo, sayPhonics } from '../../voice'
import type { PlayProps } from '../../index'
import { advance, availableAt, blankAt, blankOf, curL, letterOpts, maybeGrow, pickRound, sentenceOf, STEP_SKILL, up, type Item, type SpWord } from './spell'
import css from './spell.module.css'

/* 🏪 13번 D 스펠링 가게 — 낱말마다 6걸음 (spell.ts). 글자를 누르면 글자 이름이 아니라 글자 소리
   한 판 5낱말 · 틀려도 벌 없음 (살짝 흔들림 + 그 글자 소리) · coach.glowAt 번 틀리면 답이 반짝 · 다음 판은 저절로 시작하지 않음 */
const toWord = (x: SpWord): Word => [...WORD_LIST, ...EXTRA_LIST].find((w) => w.en === x.w) ?? { id: 'sp-' + x.w, en: x.w, ko: x.ko, category: 'extra', level: 2, firstSound: x.w[0], letters: 3, pic: x.pic }
const Tile = ({ l, dim, on, small }: { l: string; dim?: boolean; on?: boolean; small?: boolean }) => <span className={css.tile + (dim ? ' ' + css.tDim : '') + (on ? ' ' + css.tOn : '') + (small ? ' ' + css.tSmall : '')}>{l}</span>

export default function SpellShop({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const complete = useComplete()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const L = useMemo(() => curL(), [])
  const items = useMemo(() => pickRound(5), [])
  const [i, setI] = useState(0)
  const it: Item | undefined = items[i]
  const [dim, setDim] = useState<Set<string>>(new Set())
  const [glow, setGlow] = useState<string>()
  const [right, setRight] = useState<string>()
  const [built, setBuilt] = useState<string[]>([])
  const [lit, setLit] = useState(-1)
  const [wob, setWob] = useState('')
  const miss = useRef(0)
  const busy = useRef(false)
  const met = useRef<Word[]>([])
  const glowAt = kidConfig().coach.glowAt

  /* 보기 (걸음마다 한 번만 만듦) */
  const opts = useMemo(() => {
    if (!it) return []
    const w = it.x.w
    if (it.step === 1) return letterOpts(w[0], L, 2)
    if (it.step === 3) { const at = blankAt(it.sub); return letterOpts(w[at], L, 2) }
    if (it.step === 2 || it.step === 6) {
      const others = availableAt(L).filter((o) => o.w !== w)
      const pick = [...others].sort(() => Math.random() - 0.5).slice(0, 2)
      return [w, ...pick.map((o) => o.w)].sort(() => Math.random() - 0.5)
    }
    if (it.step === 4) return [...w].map((c, j) => c + j).sort(() => Math.random() - 0.5)
    if (it.step === 5) { const extra = letterOpts('', L, 2, Math.random, [...w]).filter(Boolean); return [...[...w].map((c, j) => c + j), ...extra.map((c, j) => c + 'x' + j)].sort(() => Math.random() - 0.5) }
    return []
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const sounds = async (w: string) => { for (let j = 0; j < w.length; j++) { if (!alive()) return; setLit(j); await sayPhonics(w[j]); await sleep(180) } setLit(-1) }
  const ask = async () => {
    if (!it) return
    const w = it.x.w
    hushEnglish()
    if (i === 0) { await sayKo('et_sp_intro'); if (!alive()) return }
    if (it.step === 2) { await sounds(w); if (alive()) await sayKo('et_sp2'); return }
    if (it.step === 6) { await sayKo('et_sp6'); return }
    await sayEn(up(w) + '!'); if (!alive()) return
    await sayKo('et_sp' + it.step)
  }
  useEffect(() => {
    if (!it) return
    miss.current = 0; busy.current = false; setDim(new Set()); setGlow(undefined); setRight(undefined); setBuilt([]); setLit(-1)
    const t = setTimeout(() => void ask(), 450)
    return () => clearTimeout(t)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async (el: HTMLElement | null) => {
    if (!it) return
    busy.current = true
    const first = miss.current === 0
    recordAnswer({ skill: STEP_SKILL[it.step], item: it.x.w, firstTry: first, game: 'en-spell' })
    advance(it.x.w, first, it.step)
    if (!met.current.some((m) => m.en === it.x.w)) met.current.push(toWord(it.x))
    sfx.ding()
    complete({ type: 'sparkle', origin: el, big: false, sound: false })
    await sleep(250); if (!alive()) return
    if (it.step === 6) await sayEn(sentenceOf(it.x))
    else await sayEn(up(it.x.w) + '!')
    if (!alive()) return
    await sleep(500); if (!alive()) return
    if (i + 1 >= items.length) {
      maybeGrow(); finishPlay(k, 'spell')
      complete({ type: 'confetti', big: true, sound: 'clap', say: () => sayKo('et_sp_done') })
      await sleep(2600); if (alive()) onDone(met.current)
    } else setI(i + 1)
  }
  const wrong = (id: string, sound?: string) => {
    miss.current++
    sfx.boing()
    setDim((d) => new Set(d).add(id)); setWob(id + Date.now())
    if (sound) void sayPhonics(sound)
    return miss.current >= glowAt
  }
  /* 1·3: 글자 고르기 (누르면 그 소리) · 2·6: 그림·낱말 고르기 */
  const pickOne = async (id: string, el: HTMLElement | null) => {
    if (busy.current || dim.has(id) || !it) return
    const w = it.x.w
    const isLetter = it.step === 1 || it.step === 3
    const ans = it.step === 1 ? w[0] : it.step === 3 ? w[blankAt(it.sub)] : w
    if (isLetter) await sayPhonics(id)
    if (id !== ans) { if (wrong(id)) setGlow(ans); if (!isLetter) void sayKo(retryKey()); return }
    setRight(id)
    await finish(el)
  }
  /* 4·5: 글자를 순서대로 놓기 */
  const place = async (id: string, el: HTMLElement | null) => {
    if (busy.current || !it || built.includes(id)) return
    const w = it.x.w
    const l = id[0]
    void sayPhonics(l)
    if (l !== w[built.length]) { if (wrong(id)) setGlow(opts.find((o) => o[0] === w[built.length] && !built.includes(o))); setTimeout(() => setDim((d) => { const n = new Set(d); n.delete(id); return n }), 900); return }
    sfx.pop()
    const nb = [...built, id]; setBuilt(nb); setGlow(undefined)
    if (nb.length === w.length) { await sleep(400); if (alive()) await finish(el) }
  }

  if (!it) return null
  const w = it.x.w
  const head = (
    <div className={css.head}>
      <span className={css.title}>🏪 스펠링 가게</span>
      <span className={css.dots}>{items.map((_, j) => <i key={j} className={j < i ? css.on : j === i ? css.now : ''} />)}</span>
      <ListenButton onTap={() => void ask()} />
    </div>
  )
  let top: ReactNode = null
  let body: ReactNode = null
  if (it.step === 1 || it.step === 3) {
    const at = it.step === 1 ? 0 : blankAt(it.sub)
    top = <><span className={css.pic}>{it.x.pic}</span><span className={css.word}>{[...w].map((c, j) => (it.step === 1 && j > 0 ? null : <Tap key={j} className={css.slot + (j === at ? ' ' + css.blank : '')} aria-label={j === at ? '빈칸' : c} onTap={() => j !== at && void sayPhonics(c)}>{j === at ? (right ?? '?') : c}</Tap>))}{it.step === 1 && <span className={css.rest}>_ _</span>}</span></>
    body = <Choices opts={opts.map((l) => ({ id: l, pic: <Tile l={l} /> }))} onPick={(id, el) => void pickOne(id, el)} dim={dim} glow={glow} done={right} cols={3} />
  } else if (it.step === 2) {
    top = <span className={css.word}>{[...w].map((c, j) => <Tap key={j} className={css.slot + (lit === j ? ' ' + css.lit : '')} aria-label={c} onTap={() => void sayPhonics(c)}>{c}</Tap>)}<Tap className={css.blendBtn} aria-label="이어서 듣기" onTap={() => void sounds(w)}>▶</Tap></span>
    const pics = Object.fromEntries(availableAt(L).map((o) => [o.w, o.pic]))
    body = <Choices opts={opts.map((o) => ({ id: o, pic: <span className={css.optPic}>{pics[o]}</span> }))} onPick={(id, el) => void pickOne(id, el)} dim={dim} glow={glow} done={right} cols={3} />
  } else if (it.step === 4 || it.step === 5) {
    top = <><span className={css.pic}>{it.x.pic}</span><span className={css.word}>{[...w].map((c, j) => <span key={j} className={css.slot + (j === built.length ? ' ' + css.blank : '')}>{built[j] ? built[j][0] : ''}</span>)}</span></>
    body = <div className={css.tray}>{opts.map((o) => <Tap key={o} className={css.tileBtn + (glow === o ? ' ' + css.glow : '') + (wob.startsWith(o) && dim.has(o) ? ' ' + css.wob : '')} aria-label={o[0]} disabled={built.includes(o)} onTap={(e) => void place(o, (e?.currentTarget as HTMLElement) ?? null)}><Tile l={o[0]} dim={built.includes(o)} /></Tap>)}</div>
  } else {
    const parts = blankOf(it.x).split('___')
    top = <><span className={css.pic}>{it.x.pic}</span><Tap className={css.sentence} aria-label="문장 듣기" onTap={() => void sayEn(sentenceOf(it.x))}>{parts[0]}<b className={css.sBlank}>{right ?? '?'}</b>{parts[1]}</Tap></>
    body = <Choices opts={opts.map((o) => ({ id: o, label: o }))} onPick={(id, el) => void pickOne(id, el)} dim={dim} glow={glow} done={right} cols={3} text />
  }
  return (
    <div className={css.shop}>
      {head}
      <div className={css.top}>{top}</div>
      <div className={css.body}>{body}</div>
      <span className={css.stepTag} aria-label={`${it.step}걸음`}>👣 {it.step}/6</span>
    </div>
  )
}
