import { useEffect, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { Ball, SnackBot, SnackBots, type BallColor, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { motionLevel } from '../../shared/actor/engine'
import { SceneBg } from '../../shared/SceneBg'
import { ListenButton } from '../../shared/ListenButton'
import { Tap } from '../../shared/Tap'
import { quietEnd } from '../../shared/fair'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { FAIR } from '../animal-race/lines'
import { hush, talk } from '../animal-race/say'
import { Battery } from './Match'
import { POWER_SAY, SHOOT } from './lines'
import css from './bots.module.css'

/* 31번 의뢰서 3-5: 마지막 슛. 14점 = 황금 변신 · 이기는 점수부터 = 변신 필살 슛 · 그 밖 = 로봇 모습 그대로 슛 → 상대가 잡음
   필살 슛은 있는 특기 동작(special)에 공의 길만 더함. 골대는 왼쪽 (탈것이 왼쪽을 봄) */
type At = [x: number, y: number] /* x: 0 = 내 로봇 앞 → 1 = 골대 · y: 위로 몇 칸 (무대 높이 = 1) */
type Path = { ms: number; ball: (t: number) => At; car?: (t: number) => At; balls?: number; spin?: number }
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t)), seg = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a))), hill = (t: number) => 4 * t * (1 - t)
export const SHOTS: Record<BotId, Path> = {
  /* 연기를 뿜으며 공을 밀고 골대까지 */
  mango: { ms: 1700, car: (t) => [0.62 * seg(t, 0.1, 0.85), 0], ball: (t) => [t < 0.75 ? 0.62 * seg(t, 0.1, 0.85) : mix(0.54, 1, seg(t, 0.75, 1)), 0] },
  /* 높이 날아올라 위에서 떨어뜨림 */
  kiwi: { ms: 2100, car: (t) => [0.95 * seg(t, 0.25, 0.65), 0.42 * seg(t, 0, 0.3)], ball: (t) => [seg(t, 0.25, 0.65), t < 0.72 ? 0.42 * seg(t, 0, 0.3) : mix(0.42, 0, seg(t, 0.72, 1) ** 2)] },
  /* 쑥 내려갔다가 공과 함께 솟구침 */
  berry: { ms: 1900, car: (t) => [0.18 * seg(t, 0.4, 0.8), t < 0.4 ? -0.24 * seg(t, 0, 0.35) : -0.24 * (1 - seg(t, 0.4, 0.55)) + 0.3 * hill(seg(t, 0.5, 1))], ball: (t) => (t < 0.45 ? [0, -0.24 * seg(t, 0, 0.35)] : [seg(t, 0.45, 1), -0.24 * (1 - seg(t, 0.45, 0.55)) + 0.5 * hill(seg(t, 0.45, 1))]) },
  /* 삽으로 퍼서 높이 던짐 */
  waffle: { ms: 1700, ball: (t) => (t < 0.35 ? [-0.04 * seg(t, 0, 0.35), 0.2 * seg(t, 0.12, 0.35)] : [mix(-0.04, 1, seg(t, 0.35, 1)), 0.2 * (1 - seg(t, 0.35, 1)) + 0.5 * hill(seg(t, 0.35, 1))]) },
  /* 사다리 꼭대기에서 굴려 내림 */
  cherry: { ms: 2000, ball: (t) => (t < 0.4 ? [-0.05 * seg(t, 0, 0.4), 0.5 * seg(t, 0.05, 0.4)] : [mix(-0.05, 1, seg(t, 0.42, 1) ** 1.3), 0.5 * (1 - seg(t, 0.42, 0.95))]), spin: 1400 },
  /* 통이 돌다가 공 세 개가 차례로 */
  cookie: { ms: 1100, balls: 3, ball: (t) => [t, 0.28 * (1 - t) + 0.3 * hill(t)] },
  /* 앞바퀴를 들었다 쾅 → 낮고 빠르게 */
  melon: { ms: 1500, ball: (t) => [seg(t, 0.68, 1), 0.05 * hill(seg(t, 0.68, 1))], spin: 1600 },
  /* 공이 로켓과 함께 발사 */
  grape: { ms: 1900, car: (t) => [0.75 * seg(t, 0.3, 0.9), 0.5 * hill(seg(t, 0.25, 1))], ball: (t) => [seg(t, 0.3, 0.95), 0.5 * hill(seg(t, 0.25, 1))] },
  /* 쓱쓱 쓸자 뱅글뱅글 휘어 들어감 */
  mint: { ms: 2100, ball: (t) => { const k = seg(t, 0.15, 1), a = k * Math.PI * 6, r = 0.15 * hill(k); return [k + r * 0.7 * Math.sin(a), 0.16 * hill(k) + r * (1 - Math.cos(a)) * 0.8] }, spin: 1800 },
  /* 통, 통, 통 튀어 들어감 */
  pudding: { ms: 2000, ball: (t) => { const k = seg(t, 0.25, 1); return [k, [0.42, 0.28, 0.16][Math.min(2, Math.floor(k * 3))] * hill((k * 3) % 1 || (k >= 1 ? 1 : 0))] } },
}
const Goal = () => <svg viewBox="0 0 200 190" aria-hidden="true" data-raw=""><g stroke="#b9cbe0" strokeWidth="2.5" fill="none">{[40, 60, 80, 100, 120, 140, 160].map((x) => <path key={x} d={`M${x} 22V176`} />)}{[44, 66, 88, 110, 132, 154].map((y) => <path key={y} d={`M24 ${y}H176`} />)}</g><path d="M20 182V20H180V182" fill="none" stroke="#8fa3bb" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round" /><path d="M20 182V20H180V182" fill="none" stroke="#fff" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" /></svg>
const COLORS: BallColor[] = ['red', 'yellow', 'blue']

export type Ending = 'gold' | 'win' | 'miss'
/** replay = 차고에서 다시 보기 (축하·점수 없이) */
export function Finale({ me, foe, how, pts, line, replay, onAgain }: { me: BotId; foe: BotId; how: Ending; pts: number; line: number; replay?: boolean; onAgain: () => void }) {
  const alive = useAlive(), complete = useComplete(), { word, show } = useBigWord()
  const bot = useRef<BotHandle | null>(null), other = useRef<BotHandle | null>(null), stage = useRef<HTMLDivElement>(null), car = useRef<HTMLDivElement>(null), goal = useRef<HTMLDivElement>(null), keeper = useRef<HTMLDivElement>(null), balls = useRef<(HTMLSpanElement | null)[]>([])
  const [end, setEnd] = useState(false), info = SnackBots.get(me), won = how !== 'miss', gone = useRef(false)
  const big = (t: string, l: 'en' | 'ko' = 'en') => { const q = talk([[t, l]], alive); show(t, q); return q }
  /** 공 k 를 길을 따라 (to 가 없으면 골대로). 마지막 자리에 남음 */
  const fly = (k: number, p: Path, to: HTMLElement | null = goal.current, fade = false) => {
    const el = balls.current[k], S = stage.current, c = car.current; if (!el || !S || !c || !to) return Promise.resolve()
    const box = S.getBoundingClientRect(), a = c.getBoundingClientRect(), g = to.getBoundingClientRect(), w = el.offsetWidth
    const x0 = a.left - box.left + a.width * 0.02 - w / 2, y0 = a.bottom - box.top - w, x1 = g.left - box.left + g.width * (fade ? 0.5 : 0.42 + k * 0.09) - w / 2, y1 = fade ? g.top - box.top + g.height * 0.55 - w / 2 : g.bottom - box.top - w * 1.05
    const calm = motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches, F = 36
    el.style.opacity = '1'
    const at = (t: number) => { const [x, y] = p.ball(t); return `translate(${x0 + (x1 - x0) * x}px,${y0 + (y1 - y0) * Math.max(0, x) - y * box.height}px) rotate(${calm ? 0 : -(p.spin ?? 700) * t}deg)` }
    const run = (e: HTMLElement, f: (t: number) => string) => e.animate?.(calm ? [{ transform: f(0) }, { transform: f(1) }] : Array.from({ length: F + 1 }, (_, i) => ({ transform: f(i / F) })), { duration: calm ? 500 : p.ms, fill: 'both' })
    run(el, at); if (p.car) run(c, (t) => { const [x, y] = p.car!(t); return `translate(${(x1 - x0) * x}px,${-y * box.height}px)` })
    return sleep(calm ? 500 : p.ms)
  }
  useEffect(() => {
    void (async () => {
      const ok = alive
      await sleep(350); if (!ok()) return
      if (!won) { /* 배터리가 깜빡이다 멈춤 → 로봇 모습으로 슛 → 상대가 잡음 */
        bot.current?.face('think'); await sleep(1900); if (!ok()) return
        bot.current?.face('happy'); void bot.current?.act('kick'); await sleep(320); if (!ok()) return
        sfx.whoosh(); const f = fly(0, { ms: 900, ball: (t) => [t, 0.2 * hill(t)] }, keeper.current, true); await sleep(600); void other.current?.act('catch'); await f; if (!ok()) return
        sfx.thunk(); await big(SHOOT.miss, 'ko'); if (!ok()) return
        show(''); quietEnd(); setEnd(true); other.current?.face('joy'); void other.current?.act('cheer'); bot.current?.face('joy'); await talk([[FAIR.again, 'ko']], ok); return
      }
      if (how === 'gold') { bot.current?.gold(true); sfx.sparkle(); await big(SHOOT.gold, 'ko') } else { void bot.current?.act('cheer'); await big(POWER_SAY.go) }
      if (!ok()) return
      sfx.click(); await bot.current?.to('ride'); if (!ok()) return
      const p = SHOTS[me]; void big(info.special); void bot.current?.act('special'); other.current?.face('wow'); sfx.whoosh()
      if (p.balls) { await sleep(700); if (!ok()) return; const all = Array.from({ length: p.balls }, async (_, k) => { await sleep(k * 420); if (ok()) { sfx.whoosh(); await fly(k, p) } }); await Promise.all(all) } else await fly(0, p)
      if (!ok()) return
      goal.current?.animate?.([{ transform: 'none' }, { transform: 'scale(1.08,.95)' }, { transform: 'scale(.97,1.04)' }, { transform: 'none' }], 500); sfx.swish()
      await hush(0); if (!ok()) return
      if (!replay) complete({ type: 'confetti', big: true, sound: 'clap', origin: goal.current })
      await sleep(replay ? 100 : 900); if (!ok()) return
      await big('Goal!'); void other.current?.act('cheer'); if (ok()) setEnd(true)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const out = async () => { if (gone.current) return; gone.current = true; sfx.pop(); await hush(100); if (alive()) onAgain() }
  return (
    <div className={css.room} data-snack="finale" data-how={how} data-end={end ? '' : undefined}>
      <SceneBg scene="field" />
      <div ref={stage} className={css.shot}>
        <div ref={goal} className={css.goalBox}><Goal /></div>
        <div ref={keeper} className={css.keeper}><SnackBot ref={other} id={foe} />{/* 상대는 늘 로봇 모습 */}</div>
        <div ref={car} className={css.shooter}><SnackBot ref={bot} id={me} gold={false} />{end && !won && <span className={css.clap}><Pic e="👏" /></span>}</div>
        {COLORS.map((c, k) => <span key={c} ref={(e) => { balls.current[k] = e }} className={css.shotBall}><Ball color={c} /></span>)}
      </div>
      {!replay && !end && <Battery pts={pts} line={line} off={!won} />}
      {end && !won && <h1 className={css.endTalk}>{FAIR.again}</h1>}
      {end && <Tap className={css.againBtn} data-again="" data-hop={won ? undefined : ''} aria-label={replay ? '차고로' : '한 번 더'} onTap={() => void out()}><Pic e={replay ? '🏠' : '🔁'} /><span>{replay ? '로봇 차고' : '한 번 더'}</span></Tap>}
      {end && !won && <ListenButton onTap={() => void talk([[FAIR.again, 'ko']], alive, true)} />}
      <BigWord word={word} />
    </div>
  )
}
