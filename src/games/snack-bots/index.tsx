import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg, type Scene } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { ListenButton } from '../../shared/ListenButton'
import { BotPic, SnackBot, SnackBots, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { isBabyRoom } from '../../shared/room'
import { withAuto } from '../../shared/audioBus'
import { firstToday } from '../../shared/onceToday'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Finish } from '../../shared/learn/Quiz'
import { Catch, Power } from './Catch'
import { Run } from './Run'
import { ShootGame } from './Shoot'
import { Bottle } from './parts'
import { DRAG, PRAISE } from './lines'
import { botStore, isEnBot, makeRound, meet, missionKo, pickThree, rescueOnly, stageFor, type Mission, type Play, type Say, type Stage } from './rounds'
import { nameSay, sp, warm } from './talk'
import css from './bots.module.css'

/* 26번 의뢰서 (2027-01-01): 간식 로봇단 공놀이 — 형 방 수·생각 놀이터, 동생 방 아기 수·모양 놀이 안
   고르기(로봇 3대) → 인사 → 로봇 놀이 → (그날 처음 만난 로봇이면) 출동! 공 구조대 → 공 열 번 눌러 변신시키기 → 안녕 */
type Step = 'choose' | 'garage' | 'hi' | 'play' | 'gone' | 'rescue' | 'thanks' | 'bounce' | 'bye' | 'fin'
type Pickd = { id: BotId; play: Play }
const TOOL: Record<Play, string> = { catch: '🧤', goal: '🥅', basket: '🧺', bowling: '', rescue: '🚨' }
const PLACE: Record<BotId, Scene> = { mango: 'field', kiwi: 'field', berry: 'sea', waffle: 'sea', cherry: 'field', cookie: 'market', melon: 'field', grape: 'night', mint: 'river', pudding: 'river' }
const PLAYSAY: Partial<Record<Play, string>> = { goal: '잘 듣고 골대를 골라 봐!', bowling: '공을 데굴데굴 굴려 봐!' }

type Props = { onExit: () => void; onDone?: (r: never[]) => void }
/** 형 방 = 로봇 슛 대결 (31번) · 동생 방 = 공놀이 (26번 그대로) */
export function SnackBotsGame(p: Props) { return isBabyRoom() ? <Classic {...p} /> : <ShootGame /> }
function Classic({ onExit, onDone }: Props) {
  const baby = isBabyRoom()
  const alive = useAlive(), complete = useComplete()
  const [round, setRound] = useState(0)
  const [step, setStep] = useState<Step>('choose')
  const [who, setWho] = useState<Pickd | null>(null)
  const [stage, setStage] = useState<Stage>(1)
  const [ms, setMs] = useState<Mission[]>([])
  const three = useMemo(() => pickThree(baby), [round]) // eslint-disable-line react-hooks/exhaustive-deps
  const bot = useRef<BotHandle | null>(null)
  const chain = useRef(false) /* 로봇 놀이 뒤 구조대로 이어지나 */
  const { word, show } = useBigWord()
  const seq = useRef(0)
  const go = (s: Step) => { seq.current++; setStep(s) }
  const ok = () => { const k = seq.current; return () => alive() && k === seq.current }
  const begin = (p: Pickd) => {
    const fresh = meet(p.id, p.play)
    chain.current = !baby && fresh && p.play !== 'rescue'
    setWho(p); load(p); go(p.play === 'rescue' ? 'gone' : 'hi')
  }
  const load = (p: Pickd) => { const st = stageFor(p.id, p.play, baby); setStage(st); setMs(p.play === 'catch' ? [] : makeRound(p.id, p.play, st)) }
  /* 사이 장면: 인사 · 출동 · 고마워 · 안녕 */
  useEffect(() => {
    if (!who) return
    const on = ok(), info = SnackBots.get(who.id)
    const big = (t: string) => { const q = sp(t); show(t, q); return q }
    void (async () => {
      if (step === 'hi') { await sleep(250); if (!on()) return; void bot.current?.act('hello'); await Promise.all([big(nameSay(who.id)), sleep(1100)]); if (on()) go('play') }
      if (step === 'gone') {
        await sleep(250); if (!on()) return
        if (who.play === 'rescue') { void bot.current?.act('hello'); await big(nameSay(who.id)); if (!on()) return } else { bot.current?.face('wow'); await sp(PRAISE.gone, 'ko'); if (!on()) return }
        if (!baby) { void big("Let's go!"); await sleep(600); if (!on()) return }
        sfx.click(); await bot.current?.to('ride'); if (!on()) return
        void bot.current?.act('special'); await Promise.all([big(info.special), sleep(1000)]); if (on()) go('rescue')
      }
      if (step === 'thanks') {
        await sleep(300); if (!on()) return
        sfx.click(); await bot.current?.to('bot'); if (!on()) return
        bot.current?.face('joy'); void bot.current?.act('cheer'); if (!baby) { await sp(PRAISE.found, 'ko'); if (!on()) return }
        await Promise.all([big(`Thank you, ${info.name}!`), sleep(1000)]); if (on()) go('bounce')
      }
      if (step === 'bye') {
        await sleep(200); if (!on()) return
        void bot.current?.act('drive'); await Promise.all([big('Bye-bye!'), sleep(1300)]); if (!on()) return
        complete({ type: 'confetti', big: true, sound: 'clap', say: () => sp(baby ? PRAISE.babyBye : PRAISE.bye, 'ko') }); go('fin'); onDone?.([])
      }
    })()
  }, [step, who]) // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { setWho(null); setRound((r) => r + 1); go('choose') }
  if (step === 'choose') return <Choose key={round} three={three} baby={baby} onPick={begin} onGarage={() => { sfx.pop(); go('garage') }} />
  if (step === 'garage') return <Garage onBack={() => { sfx.pop(); go('choose') }} />
  if (step === 'fin' || !who) return <Finish text={baby ? '공놀이 끝!' : '오늘 공놀이 끝!'} onAgain={again} onExit={onExit} />
  const rescue = step === 'rescue' || who.play === 'rescue' || ['gone', 'thanks'].includes(step)
  const scene = rescue ? PLACE[who.id] : 'field'
  const played = () => {
    if (!chain.current) return go('bounce')
    chain.current = false; load({ id: who.id, play: 'rescue' }); go('gone')
  }
  const lead: Say[] = who.play === 'catch' ? (baby ? [["Let's play ball!", 'en']] : firstToday('bot_catch') ? [[DRAG.up, 'ko'], ['My turn!', 'en']] : [['My turn!', 'en']])
    : PLAYSAY[who.play] && firstToday('bot_' + who.play) ? [[PLAYSAY[who.play]!, 'ko']] : []
  return (
    <div className={css.room} data-snack={step} data-bot={who.id} data-kind={rescue ? 'rescue' : who.play} data-stage={stage}>
      <SceneBg scene={scene} />
      {step === 'play' ? who.play === 'catch' ? <Catch key={round} id={who.id} stage={stage} lead={lead} bot={bot} onDone={played} /> : <Run key={round + 'p'} id={who.id} play={who.play} stage={stage} missions={ms} form="bot" lead={lead} bot={bot} onDone={played} />
        : step === 'rescue' ? <Run key={round + 'r'} id={who.id} play="rescue" stage={stage} missions={ms} form="ride" lead={baby ? [] : [[missionKo(who.id), 'ko']]} bot={bot} onDone={() => go('thanks')} />
        : step === 'bounce' ? <Power id={who.id} baby={baby} bot={bot} onDone={() => go('bye')} />
        : <div className={css.stage + (step === 'bye' ? ' ' + css.leave : '')}><SnackBot key={step === 'thanks' ? 't' : step} ref={bot} id={who.id} form={step === 'thanks' || step === 'bye' ? 'ride' : 'bot'} talks /><BigWord word={word} /></div>}
    </div>
  )
}

/* ---------- 고르기: 탈것으로 들어와 변신 ---------- */
function Choose({ three, baby, onPick, onGarage }: { three: Pickd[]; baby: boolean; onPick: (p: Pickd) => void; onGarage: () => void }) {
  const alive = useAlive(), [bots, setBots] = useState(false), pace = usePace(), got = useRef(false)
  const { word, show } = useBigWord()
  const tip = rescueOnly(), ever = botStore.get().ever.length
  const ask = () => sp(PRAISE.who, 'ko')
  useEffect(() => {
    warm([...three.map((t) => [nameSay(t.id), 'en'] as Say), [PRAISE.who, 'ko']])
    const a = setTimeout(() => { setBots(true); sfx.click() }, 900), b = setTimeout(() => { if (alive() && !got.current) void withAuto('first', ask) }, 1300)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (p: Pickd) => { if (got.current) return; got.current = true; sfx.pop(); const q = Promise.resolve(); show(nameSay(p.id)); void pace.hold(q); window.setTimeout(() => { if (alive()) onPick(p) }, 260) }
  return (
    <div className={css.room} data-snack="choose">
      <SceneBg scene="field" />
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>{baby ? '공놀이 하자!' : '누구랑 놀까?'}</h1>
      <div className={css.three} data-baby={baby ? '' : undefined}>
        {three.map((p, k) => {
          const ride = p.play === 'rescue'
          return (
            <div key={p.id} className={css.col}>
              <Tap className={css.card + (tip && !ride ? ' ' + css.tip : '')} data-bot={p.id} data-play={p.play} aria-label={SnackBots.get(p.id).ko} onTap={() => pick(p)}>
                <span className={css.drive} style={{ animationDelay: k * 0.15 + 's' }}><SnackBot id={p.id} form={bots && !ride ? 'bot' : 'ride'} /></span>
                <span className={css.tool}>{TOOL[p.play] ? <Pic e={TOOL[p.play]} /> : <Bottle k={1} />}</span>
                <b className={css.nm}>{SnackBots.get(p.id).ko}</b>
              </Tap>
              {!baby && <Tap className={css.rideBtn} data-ride={p.id} aria-label={SnackBots.get(p.id).ko + ' 출동'} onTap={() => pick({ id: p.id, play: 'rescue' })}><BotPic id={p.id} form="ride" className={css.ridePic} /><span className={css.siren}><Pic e="🚨" /></span></Tap>}
            </div>
          )
        })}
      </div>
      {!baby && ever > 0 && <Tap className={css.garageBtn} data-garage="" onTap={onGarage}><Pic e="🏠" /><span>로봇 차고</span></Tap>}
      <BigWord word={word} />
      <ListenButton onTap={() => void ask()} />
    </div>
  )
}
/* ---------- 로봇 차고: 만난 로봇만 (한 쪽에 4대, 누른 로봇만 움직임) ---------- */
export function Garage({ onBack, all }: { onBack: () => void; all?: BotId[] }) {
  const list = all ?? botStore.get().ever
  const [page, setPage] = useState(0), [cur, setCur] = useState<BotId | null>(null)
  const pages = Math.ceil(list.length / 4), pace = usePace(), { word, show } = useBigWord()
  const ref = useRef<BotHandle | null>(null)
  const alive = useAlive()
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => sp(PRAISE.garage, 'ko')), 350); return () => clearTimeout(t) }, [])
  const tap = (id: BotId) => {
    if (!pace.open()) return
    setCur(id); sfx.pop()
    const i = SnackBots.get(id)
    void pace.hold((async () => { const a = sp(nameSay(id)); show(nameSay(id), a); window.setTimeout(() => void ref.current?.act('hello'), 60); await a; if (!alive()) return; const b = sp(i.say); show(i.say, b); void ref.current?.act('special'); await b })())
  }
  const turn = (d: number) => { sfx.pop(); setCur(null); setPage((page + d + pages) % pages) }
  return (
    <div className={css.room} data-snack="garage">
      <SceneBg scene="field" />
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>로봇 차고</h1>
      <div className={css.garage}>{list.slice(page * 4, page * 4 + 4).map((id) => <Tap key={id} className={css.card} data-paced="" data-bot={id} aria-label={SnackBots.get(id).ko} onTap={() => tap(id)}><span className={css.gpic}>{cur === id ? <SnackBot ref={ref} id={id} talks /> : <BotPic id={id} />}</span><b className={css.nm}>{SnackBots.get(id).ko}</b></Tap>)}</div>
      <nav className={css.nav}>
        {pages > 1 && <Tap className={css.navBtn} aria-label="앞 쪽" onTap={() => turn(-1)}><Pic e="⬅️" /></Tap>}
        <Tap className={css.garageBtn} data-back="" onTap={onBack}><Pic e="⚽" /><span>공놀이 하러 가기</span></Tap>
        {pages > 1 && <Tap className={css.navBtn} aria-label="다음 쪽" onTap={() => turn(1)}><Pic e="➡️" /></Tap>}
      </nav>
      <BigWord word={word} />
    </div>
  )
}
export { isEnBot }
export default SnackBotsGame
