import { useEffect, useRef, useState } from 'react'
import { ListenButton } from '../../shared/ListenButton'
import { Tap } from '../../shared/Tap'
import { points, reorder, startOf, stepOpts, STEPS, useListen } from '../../shared/fair'
import { shuffle } from '../../shared/storage'
import { sfx } from '../../shared/sfx'
import { useHelp, warm } from '../snack-bots/talk'
import { hush, talk } from './say'
import { N, type Say } from './lines'
import css from './race.module.css'

/* 31번 2-4·3-5: 마지막 수 징검다리 (이어달리기 = 앞으로, 로봇 = 거꾸로). 수를 알아야 나감
   모두 첫 번에 2점 · 한 번 틀리면 1점 · 그 밖 0점. 같은 돌에서 두 번 틀리거나 8초 조용하면 정답이 반짝 (틀린 것으로 셈) */
type P = { dir: 1 | -1; stage: number; intro: Say; /** live = 지금까지로 치는 점수 */ onStart: (n: number) => void; onHop: (n: number, live: number) => void; onSlip: (live: number) => void; onDone: (pts: number) => void }
export function Steps({ dir, stage, intro, onStart, onHop, onSlip, onDone }: P) {
  const [first] = useState(() => startOf(stage, dir)), [k, setK] = useState(0), [miss, setMiss] = useState(0), [glow, setGlow] = useState(false)
  const cur = first + dir * k, listen = useListen(), on = useRef(true), st = useRef({ miss: 0, here: 0, busy: false, step: 0 })
  const [order, setOrder] = useState(() => shuffle([0, 1, 2])), opts = stepOpts(cur, dir), done = k >= STEPS
  const ok = () => { const s = st.current.step; return () => on.current && st.current.step === s }
  const live = (k: number) => (points(st.current.miss) * k) / STEPS
  useEffect(() => {
    on.current = true; onStart(first)
    warm([intro, ...Array.from({ length: STEPS + 2 }, (_, i) => first + dir * i).filter((n) => n > 0).map((n) => [N(n) + '!', 'en'] as Say)])
    void listen.lock(talk([intro, [N(first) + '!', 'en']], ok()))
    return () => { on.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const slip = () => { const s = st.current; s.miss++; s.here++; setMiss(s.miss); onSlip(live(k)) }
  const pick = async (v: number) => {
    const s = st.current
    if (!listen.open() || s.busy || done) return
    listen.close(); s.step++
    const go = ok()
    if (v !== cur + dir) {
      slip(); sfx.tong()
      await talk([[N(v) + '!', 'en']], go, true)
      if (!go()) return
      if (s.here >= 2) setGlow(true)
      setOrder(reorder); void listen.lock(talk([[N(cur) + '!', 'en']], go)); return
    }
    sfx.pop(); s.here = 0; setGlow(false); setK(k + 1); setOrder(reorder); onHop(v, live(k + 1))
    const said = talk([[N(v) + '!', 'en']], go, true)
    if (k + 1 < STEPS) return void listen.lock(said)
    s.busy = true; await said; await hush(350); if (on.current) onDone(points(s.miss))
  }
  useHelp(8, `${k}-${miss}`, listen.ready && !glow && !done, (n) => { if (n !== 1 || st.current.busy) return; slip(); setGlow(true); void talk([[N(cur) + '!', 'en']], ok()) })
  return (
    <>
      <div className={css.panel} data-steps={k} data-cur={cur}>
        <div className={css.road} aria-hidden="true">{Array.from({ length: STEPS + 1 }, (_, i) => <span key={i} data-on={i <= k ? '' : undefined} data-now={i === k ? '' : undefined}>{i <= k ? first + dir * i : '?'}</span>)}</div>
        {!done && <div className={css.opts + ' ' + css.three}>
          {order.map((i) => { const v = opts[i], yes = v === cur + dir; return (
            <Tap key={i} className={css.opt} data-v={v} data-wait={listen.ready ? undefined : ''} data-ok={yes ? '' : undefined} data-hint={glow && yes ? '' : undefined} aria-label={N(v)} onTap={() => void pick(v)}><b className={css.big}>{v}</b></Tap>) })}
        </div>}
      </div>
      <ListenButton wiggle={glow} onTap={() => { const s = st.current; if (s.busy || done) return; const t = [[N(cur) + '!', 'en'] as Say]; if (listen.open()) void talk(t, ok(), true); else { s.step++; void listen.lock(talk([intro, ...t], ok(), true)) } }} />
    </>
  )
}
