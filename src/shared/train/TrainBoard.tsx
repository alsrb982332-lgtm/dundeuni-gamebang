import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../Tap'
import { ListenButton } from '../ListenButton'
import { paceFree, paceOpen, usePace } from '../pace'
import { prefetchSay, stopVoice } from '../useVoice'
import { sfx } from '../sfx'
import { SceneBg } from '../SceneBg'
import { useAlive } from '../useAlive'
import { sleep } from '../storage'
import css from './train.module.css'

/* 25번 5장 문장 기차 화면 (우리말 기차 · 영어 기차가 같이 씀)
   - 고를 차례인 줄만 켜짐 (늘 한 줄). 나머지 줄은 흐리고 눌러도 아무 일 없음
   - 카드는 그 종류의 칸으로 들어감. 낱말을 다 읽으면 다음 줄이 켜짐 (간격은 usePace)
   - 채운 칸을 누르면 그 칸만 비고 그 줄이 다시 켜짐
   - 마지막 낱말이 끝나고 0.2초 → 뿌우 하고 바로 출발하면서 문장을 읽음 → 1.5초쯤 쉬고 한 번 더 → 다음 (완성부터 7초 안, 누르면 바로)
   칸 수는 2~5개 아무거나 (문장 틀이 정함) */
export type Tone = 'S' | 'A' | 'O' | 'V' | 'P'
export type Slot = { role: string; pic: string; label: string; tone: Tone }
export type Card = { id: string; pic: string; text: string }
export type Picks = Record<string, string | undefined>
export type Made = { text: string; /** onStart: 소리가 시작될 때 길이(ms)를 알려 줌 */ say: (onStart?: (ms: number) => void) => Promise<unknown> }
type P = {
  lang: 'en' | 'ko'
  slots: Slot[]
  cards: (role: string, picks: Picks) => Card[]
  /** 「다른 친구」 — 없으면 화살표 없음 */
  more?: (role: string) => void
  say: (role: string, id: string, picks: Picks) => Promise<unknown> | null
  sayKo: (role: string, id: string, picks: Picks) => Promise<unknown> | null
  /** 듣고 만들기: 맞는 카드 (없으면 마음대로 만들기) */
  want?: Picks
  ask: () => Promise<unknown> | null
  askKo?: () => Promise<unknown> | null
  made: (picks: Picks) => Made
  scene: (picks: Picks, go: boolean) => ReactNode
  bg?: (picks: Picks) => string | undefined
  /** 다 채웠을 때 (missed = 다른 카드를 먼저 누른 종류) */
  onMade: (picks: Picks, missed: string[]) => void
  onNext: (picks: Picks) => void
  /** 이 종류의 맞는 카드를 누르면 먼저 빈칸 글자 (c_t) */
  spell?: { role: string; word: string; at: number; opts: string[]; done: (firstTry: boolean) => void }
  title: ReactNode
  dots: ReactNode
}
const KO_HOLD = 600

export function TrainBoard(q: P) {
  const alive = useAlive()
  const pace = usePace()
  const [picks, setPicks] = useState<Picks>({})
  const [turn, setTurn] = useState(q.slots[0].role)
  const [big, setBig] = useState('')
  const [glow, setGlow] = useState(false)
  const [spelling, setSpelling] = useState<Card | null>(null)
  const [go, setGo] = useState<'' | 'go' | 'gone'>('')
  const [ms, setMs] = useState(2000)
  const [text, setText] = useState('')
  const [lit, setLit] = useState(-1)
  const [wig, setWig] = useState(false)
  const miss = useRef<Record<string, number>>({})
  const missed = useRef<string[]>([])
  const spelled = useRef(false), spellMiss = useRef(0)
  const held = useRef(false), holdT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const heard = useRef(0) /* 듣기 버튼을 이어 누른 횟수 */
  const run = useRef(0) /* 지금 하는 일의 차례표 (칸을 비우거나 다시 고르면 앞일은 멈춤) */
  const skip = useRef<(() => void) | null>(null)
  const litT = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => { const t = setTimeout(() => void q.ask(), 250); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { litT.current.forEach(clearTimeout); clearTimeout(holdT.current) }, [])
  useEffect(() => { setWig(false); if (go) return; const t = setTimeout(() => setWig(true), 5000); return () => clearTimeout(t) }, [picks, go])

  const busy = () => !!go || !paceOpen()
  const nextOf = (p: Picks) => q.slots.find((s) => !p[s.role])?.role ?? ''

  /** 낱말을 읽고 칸에 넣음 → 다음 줄 */
  const place = async (role: string, c: Card) => {
    const my = ++run.current
    const next = { ...picks, [role]: c.id }
    const full = !nextOf(next)
    sfx.click(); setPicks(next); setBig(c.text); setGlow(false); setSpelling(null)
    const said = pace.hold(q.say(role, c.id, next))
    if (full) prefetchSay(() => void q.made(next).say())
    await said
    if (!alive() || my !== run.current) return
    if (full) { await sleep(120); if (alive() && my === run.current) { paceFree(); void leave(next, my) } return }
    while (!paceOpen()) await sleep(30)
    if (!alive() || my !== run.current) return
    setBig(''); setTurn(nextOf(next))
  }
  const tap = async (role: string, c: Card) => {
    if (held.current) { held.current = false; return }
    if (role !== turn || busy() || picks[role]) return
    heard.current = 0
    if (q.want && q.want[role] !== c.id) {
      const my = ++run.current
      miss.current[role] = (miss.current[role] ?? 0) + 1
      if (!missed.current.includes(role)) missed.current.push(role)
      setBig(c.text)
      await pace.hold(q.say(role, c.id, { ...picks, [role]: c.id }))
      if (!alive() || my !== run.current) return
      setBig('')
      if (miss.current[role] >= 2) setGlow(true)
      while (!paceOpen()) await sleep(30)
      if (alive() && my === run.current) void q.ask()
      return
    }
    if (q.spell?.role === role && !spelled.current) { sfx.click(); setSpelling(c); void pace.hold(q.say(role, c.id, picks)); return }
    void place(role, c)
  }
  const letter = async (l: string) => {
    if (busy() || !spelling || !q.spell) return
    if (l !== q.spell.word[q.spell.at]) { spellMiss.current++; if (spellMiss.current >= 2) setGlow(true); void pace.hold(q.say(q.spell.role, spelling.id, picks)); return }
    spelled.current = true; q.spell.done(spellMiss.current === 0)
    void place(q.spell.role, spelling)
  }
  const empty = (role: string) => {
    if (held.current) { held.current = false; return }
    if (busy() || !picks[role]) return
    run.current++; sfx.pop(); setBig(''); setSpelling(null); setGlow(false)
    setPicks({ ...picks, [role]: undefined }); setTurn(role)
  }
  /** 길게 누르면 우리말 뜻 */
  const hold = (role: string, id: string) => ({
    onPointerDown: () => { held.current = false; clearTimeout(holdT.current); holdT.current = setTimeout(() => { if (go || !paceOpen()) return; held.current = true; void pace.hold(q.sayKo(role, id, picks)) }, KO_HOLD) },
    onPointerUp: () => clearTimeout(holdT.current),
    onPointerCancel: () => clearTimeout(holdT.current),
  })

  const read = (words: string[], m: number) => {
    litT.current.forEach(clearTimeout); litT.current = []
    const total = words.reduce((a, w) => a + w.length + 1, 0)
    let at = 0
    words.forEach((w, i) => { litT.current.push(setTimeout(() => setLit(i), (at / total) * m)); at += w.length + 1 })
    litT.current.push(setTimeout(() => setLit(-1), m + 150))
  }
  const leave = async (p: Picks, my: number) => {
    const m = q.made(p), words = m.text.split(' '), ok = () => alive() && my === run.current
    let ended = false
    const cut = new Promise<void>((r) => { skip.current = () => { ended = true; r() } })
    setBig(''); setText(m.text); q.onMade(p, missed.current)
    sfx.tootSoft()
    /* 소리가 늦어도 0.25초 안에 출발 */
    let t = Math.max(1200, m.text.length * 75 + 350), off = false
    const start = (x: number) => { if (!ok()) return; t = Math.max(1000, x); setMs(t); read(words, t); if (!off) { off = true; setGo('go') } }
    const late = setTimeout(() => start(t), 220)
    await m.say((x) => { clearTimeout(late); start(x) })
    clearTimeout(late); if (!off) start(t)
    if (!ok()) return
    const first = skip.current; skip.current = first; setGo('gone')
    if (!ended) {
      /* 완성부터 다음 문제까지 7초 안이 되게 쉬는 시간을 맞춤 */
      const twice = 2 * t <= 5400 /* 긴 문장은 두 번 읽으면 7초를 넘어서 한 번만 읽고 쉼 */
      await Promise.race([sleep(twice ? Math.min(1500, Math.max(300, 5700 - 2 * t)) : Math.min(1500, Math.max(300, 6300 - t))), cut])
      if (!ok()) return
      if (!ended && twice) { await Promise.race([m.say((x) => read(words, x)), cut]); if (!ok()) return; if (!ended) await Promise.race([sleep(250), cut]) }
    }
    if (!ok()) return
    if (ended) stopVoice()
    skip.current = null
    q.onNext(p)
  }

  const words = text.split(' ')
  /* 칸에도 읽는 낱말에 불: 칸 글자를 이어 놓고 지금 읽는 자리가 어느 칸인지 */
  const carText = (r: string) => q.cards(r, picks).find((c) => c.id === picks[r])
  const litCar = (() => {
    if (lit < 0) return -1
    const ws = words.map((w) => w.length + 1), sum = ws.reduce((a, b) => a + b, 0)
    const mid = (ws.slice(0, lit).reduce((a, b) => a + b, 0) + ws[lit] / 2) / sum
    const cs = q.slots.map((s) => (carText(s.role)?.text.length ?? 0) + 1), all = cs.reduce((a, b) => a + b, 0)
    let at = 0
    for (let i = 0; i < cs.length; i++) { at += cs[i]; if (mid <= at / all) return i }
    return cs.length - 1
  })()

  return (
    <div className={css.board} data-go={go || undefined} data-train="" data-n={q.slots.length} data-turn={go ? '' : turn} onPointerUp={go ? () => { if (go === 'gone') skip.current?.() } : undefined}>
      <div className={css.head}>{q.title}{q.dots}</div>
      {!go && <ListenButton wiggle={wig} onTap={() => {
        if (busy()) return
        heard.current++
        void (async () => { const n = heard.current; await q.ask(); if (alive() && n >= 2 && n === heard.current) { heard.current = 0; await q.askKo?.() } })()
      }} />}
      <div className={css.rail}>
        <div className={css.row + (go ? ' ' + css.leave : '')} style={go ? { transitionDuration: ms + 'ms' } : undefined} data-moving={go ? 'left' : undefined}>
          <span className={css.engine} aria-hidden="true">🚂</span>
          {q.slots.map((s, i) => {
            const c = picks[s.role] ? carText(s.role) : undefined
            const cls = [css.car, css['r' + s.tone], !c && css.hint, !go && turn === s.role && !c && css.now, litCar === i && css.litCar].filter(Boolean).join(' ')
            return c
              ? <div key={s.role} className={cls} style={{ flexGrow: 3 + c.text.length }} {...hold(s.role, c.id)}><Tap className={css.carIn} aria-label={c.text + ' 빼기'} data-car={s.role} onTap={() => empty(s.role)}><i>{c.pic}</i><b lang={q.lang}>{c.text}</b></Tap></div>
              : <div key={s.role} className={cls} data-car={s.role} style={{ flexGrow: 7 }}><i>{s.pic}</i><small>{s.label}</small></div>
          })}
        </div>
      </div>
      <div className={css.scene} style={{ background: q.bg?.(picks) }}>
        {!q.bg?.(picks) && <SceneBg scene="field" />}
        {go && <p className={css.line} lang={q.lang} data-line="">{words.map((w, i) => <span key={i} className={i === lit ? css.lit : undefined}>{w}{i < words.length - 1 ? ' ' : ''}</span>)}</p>}
        <div className={css.stage}>{q.scene(picks, !!go)}</div>
        {big && !go && <p className={css.big} lang={q.lang} data-big="" aria-hidden="true">{big}</p>}
      </div>
      {spelling && q.spell ? (
        <div className={css.spell} data-spell="">
          <p className={css.blank}><i>{spelling.pic}</i>{[...q.spell.word].map((l, i) => <b key={i} className={i === q.spell!.at ? css.hole : undefined}>{i === q.spell!.at ? '' : l}</b>)}</p>
          <div className={css.letters}>{q.spell.opts.map((l) => <Tap key={l} data-paced="" className={css.letter + (glow && l === q.spell!.word[q.spell!.at] ? ' ' + css.glow : '')} onTap={() => void letter(l)}>{l}</Tap>)}</div>
        </div>
      ) : !go && (
        <div className={css.rows}>
          {q.slots.map((s) => {
            const on = turn === s.role
            return (
              <div key={s.role} className={[css.line4, css['r' + s.tone], on && css.on].filter(Boolean).join(' ')} data-row={s.role} data-on={on ? '' : undefined} aria-hidden={on ? undefined : true}>
                <span className={css.tag} aria-hidden="true"><i>{s.pic}</i></span>
                {q.cards(s.role, picks).slice(0, 4).map((c) => (
                  <div key={c.id} className={css.cell} {...(on ? hold(s.role, c.id) : {})}>
                    <Tap className={[css.card, picks[s.role] === c.id && css.picked, on && glow && q.want?.[s.role] === c.id && css.glow].filter(Boolean).join(' ')} disabled={!on} data-card={c.id} {...(on ? { 'data-paced': '' } : {})} onTap={() => void tap(s.role, c)}>
                      <i>{c.pic}</i><b lang={q.lang}>{c.text}</b>
                    </Tap>
                  </div>
                ))}
                {q.more && <Tap className={css.more} aria-label="다른 친구" disabled={!on} onTap={() => { if (busy() || !on) return; sfx.pop(); q.more!(s.role) }}>▶️</Tap>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** 장면 속 친구: 고를수록 바뀜 (걸어 나옴 → 몸짓 → 물건이 나타남) */
export function Actor({ pic, move, prop, propScale = 1, propN = 1, look, ride, flip }: { pic?: string; move?: string; prop?: string; propScale?: number; propN?: number; look?: string; ride?: boolean; flip?: boolean }) {
  if (!pic) return null
  const cls = [css.actor, move && css['mv_' + move], look && css['lk_' + look]].filter(Boolean).join(' ')
  return (
    <span className={css.cast + (ride && prop ? ' ' + css.riding : '')}>
      <span className={css.enter} key={pic}><span className={cls}><span className={flip ? css.flip : undefined}>{pic}</span></span></span>
      {prop && <span className={css.prop} key={prop + propN} style={{ ['--s' as string]: propScale }}>{Array.from({ length: propN }, (_, i) => <span key={i}>{prop}</span>)}</span>}
    </span>
  )
}
