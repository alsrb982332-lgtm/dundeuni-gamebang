import { ListenButton } from '../../shared/ListenButton'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { QuizRun, Finish, LearnEmbed, type Buddy, type Q } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { shuffle, createStore, todayKey } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { Dundeuni } from '../../shared/Dundeuni'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { useClay } from '../../shared/art/clay'
import D from './data.json'
import { COLOR_CLUE, FEAT, T } from './lines'
import css from './numthink.module.css'

/* 13번 C 생각 놀이 5개 + 오늘의 생각 질문
   끼리끼리 상자(새 규칙으로 다시 나누기) · 규칙 목걸이(끝에 내가 만들고 든든이가 맞힘) · 왜 그럴까(그럴듯하면 모두 맞음)
   단서 탐정(단서 두 개) · 다리 놓기(답이 여러 개 — 다른 방법도 권함) */

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
const back = () => window.dispatchEvent(new CustomEvent('nt:back'))
function uniq<T>(make: () => [string, T], n: number) { const seen = new Set<string>(); const out: T[] = []; for (let t = 0; t < 300 && out.length < n; t++) { const [k, v] = make(); if (!seen.has(k)) { seen.add(k); out.push(v) } } return out }
/** 15차 E: 놀이마다 같이 푸는 친구 */
const BUDDY: Record<string, Buddy> = { 'nt-sort': { who: 'rabbit', right: 'cheer' }, 'nt-pattern': { who: 'chick', right: 'laugh' }, 'nt-cause': { who: 'monster', right: 'nod' }, 'nt-clue': { who: 'dino:20', right: 'laugh' } }
function Wrap({ title, make, game, onDone }: { title: string; make: () => Q[]; game: string; onDone?: () => void }) {
  const [k, setK] = useState(0)
  const qs = useMemo(make, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  return <QuizRun key={k} qs={qs} game={game} buddy={BUDDY[game]} onExit={back} onAgain={() => setK(k + 1)} onDone={onDone} title={<span className={css.qTitle}>{title}</span>} />
}

/* ---------- 끼리끼리 상자 ---------- */
type SI = (typeof D.sortItems)[number]
const COLOR_HEX: Record<string, string> = { red: '#F28B82', yellow: '#F7D154', green: '#7CC47F' }
export function Sort() {
  return <Wrap title="📦 끼리끼리 상자" game="nt-sort" make={() => {
    const st = areaStage('think')
    const rules: ('color' | 'use')[] = st <= 1 ? ['color'] : ['color', 'use']
    const per = st <= 1 ? 6 : 4
    const qs: Q[] = []
    for (const [ri, rule] of rules.entries()) {
      const items = shuffle(D.sortItems).slice(0, per)
      items.forEach((it: SI, k) => {
        const boxes = rule === 'color' ? (['red', 'yellow', 'green'] as const).map((c) => ({ id: c, pic: <span className={css.box} style={{ ['--bc' as string]: COLOR_HEX[c] }}>📦</span>, label: D.colorName[c] }))
          : (['eat', 'ride'] as const).map((u) => ({ id: u, pic: <span className={css.box}>{D.useIcon[u]}</span>, label: D.useName[u] }))
        qs.push({
          skill: ri > 0 ? 'think.resort' : 'think.sort2', item: rule + ':' + it.w, cols: boxes.length,
          top: <span className={css.sortItem}>{it.e}</span>,
          ask: async () => { if (k === 0) await say(rule === 'color' ? 'nt_sort_color' : 'nt_sort_use'); await sayText(T.sortAsk(it.w)) },
          opts: boxes, ans: rule === 'color' ? it.color : it.use,
        })
      })
    }
    return qs
  }} />
}

/* ---------- 규칙 목걸이 ---------- */
const BEADS: Record<string, { c: string; s: 'circle' | 'tri' | 'sq' | 'star' }> = { a: { c: '#F28B82', s: 'circle' }, b: { c: '#6FA8E0', s: 'tri' }, c: { c: '#F7D154', s: 'sq' }, d: { c: '#7CC47F', s: 'star' } }
export function Bead({ b, q }: { b: string; q?: boolean }) {
  if (q) return <svg viewBox="0 0 60 60" className={css.bead}><circle cx="30" cy="30" r="24" fill="#fff" stroke="#CFC6B5" strokeWidth="4" strokeDasharray="6 5" /><text x="30" y="40" textAnchor="middle" fontSize="28" fill="#8a84a0">?</text></svg>
  const { c, s } = BEADS[b]
  const sh = s === 'circle' ? <circle cx="30" cy="30" r="24" fill={c} /> : s === 'tri' ? <path d="M30 6 L55 52 H5 Z" fill={c} /> : s === 'sq' ? <rect x="8" y="8" width="44" height="44" rx="8" fill={c} /> : <path d="M30 4 L37 22 L56 23 L41 35 L46 54 L30 43 L14 54 L19 35 L4 23 L23 22 Z" fill={c} />
  return <svg viewBox="0 0 60 60" className={css.bead} aria-label={s}>{sh}<circle cx="22" cy="20" r="5" fill="#fff" opacity=".5" data-raw="1" /></svg>
}
const PATS: Record<number, string[]> = { 1: ['ab'], 2: ['ab', 'aab'], 3: ['ab', 'aab', 'abb', 'abc'], 4: ['aab', 'abb', 'abc', 'abbc', 'aabb'] }
function detect(seq: string[]): string {
  for (let p = 1; p < seq.length; p++) if (seq.every((x, i) => x === seq[i % p])) return seq[seq.length % p]
  return seq[0]
}
export function Pattern() {
  const [make, setMake] = useState(false)
  const embed = useContext(LearnEmbed) /* 오늘의 학습 안에서는 만들기 없이 */
  if (make) return <PatMaker />
  return <Wrap title="📿 규칙 목걸이" game="nt-pattern" onDone={embed ? undefined : () => setTimeout(() => setMake(true), 1800)} make={() => {
    const st = Math.max(1, areaStage('think'))
    return uniq(() => {
      const pat = PATS[Math.min(4, st)][rnd(0, PATS[Math.min(4, st)].length - 1)]
      const letters = shuffle(['a', 'b', 'c', 'd'])
      const map: Record<string, string> = { a: letters[0], b: letters[1], c: letters[2] }
      const unit = [...pat].map((x) => map[x])
      const len = Math.max(5, unit.length * 2 + 1)
      return [pat + unit.join(''), { unit, len }]
    }, 5).map(({ unit, len }): Q => {
      const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length])
      const ans = unit[len % unit.length]
      const opts = shuffle([...new Set([ans, ...shuffle(Object.keys(BEADS)).filter((x) => x !== ans)])].slice(0, 3))
      return { skill: 'think.pattern', item: unit.join(''), cols: 3, top: <span className={css.string}>{seq.map((b, i) => <Bead key={i} b={b} />)}<Bead b="" q /></span>, ask: () => say('nt_pat_ask'), opts: opts.map((b) => ({ id: b, pic: <Bead b={b} /> })), ans }
    })
  }} />
}
function PatMaker() {
  const alive = useAlive()
  const complete = useComplete()
  const [seq, setSeq] = useState<string[]>([])
  const [guess, setGuess] = useState<string>()
  const [fin, setFin] = useState(false)
  useEffect(() => { void say('nt_pat_make') }, [])
  const add = async (b: string) => {
    if (seq.length >= 4) return
    sfx.pop()
    const s = [...seq, b]; setSeq(s)
    if (s.length < 4) return
    await new Promise((r) => setTimeout(r, 500)); if (!alive()) return
    const g = detect(s); setGuess(g)
    await say('nt_pat_guess'); if (!alive()) return
    await new Promise((r) => setTimeout(r, 700)); if (!alive()) return
    complete({ type: 'sparkle', big: true, sound: 'clap', say: () => say('nt_pat_free') })
    setTimeout(() => alive() && setFin(true), 2600)
  }
  if (fin) return <Finish onAgain={() => { setSeq([]); setGuess(undefined); setFin(false); void say('nt_pat_make') }} onExit={back} />
  return (
    <div className={css.maker}>
      <span className={css.qTitle}>📿 내가 만드는 목걸이</span>
      <span className={css.string}>{Array.from({ length: 4 }, (_, i) => (seq[i] ? <Bead key={i} b={seq[i]} /> : <Bead key={i} b="" q />))}{guess && <span className={css.guess}><Bead b={guess} /><Dundeuni face="cheer" className={css.guessDd} /></span>}</span>
      <div className={css.beadRow}>{Object.keys(BEADS).map((b) => <Tap key={b} className={css.beadBtn} aria-label={BEADS[b].s} onTap={() => void add(b)}><Bead b={b} /></Tap>)}</div>
    </div>
  )
}

/* ---------- 왜 그럴까 (그럴듯한 답은 모두 맞음) ---------- */
export function Cause() {
  return <Wrap title="🤔 왜 그럴까" game="nt-cause" make={() => shuffle(D.cause).slice(0, 5).map((c): Q => {
    const ok = shuffle(c.ok).slice(0, Math.min(c.ok.length, 2))
    const no = shuffle(c.no).slice(0, 4 - ok.length)
    const okSet = new Set(c.ok.map(([w]) => w))
    return {
      skill: 'think.cause', item: c.q, cols: 2, top: <span className={css.scene}>{c.scene}</span>, ask: () => sayText(c.q),
      opts: shuffle([...ok, ...no]).map(([w, e]) => ({ id: w, pic: e, label: w })), ans: (id: string) => okSet.has(id),
      after: async (id: string) => { await sayText(T.pick(id)); await say('nt_maybe') },
    }
  })} />
}

/* ---------- 단서 탐정 ---------- */
type Dino = { c: string; w: 0 | 1; h: 0 | 1 }
export function ClueDino({ d }: { d: Dino }) {
  const col = D.dinoColors[d.c as keyof typeof D.dinoColors][1]
  return (
    <svg viewBox="0 0 120 100" className={css.dino} aria-label={`${d.c} ${d.w ? '날개' : ''} ${d.h ? '뿔' : ''}`}>
      {d.w ? <path d="M50 40 Q40 6 70 14 Q66 30 64 44 Z" fill={col} opacity=".55" stroke={col} strokeWidth="4" /> : null}
      <path d="M18 70 Q10 60 26 58 L34 60 Q40 40 62 42 Q84 44 88 62 L104 54 Q112 52 110 60 L92 74 Q88 86 70 86 L40 86 Q22 86 18 70 Z" fill={col} />
      <circle cx="84" cy="40" r="17" fill={col} />
      {d.h ? <path d="M84 24 L90 6 L94 26 Z" fill="#F7D154" stroke="#C9A43A" strokeWidth="2" /> : null}
      <circle cx="90" cy="38" r="4" fill="#3B3651" /><circle cx="91" cy="37" r="1.4" fill="#fff" />
      <path d="M90 48 Q95 50 99 47" fill="none" stroke="#3B3651" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="40" y="82" width="10" height="12" rx="4" fill={col} /><rect x="64" y="82" width="10" height="12" rx="4" fill={col} />
    </svg>
  )
}
export function Clue() {
  return <Wrap title="🔍 단서 탐정" game="nt-clue" make={() => {
    const colors = Object.keys(D.dinoColors)
    const key = (d: Dino) => d.c + d.w + d.h
    return uniq(() => {
      const both = areaStage('think') >= 4 && Math.random() < 0.3
      if (both) {
        const w = rnd(0, 1) as 0 | 1, h = (1 - w) as 0 | 1
        const t: Dino = { c: colors[rnd(0, 3)], w, h }
        const others: Dino[] = [{ c: colors[rnd(0, 3)], w: 1, h: 1 }, { c: colors[rnd(0, 3)], w: 0, h: 0 }, { c: colors[rnd(0, 3)], w: h, h: w }]
        return ['b' + w + h + t.c, { t, ds: shuffle([t, ...others]), text: (w ? FEAT.both10 : FEAT.both01) + '.' }]
      }
      const f = Math.random() < 0.5 ? 'w' : 'h'
      const t: Dino = { c: colors[rnd(0, 3)], w: rnd(0, 1) as 0 | 1, h: rnd(0, 1) as 0 | 1 }
      const flip = (d: Dino): Dino => (f === 'w' ? { ...d, w: (1 - d.w) as 0 | 1 } : { ...d, h: (1 - d.h) as 0 | 1 })
      const oc = shuffle(colors.filter((c) => c !== t.c))
      const ds = [t, flip(t), { ...t, c: oc[0], h: f === 'w' ? (rnd(0, 1) as 0 | 1) : t.h, w: f === 'h' ? (rnd(0, 1) as 0 | 1) : t.w }, flip({ ...t, c: oc[1] })]
      const v = f === 'w' ? t.w : t.h
      return [f + v + t.c, { t, ds: shuffle(ds), text: T.clue(COLOR_CLUE(t.c), FEAT[(f === 'w' ? 'wing' : 'horn') + v as keyof typeof FEAT]) }]
    }, 6).map(({ t, ds, text }, i): Q => ({
      skill: 'think.clue2', item: text, cols: 2,
      ask: async () => { if (i === 0) await say('nt_clue_ask'); await sayText(text) },
      opts: ds.map((d, k) => ({ id: key(d) === key(t) ? 'T' : 'x' + k, pic: <ClueDino d={d} /> })), ans: 'T',
    }))
  }} />
}

/* ---------- 다리 놓기 (여러 방법) ---------- */
const PIECE_C = ['', '#F28B82', '#F7D154', '#6FA8E0', '#7CC47F']
export function Plan() {
  const alive = useAlive()
  const complete = useComplete()
  const st = Math.max(3, areaStage('think'))
  /* 문제 = 강 길이 × 조각 묶음 (3단계 8가지 · 4단계 15가지) — 한 판 3개, 겹치지 않음 */
  const probs = useMemo(() => { const sets = st >= 4 ? [[1, 2, 3, 4], [2, 3, 4], [2, 3]] : [[1, 2, 3], [2, 3]]; const all: { gap: number; sizes: number[] }[] = []; for (const g of st >= 4 ? [4, 5, 6, 7, 8] : [3, 4, 5, 6]) for (const z of sets) all.push({ gap: g, sizes: z }); return shuffle(all).slice(0, 3) }, [st])
  const gaps = probs.map((p) => p.gap)
  const [gi, setGi] = useState(0)
  const [put, setPut] = useState<number[]>([])
  const [fit, setFit] = useState(false)
  const [ways, setWays] = useState<string[]>([])
  const [miss, setMiss] = useState(0)
  const [fin, setFin] = useState(false)
  const gap = gaps[gi]
  /* 15차 E: 다리가 꼭 맞으면 곰이 판자 위를 걸어 집까지 */
  const bear = useRef<ActorHandle>(null)
  const clay = useClay()
  useEffect(() => { if (!fit) return; const t = setTimeout(async () => { await bear.current?.play('walk'); void bear.current?.play('wave') }, 250); return () => clearTimeout(t) }, [fit])
  const sizes = probs[gi].sizes
  const sum = put.reduce((a, b) => a + b, 0)
  useEffect(() => { void (async () => { if (gi === 0) await say('nt_plan_ask'); if (alive()) await sayText(T.gap(gap)) })() }, [gi]) // eslint-disable-line react-hooks/exhaustive-deps
  const add = async (n: number) => {
    if (fit) return
    stopVoice()
    if (sum + n > gap) { sfx.boing(); setMiss((m) => m + 1); void say('nt_plan_long'); return }
    sfx.pop()
    const p = [...put, n]; setPut(p)
    if (sum + n < gap) return
    setFit(true)
    const way = [...p].sort().join('+')
    const same = ways.includes(way)
    if (!ways.length) recordAnswer({ skill: 'think.plan', item: 'gap' + gap + ':' + sizes.join(''), firstTry: miss === 0, game: 'nt-plan' })
    setWays((w) => (same ? w : [...w, way]))
    complete({ type: 'sparkle', big: false, sound: false })
    await say('nt_plan_fit'); if (!alive()) return
    await say(same ? 'nt_plan_same' : 'nt_plan_other')
  }
  const again = () => { setPut([]); setFit(false); void sayText(T.gap(gap)) }
  const next = () => {
    if (gi + 1 >= gaps.length) { setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }); return }
    setGi(gi + 1); setPut([]); setFit(false); setWays([]); setMiss(0)
  }
  if (fin) return <Finish onAgain={() => { setGi(0); setPut([]); setFit(false); setWays([]); setMiss(0); setFin(false) }} onExit={back} />
  return (
    <div className={css.maker}>
      <div className={css.planHead}>
        <span className={css.qTitle}>🪵 다리 놓기</span>
        <span className={css.dotsRow}>{gaps.map((_, k) => <i key={k} className={k < gi ? css.on : k === gi ? css.now : ''} />)}</span>
        <ListenButton onTap={() => void sayText(T.gap(gap))} />
      </div>
      <div className={css.river}>
        <span className={css.bank}>{clay ? <Actor ref={bear} who="bear" className={css.bearA + (fit ? ' ' + css.cross : '')} /> : '🧸'}</span>
        <span className={css.gap} style={{ ['--n' as string]: gap }}>
          {Array.from({ length: gap }, (_, k) => <i key={k} />)}
          <span className={css.planks}>{put.map((n, k) => <b key={k} style={{ flex: n, background: PIECE_C[n] }}>{n}</b>)}</span>
        </span>
        <span className={css.bank}>🏠</span>
      </div>
      {ways.length > 0 && <div className={css.ways}>{ways.map((w) => <span key={w}>✔️ {w.split('+').map((n, k) => <b key={k} style={{ background: PIECE_C[+n], flex: +n }}>{n}</b>)}</span>)}</div>}
      {!fit ? (
        <div className={css.pieceRow}>
          {sizes.map((n) => <Tap key={n} className={css.piece} style={{ ['--w' as string]: n }} aria-label={n + '칸 조각'} onTap={() => void add(n)}><b style={{ background: PIECE_C[n] }}>{Array.from({ length: n }, (_, k) => <i key={k} />)}</b><span>{n}</span></Tap>)}
          {put.length > 0 && <Tap className={css.undo} aria-label="하나 빼기" onTap={() => setPut(put.slice(0, -1))}>↩️</Tap>}
        </div>
      ) : (
        <div className={css.pieceRow}>
          <Tap className="big-btn" onTap={again}>🔁 다르게 놓기</Tap>
          <Tap className="big-btn soft" onTap={next}>➡️ 다음 강</Tap>
        </div>
      )}
    </div>
  )
}

/* ---------- 오늘의 생각 질문 (하루 하나 · 녹음·판단 없음) ---------- */
export const ntStore = createStore<{ version: 1; open: { day: string; idx: number; done: boolean } }>('numThink', { version: 1, open: { day: '', idx: -1, done: false } })
export function openToday() {
  const s = ntStore.get(), day = todayKey()
  if (s.open.day === day) return s.open
  const idx = (s.open.idx + 1) % D.open.length
  const o = { day, idx, done: false }
  ntStore.set((x) => ({ ...x, open: o }))
  return o
}
export function OpenQ() {
  const alive = useAlive()
  const complete = useComplete()
  const o = useMemo(openToday, [])
  const q = D.open[o.idx]
  const [picked, setPicked] = useState<string>()
  useEffect(() => { void sayText(q.q) }, [q])
  const pick = async (w: string) => {
    if (picked) return
    stopVoice(); setPicked(w)
    ntStore.set((x) => ({ ...x, open: { ...x.open, done: true } }))
    await sayText(T.idea(w)); if (!alive()) return
    complete({ type: 'sparkle', big: true, sound: false, say: () => say('nt_open_ok') })
  }
  return (
    <div className={css.maker}>
      <div className={css.planHead}><span className={css.qTitle}>💭 오늘의 생각 질문</span><ListenButton onTap={() => void sayText(q.q)} /></div>
      <span className={css.scene}>{q.pic}</span>
      <p className={css.openQ}>{q.q}</p>
      <div className={css.ideas}>{q.ideas.map(([w, e]) => <Tap key={w} className={css.idea + (picked === w ? ' ' + css.ideaOn : '')} onTap={() => void pick(w)}><span>{e}</span><b>{w}</b></Tap>)}</div>
      {picked && <Tap className="big-btn soft" onTap={back}>⬅️ 돌아가기</Tap>}
    </div>
  )
}
