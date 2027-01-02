import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { roarSound } from '../../shared/actor/react'
import { reorder } from '../../shared/fair'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { FootPrint, PRINT } from './art'
import type { PairId } from './lines'
import { canPress, sayName, sayPair } from './pair'
import { CASES3, clampStage, footOf, makeFoot, mates, type FootCase } from './rules'
import { lastHeroes, setLast } from './store'
import { Dino, DinoStill, Done, Listen, Lost, noteAsk, PairText, press, sleep, useFinish, useHear, useLive, useQuiet, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 32번 2-2: 알을 찾아라, 공룡 탐정 (29번 누구 발자국을 바꿈) — 단서 1 눈: 같은 발자국 세 마리 · 단서 2 귀: 생김새를 듣고 한 마리
   단서 하나에서 두 번 틀리면 그 공룡이 알을 안고 도망감. 사건 3개 가운데 알 2개 이상이면 성공, 끝에 발자국 세기 한 번 */
export const EGGS = 2
export default function Foot({ onExit, stage }: PlayProps) { const [r, setR] = useState({ n: 0, carry: [] as number[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
function Round({ onExit, onAgain, carry, stage: fixed }: PlayProps & { carry: number[]; onAgain: (carry: number[]) => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive(), { fin, finish, lost, lose, easy } = useFinish('dv:foot')
  const cases = useMemo(() => { const l = makeFoot(stage, { last: lastHeroes('foot'), carry, take: (pool, n) => nextItems('en', n, { pool, game: 'dv-foot' }) }); setLast('foot', [l[CASES3 - 1].no]); return l }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useMemo(() => 2 + Math.floor(Math.random() * 4), [])
  const [i, setI] = useState(0), [eggs, setEggs] = useState<boolean[]>([]), [mode, setMode] = useState<'case' | 'count' | 'hatch'>('case'), won = eggs.filter(Boolean).length, last = cases[CASES3 - 1].no
  const counted = async () => {
    if (won < EGGS) { lose(); return }
    setMode('hatch'); await sleep(3000); if (live()) finish()
  }
  const miss = cases.filter((_, k) => !eggs[k]).map((c) => c.no)
  if (fin) return <Done who={last} onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(miss)} onExit={onExit}><span className={css.thief}><DinoStill no={miss[0]} cell={4} /><Pic e="🥚" /></span></Lost>
  return (
    <div className={css.room} data-dv="foot" data-i={mode === 'case' ? i : CASES3} data-mode={mode}>
      <div className={css.stars} aria-label={`알 ${won}개`}>{cases.map((_, k) => <span key={k} data-on={eggs[k] ? '' : undefined} data-now={k === i && mode === 'case' ? '' : undefined}><Pic e={eggs[k] === false ? '💨' : '🥚'} /></span>)}</div>
      {mode === 'case' ? <Case key={i} i={i} c={cases[i]} early={stage > 1} twice={easy} live={live} onDone={(ok) => { setEggs((l) => [...l, ok]); if (i + 1 < CASES3) setI(i + 1); else setMode('count') }} />
        : mode === 'count' ? <Count n={steps} kind={PRINT[last]} live={live} onDone={() => void counted()} />
          : <Hatch no={cases[eggs.lastIndexOf(true)].no} />}
    </div>
  )
}
function Case({ i, c, early, twice, live, onDone }: { i: number; c: FootCase; early: boolean; twice: boolean; live: () => boolean; onDone: (ok: boolean) => void }) {
  const same = mates(c.no), [clue, setClue] = useState<1 | 2>(1), [line, setLine] = useState(c.line), [got, setGot] = useState<number[]>([]), [hint, setHint] = useState(false), [come, setCome] = useState<'' | 'back' | 'run'>('')
  const one = useHear(false), two = useHear(early), h = clue === 1 ? one : two, d = useWalker(), st = useRef({ miss: 0, lit: false, busy: false, quick: false })
  const ids: PairId[] = clue === 1 ? ['f.same'] : [c.say], name = (no: number) => `f.${footOf(no).key}` as PairId
  const open = come === '' && h.ready
  useEffect(() => { const t = setTimeout(() => void one.hear(['f.same'], { lead: i === 0 ? ['f.egg'] : [], twice }), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useQuiet(clue + '/' + line.join(), open, (n) => { if (n === 1) void h.again(ids); else { st.current.lit = true; setHint(true) } })
  /** 끝: 알을 돌려줌 · 알을 안고 도망 */
  const end = async (ok: boolean) => {
    st.current.busy = true; setHint(false); setCome(ok ? 'back' : 'run')
    await sleep(50)
    if (ok) {
      await d.w.to(0, 900, 2.4); if (!live()) return
      sfx.sparkle(); void d.w.act('roar'); void roarSound(null, `dino:${c.no}`, false); await sleep(700)
      await sayPair('f.me'); if (!live()) return
      await sayName(footOf(c.no).name)
    } else {
      sfx.whoosh(); void d.w.to(-3.2, 1500, 0); await sayPair('f.ran')
    }
    await sleep(300); if (live()) onDone(ok)
  }
  const wrong = async (say: () => Promise<void>) => {
    const s = st.current; s.miss++; sfx.tong(); setHint(false); h.close(); s.busy = true
    await say(); if (!live()) return
    if (s.miss >= 2) { void end(false); return }
    setLine((l) => reorder(l.map((_, k) => k)).map((k) => l[k])); s.busy = false; void h.hear(ids)
  }
  const tap = async (no: number) => {
    const s = st.current
    if (s.busy || come || got.includes(no) || !h.can()) return
    if (clue === 1) {
      if (!same.includes(no)) { void wrong(() => sleep(350)); return }
      sfx.stamp(); const l = [...got, no]; setGot(l)
      if (l.length < 3) return
      s.busy = true; one.close(); await sleep(450); if (!live()) return
      st.current = { miss: 0, lit: false, busy: false, quick: false }; setClue(2); setHint(false); setGot([]); setLine((x) => x.filter((n) => same.includes(n)))
      await sleep(500); if (live()) void two.hear([c.say], { twice })
      return
    }
    const ok = no === c.no
    if (!s.miss) noteAsk({ skill: c.skill, item: c.item, game: 'foot', ok: ok && !s.lit, quick: two.quick(), ko: two.heardKo() })
    if (!ok) { void wrong(() => press(name(no))); return }
    s.busy = true; sfx.pop(); setGot([no]); two.close(); void sayPair('f.found', { press: true }); await sleep(500); if (live()) void end(true)
  }
  return <>
    <div className={css.stage + ' ' + css.scene} data-sand="">
      <SceneBg scene="volcano" />
      <PairText />
      <span className={css.nest}><Pic e={come === 'back' ? '🪺' : '🪹'} /></span>
      <div className={css.trail}>{[0, 1, 2].map((n) => <span key={n}><FootPrint kind={PRINT[c.no]} /></span>)}</div>
      {come && <Dino no={c.no} walker={d} className={css.thiefDino} style={{ transform: come === 'back' ? 'translateX(240%)' : undefined }}><span className={css.hug}><Pic e="🥚" /></span></Dino>}
    </div>
    <div className={css.suspects} data-n={line.length} data-shut={!h.ready && !come && !got.length ? '' : undefined}>
      {line.map((no) => { const ok = clue === 1 ? same.includes(no) : no === c.no; return <Tap key={clue + '-' + no} className={css.suspect} data-opt={no} data-ok={ok && !got.includes(no) ? '' : undefined} data-picked={got.includes(no) ? '' : undefined} data-hint={hint && ok && !got.includes(no) ? '' : undefined} aria-label={footOf(no).name} onTap={() => void tap(no)}>
        <span className={css.still}><DinoStill no={no} /></span><FootPrint kind={PRINT[no]} className={css.ownPrint} /><b className={css.dn}>{footOf(no).name}</b>
      </Tap> })}
    </div>
    <Listen hint={hint} onTap={() => { if (h.ready && !come && h.can()) void h.again(ids, true) }} />
  </>
}
/** 발자국 세기: 하나씩 누르면 「One! 하나!」 (답을 고르지 않음) */
function Count({ n, kind, live, onDone }: { n: number; kind: keyof typeof PK; live: () => boolean; onDone: () => void }) {
  const [hit, setHit] = useState<number[]>([]), busy = useRef(false)
  const tap = async (k: number) => {
    if (busy.current || hit.includes(k) || !canPress()) return
    const l = [...hit, k]; setHit(l); sfx.stamp(); busy.current = l.length === n
    const said = press(`n${l.length}` as PairId)
    if (l.length < n) return
    await said; await sleep(300); if (live()) onDone()
  }
  return <div className={css.countBox} data-sand=""><SceneBg scene="volcano" /><PairText />
    <div className={css.countRow} data-n={n}>{Array.from({ length: n }, (_, k) => <Tap key={k} className={css.print} data-opt={'p' + k} data-free={hit.includes(k) ? undefined : ''} data-hit={hit.includes(k) ? '' : undefined} aria-label={'발자국 ' + (k + 1)} onTap={() => void tap(k)}><FootPrint kind={kind} />{hit.includes(k) && <b>{hit.indexOf(k) + 1}</b>}{!hit.length && k === 0 && <span className={css.hand}><Pic e="👆" /></span>}</Tap>)}</div>
  </div>
}
const PK = { sharp3: 1, blunt3: 1, round: 1, hoof: 1 }
/** 찾은 알이 깨어남 */
function Hatch({ no }: { no: number }) {
  const [out, setOut] = useState(false)
  useEffect(() => { sfx.chika(); const t = setTimeout(() => { setOut(true); sfx.sparkle() }, 1300); return () => clearTimeout(t) }, [])
  return <div className={css.countBox} data-sand=""><SceneBg scene="volcano" /><div className={css.hatch} data-out={out ? '' : undefined}>{out ? <DinoStill no={no} cell={4} /> : <Pic e="🥚" />}</div></div>
}
