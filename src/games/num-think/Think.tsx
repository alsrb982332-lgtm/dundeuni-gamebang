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
import { useClay, CLAY } from '../../shared/art/clay'
import { MonsterView } from '../monster-lab/MonsterView'
import type { Recipe } from '../monster-lab/recipe'
import D from './data.json'
import OS from './openStory.json'
import { levelOf, makeBridges } from './bridge'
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
      const opts = shuffle([...new Set([ans, ...shuffle(Object.keys(BEADS)).filter((x) => x !== ans)])].slice(0, 4)) /* 18차 9번: 보기 4개 */
      return { skill: 'think.pattern', item: unit.join(''), cols: 2, top: <span className={css.string}>{seq.map((b, i) => <Bead key={i} b={b} />)}<Bead b="" q /></span>, ask: () => say('nt_pat_ask'), opts: opts.map((b) => ({ id: b, pic: <Bead b={b} /> })), ans }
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
    const ok = shuffle(c.ok).slice(0, Math.max(2, 4 - c.no.length)) /* 보기는 늘 4장 */
    const no = shuffle(c.no).slice(0, 4 - ok.length)
    const okSet = new Set(c.ok.map(([w]) => w))
    return {
      skill: 'think.cause', item: c.q, cols: 2, top: <span className={css.scene}>{c.scene}</span>, ask: () => sayText(c.q), read: (o) => T.pick(o.id),
      lines: () => [c.q, ...[...ok, ...no].map(([w]) => T.pick(w))],
      opts: shuffle([...ok, ...no]).map(([w, e]) => ({ id: w, pic: e, label: w })), ans: (id: string) => okSet.has(id),
      after: async (id: string) => { await sayText(T.pick(id)); await say('nt_maybe') },
    }
  })} />
}

/* ---------- 단서 탐정 ---------- */
type Dino = { c: string; w: 0 | 1; h: 0 | 1 }
/* 19차 3-3: 단서 탐정 공룡 = 괴물 연구소 점토 부품(알 몸·공룡 발·뿔·박쥐 날개 또는 공룡 꼬리)으로 — 예전 납작한 SVG 대신
   단서는 위에 그림 카드 2장으로 남음(색 물감 · 날개/뿔, 「없어」는 줄 긋기). 첫 단서에 안 맞는 공룡은 잠깐 뒤 살짝 흐려짐 */
/* 21차 3장: 보기끼리 적어도 두 가지가 다르게 — 네 마리가 몸 모양이 모두 다름 (단서인 색·날개·뿔 + 몸 모양) */
const CLUE_BODY = ['egg', 'ball', 'drop', 'fluff']
const clueRecipe = (d: Dino, k = 0): Recipe => ({ v: 2, body: CLUE_BODY[k % 4], color: d.c, eye: 'two', mouth: 'smile', head: d.h ? 'horn1' : null, arm: 'stub', foot: 'dino', back: d.w ? 'bat' : 'dinotail', deco: 'belly' })
export function ClueDino({ d, off, k }: { d: Dino; off?: boolean; k?: number }) {
  const [dim, setDim] = useState(false)
  useEffect(() => { if (!off) return; const t = setTimeout(() => setDim(true), 2600); return () => clearTimeout(t) }, [off])
  return <MonsterView recipe={clueRecipe(d, k)} still className={css.clueMon + (dim ? ' ' + css.clueOff : '')} label={`${D.dinoColors[d.c as keyof typeof D.dinoColors][0]} 공룡`} />
}
type ClueC = { k: 'c'; c: string } | { k: 'w' | 'h'; v: 0 | 1 }
function ClueCards({ cards }: { cards: ClueC[] }) {
  const [n, setN] = useState(1)
  useEffect(() => { const t = setTimeout(() => setN(2), 1300); return () => clearTimeout(t) }, [])
  return <span className={css.clueCards}>{cards.map((c, k) => <span key={k} className={css.clueCard + (k < n ? ' ' + css.on : '')}>
    {c.k === 'c' ? <svg viewBox="0 0 100 100" aria-label={D.dinoColors[c.c as keyof typeof D.dinoColors][0]}><path d="M50 8 C74 8 92 26 90 50 C88 76 66 92 46 90 C24 88 8 70 10 48 C12 24 28 8 50 8 Z" fill={D.dinoColors[c.c as keyof typeof D.dinoColors][1]} /><ellipse cx="36" cy="32" rx="14" ry="8" fill="#fff" opacity=".45" /></svg>
      : <span className={css.clueFeat}><img src={CLAY + 'monster-parts/' + (c.k === 'w' ? 'bat_r.webp' : 'horn_c.webp')} alt={c.k === 'w' ? '날개' : '뿔'} />{c.v ? null : <i aria-label="없어" />}</span>}
  </span>)}</span>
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
        return ['b' + w + h + t.c, { t, ds: shuffle([t, ...others]), text: (w ? FEAT.both10 : FEAT.both01) + '.', cards: [{ k: 'w', v: w }, { k: 'h', v: h }] as ClueC[], m1: (d: Dino) => d.w === w }]
      }
      const f = Math.random() < 0.5 ? 'w' : 'h'
      const t: Dino = { c: colors[rnd(0, 3)], w: rnd(0, 1) as 0 | 1, h: rnd(0, 1) as 0 | 1 }
      const flip = (d: Dino): Dino => (f === 'w' ? { ...d, w: (1 - d.w) as 0 | 1 } : { ...d, h: (1 - d.h) as 0 | 1 })
      const oc = shuffle(colors.filter((c) => c !== t.c))
      const ds = [t, flip(t), { ...t, c: oc[0], h: f === 'w' ? (rnd(0, 1) as 0 | 1) : t.h, w: f === 'h' ? (rnd(0, 1) as 0 | 1) : t.w }, flip({ ...t, c: oc[1] })]
      const v = f === 'w' ? t.w : t.h
      return [f + v + t.c, { t, ds: shuffle(ds), text: T.clue(COLOR_CLUE(t.c), FEAT[(f === 'w' ? 'wing' : 'horn') + v as keyof typeof FEAT]), cards: [{ k: 'c', c: t.c }, { k: f as 'w' | 'h', v }] as ClueC[], m1: (d: Dino) => d.c === t.c }]
    }, 6).map(({ t, ds, text, cards, m1 }, i): Q => ({
      skill: 'think.clue2', item: text, cols: 2, top: <ClueCards key={'c' + i} cards={cards} />,
      ask: async () => { if (i === 0) await say('nt_clue_ask'); await sayText(text) },
      opts: ds.map((d, k) => ({ id: key(d) === key(t) ? 'T' : 'x' + k, pic: <ClueDino key={i + '.' + k} d={d} k={k + i} off={!m1(d)} /> })), ans: 'T',
    }))
  }} />
}

/* ---------- 다리 놓기 ----------
   18차 6번 새로 만듦: 한쪽엔 공룡, 강 건너엔 과일, 강은 점선 칸. 눈금 있는 판자(1~4칸)를 누르면 강에 착 붙으며 「두 칸!」.
   꼭 맞으면 공룡이 건너가 과일을 먹고 그다음 식(2 + 3 = 5). 모자란 채로 「건너기」 → 「한 칸이 비었네!」 빈칸이 반짝, 넘치면 판자가 미끄러져 돌아옴.
   처음 한 번은 손가락 시범 + 「다리를 이어 줘!」. 단계 = 3칸 / 4~5칸 / 6~8칸 / 10칸 (bridge.ts, 모든 문제가 풀리는지 bridge.test.ts) */
const PIECE_C = ['', '#F28B82', '#F7D154', '#6FA8E0', '#7CC47F']
const demoStore = createStore<{ version: 1; seen: boolean }>('bridgeDemo', { version: 1, seen: false })
export function Plan() {
  const alive = useAlive()
  const complete = useComplete()
  const level = levelOf(areaStage('think'))
  const probs = useMemo(() => makeBridges(level), [level])
  const [gi, setGi] = useState(0)
  const [put, setPut] = useState<number[]>([])
  const [fit, setFit] = useState(false)
  const [eq, setEq] = useState('')
  const [ways, setWays] = useState<string[]>([])
  const [miss, setMiss] = useState(0)
  const [fin, setFin] = useState(false)
  const [back1, setBack1] = useState<{ n: number; k: number } | null>(null)
  const [glow, setGlow] = useState(false)
  const [demo, setDemo] = useState(() => !demoStore.get().seen)
  const pb = probs[gi], gap = pb.gap, sizes = pb.sizes
  const dino = useRef<ActorHandle>(null)
  const clay = useClay()
  const sum = put.reduce((a, b) => a + b, 0)
  useEffect(() => {
    void (async () => {
      if (gi === 0) await say('nt_bridge'); if (!alive()) return
      await sayText(T.gap(gap))
    })()
    if (demo) { const t = setTimeout(() => { setDemo(false); demoStore.set((x) => ({ ...x, seen: true })) }, 4200); return () => clearTimeout(t) }
  }, [gi]) // eslint-disable-line react-hooks/exhaustive-deps
  const add = async (n: number) => {
    if (fit || back1) return
    stopVoice(); setDemo(false)
    if (sum + n > gap) {
      sfx.boing(); setMiss((m) => m + 1)
      setBack1({ n, k: Date.now() }); setTimeout(() => setBack1(null), 1000)
      void say('nt_plan_long'); return
    }
    sfx.pop()
    const p = [...put, n]; setPut(p)
    if (sum + n < gap) { void sayText(T.plank(n)); return }
    setFit(true)
    const sorted = [...p].sort((a, b) => a - b), way = sorted.join('+')
    const same = ways.includes(way)
    if (!ways.length) recordAnswer({ skill: 'think.plan', item: 'gap' + gap + ':' + sizes.join(''), firstTry: miss === 0, game: 'nt-plan' })
    setWays((w) => (same ? w : [...w, way]))
    await sayText(T.plank(n)); if (!alive()) return
    await say('nt_plan_fit'); if (!alive()) return
    await Promise.all([dino.current?.play('walk'), new Promise((r) => setTimeout(r, 1600))]); if (!alive()) return
    void dino.current?.play('eat')
    setEq(sorted.join(' + ') + ' = ' + gap)
    complete({ type: 'sparkle', big: false, sound: false })
    await sayText(T.bridgeEq(sorted)); if (!alive()) return
    await say(same ? 'nt_plan_same' : 'nt_plan_other')
  }
  const tryCross = () => {
    if (fit || !put.length) return
    stopVoice(); setMiss((m) => m + 1)
    setGlow(true); setTimeout(() => setGlow(false), 2200)
    void sayText(T.empty(gap - sum))
  }
  const reset = () => { setPut([]); setFit(false); setEq('') }
  const again = () => { reset(); void sayText(T.gap(gap)) }
  const next = () => {
    if (gi + 1 >= probs.length) { setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }); return }
    setGi(gi + 1); reset(); setWays([]); setMiss(0)
  }
  if (fin) return <Finish onAgain={() => { setGi(0); reset(); setWays([]); setMiss(0); setFin(false) }} onExit={back} />
  return (
    <div className={css.maker}>
      <div className={css.planHead}>
        <span className={css.qTitle}>🪵 다리 놓기</span>
        <span className={css.dotsRow}>{probs.map((_, k) => <i key={k} className={k < gi ? css.on : k === gi ? css.now : ''} />)}</span>
        <ListenButton onTap={() => void sayText(T.gap(gap))} />
      </div>
      <div className={css.river + ' ' + css.river2} style={{ ['--n' as string]: gap }}>
        <span className={css.bank + ' ' + css.bankL}>{clay ? <Actor ref={dino} who={`dino:${pb.dino}`} className={css.dinoA + (fit ? ' ' + css.cross2 : '')} /> : '🦕'}</span>
        <span className={css.gap}>
          {Array.from({ length: gap }, (_, k) => <i key={k} className={glow && k >= sum ? css.gapGlow : ''} />)}
          <span className={css.planks}>{put.map((n, k) => <b key={k} style={{ flex: 'none', width: `calc(${n} / var(--n) * 100% - 4px)`, background: PIECE_C[n] }}>{Array.from({ length: n }, (_, t) => <i key={t} />)}</b>)}</span>
          {back1 && <span className={css.planks + ' ' + css.planksBack}><b key={back1.k} className={css.slideBack} style={{ ['--from' as string]: sum, flex: 'none', width: `calc(${back1.n} / var(--n) * 100%)`, marginLeft: `calc(${sum} / var(--n) * 100%)`, background: PIECE_C[back1.n] }}>{Array.from({ length: back1.n }, (_, t) => <i key={t} />)}</b></span>}
        </span>
        <span className={css.bank + ' ' + css.bankR}><span className={css.fruit + (fit ? ' ' + css.fruitEat : '')}>{pb.fruit}</span></span>
      </div>
      {eq ? <div className={css.eqCard}>{eq}</div> : <p className={css.planSay} />}
      {ways.length > 1 && <div className={css.ways}>{ways.map((w) => <span key={w}>✔️ {w.split('+').map((n, k) => <b key={k} style={{ background: PIECE_C[+n], flex: +n }}>{n}</b>)}</span>)}</div>}
      {!fit ? (
        <div className={css.pieceRow}>
          {sizes.map((n, k) => <Tap key={n} className={css.piece} style={{ ['--w' as string]: n }} aria-label={n + '칸 판자'} onTap={() => void add(n)}><b style={{ background: PIECE_C[n] }}>{Array.from({ length: n }, (_, t) => <i key={t} />)}</b><span>{n}칸</span>{demo && k === 0 && <em className={css.finger} aria-hidden="true" data-probe-skip="">👆</em>}</Tap>)}
          {put.length > 0 && <Tap className={css.undo} aria-label="하나 빼기" onTap={() => setPut(put.slice(0, -1))}>↩️</Tap>}
          {put.length > 0 && <Tap className={css.goBtn} aria-label="건너 보기" onTap={tryCross}>🦖➡️</Tap>}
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

/* ---------- 오늘의 생각 질문 (하루 하나 · 녹음·판단 없음) ----------
   18차 3번: 고르면 이야기가 이어짐(약 15초) — 변신·등장 → 영어 낱말(누르면 다시) → 그림을 두 번 눌러 움직이기 → 「생각 하나 더」(정답 없음)
   → 「멋진 생각이야!」 보물 상자에 쏙. 이야기는 openStory.json(질문·보기마다), 고르지 않은 보기도 회색으로 바꾸지 않음 */
type Story = { say: string; pic: string; en: string; taps: string[]; more: { q: string; ideas: string[][] } }
const STORIES = OS.stories as unknown as Record<string, Story>[]
export const openStory = (idx: number, w: string): Story | undefined => STORIES[idx]?.[w]
const enCap = (w: string) => w[0].toUpperCase() + w.slice(1) + '!'
export const ntStore = createStore<{ version: 1; open: { day: string; idx: number; done: boolean }; box?: { e: string; w: string }[] }>('numThink', { version: 1, open: { day: '', idx: -1, done: false } })
export function openToday() {
  const s = ntStore.get(), day = todayKey()
  if (s.open.day === day) return s.open
  const idx = (s.open.idx + 1) % D.open.length
  const o = { day, idx, done: false }
  ntStore.set((x) => ({ ...x, open: o }))
  return o
}
type Phase = 'ask' | 'story' | 'tap' | 'more' | 'box'
export function OpenQ() {
  const alive = useAlive()
  const complete = useComplete()
  const o = useMemo(openToday, [])
  const q = D.open[o.idx]
  const [picked, setPicked] = useState<string>()
  const [phase, setPhase] = useState<Phase>('ask')
  const [taps, setTaps] = useState(0)
  const [more, setMore] = useState<string>()
  const [anim, setAnim] = useState('')
  const st = picked ? openStory(o.idx, picked) : undefined
  const pic = picked ? q.ideas.find(([w]) => w === picked)?.[1] ?? '' : ''
  useEffect(() => { void sayText(q.q) }, [q])
  const en = () => (st ? say('__text__', { text: enCap(st.en), lang: 'en-US' }) : undefined)
  const pick = async (w: string) => {
    if (picked) return
    stopVoice(); setPicked(w)
    ntStore.set((x) => ({ ...x, open: { ...x.open, done: true } }))
    const s = openStory(o.idx, w)
    await sayText(T.idea(w)); if (!alive()) return
    if (!s) { complete({ type: 'sparkle', big: true, sound: false, say: () => say('nt_open_ok') }); return }
    setPhase('story'); sfx.pop()
    await sayText(s.say); if (!alive()) return
    await say('__text__', { text: enCap(s.en), lang: 'en-US' }); if (!alive()) return
    setPhase('tap'); void say('nt_open_tap')
  }
  const tapPic = async () => {
    if (!st || phase !== 'tap' || taps >= 2) return
    const n = taps + 1
    setTaps(n); setAnim(''); requestAnimationFrame(() => setAnim(n === 1 ? css.osHop : css.osSpin))
    stopVoice(); await sayText(st.taps[n - 1]); if (!alive()) return
    if (n === 2) { setPhase('more'); void sayText(st.more.q) }
  }
  const pickMore = async (w: string, e: string) => {
    if (more || !st) return
    stopVoice(); setMore(w)
    await sayText(T.idea(w)); if (!alive()) return
    setPhase('box')
    ntStore.set((x) => ({ ...x, box: [...(x.box ?? []), { e: pic, w: picked! }, { e, w }].slice(-24) }))
    complete({ type: 'sparkle', big: true, sound: false, say: () => say('nt_open_ok') })
  }
  const box = ntStore.get().box ?? []
  const listen = () => void (phase === 'ask' || !st ? sayText(q.q) : phase === 'more' || phase === 'box' ? sayText(st.more.q) : phase === 'tap' ? en() : sayText(st.say))
  return (
    <div className={css.maker}>
      <div className={css.planHead}><span className={css.qTitle}>💭 오늘의 생각 질문</span><ListenButton onTap={listen} /></div>
      {phase === 'ask' && <>
        <span className={css.scene}>{q.pic}</span>
        <p className={css.openQ}>{q.q}</p>
        <div className={css.ideas}>{q.ideas.map(([w, e]) => <Tap key={w} className={css.idea + (picked === w ? ' ' + css.ideaOn : '')} onTap={() => void pick(w)}><span>{e}</span><b>{w}</b></Tap>)}</div>
      </>}
      {st && phase !== 'ask' && <>
        <div className={css.osStage}>
          <span className={css.osFrom} aria-hidden="true">{q.pic}</span>
          <Tap className={css.osPic + ' ' + anim + (phase === 'tap' ? ' ' + css.osTapMe : '')} onTap={() => void tapPic()} aria-label={picked}><span>{st.pic}</span></Tap>
        </div>
        <p className={css.openQ}>{phase === 'more' || phase === 'box' ? st.more.q : st.say}</p>
        {phase !== 'story' && <Tap className={css.osEn} onTap={() => void en()}><b>{st.en}</b><span aria-hidden="true">🔊</span></Tap>}
        {phase === 'tap' && <p className={css.osHint}>👆 {taps === 0 ? '그림을 눌러 봐!' : '한 번 더!'}</p>}
        {(phase === 'more' || phase === 'box') && <div className={css.ideas + ' ' + css.osMore}>{st.more.ideas.map(([w, e]) => <Tap key={w} className={css.idea + (more === w ? ' ' + css.ideaOn : '')} onTap={() => void pickMore(w, e)}><span>{e}</span><b>{w}</b></Tap>)}</div>}
        {phase === 'box' && <div className={css.osBox}><span className={css.osChest} aria-hidden="true">🎁</span><span className={css.osIn}>{box.slice(-8).map((x, k) => <i key={k} title={x.w}>{x.e}</i>)}</span></div>}
      </>}
      {(phase === 'box' || (picked && !st)) && <Tap className="big-btn soft" onTap={back}>⬅️ 돌아가기</Tap>}
    </div>
  )
}
