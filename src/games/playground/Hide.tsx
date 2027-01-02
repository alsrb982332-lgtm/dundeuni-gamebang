import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { noteFirst } from '../../shared/learn/firstWords'
import { withAuto } from '../../shared/audioBus'
import { useListen } from '../../shared/fair'
import { hearWord } from '../../shared/heardWords'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { Tap } from '../../shared/Tap'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { firstToday } from '../../shared/onceToday'
import { useAlive } from '../../shared/useAlive'
import { useHelp, warm } from '../snack-bots/talk'
import { talking } from '../animal-race/say'
import { noteBug } from '../animal-race/bugs'
import { isBug } from '../animal-race/lines'
import { Hidden, SceneCard } from './Hidden'
import { LIGHTS, makeHide, nameOf, SCENE_NEED, type Find } from './hideRules'
import { isIn, SAY, spot, SPOTS, type Cover } from './lines'
import { Done, HELP_SEC, hush, Lost, sleep, talk, useFinish, useQuiz } from './kit'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 32번 2-6: 살금살금 숨바꼭질 (28번 꼭꼭 숨어라를 바꿈)
   1·2단계: 이름을 말하며 숨는 모습을 보고 → 듣고 찾기. 한 마리 찾을 때마다 남은 둘이 자리를 바꿈. 손전등 2개 (2단계는 하나도 안 보임)
   3·4단계: 문장을 듣고 장면 카드 고르기 + 1장의 규칙
   2027-01-02 부모 요청: 세 곳에 세 마리, 숨은 곳 밑에 이름표(대문자·소문자) */
type Props = { onExit: () => void; stage?: number }
export function Hide({ onExit, stage }: Props) { const [r, setR] = useState({ n: 0, carry: [] as Find[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
export default Hide
const MOVE_MS = 1200
/* 34번: 두 판에 한 번은 곤충 세 마리 (못 찾은 친구가 있으면 그 친구들과 같은 쪽) */
let turn = Math.random() < 0.5 ? 0 : 1
const bugTurn = (carry: Find[]) => (carry.length ? isBug(carry[0].id) : turn++ % 2 === 1)
function Round({ onExit, onAgain, carry, stage: fixed }: Props & { carry: Find[]; onAgain: (carry: Find[]) => void }) {
  const res = useRef<Result[]>([]), { fin, finish, lost, lose, easy } = useFinish(res, 'pg:hide'), alive = useAlive()
  const stage = useMemo(() => fixed ?? areaStage('en'), []), [list] = useState(() => makeHide(stage, { carry, bugs: bugTurn(carry) }))
  const [got, setGot] = useState<string[]>([]), [step, setStep] = useState<'find' | 'all'>('find'), { word, show } = useBigWord(), scenes = stage >= 3
  const won = async () => { setStep('all'); void talk([[SAY.all, 'ko']], alive, true); await sleep(1600); await hush(300); if (alive()) finish() }
  const P = { list, easy, res, got, show, hit: (id: string) => setGot((g) => [...g, id]), won: () => void won(), lose }
  if (fin) return <Done onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(list.filter((f) => !got.includes(f.id)))} onExit={onExit}>{list.filter((f) => !got.includes(f.id)).slice(0, 2).map((f) => <PalPic key={f.id} id={f.id} motion="cheer" face="joy" />)}</Lost>
  return (
    <div className={css.room} data-pg="hide" data-step={step} data-i={got.length}>
      <div className={css.grass} />
      <div className={css.slots}>{list.map((_, k) => <span key={k} data-full={got[k] ? '' : undefined}>{got[k] && <PalPic id={got[k]} />}</span>)}</div>
      {step !== 'all' && <div>{scenes ? <Scenes {...P} /> : <Seek {...P} deep={stage === 2} />}</div>}
      {step === 'all' && <div className={css.hi}><div className={css.hiPals}>{list.map((x) => <PalPic key={x.id} id={x.id} motion="cheer" face="joy" t={0.4} />)}</div></div>}

      <BigWord word={word} />
    </div>
  )
}
type Play = { list: Find[]; easy: boolean; res: { current: Result[] }; got: string[]; show: ReturnType<typeof useBigWord>['show']; hit: (id: string) => void; won: () => void; lose: () => void }

/* ---------- 1·2단계: 숨는 걸 보고 기억해서 찾기 ---------- */
function Seek({ list, easy, res, got, show, hit, won, lose, deep }: Play & { /** 하나도 안 보임 */ deep: boolean }) {
  const alive = useAlive(), L = useListen(), box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<Record<string, Cover>>(() => Object.fromEntries(list.map((f) => [f.id, f.at]))), where = useRef(at); where.current = at
  const [hid, setHid] = useState(0), [i, setI] = useState(0), [lights, setLights] = useState(LIGHTS), [peek, setPeek] = useState<string | null>(null), [out, setOut] = useState<string | null>(null), [hint, setHint] = useState(false), [boo, setBoo] = useState(false)
  const [run, setRun] = useState<{ id: string; from: Cover; to: Cover }[]>([]), st = useRef({ i: 0, miss: 0, lights: LIGHTS, lit: false, t0: 0, quick: false, busy: true })
  const f = list[i]
  const ask = (press = false) => { const k = st.current.i; return talk(list[k].say, () => alive() && st.current.i === k && !st.current.busy, press) }
  const open = () => L.lock((async () => { await ask(); if (easy) await ask() })(), 15000).then(() => { st.current.t0 = performance.now() })
  const start = (k: number) => { st.current = { ...st.current, i: k, miss: 0, lit: false, quick: false, busy: false }; setI(k); setHint(false); void withAuto('first', open) }
  /* 이름을 말하며 하나씩 숨기 */
  useEffect(() => {
    let on = true
    warm(list.map((x) => nameOf(x.id)))
    void (async () => {
      await sleep(350); void withAuto('first', () => talk([[SAY.watch, 'ko']], () => on)); await sleep(1100)
      for (let k = 0; k < list.length; k++) { if (!on) return; const said = withAuto('first', () => talk([nameOf(list[k].id)], () => on)); await said; await sleep(120); if (!on) return; sfx.boing(); setHid(k + 1); await sleep(320) }
      await sleep(400); if (on) start(0)
    })()
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useHelp(HELP_SEC, 's' + i + lights, L.ready, (n) => { if (st.current.busy) return; if (n === 1) void ask(); else { st.current.lit = true; setHint(true) } }, talking)
  /** 남은 둘이 부스럭거리며 자리를 바꿈 */
  const swap = async (left: string[]) => {
    const [a, b] = shuffle(left), w = where.current
    sfx.sseuk(); setRun([{ id: a, from: w[a], to: w[b] }, { id: b, from: w[b], to: w[a] }])
    await sleep(MOVE_MS + 60); if (!alive()) return
    setAt({ ...w, [a]: w[b], [b]: w[a] }); setRun([]); sfx.boing(); await sleep(250)
  }
  const tap = async (c: Cover) => {
    const s = st.current, who = list.find((x) => at[x.id] === c)
    if (s.busy || !L.open() || !who || got.includes(who.id)) return
    if (!s.miss) s.quick = performance.now() - s.t0 < 1000
    const first = s.miss === 0 && !s.lit
    if (who.id !== f.id) {
      s.miss++; s.lights--; setLights(s.lights); setHint(false); L.close(); sfx.tong(); setPeek(who.id)
      show(nameOf(who.id)[0]); await Promise.all([talk([nameOf(who.id)], alive, true), sleep(900)]); if (!alive()) return
      setPeek(null)
      if (s.lights > 0) { void open(); return }
      s.busy = true; note(false); await sleep(200); if (!alive()) return
      setBoo(true); sfx.boing(); await Promise.all([talk([[SAY.boo, 'ko']], alive, true), sleep(2000)]); if (alive()) lose()
      return
    }
    s.busy = true; L.close(); setHint(false); note(first); sfx.boing(); setOut(f.id)
    const said = deep ? spot(c).en : nameOf(f.id)[0], t = talk([[said, 'en']], alive, true)
    show(said, t); hearWord(f.id); await Promise.all([t, sleep(1200)]); if (!alive()) return
    hit(f.id); setOut(null)
    const k = s.i + 1, left = list.slice(k).map((x) => x.id)
    if (!left.length) { won(); return }
    if (left.length > 1) await swap(left)
    if (alive()) start(k)
  }
  const note = (firstTry: boolean) => { const s = st.current; if (!s.quick) noteFirst(f.item, firstTry); if (!s.quick && isBug(f.id)) noteBug(f.id, firstTry); if (!s.quick) recordAnswer({ skill: f.skill, item: f.item, firstTry, game: 'pg-hide' }); res.current.push({ skill: f.skill, item: f.item, firstTry }) }
  return <>
    <div className={css.lights} aria-label={`손전등 ${lights}개`}>{Array.from({ length: LIGHTS }, (_, k) => <span key={k} data-on={k < lights ? '' : undefined}><Pic e="🔦" /></span>)}</div>
    <div className={css.spots} ref={box}>{SPOTS.filter((s) => list.some((y) => y.at === s.id)).map((s) => {
      const k = list.findIndex((y) => at[y.id] === s.id), x = list[k], gone = got.includes(x.id), moving = run.some((r) => r.id === x.id), here = k < hid && !gone && out !== x.id && !moving
      return <Tap key={s.id} className={css.spot} data-opt={s.id} data-who={x.id} data-at={s.id} data-ok={x.id === f.id && L.ready ? '' : undefined} data-wait={L.ready ? undefined : ''} data-gone={gone ? '' : undefined} data-hint={hint && x.id === f.id ? '' : undefined} aria-label={s.ko.replace('!', '')} onTap={() => void tap(s.id)}>
        <Hidden id={x.id} at={s.id} out={peek === x.id} empty={!here || boo || (deep && peek !== x.id)} />
        {(k >= hid || out === x.id || (boo && !gone)) && <span className={css.popOut} data-front={k >= hid ? '' : undefined}><AnimalPal id={x.id} motion={k >= hid ? 'idle' : 'cheer'} face="joy" /></span>}
        <b className={css.tag} lang="en" data-off={moving ? '' : undefined} data-long={x.id.length > 8 ? '' : undefined}>{x.id.toUpperCase()}<small>{x.id}</small></b>
      </Tap> })}
      {run.map((r) => <Runner key={r.id} {...r} box={box} />)}
    </div>
    <ListenButton wiggle={hint} onTap={() => { if (!st.current.busy && L.open()) void ask(true) }} />
  </>
}
/** 자리를 바꾸는 친구 (한 자리에서 다른 자리로 1.2초) */
function Runner({ id, from, to, box }: { id: string; from: Cover; to: Cover; box: { current: HTMLDivElement | null } }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, b = box.current!.getBoundingClientRect(), mid = (c: Cover) => { const r = box.current!.querySelector(`[data-at="${c}"]`)!.getBoundingClientRect(); return [r.left + r.width / 2 - b.left - el.offsetWidth / 2, r.top + r.height / 2 - b.top - el.offsetHeight / 2] }
    const [x, y] = mid(from), [X, Y] = mid(to), T = (a: number, c: number, s = 1) => `translate(${a}px,${c}px) scale(${s})`
    el.style.transform = T(X, Y)
    el.animate?.([{ transform: T(x, y, 0.6) }, { transform: T(x + (X - x) * 0.12, y + (Y - y) * 0.12), offset: 0.15 }, { transform: T(x + (X - x) * 0.88, y + (Y - y) * 0.88), offset: 0.85 }, { transform: T(X, Y, 0.6) }], { duration: MOVE_MS, easing: 'linear', fill: 'both' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={css.runner} data-runner={id}><PalPic id={id} motion="go" t={0.15} /></span>
}

/* ---------- 3·4단계: 문장 듣고 장면 고르기 ---------- */
function Scenes({ list, easy, res, show, hit, won, lose }: Play) {
  const [i, setI] = useState(0), f = list[i], n = useRef(0), cards = f.cards!
  const q = useQuiz({ id: 'h' + i, ask: f.say, help: [], lead: i === 0 && firstToday32.take() ? [[SAY.listen, 'ko']] : [], active: true, skill: f.skill, item: f.item, game: 'pg-hide', fair: { n: cards.length, reveal: f.say, twice: easy, onLost: () => void next(false) } }, res)
  const next = (ok: boolean) => {
    if (ok) { n.current++; hit(f.id) }
    const k = i + 1

    if (k >= list.length) { if (n.current >= SCENE_NEED) won(); else lose(); return }
    setI(k)
  }
  const pick = async (k: number) => {
    if (!q.can('c' + k)) return
    if (k !== f.ok) { q.wrong('c' + k, [[isIn(f.id, cards[k]), 'en']]); return }
    const ok = q.right(); sfx.boing(); hearWord(f.id)
    const said = talk(f.say, q.alive, true); show(f.say[0][0].replace('|', ' '), said); await Promise.all([said, sleep(1300)]); if (q.alive()) void next(ok)
  }
  return <>
    <div className={css.cards} data-two={cards[0].size ? '' : undefined} data-shut={q.shut ? '' : undefined}>{q.mix(cards.map((w, k) => ({ w, k }))).map(({ w, k }) => <Tap key={i + '-' + k} className={css.card} data-paced="" data-opt={k} data-ok={k === f.ok ? '' : undefined} data-hint={q.hint && k === f.ok ? '' : undefined} data-yes={q.done && k === f.ok ? '' : undefined} aria-label={f.id + ' ' + (k + 1)} onTap={() => void pick(k)}><SceneCard id={f.id} w={w} /></Tap>)}</div>
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done && !q.shut) void q.ask(true) }} />
  </>
}
/* 「잘 듣고 찾아봐!」는 하루 한 번 (그릴 때마다 세지 않게) */
const firstToday32 = { v: null as boolean | null, take() { return (this.v ??= firstToday('pg-hide')) } }
