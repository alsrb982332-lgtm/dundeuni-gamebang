import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { withAuto } from '../../shared/audioBus'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { goHome, useGrab } from '../snack-bots/drag'
import { P, type PairId } from './lines'
import { sayPair, saySplit, usePairNow } from './pair'
import { clampStage, HEAL, makeHospital, TOOL_PIC, type Tool, type Ward as WardQ } from './rules'
import { lastHeroes, markHelped, setLast } from './store'
import { Dino, DinoStill, Done, Hand, Listen, Lost, noteAsk, PairText, press, sleep, useDemo, useFinish, useFly, useHear, useLive, useQuiet, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 32번 2-8: 뒤죽박죽 공룡 병원 (29번 공룡 병원을 바꿈) — 환자가 1 → 2 → 2마리. 누가 무엇이 필요한지 듣고 기억해서 물건을 끌어다 줌 (누르고 누르기도 됨)
   같은 공룡에게 두 번 잘못 주면 반창고를 붙이고 쉬러 감. 한 번에 나은 공룡이 3마리 이상이면 모두 춤 */
type End = { dino: number; tool: Tool; well: boolean; first: boolean }
export default function Hospital({ onExit, stage }: PlayProps) { const [r, setR] = useState({ n: 0, carry: [] as Tool[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
function Round({ onExit, onAgain, carry, stage: fixed }: PlayProps & { carry: Tool[]; onAgain: (carry: Tool[]) => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive(), { fin, finish, lost, lose, easy } = useFinish('dv:hospital')
  const wards = useMemo(() => { const l = makeHospital(stage, { last: lastHeroes('hospital'), carry, take: (pool, n) => nextItems('en', n, { pool, game: 'dv-hospital' }) }); setLast('hospital', l.flatMap((w) => w.who.map((p) => p.dino))); return l }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => wards.flatMap((w) => w.who), [wards]), [i, setI] = useState(0), [ends, setEnds] = useState<End[]>([]), list = useRef<End[]>([]), [party, setParty] = useState(false)
  const next = async () => {
    if (i + 1 < wards.length) { setI(i + 1); return }
    if (list.current.filter((e) => e.first).length < HEAL) { lose(); return }
    setParty(true); sfx.sparkle(); await sleep(2600); if (live()) finish()
  }
  if (fin) return <Done who={all[all.length - 1].dino} onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(list.current.filter((e) => !e.first).map((e) => e.tool))} onExit={onExit}>{all.slice(0, 2).map((p) => <DinoStill key={p.dino} no={p.dino} cell={1} />)}<Pic e="💤" /></Lost>
  return <div className={css.room} data-dv="hospital" data-i={party ? wards.length : i} data-mode={party ? 'party' : 'play'}>
    <div className={css.stars} aria-label={`${ends.filter((e) => e.well).length}마리 나음`}>{all.map((_, k) => <span key={k} data-on={ends[k] ? '' : undefined}><Pic e={ends[k] && !ends[k].first ? '🩹' : '⭐'} /></span>)}</div>
    {party ? <div className={css.party}><SceneBg scene="field" />{all.map((p, k) => <span key={k} style={{ animationDelay: `${(k % 2) * 0.28}s` }}><DinoStill no={p.dino} cell={4} /></span>)}</div>
      : <Ward key={i} i={i} w={wards[i]} stage={stage} easy={easy} live={live} onEnd={(e) => { list.current.push(e); setEnds([...list.current]) }} onDone={() => void next()} />}
  </div>
}
function Ward({ i, w, stage, easy, live, onEnd, onDone }: { i: number; w: WardQ; stage: number; easy: boolean; live: () => boolean; onEnd: (e: End) => void; onDone: () => void }) {
  const a = useWalker(), b = useWalker(), D = [a, b], h = useHear(stage > 1), now = usePairNow(), fly = useFly(), grab = useGrab()
  const [how, setHow] = useState<('sick' | 'well' | 'rest')[]>(() => w.who.map(() => 'sick')), [bub, setBub] = useState<number | null>(null), [sel, setSel] = useState<Tool | null>(null), [hint, setHint] = useState(-1), [turn, setTurn] = useState(0)
  const st = useRef({ how: w.who.map(() => 'sick'), miss: w.who.map(() => 0), lit: w.who.map(() => false), busy: true, bub: 0 }), beds = useRef<(HTMLDivElement | null)[]>([]), demo = useDemo('give', how[0] !== 'sick' || i > 0)
  const sick = () => w.who.map((_, k) => k).filter((k) => st.current.how[k] === 'sick')
  /** 말풍선 그림은 2.5초 뒤에 사라짐 */
  const bubble = (k: number) => { const n = ++st.current.bub; setBub(k); setTimeout(() => { if (live() && n === st.current.bub) setBub(null) }, 2500) }
  const tell = async (ks: number[], open?: () => void, tap = false) => {
    if (stage > 1) { await saySplit(ks.map((k) => w.who[k].say), { press: tap, onOpen: open, onSecond: h.koNow, onEach: (n) => bubble(ks[n]) }); return }
    for (const [n, k] of ks.entries()) { if (!live()) return; bubble(k); await sayPair(w.who[k].say, { press: tap && n === 0 }) }
  }
  const ask = (ks: number[], lead: PairId[] = []) => { st.current.busy = false; setTurn((n) => n + 1); void withAuto('first', () => h.hear([], { lead, twice: easy, ko: stage === 1, play: (open) => tell(ks, open) })) }
  useEffect(() => {
    w.who.forEach((_, k) => { D[k].w.rest('cry'); if (k) D[k].w.face(true) })
    void Promise.all(w.who.map((_, k) => D[k].w.to(0, 1100, k ? 2.2 : -2.2))).then(() => { if (!live()) return; w.who.forEach((_, k) => void D[k].w.act('cry')); ask(sick(), i === 0 ? ['h.start'] : []) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useQuiet(turn, h.ready, (n) => { if (st.current.busy) return; if (n === 1) void tell(sick()); else { const k = sick()[0]; st.current.lit[k] = true; setHint(k) } })
  const set = (k: number, v: 'well' | 'rest') => { st.current.how[k] = v; setHow([...st.current.how] as ('sick' | 'well' | 'rest')[]) }
  /** 물건을 그 공룡에게 */
  const give = async (t: Tool, k: number, from: Element | null) => {
    const s = st.current, p = w.who[k]
    if (s.busy || s.how[k] !== 'sick' || !h.can()) return
    const ok = t === p.ans; s.busy = true; h.close(); setSel(null); setHint(-1)
    if (!s.miss[k]) noteAsk({ skill: p.skill, item: p.item, game: 'hospital', ok: ok && !s.lit[k], quick: h.quick(), ko: h.heardKo() })
    if (from) { await fly.go(<Pic e={TOOL_PIC[t]} />, from, beds.current[k], 380); if (!live()) return }
    if (!ok) {
      s.miss[k]++; sfx.tong(); void D[k].w.act('no'); await sleep(700); if (!live()) return
      if (s.miss[k] < 2) { ask([k]); return }
      set(k, 'rest'); sfx.pop(); D[k].w.rest('sleep'); await press('bandage'); await sleep(300); if (!live()) return
      onEnd({ dino: p.dino, tool: p.ans, well: false, first: false }); D[k].w.face(!k); await D[k].w.to(k ? 2.6 : -2.6, 1000)
    } else {
      const food = ['water', 'leaves', 'meat', 'fish'].includes(t), said = press(t as PairId)
      if (food) sfx.nyam(); else sfx.sparkle()
      D[k].w.rest(t === 'bed' ? 'sleep' : 'smile'); set(k, 'well'); markHelped(p.dino); onEnd({ dino: p.dino, tool: p.ans, well: true, first: !s.miss[k] && !s.lit[k] })
      void D[k].w.act(food ? 'eat' : 'nod'); await said; if (!live()) return
      D[k].w.rest('smile'); void D[k].w.act('laugh'); await sayPair(k ? 'better' : 'thanks')
    }
    if (!live()) return
    /* 남은 공룡은 다시 말하지 않음 (아까 들은 것을 기억) */
    if (sick().length) { s.busy = false; setTurn((n) => n + 1); void h.hear([], { play: () => Promise.resolve() }); return }
    w.who.forEach((_, n) => { if (st.current.how[n] === 'well') { D[n].w.face(false); void D[n].w.to(3, 800) } }); await sleep(850); if (live()) onDone()
  }
  const at = (x: number, y: number) => beds.current.findIndex((el) => { const r = el?.getBoundingClientRect(); return !!r && x > r.left && x < r.right && y > r.top && y < r.bottom })
  const ready = h.ready, first = sick()[0]
  return <>
    <div className={css.stage}>
      <SceneBg scene={i % 2 ? 'field' : 'volcano'} />
      {now.part ? <PairText /> : null}
      {w.who.map((p, k) => <div key={k} className={css.ward} data-n={w.who.length} data-k={k} ref={(el) => { beds.current[k] = el }}>
        <Dino no={p.dino} walker={D[k]} className={css.patient}>{how[k] === 'rest' && <span className={css.aid}><Pic e="🩹" /></span>}</Dino>
        {bub === k && <span className={css.need}><Pic e={TOOL_PIC[p.ans]} /></span>}
        {how[k] === 'sick' && <Tap className={css.bed} data-bed={k} data-want={p.ans} data-pick={sel ? '' : undefined} data-hint={hint === k ? '' : undefined} aria-label={'공룡 ' + (k + 1)} onTap={() => { if (sel) void give(sel, k, document.querySelector(`[data-tool="${sel}"]`)); else if (ready) sfx.boing() }}>{demo && ready && sel === p.ans && <Hand />}</Tap>}
      </div>)}
    </div>
    <div className={css.opts + ' ' + css.tray} data-n={4} data-lock={ready ? undefined : ''}>
      {w.tools.map((t) => <button key={t} type="button" className={css.opt} data-opt={t} data-tool={t} data-sel={sel === t ? '' : undefined} data-hint={hint >= 0 && t === w.who[hint].ans ? '' : undefined} aria-label={P[t as PairId][1]}
        onPointerDown={(e) => {
          const el = e.currentTarget.querySelector<HTMLElement>('[data-item]')
          if (!h.can() || st.current.busy) return
          grab(e, el, {
            tap: () => { sfx.pop(); setSel(t) },
            drop: (o) => { const k = at(o.at.x, o.at.y); if (k < 0 || st.current.how[k] !== 'sick' || !h.can()) { goHome(el, { x: o.dx, y: o.dy }); return } if (t === w.who[k].ans) { el!.style.transform = '' } else goHome(el, { x: o.dx, y: o.dy }); void give(t, k, null) },
          })
        }}>
        <span className={css.item} data-item=""><Pic e={TOOL_PIC[t]} className={css.optPic} />{stage === 4 && <b lang="en">{P[t as PairId][0].replace('!', '')}</b>}</span>
        {demo && ready && !sel && t === w.who[first ?? 0].ans && <Hand />}
      </button>)}
    </div>
    <Listen hint={hint >= 0} onTap={() => { if (ready && h.can() && !st.current.busy) void tell(sick(), undefined, true) }} />
    {fly.node}
  </>
}
