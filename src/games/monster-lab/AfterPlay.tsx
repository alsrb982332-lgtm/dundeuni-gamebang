import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { Pic } from '../../shared/art/Pic'
import { sfx } from '../../shared/sfx'
import { say, sayPieces } from '../../shared/useVoice'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { shuffle, sleep, todayKey } from '../../shared/storage'
import { countAloud } from '../../shared/numerals'
import { areaStage, recordAnswer, readsKo } from '../../shared/learn/engine'
import { LearnEmbed, optsOf, QuizRun, retryKey, type Q } from '../../shared/learn/Quiz'
import { noteUse } from '../../parent/usage'
import { MonsterView, type MonsterHandle } from './MonsterView'
import { LookPic, PartPic } from './Cards'
import { Maker } from './Maker'
import { Show } from './Show'
import { clueSet, CONS, featOf, joinJamo, hornPair, pickAct, sentence, SYL, turnSet, VOWS, type ActId, type Word } from './after'
import { countEnd } from './lines'
import { makeOrderEn, orderPieces, orderText, skillEn, startFor } from './orders'
import { hornCount, hornSpots, type Recipe } from './recipe'
import { labStore, owned, renameMonster, type Mon } from './store'
import css from './lab.module.css'

/* D-2 만든 뒤 한 가지: 소개 문장 · 이름 짓기 · 괴물 친구 세기 · 단서 탐정 · 다음은 누구? · 영어 주문 · 생각 질문
   요일에 따라 하나 (같은 날 여러 판이면 그다음 것). 싫으면 ➡️ 로 넘김 */
type P = { mon: Mon; onDone: () => void }
const NAME: Record<ActId, string> = { think: '생각 질문', sent: '소개 문장', count: '괴물 친구 세기', name: '이름 짓기', en: '영어 주문', clue: '괴물 단서 탐정', turn: '다음은 누구?' }

export function After({ mon, back, onDone }: P & { back: ReactNode }) {
  const act = useMemo<ActId>(() => {
    const force = (window as unknown as { __mlAct?: ActId }).__mlAct /* 점검용 (npm run check:monster) */
    if (force) return force
    const a = labStore.get().act, n = a.day === todayKey() ? a.n : 0
    return pickAct(new Date().getDay(), n, { ko: readsKo() ? areaStage('ko') : 0, think: areaStage('think') })
  }, [])
  useEffect(() => {
    noteUse('monster-maker', 'after-' + act, NAME[act])
    labStore.set((s) => ({ ...s, act: { day: todayKey(), n: s.act.day === todayKey() ? s.act.n + 1 : 1 } }))
  }, [act])
  const C = { think: Think, sent: Sent, count: Count, name: NameIt, en: EnOrder, clue: Clue, turn: Turn }[act]
  return (
    <div className={css.after} data-act-id={act}>
      <C mon={mon} onDone={onDone} />
      {back}
      <Tap className={css.skip} aria-label="넘기기" onTap={() => { sfx.click(); onDone() }}><Pic e="⏭️" fallback={<Pic e="➡️" />} /></Tap>
    </div>
  )
}
/** 놀이 틀: 배경 + 듣기 버튼 + 들어오면 한 번 말하기 */
function Frame({ ask, children }: { ask: () => unknown; children: ReactNode }) {
  useEffect(() => { const t = setTimeout(() => void ask(), 400); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={css.frame}><SceneBg scene="field" /><ListenButton onTap={() => void ask()} />{children}</div>
}

function Think({ mon, onDone }: P) {
  const alive = useAlive()
  const q = useMemo(() => 'ml_think' + (Math.floor(Date.now() / 86400000) % 5), [])
  const [ok, setOk] = useState(false)
  const end = async () => { if (ok) return; setOk(true); sfx.ding(); await say('ml_think_ok'); if (alive()) onDone() }
  return (
    <Frame ask={() => say(q)}>
      <div className={css.bigMon}><MonsterView recipe={mon.r} react hello className={css.mon} label="생각 괴물" /></div>
      <Tap className={'big-btn ' + css.nextBtn} aria-label="생각했어" disabled={ok} onTap={() => void end()}><Pic e="💭" className={css.nextPic} /> 생각했어!</Tap>
    </Frame>
  )
}

function WordPic({ w, r }: { w: Word; r: Recipe }) {
  if (w.kind === 'color') return <PartPic slot="color" id={w.id!} color={w.id!} className={css.wPic} px={140} />
  if (w.kind === 'mon') return <LookPic look={r} className={css.wPic} px={140} />
  if (w.kind === 'feat') { const f = featOf(r); return f.k === 'horn' ? <PartPic slot="head" id={r.head!} color={r.color} className={css.wPic} px={140} /> : f.k === 'eye' ? <PartPic slot="eye" id={r.eye} color={r.color} className={css.wPic} px={140} /> : <PartPic slot="back" id={r.back!} color={r.color} className={css.wPic} px={140} /> }
  return <Pic e={w.t.startsWith('춤') ? '🎵' : '👋'} className={css.wPic} />
}
function Sent({ mon, onDone }: P) {
  const alive = useAlive(), complete = useComplete()
  const st = areaStage('ko')
  const s = useMemo(() => sentence(mon.r, st), []) // eslint-disable-line react-hooks/exhaustive-deps
  const tiles = useMemo(() => shuffle([...s.words, ...s.extra]), [s])
  const [n, setN] = useState(0)
  const [bad, setBad] = useState(-1)
  const miss = useRef(0)
  const m = useRef<MonsterHandle>(null)
  const tap = async (w: Word, k: number) => {
    if (n >= s.words.length || s.words.slice(0, n).includes(w)) return
    if (s.words[n] !== w) { miss.current++; sfx.boing(); setBad(k); setTimeout(() => alive() && setBad(-1), 450); void sayPieces([w.t]); return }
    sfx.pop(); setN(n + 1)
    if (n + 1 < s.words.length) { void sayPieces([w.t]); return }
    recordAnswer({ skill: st === 1 ? 'ko.word.picture' : st === 2 ? 'ko.adj' : st === 3 ? 'ko.sentence.3' : 'ko.sentence.2', item: st === 1 ? '괴물' : s.words[st === 2 ? 0 : 1].t, firstTry: miss.current === 0, game: 'monster-lab' })
    complete({ type: 'sparkle', big: false, sound: false })
    void m.current?.hello()
    await sayPieces(st === 1 ? ['괴물이 있어요!'] : s.words.map((x) => x.t))
    if (!alive()) return
    await sleep(700); if (alive()) onDone()
  }
  return (
    <Frame ask={() => say('ml_sent_hi')}>
      <div className={css.midMon}><MonsterView ref={m} recipe={mon.r} react className={css.mon} label="소개할 괴물" /></div>
      <div className={css.line}>{s.words.map((w, k) => <span key={k} className={css.hole + (k < n ? ' ' + css.filled : k === n ? ' ' + css.now : '')}>{k < n ? w.t : ''}</span>)}</div>
      <div className={css.words}>{tiles.map((w, k) => <Tap key={k} className={css.word + (s.words.slice(0, n).includes(w) ? ' ' + css.gone : '') + (bad === k ? ' ' + css.shake : '')} onTap={() => void tap(w, k)}><WordPic w={w} r={mon.r} /><span>{w.t}</span></Tap>)}</div>
    </Frame>
  )
}

function NameIt({ mon, onDone }: P) {
  const alive = useAlive(), complete = useComplete()
  const jamo = areaStage('ko') >= 3
  const syl = useMemo(() => shuffle(SYL).slice(0, 8), [])
  const cons = useMemo(() => shuffle(CONS).slice(0, 5), []), vows = useMemo(() => shuffle(VOWS).slice(0, 5), [])
  const [name, setName] = useState<string[]>([])
  const [c, setC] = useState('')
  const m = useRef<MonsterHandle>(null)
  const add = async (x: string) => {
    if (name.length >= 2) return
    const nx = [...name, x]
    setName(nx); setC(''); sfx.pop()
    if (nx.length < 2) { void sayPieces([x]); return }
    renameMonster(mon.id, nx.join(''))
    complete({ type: 'sparkle', big: false, sound: false })
    await sayPieces([x]); if (!alive()) return
    void m.current?.hello()
    await sayPieces(nx); if (!alive()) return
    await say('ml_name_ok'); if (alive()) onDone()
  }
  const box = (k: number) => name[k] ?? (k === name.length && c ? c : '')
  return (
    <Frame ask={() => say(jamo ? 'ml_name_jamo' : 'ml_name_hi')}>
      <div className={css.midMon}><MonsterView ref={m} recipe={mon.r} react className={css.mon} label="이름 지을 괴물" /></div>
      <div className={css.line}>{[0, 1].map((k) => <span key={k} className={css.hole + ' ' + css.holeBig + (name[k] ? ' ' + css.filled : k === name.length ? ' ' + css.now : '')}>{box(k)}</span>)}</div>
      {jamo ? (
        <div className={css.jamo}>
          <div>{cons.map((x) => <Tap key={x} className={css.letter + (c === x ? ' ' + css.letterOn : '')} aria-label={x} disabled={name.length > 1} onTap={() => { setC(x); sfx.pop(); void sayPieces([joinJamo(x, 'ㅡ')]) }}>{x}</Tap>)}</div>
          <div>{vows.map((x) => <Tap key={x} className={css.letter + ' ' + css.vow + (c ? '' : ' ' + css.wait)} aria-label={x} disabled={name.length > 1} onTap={() => { if (!c) { sfx.boing(); return } void add(joinJamo(c, x)) }}>{x}</Tap>)}</div>
        </div>
      ) : <div className={css.syls}>{syl.map((x) => <Tap key={x} className={css.letter} disabled={name.length > 1} onTap={() => void add(x)}>{x}</Tap>)}</div>}
    </Frame>
  )
}

function Count({ mon, onDone }: P) {
  const alive = useAlive(), complete = useComplete()
  const st = areaStage('num')
  const pair = useMemo<[Recipe, Recipe]>(() => hornPair(mon.r, owned(), st), []) // eslint-disable-line react-hooks/exhaustive-deps
  const a = hornCount(pair[0]), b = hornCount(pair[1]), total = a + b
  const [hit, setHit] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [dim, setDim] = useState<number[]>([])
  const opts = useMemo(() => optsOf(total, [total - 1, total + 1, total + 2, total - 2].filter((x) => x > 0), 2), [total])
  const tap = (k: number, e: { clientX: number; clientY: number }, el: HTMLElement) => {
    const b0 = el.getBoundingClientRect(), x = (e.clientX - b0.left) / b0.width, y = (e.clientY - b0.top) / b0.height
    const left = hornSpots(pair[k]).map((p, i) => ({ id: k + ':' + i, d: Math.hypot(p[0] - x, p[1] - y) })).filter((p) => !hit.includes(p.id)).sort((p, q) => p.d - q.d)
    if (!left.length) return
    const nx = [...hit, left[0].id]
    setHit(nx); sfx.pop(); void sayPieces([countAloud(nx.length) + ','])
  }
  const all = hit.length === total
  const pick = async (n: number) => {
    if (done) return
    if (n !== total) { sfx.boing(); setDim((d) => [...d, n]); void say(retryKey()); return }
    setDone(true); sfx.ding()
    recordAnswer({ skill: st >= 4 ? 'num.add10' : total <= 5 ? 'num.count5' : 'num.count10', item: String(total), firstTry: dim.length === 0, game: 'monster-lab' })
    complete({ type: 'sparkle', big: false, sound: false })
    await sayPieces([countEnd(total)]); if (!alive()) return
    await sleep(900); if (alive()) onDone()
  }
  return (
    <Frame ask={() => say('ml_count_hi')}>
      <div className={css.two}>
        {pair.map((r, k) => (
          <button key={k} type="button" className={css.countMon} aria-label={'괴물 뿔 세기 ' + (k + 1)} onPointerDown={(e) => tap(k, e, e.currentTarget)}>
            <MonsterView recipe={r} still className={css.mon} label="셀 괴물" />
            {hornSpots(r).map((p, i) => { const n = hit.indexOf(k + ':' + i); return n < 0 ? null : <b key={i} className={css.bubble} style={{ left: p[0] * 100 + '%', top: p[1] * 100 + '%' }}>{n + 1}</b> })}
          </button>
        ))}
      </div>
      {all && st >= 3 && <p className={css.eq}>{a} + {b} = {done ? total : '?'}</p>}
      <div className={css.nums}>{all && opts.map((n) => <Tap key={n} className={css.letter + ' ' + css.num + (dim.includes(n) ? ' ' + css.gone : '') + (done && n === total ? ' ' + css.letterOn : '')} onTap={() => void pick(n)}>{n}</Tap>)}</div>
    </Frame>
  )
}

function OneQ({ q, onDone, cols }: { q: Q; onDone: () => void; cols: number }) {
  const v = useMemo(() => ({ done: () => onDone() }), []) // eslint-disable-line react-hooks/exhaustive-deps
  return <LearnEmbed.Provider value={v}><QuizRun qs={[{ ...q, cols }]} game="monster-lab" onExit={onDone} /></LearnEmbed.Provider>
}
function Clue({ onDone }: P) {
  const s = useMemo(() => clueSet(owned()), [])
  const text = orderPieces({ level: 4, conds: s.conds })
  const first = useRef(true)
  const q: Q = {
    skill: 'think.clue2', item: text.join(' '), ans: String(s.ans),
    ask: async () => { if (first.current) { first.current = false; await say('ml_clue_hi') } await sayPieces(text) },
    opts: s.list.map((r, k) => ({ id: String(k), pic: <LookPic look={r} className={css.optMon} /> })),
  }
  return <OneQ q={q} onDone={onDone} cols={2} />
}
function Turn({ onDone }: P) {
  const s = useMemo(() => turnSet(owned(), areaStage('think')), [])
  const q: Q = {
    skill: 'think.pattern', item: s.row.length === 5 ? 'AAB 괴물' : 'ABAB 괴물', ans: String(s.ans), ask: () => say('ml_turn_hi'),
    top: <span className={css.row}>{s.row.map((r, k) => <LookPic key={k} look={r} className={css.rowMon} px={200} />)}<b className={css.rowQ}>?</b></span>,
    opts: s.opts.map((r, k) => ({ id: String(k), pic: <LookPic look={r} className={css.optMon} /> })),
  }
  return <OneQ q={q} onDone={onDone} cols={3} />
}

function EnOrder({ onDone }: P) {
  const st = areaStage('en')
  const job = useMemo(() => { const o = owned(), start = startFor(o); return { start, ord: makeOrderEn(st, start, o) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [r, setR] = useState<Recipe | null>(null)
  const ask = () => sayPieces(orderPieces(job.ord), { lang: 'en-US' })
  if (r) return (
    <Show recipe={r} born name={orderText(job.ord)} onIntro={() => void ask()}>
      <Tap className={'big-btn ' + css.nextBtn} aria-label="다음" onTap={onDone}><Pic e="➡️" className={css.nextPic} /></Tap>
    </Show>
  )
  return <Maker start={job.start} order={job.ord} ask={ask} onDone={(x, miss) => { job.ord.conds.forEach((c, k) => recordAnswer({ ...skillEn(c, st), firstTry: !miss[k], game: 'monster-lab' })); setR(x) }} />
}
