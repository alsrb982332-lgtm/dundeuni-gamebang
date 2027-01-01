import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE, type RefObject } from 'react'
import { ListenButton } from '../../shared/ListenButton'
import { SnackBot, Ball, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { hearWord } from '../../shared/heardWords'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Pic } from '../../shared/art/Pic'
import { DRAG, KO_N, N, POWER_SAY } from './lines'
import { drop, hush, talk } from '../animal-race/say'
import { catchBalls, COLORS, type Say, type Stage } from './rounds'
import { arc, mid, nameSay, saySeq, sp, useHelp, warm } from './talk'
import { goHome, showHand, useGrab, type XY } from './drag'
import css from './bots.module.css'

/* effects-ok-file: 축하는 마지막 「안녕」(index.tsx 의 useComplete) 한 번 */
/* 26번 3-1 주고받기: 공은 아이 앞에서 통통 튀며 기다림 (놓치는 일 없음). 올 때 낱말, 갈 때 수 — 말이 겹치지 않음 */
export function Catch({ id, stage, lead, bot, onDone }: { id: BotId; stage: Stage; lead: Say[]; bot: RefObject<BotHandle | null>; onDone: () => void }) {
  const baby = stage === 0
  const list = useMemo(() => catchBalls(stage), [stage])
  const [at, setAt] = useState(0), [done, setDone] = useState(0), [wait, setWait] = useState(false)
  const on = useRef(true), busy = useRef(true), el = useRef<HTMLDivElement>(null), botEl = useRef<HTMLDivElement>(null)
  const pace = usePace(), { word, show } = useBigWord()
  const ms = baby ? 1600 : 1200, it = list[at], L = it.look
  const c = L.t === 'ball' ? L.c : COLORS[at % COLORS.length]
  const off = () => { const e = el.current, b = botEl.current; if (!e || !b) return { x: 0, y: -300, s: 0.35 }; const p = e.parentElement!, r = p.getBoundingClientRect(), B = mid(b); return { x: B.x - (r.left + r.width / 2), y: B.y - (r.top + r.height / 2), s: 0.35 } }
  const word1 = async () => { const e = it.say; if (it.word) hearWord(it.word); const said = sp(e); show(e, said); await said; if (baby && it.ko && on.current) await sp(it.ko, 'ko') }
  useEffect(() => { on.current = true; return () => { on.current = false } }, [])
  useEffect(() => {
    let ok = true
    busy.current = true; setWait(false)
    void (async () => {
      if (at === 0) { await saySeq(lead, () => ok); if (!ok) return }
      warm([[it.say, 'en'], [N[at + 1] + '!', 'en']])
      await bot.current?.act('throw').catch?.(() => undefined); if (!ok) return
      sfx.whoosh(); await arc(el.current, off(), { x: 0, y: 0, s: 1 }, ms, { h: 150 }); if (!ok) return
      sfx.tong(); busy.current = false; setWait(true); void pace.hold(word1())
    })()
    return () => { ok = false }
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps
  useHelp(baby ? 6 : 8, at, wait, (n) => { if (!busy.current) void (n === 2 ? sp(DRAG.up, 'ko') : word1()); if (!busy.current) demo(); if (n === 3) taps.current = 99 })
  /* 공을 위로 끌거나 튕겨서 던짐. 누르기만 하면 손가락 그림이 방법을 보여 줌 (도움 3번 뒤·아기 방은 다섯 번 누르면 눌러도 던져짐) */
  const grab = useGrab(), hand = useRef<HTMLSpanElement>(null), taps = useRef(0), held = useRef(false)
  const demo = () => { const e = el.current; if (!e) return; const a = mid(e); showHand(hand.current, a, { x: a.x, y: a.y - 240 }) }
  useEffect(() => { taps.current = 0 }, [at])
  useEffect(() => { if (wait && (at === 0 || baby)) demo() }, [wait]) // eslint-disable-line react-hooks/exhaustive-deps
  const nudge = () => {
    if (busy.current || held.current) return
    if (++taps.current >= (baby ? 5 : 99)) { if (pace.open()) toss(); return }
    sfx.boing(); demo()
    if (taps.current === 1 && pace.open()) void pace.hold(sp(DRAG.up, 'ko'), { board: true })
  }
  const take = (e: RPE) => {
    if (busy.current || held.current) return
    grab(e, el.current, {
      tap: nudge,
      drop: async (d) => {
        const from = { x: d.dx, y: d.dy }
        if (d.py > -90) { sfx.tong(); return goHome(el.current, from) }
        held.current = true
        for (let k = 0; k < 90 && on.current && !pace.open(); k++) await sleep(50)
        held.current = false
        if (!on.current) return
        if (busy.current || !pace.open()) return goHome(el.current, from)
        toss(from)
      },
    })
  }
  const toss = (from: XY = { x: 0, y: 0 }) => {
    busy.current = true; setWait(false); sfx.whoosh(); if (el.current) el.current.style.transform = ''
    const k = at + 1, said = (async () => { const t = N[k] + '!'; const q = sp(t); show(t, q); await q; if (baby && on.current) await sp(KO_N[k], 'ko') })()
    void pace.hold(said, { board: true })
    void (async () => {
      await arc(el.current, { ...from, s: 1 }, off(), from.y ? ms * 0.7 : ms, { h: from.y ? 60 : 150, fade: true }); if (!on.current) return
      setDone(k); void bot.current?.act('catch'); await Promise.all([said, sleep(500)]); if (!on.current) return
      if (k >= list.length) { const q = sp('Good catch!'); show('Good catch!', q); void bot.current?.act('cheer'); await q; if (on.current) onDone() } else setAt(k)
    })()
  }
  return (
    <div className={css.run} data-play="catch" data-baby={baby ? '' : undefined} data-q={at} data-wait={wait ? '' : undefined} onPointerUp={baby ? (e) => { if (!(e.target as Element).closest('button')) nudge() } : undefined}>
      <div className={css.head}><div className={css.pips} data-have={done}>{list.map((_, k) => <span key={k}>{k < done && <Ball color={L.t === 'ball' && k === done - 1 ? c : COLORS[k % COLORS.length]} />}</span>)}</div></div>
      <div className={css.mid}><div ref={botEl} className={css.bot}><SnackBot ref={bot} id={id} talks onTap={baby ? undefined : (n) => { if (busy.current || !pace.open()) return; const t = nameSay(id), q = sp(t); show(t, q); void pace.hold(q); if (n) void bot.current?.act('nod') }} /></div></div>
      <div className={css.low + ' ' + css.throwLow}>
        <div className={css.big + (wait ? ' ' + css.hop : '')}>
          <div ref={el} className={css.bigIn} style={{ opacity: at === 0 && !wait && done === 0 ? 0 : undefined }}>
            <button type="button" className={css.bigBall} data-paced="" data-catch="" aria-label={it.say.replace('!', '')} data-drag="up" onPointerDown={take}>
              <Ball color={L.t === 'ball' ? c : 'white'} />
              {L.t === 'pic' && <span className={css.onBall}><Pic e={L.e} />{L.word && <b lang="en">{L.word}</b>}</span>}
            </button>
          </div>
        </div>
      </div>
      <span ref={hand} className={css.hand} aria-hidden="true"><Pic e="👆" /></span>
      <BigWord word={word} />
      <ListenButton onTap={() => { if (!busy.current) void word1() }} />
    </div>
  )
}
/** 마무리 (부모 요청 2027-01-01): 공을 열 번 눌러 로봇을 변신시켜 줌 — One … Ten, 수를 끝까지 들은 뒤에 다음 수 (먼저 누른 것은 하나만 기억) */
export const POWER = 10
export function Power({ id, baby, bot, onDone }: { id: BotId; baby: boolean; bot: RefObject<BotHandle | null>; onDone: () => void }) {
  const { word, show } = useBigWord()
  const [n, setN] = useState(0), [full, setFull] = useState(false)
  const end = useRef(onDone); end.current = onDone
  const on = useRef(true), cnt = useRef(0), pend = useRef(false), run = useRef(false), ball = useRef<HTMLSpanElement>(null), hand = useRef<HTMLSpanElement>(null)
  const ask = (press = false) => talk([[baby ? POWER_SAY.baby : POWER_SAY.ask, 'ko']], () => on.current && cnt.current < POWER, press)
  const demo = () => { if (ball.current) { const a = mid(ball.current); showHand(hand.current, a, a) } }
  useEffect(() => {
    on.current = true
    warm([...Array.from({ length: POWER }, (_, k) => [N[k + 1] + '!', 'en'] as Say), [POWER_SAY.go, 'en']])
    void ask(); const t = setTimeout(demo, 900)
    return () => { on.current = false; drop(); clearTimeout(t) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const count = async () => {
    run.current = true
    while (on.current && pend.current && cnt.current < POWER) {
      pend.current = false
      const k = ++cnt.current, t = N[k] + '!'
      setN(k); sfx.boing()
      ball.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.16,.8)' }, { transform: 'scale(.94,1.1)' }, { transform: 'scale(1)' }], 380)
      if (k === 5) void bot.current?.act('nod')
      /* 첫 누름은 부탁하던 말을 끊고 바로, 그다음부터는 앞 수가 끝난 뒤에 */
      await talk([[t, 'en']], () => on.current, k === 1)
    }
    run.current = false
    if (!on.current || cnt.current < POWER) return
    setFull(true); await hush(250); if (!on.current) return
    sfx.click(); const q = talk([[POWER_SAY.go, 'en']], () => on.current); show(POWER_SAY.go, q)
    await Promise.all([bot.current?.to('ride'), q]); if (!on.current) return
    sfx.sparkle(); await bot.current?.act('special'); await hush(300)
    if (on.current) end.current()
  }
  const press = () => { if (cnt.current >= POWER) return; pend.current = true; if (!run.current) void count() }
  useHelp(baby ? 6 : 8, n, n < POWER, (k) => { if (run.current) return; if (k === 3) press(); else { void ask(); demo() } })
  return (
    <div className={css.run} data-play="power" data-baby={baby ? '' : undefined} data-q={n} data-wait={full ? undefined : ''} data-busy={full || n >= POWER ? '' : undefined}>
      <div className={css.head}><div className={css.cells} data-have={n}>{Array.from({ length: POWER }, (_, k) => <span key={k} data-on={k < n ? '' : undefined}>{k + 1}</span>)}</div></div>
      <div className={css.mid}><div className={css.bot + ' ' + css.charge} style={{ ['--p' as string]: n / POWER }}><SnackBot ref={bot} id={id} talks /></div></div>
      <div className={css.low + ' ' + css.throwLow}>
        <div className={css.big}><button type="button" className={css.bigBall} data-catch="" aria-label="공" onPointerDown={press}><span ref={ball}><Ball color={COLORS[n % COLORS.length]} /></span>{n > 0 && <span className={css.onBall + ' ' + css.cnt} key={n}><b>{n}</b><b lang="en">{N[n]}</b></span>}</button></div>
      </div>
      <span ref={hand} className={css.hand} aria-hidden="true"><Pic e="👆" /></span>
      <BigWord word={word} />
      <ListenButton onTap={() => void ask(true)} />
    </div>
  )
}
