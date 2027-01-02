import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { Pic } from '../../shared/art/Pic'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { aspectOf, type Who } from '../../shared/actor/moves'
import { BabyStage } from '../../shared/baby/BabyStage'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { Dundeuni } from '../../shared/Dundeuni'
import { Finish, LearnEmbed, QuizRun, type Q } from '../../shared/learn/Quiz'
import { actorSound, jingle, sfx } from '../../shared/sfx'
import { shuffle, sleep, todayKey } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { say, sayPieces, sayText, speakParts } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { babyWishes, wishName } from './baby'
import { PartPic } from './Cards'
import { loadLook } from './draw'
import { MonsterView, type MonsterHandle } from './MonsterView'
import { enOfPart, enSay, TICKLE } from './talk'
import { koToo } from '../../shared/heardWords'
import { nameSay, randomRecipe, type Recipe, type Slot } from './recipe'
import { Show } from './Show'
import { addMonster, gain, labStore, owned, pickGift, type Mon } from './store'
import css from './lab.module.css'

/* 17차 D-5 아기 손님 주문: 한 가지 부탁 · 카드 2장 · 3번 → 합체! → 선물 → 간지럼 태우기 또는 같이 춤추기 (문제 없음) */
export function PicBtn({ e, label, onTap, dim }: { e: string; label: string; onTap: () => void; dim?: boolean }) {
  return <Tap className={babyCss.arrow} aria-label={label} style={dim ? { opacity: 0.5 } : undefined} onTap={onTap}><Pic e={e} className={babyCss.arrowPic} /></Tap>
}
/** 부탁하는 손님 + 지금 괴물. 맞는 카드를 고르면 그 자리에서 바뀜 */
function Wishing({ who, from, to, go }: { who: Who; from: Recipe; to: Recipe; go: { on?: () => void } }) {
  const [r, setR] = useState(from)
  const m = useRef<MonsterHandle>(null)
  const g = useRef<ActorHandle>(null)
  useEffect(() => { void loadLook(to); go.on = () => { setR(to); m.current?.pop(); void g.current?.play('clap') } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={css.bWish}><Actor ref={g} who={who} play="wave" className={css.bGuest} style={{ aspectRatio: String(aspectOf(who)) }} /><MonsterView ref={m} recipe={r} react className={css.bMon} label="괴물" /></div>
}
const GUESTS: Who[] = ['bear', 'rabbit', 'chick', 'dundun']
export function BabyOrders({ back, onExit }: { back: ReactNode; onExit: () => void }) {
  const alive = useAlive()
  const [k, setK] = useState(0)
  const [phase, setPhase] = useState<'ask' | 'show' | 'after' | 'end'>('ask')
  const [mon, setMon] = useState<Mon | null>(null)
  const [gift, setGift] = useState<'box' | { slot: Slot; id: string } | null>(null)
  const set = useMemo(() => {
    const start = randomRecipe(owned()), ws = babyWishes(start), whos = shuffle(GUESTS)
    let r = start
    const qs = ws.map(({ good, bad }, i): Q => {
      const from = r, to = { ...r, [good.slot]: good.id } as Recipe, go: { on?: () => void } = {}
      r = to
      const card = (id: string) => ({ id, pic: <PartPic slot={good.slot} id={id} color={good.slot === 'color' ? id : from.color} className={css.bCard} />, word: wishName(good.slot, id), en: enOfPart(good.slot, id) })
      return { skill: 'lab', item: good.say, noRecord: true, hero: null, top: <Wishing key={k + '-' + i} who={whos[i]} from={from} to={to} go={go} />, ask: () => speakParts([[enSay(good.slot, good.id), 'en-US'], ...(koToo() ? [[good.say, 'ko-KR'] as [string, string]] : [])], 'monster-lab') ?? undefined, ans: good.id, cols: 2,
        opts: shuffle([good.id, bad]).map(card), nameOf: (id) => wishName(good.slot, id), after: async () => { go.on?.(); await sayText('고마워!'); await sleep(700) } }
    })
    return { qs, last: r }
  }, [k])
  const made = () => {
    const p = pickGift()
    setMon(addMonster(set.last)); setGift(p ? 'box' : null)
    labStore.set((s) => ({ ...s, orders: s.orders + 3, rounds: s.rounds + 1 })); setPhase('show')
  }
  const open = () => {
    const p = pickGift()
    if (!p) return setGift(null)
    gain(p.slot, p.id); setGift(p); sfx.sparkle(); void sayPieces([{ t: enSay(p.slot, p.id), lang: 'en-US' }, ...(koToo() ? [{ t: nameSay(p.slot, p.id) }] : [])])
  }
  if (phase === 'ask') return <>{back}<LearnEmbed.Provider value={{ done: () => alive() && made() }}><QuizRun key={k} qs={set.qs} game="monster-lab" onExit={onExit} doneSay="ml_merge" /></LearnEmbed.Provider></>
  if (phase === 'show' && mon) return (
    <Show key={mon.id} recipe={mon.r} born back={back} onIntro={() => { if (alive() && gift === 'box') void say('ml_gift') }}>
      {gift === 'box' ? <Tap className={css.gift} aria-label="선물 상자" data-keep-anim="" onTap={open}><Pic e="🎁" /></Tap>
        : <>{gift && <span className={css.newPart}><PartPic slot={gift.slot} id={gift.id} color={mon.r.color} /></span>}<PicBtn e="➡️" label="다음" onTap={() => { sfx.pop(); setPhase('after') }} /></>}
    </Show>
  )
  if (phase === 'after' && mon) return <>{back}<BabyAfter r={mon.r} onDone={() => setPhase('end')} /></>
  return <>{back}<Finish onAgain={() => { setMon(null); setGift(null); setK(k + 1); setPhase('ask') }} onExit={onExit} /></>
}

/** 만든 뒤: 간지럼 태우기 ↔ 같이 춤추기 (번갈아). 가만히 있어도 끝까지 감 */
function BabyAfter({ r, onDone }: { r: Recipe; onDone: () => void }) {
  const act = useMemo(() => { const a = labStore.get().act; return (a.day === todayKey() ? a.n : 0) % 2 ? 'dance' : 'tickle' }, [])
  useEffect(() => {
    noteUse('monster-maker', 'after-' + act, act === 'dance' ? '같이 춤추기' : '간지럼 태우기')
    labStore.set((s) => ({ ...s, act: { day: todayKey(), n: s.act.day === todayKey() ? s.act.n + 1 : 1 } }))
  }, [act])
  return act === 'dance' ? <Dance r={r} onDone={onDone} /> : <Tickle r={r} onDone={onDone} />
}
function Tickle({ r, onDone }: { r: Recipe; onDone: () => void }) {
  const alive = useAlive()
  const m = useRef<MonsterHandle>(null)
  const n = useRef(0)
  const [end, setEnd] = useState(false)
  const ask = () => void say('ml_bt')
  useEffect(() => { const t = setTimeout(ask, 350), t2 = setTimeout(() => alive() && setEnd(true), 25000); return () => { clearTimeout(t); clearTimeout(t2) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!end) return; const t = setTimeout(() => alive() && onDone(), 1700); return () => clearTimeout(t) }, [end]) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useIdle((x) => { if (x === 1) ask() }, [], !end)
  const poke = () => {
    if (end) return
    n.current++; m.current?.pop(); actorSound((['laugh0', 'laugh1', 'laugh2'] as const)[n.current % 3], 500)
    if (n.current % 3 === 1) void m.current?.say([{ t: TICKLE, lang: 'en-US' }])
    if (n.current >= 6) { setEnd(true); void m.current?.hello() }
  }
  return (
    <BabyStage onListen={ask} wiggle={hint === 1} stage={
      <div className={css.bTickle} data-tickle="" onPointerDown={poke}>
        <MonsterView ref={m} recipe={r} className={css.bBig} label="간지럼 괴물" />
        {hint === 2 && <Pic e="👆" className={css.bFinger} />}
      </div>
    } />
  )
}
function Dance({ r, onDone }: { r: Recipe; onDone: () => void }) {
  const alive = useAlive()
  const [beat, setBeat] = useState(0)
  const m = useRef<MonsterHandle>(null)
  const d = useRef<ActorHandle>(null)
  useEffect(() => {
    const go = setTimeout(() => void say('ml_bd'), 300)
    /* 짧은 가락 세 번에 맞춰 (10초쯤) — 끝이 있음 */
    const ts = [1500, 4400, 7300].map((ms) => setTimeout(() => { if (alive()) { jingle(true); setBeat((b) => b + 2); void d.current?.play('clap').then(() => d.current?.play('cheer')) } }, ms))
    const end = setTimeout(() => alive() && onDone(), 10800)
    return () => { clearTimeout(go); ts.forEach(clearTimeout); clearTimeout(end) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <BabyStage stage={
      <div className={css.bWish} data-dance="" onPointerDown={() => { m.current?.pop(); sfx.pop() }}>
        <Dundeuni ref={d} className={css.bDun} /><MonsterView ref={m} recipe={r} dance={beat} className={css.bMon} label="춤추는 괴물" />
      </div>
    } />
  )
}
/* effects-ok-file: onDone 은 화면만 넘김 — 축하는 QuizRun(공통 완료 훅)이 함 */
