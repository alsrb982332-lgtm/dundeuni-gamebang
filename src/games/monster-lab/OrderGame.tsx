import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { setSpeaker } from '../../shared/actor/engine'
import { aspectOf, type Who } from '../../shared/actor/moves'
import { Pic } from '../../shared/art/Pic'
import { fromPress } from '../../shared/audioBus'
import { sfx } from '../../shared/sfx'
import { say, sayPieces } from '../../shared/useVoice'
import { useAlive } from '../../shared/useAlive'
import { shuffle, sleep } from '../../shared/storage'
import { recordAnswer } from '../../shared/learn/engine'
import { koToo } from '../../shared/heardWords'
import { Maker } from './Maker'
import { Show } from './Show'
import { After } from './AfterPlay'
import { MonsterView } from './MonsterView'
import { SceneBg } from '../../shared/SceneBg'
import { PartPic } from './Cards'
import { cardLook, loadLook } from './draw'
import { countEnd, dotsSay, hornsSay } from './lines'
import { autoName, dotCount, hornCount, nameSay, type Recipe, type Slot } from './recipe'
import { levelAt, makeOrder, learnPick, orderLevel, orderText, skillEn, skillOf, startFor, type Order } from './orders'
import { enSay, inKorean, koPieces, orderCards, PLEASE, THANKS } from './talk'
import { addMonster, gain, labStore, owned, pickGift, type Mon } from './store'
import css from './lab.module.css'

/* D-1 손님 주문: 한 판에 손님 넷 → 만들고 합체 → (4단계 더하기는 뿔·점 → 동그라미 → 숫자) → 선물 상자에서 새 부품 하나 → 다음 손님
   네 손님이 끝나면 만든 뒤 놀이 하나(After) → 다 했다! */
const GUESTS: Who[] = ['dundun', 'bear', 'rabbit', 'chick']
export const ROUND = 4

/** 4단계 더하기: 뿔과 점 → 동그라미 → 숫자 (2+3=5) */
export function SumShow({ r }: { r: Recipe }) {
  const h = hornCount(r), d = dotCount(r)
  const [step, setStep] = useState(0)
  useEffect(() => {
    let on = true
    void (async () => {
      await sayPieces([hornsSay(h), dotsSay(d)]); if (!on) return
      setStep(1); await sleep(700); if (!on) return
      setStep(2); await sayPieces([countEnd(h + d)])
    })()
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const dots = (n: number, k: string) => Array.from({ length: n }, (_, i) => <i key={k + i} className={css.dot + ' ' + css[k]} />)
  return (
    <div className={css.sum} aria-label={`${h} 더하기 ${d}`}>
      {step === 0 && <>{r.head && <PartPic slot="head" id={r.head} color={r.color} className={css.sumPic} />}<b>+</b>{r.deco && <PartPic slot="deco" id={r.deco} color={r.color} className={css.sumPic} />}</>}
      {step === 1 && <><span className={css.dots}>{dots(h, 'dotH')}</span><b>+</b><span className={css.dots}>{dots(d, 'dotE')}</span></>}
      {step === 2 && <><span className={css.dots}>{dots(h, 'dotH')}{dots(d, 'dotE')}</span><b className={css.sumNum}>{h} + {d} = {h + d}</b></>}
    </div>
  )
}

export function Orders({ back, onExit }: { back: ReactNode; onExit: () => void }) {
  const alive = useAlive()
  const [guests, setGuests] = useState(() => shuffle(GUESTS))
  const [i, setI] = useState(0)
  const used = useRef<string[]>([])
  const mk = (n: number) => {
    const o = owned(), start = startFor(o), ord = makeOrder(levelAt(n, orderLevel()), start, o, learnPick, Math.random, used.current)
    used.current.push(orderText(ord))
    return { start, ord }
  }
  const [job, setJob] = useState<{ start: Recipe; ord: Order }>(() => mk(0))
  const [made, setMade] = useState<Mon | null>(null)
  const [sum, setSum] = useState(false)
  const [gift, setGift] = useState<'box' | { slot: Slot; id: string } | null>(null)
  const [phase, setPhase] = useState<'make' | 'show' | 'after' | 'end'>('make')
  const g = useRef<ActorHandle>(null)
  const present = useRef<{ slot: Slot; id: string } | null>(null)
  const nextJob = useRef<{ start: Recipe; ord: Order } | null>(null)
  const greeted = useRef(false)

  /* 25번 3-3: 짧은 영어 카드 하나씩. 듣기 버튼을 두 번째 누르거나 8초 동안 못 찾으면 우리말로 한 번 */
  const [hot, setHot] = useState<number | null>(null)
  const pressed = useRef(0), heardKo = useRef(false), turn = useRef(0)
  const talk = async (list: { t: string; lang: string; i?: number }[]) => {
    const my = ++turn.current, c = g.current?.core() ?? null
    if (c) setSpeaker(c)
    const on = (k: number | null) => { if (my === turn.current && alive()) setHot(k) }
    try { await sayPieces(list.map(({ t, lang }) => ({ t, lang })), { onStart: (_ms, marks) => list.forEach((x, k) => setTimeout(() => on(x.i ?? null), marks[k] ?? 0)) }) } finally { if (c) setSpeaker(null); on(null) }
  }
  const inKo = () => { heardKo.current = true; return talk(koPieces(job.ord)) }
  const ask = async (press?: boolean) => {
    if (press && ++pressed.current === 2 && !inKorean(job.ord)) return inKo()
    if (i === 0 && !greeted.current) {
      greeted.current = true
      await say('ml_first')
      if (!alive() || fromPress()) return /* 아이가 벌써 누르기 시작했으면 끼어들지 않음 (듣기 버튼으로 다시) */
    }
    if (inKorean(job.ord)) return inKo()
    await talk([...orderCards(job.ord).map((x) => ({ t: x.say, lang: 'en-US', i: x.i })), { t: PLEASE, lang: 'en-US' }])
  }
  useEffect(() => { pressed.current = 0; heardKo.current = false; setHot(null) }, [job])
  const done = (r: Recipe, miss: boolean[]) => {
    job.ord.conds.forEach((c, k) => recordAnswer({ ...(heardKo.current ? skillOf(c, job.ord.level) : skillEn(c, 1)), firstTry: !miss[k], game: 'monster-lab' }))
    const m = addMonster(r)
    labStore.set((s) => ({ ...s, orders: s.orders + 1 }))
    setMade(m); present.current = pickGift(); setGift(present.current ? 'box' : null)
    if (present.current) void loadLook(cardLook(present.current.slot, present.current.id, r.color)) /* 상자를 열자마자 보이게 미리 */
    if (i + 1 < ROUND) { nextJob.current = mk(i + 1); void loadLook(nextJob.current.start) }
   ; setSum(false); setPhase('show')
  }
  const afterIntro = async () => {
    void g.current?.play(i % 2 ? 'clap' : 'laugh')
    const hasSum = job.ord.conds.some((c) => c.k === 'sum')
    if (hasSum) { setSum(true); await sleep(5200); if (!alive()) return } else await sayPieces([{ t: THANKS[i % 2], lang: 'en-US' }])
    if (alive() && gift === 'box') void say('ml_gift')
  }
  const openGift = () => {
    const p = present.current
    if (!p) return setGift(null)
    gain(p.slot, p.id); setGift(p); sfx.sparkle()
    void (async () => { await say('ml_new'); if (alive() && !fromPress()) await sayPieces([{ t: enSay(p.slot, p.id), lang: 'en-US' }, ...(koToo() ? [{ t: nameSay(p.slot, p.id), lang: 'ko-KR' }] : [])]) })()
  }
  const next = () => {
    sfx.pop()
    if (i + 1 >= ROUND) { labStore.set((s) => ({ ...s, rounds: s.rounds + 1 })); setPhase('after'); return }
    setI(i + 1); setJob(nextJob.current ?? mk(i + 1)); nextJob.current = null; setPhase('make')
  }
  const again = () => { used.current = []; greeted.current = true; setGuests(shuffle(GUESTS)); setI(0); setJob(mk(0)); setMade(null); setPhase('make') }

  const who = guests[i % 4]
  const guest = <Actor ref={g} who={who} mouth={false} onTap="none" play="wave" playKey={i + phase} className={css.guest} style={{ aspectRatio: String(aspectOf(who)) }} />
  const steps = <div className={css.steps} aria-label={`손님 ${ROUND}명 중 ${i + 1}번째`}>{guests.map((_, k) => <span key={k} className={k < i || (k === i && phase === 'show') ? css.stepOn : ''} />)}</div>
  if (phase === 'after' && made) return <After mon={made} back={back} onDone={() => setPhase('end')} />
  if (phase === 'end' && made) return <End r={made.r} back={back} onAgain={again} onExit={onExit} />
  if (phase === 'show' && made) return (
    <Show key={made.id} recipe={made.r} name={autoName(made.r)} born onIntro={() => void afterIntro()} back={<>{back}{steps}<div className={css.guestBox}>{guest}</div>{sum && <SumShow r={made.r} />}</>}>
      {gift === 'box' ? <Tap className={css.gift} aria-label="선물 상자" data-keep-anim="" onTap={openGift}><Pic e="🎁" /></Tap> : (
        <>
          {gift && <span className={css.newPart}><PartPic slot={gift.slot} id={gift.id} color={made.r.color} /></span>}
          <Tap className={'big-btn ' + css.nextBtn} aria-label={i + 1 >= ROUND ? '다음' : '다음 손님'} onTap={next}><Pic e="➡️" className={css.nextPic} /></Tap>
        </>
      )}
    </Show>
  )
  return <Maker key={i + orderText(job.ord)} start={job.start} order={job.ord} ask={ask} onDone={done} hot={hot} onCard={(t, k) => void talk([{ t, lang: 'en-US', i: k }])} onStuck={() => { if (heardKo.current || inKorean(job.ord)) return false; void inKo(); return true }}>{back}{steps}<div className={css.guestBox}>{guest}</div></Maker>
}

/** 다 했다! — 방금 만든 괴물이 같이 좋아함 (다음 판은 저절로 시작하지 않음) */
function End({ r, back, onAgain, onExit }: { r: Recipe; back: ReactNode; onAgain: () => void; onExit: () => void }) {
  useEffect(() => { sfx.fanfare(); const t = setTimeout(() => void say('ml_done'), 500); return () => clearTimeout(t) }, [])
  return (
    <div className={css.end}>
      <SceneBg scene="field" />
      {back}
      <MonsterView recipe={r} react hello className={css.endMon} label="끝난 뒤 괴물" />
      <p className={css.endText}>다 했다!</p>
      <div className={css.showBtns}>
        <Tap className="big-btn" onTap={onAgain}>🔁 한 번 더</Tap>
        <Tap className="big-btn soft" onTap={onExit}>⬅️ 돌아가기</Tap>
      </div>
    </div>
  )
}
