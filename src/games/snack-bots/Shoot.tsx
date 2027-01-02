import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { ListenButton } from '../../shared/ListenButton'
import { BotPic, SnackBot, SnackBots, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { withAuto } from '../../shared/audioBus'
import { useAlive } from '../../shared/useAlive'
import { lineFor, noteMatch } from '../../shared/fair'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { hush, talk } from '../animal-race/say'
import { Finale, type Ending } from './Finale'
import { Match } from './Match'
import { PRAISE } from './lines'
import { botStore } from './rounds'
import { BOT_FULL as FULL, foeOf, metBot, threeBots, WIN_AT, wonBot } from './shootRules'
import { nameSay, warm } from './talk'
import css from './bots.module.css'

/* effects-ok-file: 축하는 마지막 슛(Finale 의 useComplete) 한 번 */
/* 31번 의뢰서 3장 (2027-01-02, 형 방): 로봇 슛 대결 — 고르기 → 인사 → 공 몰고 달리기·공 문제 6번 → 거꾸로 세기 → 변신 슛
   고르기부터 거꾸로 세기까지는 로봇 모습만. 변신은 마지막 상 */
type Step = { s: 'choose' } | { s: 'garage' } | { s: 'show'; me: BotId } | { s: 'hi'; me: BotId; foe: BotId; line: number } | { s: 'match'; me: BotId; foe: BotId; line: number } | { s: 'end'; me: BotId; foe: BotId; line: number; pts: number; how: Ending }
export function ShootGame() {
  const [step, setStep] = useState<Step>({ s: 'choose' })
  const start = (me: BotId, foe = foeOf(me)) => { metBot(me); setStep({ s: 'hi', me, foe, line: lineFor('bots', WIN_AT) }) }
  if (step.s === 'choose') return <Choose onPick={(id) => start(id)} onGarage={() => { sfx.pop(); setStep({ s: 'garage' }) }} />
  if (step.s === 'garage') return <Garage onBack={() => { sfx.pop(); setStep({ s: 'choose' }) }} onShow={(me) => setStep({ s: 'show', me })} />
  if (step.s === 'show') return <Finale me={step.me} foe={foeOf(step.me)} how={botStore.get().gold?.includes(step.me) ? 'gold' : 'win'} pts={0} line={0} replay onAgain={() => setStep({ s: 'garage' })} />
  if (step.s === 'hi') return <Hi me={step.me} foe={step.foe} onDone={() => setStep({ ...step, s: 'match' })} />
  if (step.s === 'match') return <Match me={step.me} foe={step.foe} line={step.line} onDone={(pts) => {
    const won = pts >= step.line, how: Ending = pts >= FULL ? 'gold' : won ? 'win' : 'miss'
    noteMatch('bots', won); if (won) wonBot(step.me, how === 'gold'); setStep({ ...step, s: 'end', pts, how })
  }} />
  /* 졌으면 고르는 화면 없이 같은 로봇으로 바로 */
  return <Finale me={step.me} foe={step.foe} how={step.how} pts={step.pts} line={step.line} onAgain={() => (step.how === 'miss' ? start(step.me, step.foe) : setStep({ s: 'choose' }))} />
}

function Choose({ onPick, onGarage }: { onPick: (id: BotId) => void; onGarage: () => void }) {
  const alive = useAlive(), pace = usePace(), got = useRef(false), { word, show } = useBigWord(), three = useMemo(threeBots, [])
  const ask = (press = false) => talk([[PRAISE.who, 'ko']], () => alive() && !got.current, press)
  useEffect(() => { warm(three.map((id) => [nameSay(id), 'en'])); const t = setTimeout(() => void withAuto('first', () => ask()), 400); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (id: BotId) => { if (got.current) return; got.current = true; sfx.pop(); const said = talk([[nameSay(id), 'en']], alive, true); show(nameSay(id), said); void pace.hold(said); await said; await hush(150); if (alive()) onPick(id) }
  return (
    <div className={css.room} data-snack="choose">
      <SceneBg scene="field" />
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>{PRAISE.who}</h1>
      <div className={css.three}>{three.map((id) => <Tap key={id} className={css.card} data-paced="" data-bot={id} aria-label={SnackBots.get(id).ko} onTap={() => void pick(id)}><span className={css.gpic}><SnackBot id={id} /></span><b className={css.nm}>{SnackBots.get(id).ko}</b></Tap>)}</div>
      {botStore.get().ever.length > 0 && <Tap className={css.garageBtn} data-garage="" onTap={onGarage}><Pic e="🏠" /><span>로봇 차고</span></Tap>}
      <BigWord word={word} />
      <ListenButton onTap={() => void ask(true)} />
    </div>
  )
}
function Hi({ me, foe, onDone }: { me: BotId; foe: BotId; onDone: () => void }) {
  const alive = useAlive(), a = useRef<BotHandle | null>(null), b = useRef<BotHandle | null>(null), { word, show } = useBigWord()
  useEffect(() => { void (async () => { await sleep(200); if (!alive()) return; void a.current?.act('hello'); void b.current?.act('hello'); const t = "Let's play ball!", q = talk([[t, 'en']], alive); show(t, q); await Promise.all([q, sleep(1800)]); await hush(0); if (alive()) onDone() })() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={css.room} data-snack="hi"><SceneBg scene="field" /><div className={css.vs}><div><SnackBot ref={a} id={me} face="joy" className={css.bigIn} /></div><span><Pic e="⚽" /></span><div><SnackBot ref={b} id={foe} face="joy" className={css.bigIn} /></div></div><BigWord word={word} /></div>
}
/* ---------- 로봇 차고: 만난 로봇. 변신에 성공한 로봇만 탈것 모습 + 필살 슛 다시 보기 ---------- */
function Garage({ onBack, onShow }: { onBack: () => void; onShow: (id: BotId) => void }) {
  const { ever: list, won = [], gold = [] } = botStore.get()
  const [page, setPage] = useState(0), [cur, setCur] = useState<BotId | null>(null), ref = useRef<BotHandle | null>(null)
  const pages = Math.ceil(list.length / 4), pace = usePace(), { word, show } = useBigWord(), alive = useAlive()
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => talk([[PRAISE.garage, 'ko']], alive)), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (id: BotId) => {
    if (!pace.open()) return
    setCur(id); sfx.pop(); const said = talk([[nameSay(id), 'en']], alive, true); show(nameSay(id), said); void pace.hold(said); window.setTimeout(() => void ref.current?.act('hello'), 60)
    if (won.includes(id)) { await said; if (alive()) onShow(id) }
  }
  const turn = (d: number) => { sfx.pop(); setCur(null); setPage((page + d + pages) % pages) }
  return (
    <div className={css.room} data-snack="garage">
      <SceneBg scene="field" />
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>로봇 차고</h1>
      <div className={css.garage}>{list.slice(page * 4, page * 4 + 4).map((id) => <Tap key={id} className={css.card} data-paced="" data-bot={id} data-won={won.includes(id) ? '' : undefined} aria-label={SnackBots.get(id).ko} onTap={() => void tap(id)}>
        <span className={css.gpair}><span>{cur === id ? <SnackBot ref={ref} id={id} talks className={css.bigIn} /> : <BotPic id={id} className={css.gart} />}</span><span className={css.gcar}>{won.includes(id) ? <BotPic id={id} form="ride" className={css.gart} /> : '?'}</span></span>
        {gold.includes(id) && <span className={css.gstar}><Pic e="🌟" /></span>}
        <b className={css.nm}>{SnackBots.get(id).ko}</b></Tap>)}</div>
      <nav className={css.nav}>
        {pages > 1 && <Tap className={css.navBtn} aria-label="앞 쪽" onTap={() => turn(-1)}><Pic e="⬅️" /></Tap>}
        <Tap className={css.garageBtn} data-back="" onTap={onBack}><Pic e="⚽" /><span>공놀이 하러 가기</span></Tap>
        {pages > 1 && <Tap className={css.navBtn} aria-label="다음 쪽" onTap={() => turn(1)}><Pic e="➡️" /></Tap>}
      </nav>
      <BigWord word={word} />
    </div>
  )
}
