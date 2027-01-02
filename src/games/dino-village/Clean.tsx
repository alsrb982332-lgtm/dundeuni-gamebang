import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Glyph } from '../../shared/art/Art'
import { Pic } from '../../shared/art/Pic'
import { isHeld } from '../../shared/audioBus'
import { areaStage } from '../../shared/learn/engine'
import { ParentGate } from '../../parent/ParentGate'
import { SceneBg } from '../../shared/SceneBg'
import { sfx } from '../../shared/sfx'
import { Sparkle } from '../../shared/Sparkle'
import { todayKey } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
import { addSticker, stickerStore } from '../../shared/useStickers'
import { P, type PairId } from './lines'
import { canPress, sayPair, warmPairs } from './pair'
import { clampStage, HABITS, heroes, koFirst, makeClean, OLD_ID, STEP_PIC, TIMER, type Habit } from './rules'
import { lastHeroes, setLast } from './store'
import { Cap, Cards, Dino, Done, Listen, PairText, press, sleep, Stars, useAsk, useDemo, useFinish, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 5-2: 반짝반짝 아기 공룡 — 습관 하나(네 칸)가 한 판. 순서를 배우고 「이제 진짜로 해 볼까?」 → 부모 확인 → 금색 스티커 (옛 습관 놀이와 같은 스티커판) */
const GAME = 'banjjak-habits'
const WET = ['teeth', 'hands', 'bath']
export const StepPic = ({ id, className }: { id: string; className?: string }) => { const e = STEP_PIC[id]; return e.startsWith('svg:') ? <Glyph icon={e} className={className} /> : <Pic e={e} className={className} /> }
const SFX: Record<string, () => void> = { 'c.brush': sfx.chika, 'c.teeth': sfx.chika, 'c.rinse': sfx.water, 'c.wateron': sfx.water, 'c.bubbles': sfx.bubble, 'c.soap': sfx.bubble, 'c.hands': sfx.bubble, 'c.yum': sfx.nyam, 'c.dry': sfx.sseuk, 'c.close': sfx.click, 'c.off': sfx.click }

export default function Clean({ onExit, stage }: PlayProps) {
  const live = useLive(), [h, setH] = useState<Habit | null>(null), [n, setN] = useState(0), list = stickerStore.use().list, today = todayKey()
  const pick = (x: Habit) => { if (!canPress()) return; sfx.pop(); warmPairs(x.steps); void press(x.say); setH(x) }
  if (h) return <Round key={h.id + n} h={h} stage={stage} live={live} onExit={() => setH(null)} onAgain={() => { setN(n + 1); setH(null) }} />
  return (
    <div className={css.room} data-dv="clean-pick">
      <SceneBg scene="room" />
      <PairText />
      <div className={css.habits} data-menu="">
        {HABITS.map((x) => <Tap key={x.id} className={css.habit} data-opt={x.id} data-free="" aria-label={P[x.say][1]} onTap={() => pick(x)}>
          <Pic e={x.pic} className={css.optPic} /><Cap id={x.say} />
          {list.some((s) => s.game === GAME && s.kind === 'gold' && s.day === today && s.tag === OLD_ID[x.id]) && <span className={css.gold}><Pic e="⭐" /></span>}
        </Tap>)}
      </div>
    </div>
  )
}
function Round({ h, onExit, onAgain, stage: fixed, live }: PlayProps & { h: Habit; onAgain: () => void; live: () => boolean }) {
  const stage = clampStage(fixed ?? areaStage('en')), qs = useMemo(() => makeClean(h, stage), []) // eslint-disable-line react-hooks/exhaustive-deps
  const who = useMemo(() => { const [d] = heroes(1, lastHeroes('clean')); setLast('clean', [d]); return d }, [])
  const [k, setK] = useState(0), [filled, setFilled] = useState(0), [act, setAct] = useState<PairId | null>(null), [mode, setMode] = useState<'play' | 'your' | 'gate' | 'timer'>('play'), { fin, finish } = useFinish()
  const d = useWalker(), q = qs[Math.min(k, 3)], once = useRef(-1)
  const ask = useAsk({ k: 'c' + k, say: q.say, koFirst: koFirst(k), active: mode === 'play' && k < 4, game: 'clean', skill: q.skill || undefined, item: q.item, order: stage > 2, next: [q.ans, qs[k + 1]?.say, k === 3 ? 'c.clean' : undefined, k === 3 ? 'c.your' : undefined] })
  const demo = useDemo('clean', ask.done || k > 0)
  const pick = async (x: PairId) => {
    if (x !== q.ans) { ask.wrong(x, () => press(x)); return }
    if (once.current === k) return
    once.current = k; ask.right(); setFilled(k + 1); setAct(x); (SFX[x] ?? sfx.pop)()
    void d.w.act(x === 'c.yum' ? 'eat' : x === 'c.meal' || x === 'c.night' ? 'nod' : 'laugh')
    await press(x); await sleep(200); if (!live()) return
    setAct(null)
    if (k < 3) { setK(k + 1); return }
    setMode('your'); d.w.rest('smile'); void d.w.act('cheer'); sfx.sparkle()
    addSticker(GAME, { tag: OLD_ID[h.id], icon: h.pic }) /* 놀이 별 (예전과 같음) */
    await sayPair('c.clean', { first: 'ko' }); if (live()) await sayPair('c.your', { first: 'ko' })
  }
  const gold = async () => {
    setMode('your'); addSticker(GAME, { kind: 'gold', tag: OLD_ID[h.id], icon: h.pic }); setAct('done'); sfx.sparkle(); void d.w.act('cheer')
    await sayPair('great', { press: true }); if (live()) finish()
  }
  if (fin) return <Done who={who} onAgain={onAgain} onExit={onExit} />
  if (mode === 'timer') return <Timer who={who} live={live} onDone={() => setMode('your')} />
  const dirt = WET.includes(h.id) ? 4 - filled : 0, toys = h.id === 'tidy' ? 4 - filled : 0
  return (
    <div className={css.room} data-dv="clean" data-i={k} data-mode={mode}>
      <Stars n={4} at={filled} />
      <div className={css.stage}>
        <SceneBg scene="room" />
        {h.id === 'sleep' && <div className={css.gray} data-night={filled > 2 ? '' : undefined} data-sun={filled < 3 ? '' : undefined} />}
        <PairText />
        <Dino no={who} walker={d} className={css.hero} rest={filled === 4 ? 'smile' : 'basic'}>
          {Array.from({ length: dirt }, (_, i) => <i key={i} className={css.mud} data-i={i} />)}
          {act && act !== 'done' && <span className={css.scrub} key={act}><StepPic id={act} /></span>}
          {filled === 4 && WET.includes(h.id) && [0, 1, 2].map((i) => <span key={i} className={css.shine} data-i={i}><Sparkle glitter={false} /></span>)}
          {act === 'done' && <span className={css.goldBig}><Pic e="⭐" /></span>}
        </Dino>
        {toys > 0 && ['🧸', '🚗', '🧩', '🎈'].slice(0, toys).map((e, i) => <span key={e} className={css.toy} data-i={i}><Pic e={e} /></span>)}
        <div className={css.slots}>{h.steps.map((s, i) => <span key={s} data-full={i < filled ? '' : undefined} data-now={i === filled ? '' : undefined}>{i < filled ? <StepPic id={s} /> : <em>{i + 1}</em>}</span>)}</div>
      </div>
      {mode === 'play' ? <>
        <Cards q={{ ...ask, hint: ask.hint || (stage === 1 && ask.asked) }} opts={q.opts} ans={q.ans} demo={demo} onPick={(x) => void pick(x)} label={(x) => P[x][1]} wide={stage === 4}
          draw={(x) => stage === 4 ? <><b lang="en" data-big="">{P[x][0].replace('!', '')}</b><StepPic id={x} className={css.optTiny} /></> : <><StepPic id={x} className={css.optPic} /><Cap id={x} /></>} />
        <Listen q={ask} />
      </> : <div className={css.opts} data-n={h.id === 'teeth' ? 3 : 2} data-your="">
        {h.id === 'teeth' && <Your id="c.teeth" name="2분 양치" e="⏰" onTap={() => { void press('c.teeth'); setMode('timer') }} />}
        <Your id="c.did" name={P['c.did'][1]} e="🙌" onTap={() => { void press('c.did'); setMode('gate') }} />
        <Your id="c.later" name={P['c.later'][1]} e="👋" onTap={() => { void (async () => { await press('c.later'); if (live()) finish() })() }} />
      </div>}
      {mode === 'gate' && <ParentGate why="정말 했는지 보고 금색 스티커를 주세요." onPass={() => void gold()} onClose={() => setMode('your')} />}
    </div>
  )
}
function Your({ id, name, e, onTap }: { id: string; name: string; e: string; onTap: () => void }): ReactNode {
  return <Tap className={css.opt} data-opt={id} data-free="" aria-label={name} onTap={() => { if (canPress()) { sfx.pop(); onTap() } }}><Pic e={e} className={css.optPic} /><b className={css.ko}>{name.replace('!', '')}</b></Tap>
}
/** 2분 양치: 30초마다 어디를 닦을지 짝으로 */
function Timer({ who, live, onDone }: { who: number; live: () => boolean; onDone: () => void }) {
  const [t, setT] = useState(0), d = useWalker(), end = 120
  useEffect(() => { const iv = setInterval(() => { if (!isHeld()) setT((x) => Math.min(end, x + 1)) }, 1000); return () => clearInterval(iv) }, [])
  useEffect(() => {
    if (t >= end) { void (async () => { sfx.sparkle(); await sayPair('great'); if (live()) onDone() })(); return }
    if (t % 30 === 0) void sayPair(TIMER[t / 30], { first: 'ko' })
    if (t % 6 === 3) { sfx.chika(); void d.w.act('laugh') }
  }, [t]) // eslint-disable-line react-hooks/exhaustive-deps
  const at = Math.min(3, Math.floor(t / 30))
  return (
    <div className={css.room} data-dv="timer" data-i={at}>
      <div className={css.stage}><SceneBg scene="room" /><PairText /><Dino no={who} walker={d} className={css.hero} rest="smile"><span className={css.scrub} data-loop=""><Pic e="🪥" /></span></Dino></div>
      <div className={css.clock} aria-label="2분 양치">
        <svg viewBox="0 0 120 120" data-raw="" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#fff" stroke="#E3EEF7" strokeWidth="14" /><circle cx="60" cy="60" r="50" fill="none" stroke="#5C9FDA" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(t / end) * 314} 400`} transform="rotate(-90 60 60)" /></svg>
        <div>{TIMER.map((x, i) => <span key={x} data-on={i <= at ? '' : undefined}><Pic e="🦷" /></span>)}</div>
        <Tap className={css.finBtn} data-opt="stop" aria-label="그만" onTap={() => { if (canPress()) onDone() }}><Pic e="⬅️" /></Tap>
      </div>
    </div>
  )
}
