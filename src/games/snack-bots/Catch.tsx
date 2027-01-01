import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ListenButton } from '../../shared/ListenButton'
import { SnackBot, Ball, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { hearWord } from '../../shared/heardWords'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Pic } from '../../shared/art/Pic'
import { KO_N, N } from './lines'
import { catchBalls, COLORS, type Say, type Stage } from './rounds'
import { arc, mid, nameSay, saySeq, sp, useHelp, warm } from './talk'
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
  useHelp(baby ? 6 : 8, at, wait, (n) => { if (!busy.current) void (n === 2 ? sp('공을 톡 눌러 봐!', 'ko') : word1()) })
  const tap = () => {
    if (busy.current || !pace.open()) return
    busy.current = true; setWait(false); sfx.pop()
    const k = at + 1, said = (async () => { const t = N[k] + '!'; const q = sp(t); show(t, q); await q; if (baby && on.current) await sp(KO_N[k], 'ko') })()
    void pace.hold(said)
    void (async () => {
      await arc(el.current, { x: 0, y: 0, s: 1 }, off(), ms, { h: 150, fade: true }); if (!on.current) return
      setDone(k); void bot.current?.act('catch'); await Promise.all([said, sleep(500)]); if (!on.current) return
      if (k >= list.length) { const q = sp('Good catch!'); show('Good catch!', q); void bot.current?.act('cheer'); await q; if (on.current) onDone() } else setAt(k)
    })()
  }
  return (
    <div className={css.run} data-play="catch" data-baby={baby ? '' : undefined} data-q={at} data-wait={wait ? '' : undefined} onPointerUp={baby ? (e) => { if (!(e.target as Element).closest('button')) tap() } : undefined}>
      <div className={css.head}><div className={css.pips} data-have={done}>{list.map((_, k) => <span key={k}>{k < done && <Ball color={L.t === 'ball' && k === done - 1 ? c : COLORS[k % COLORS.length]} />}</span>)}</div></div>
      <div className={css.mid}><div ref={botEl} className={css.bot}><SnackBot ref={bot} id={id} talks onTap={baby ? undefined : (n) => { if (busy.current || !pace.open()) return; const t = nameSay(id), q = sp(t); show(t, q); void pace.hold(q); if (n) void bot.current?.act('nod') }} /></div></div>
      <div className={css.low + ' ' + css.throwLow}>
        <div className={css.big + (wait ? ' ' + css.hop : '')}>
          <div ref={el} className={css.bigIn} style={{ opacity: at === 0 && !wait && done === 0 ? 0 : undefined }}>
            <button type="button" className={css.bigBall} data-paced="" data-catch="" aria-label={it.say.replace('!', '')} onPointerUp={(e) => { e.stopPropagation(); tap() }}>
              <Ball color={L.t === 'ball' ? c : 'white'} />
              {L.t === 'pic' && <span className={css.onBall}><Pic e={L.e} />{L.word && <b lang="en">{L.word}</b>}</span>}
            </button>
          </div>
        </div>
      </div>
      <BigWord word={word} />
      <ListenButton onTap={() => { if (!busy.current) void word1() }} />
    </div>
  )
}
/** 마무리: 공 세 개를 마음껏 튕기기 (시계는 보이지 않음) */
export function Bounce({ id, baby, bot, onDone }: { id: BotId; baby: boolean; bot: RefObject<BotHandle | null>; onDone: () => void }) {
  const { word, show } = useBigWord()
  const end = useRef(onDone); end.current = onDone
  const n = useRef(0)
  useEffect(() => { const q = sp('Bounce!'); show('Bounce!', q); void bot.current?.act('cheer'); const t = setTimeout(() => end.current(), baby ? 10000 : 15000); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.run} data-play="bounce" data-baby={baby ? '' : undefined}>
      <div className={css.head} />
      <div className={css.mid}><div className={css.bot}><SnackBot ref={bot} id={id} talks /></div></div>
      <div className={css.low} data-n="4" data-kind="bounce">{(['red', 'yellow', 'blue'] as const).map((c, k) => (
        <button key={c} type="button" className={css.it} aria-label="공" onPointerDown={(e) => {
          sfx.boing(); const el = e.currentTarget.firstElementChild, h = 160 + Math.random() * 160, x = (Math.random() - 0.5) * 80
          el?.animate?.([{ transform: 'none' }, { transform: `translate(${x}px,${-h}px) rotate(160deg)`, easing: 'ease-in' }, { transform: 'translate(0,0) rotate(360deg) scale(1.1,.85)' }, { transform: 'translateY(-40px)' }, { transform: 'none' }], 1100)
          if (++n.current % 4 === 0) void bot.current?.act('catch')
        }}><span className={css.in}><span className={css.ball} style={{ animationDelay: k * 0.2 + 's' }}><Ball color={c} /></span></span></button>))}</div>
      <BigWord word={word} />
    </div>
  )
}
