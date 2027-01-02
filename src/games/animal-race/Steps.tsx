import { useEffect, useRef, useState } from 'react'
import { ListenButton } from '../../shared/ListenButton'
import { Tap } from '../../shared/Tap'
import { sfx } from '../../shared/sfx'
import { useHelp, warm } from '../snack-bots/talk'
import { hush, talk } from './say'
import { N, type Say } from './lines'
import css from './race.module.css'

/* 마지막 수 징검다리. 2027-01-02 부모: 「찾아서 누르는 것 말고 원·투·쓰리 차례대로 열까지 누르게」
   이어달리기 = 1 → 10, 로봇 = 5 → 1. 수가 차례대로 놓여 있고 지금 누를 수만 커져서 통통. 지난 수는 노랗게 꺼짐
   빨리 눌러도 하나도 버리지 않고, 수는 하나씩 끝까지 말함. 누르면 나가므로 늘 2점 */
export const countTo = (dir: 1 | -1) => (dir > 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [5, 4, 3, 2, 1])
type P = { dir: 1 | -1; intro: Say; /** live = 지금까지로 치는 점수 */ onHop: (n: number, live: number) => void; onDone: (pts: number) => void }
export function Steps({ dir, intro, onHop, onDone }: P) {
  const [nums] = useState(() => countTo(dir)), [k, setK] = useState(0), on = useRef(true), st = useRef({ k: 0, said: 0, run: false })
  const live = () => on.current, done = k >= nums.length
  useEffect(() => {
    on.current = true; warm([intro, ...nums.map((n) => [N(n) + '!', 'en'] as Say)]); void talk([intro], live)
    return () => { on.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const go = async () => {
    const s = st.current; if (s.run) return
    s.run = true
    while (on.current && s.said < s.k) { const n = nums[s.said++]; onHop(n, (2 * s.said) / nums.length); await talk([[N(n) + '!', 'en']], live, s.said === 1) }
    s.run = false
    if (on.current && s.said >= nums.length) { await hush(350); if (on.current) onDone(2) }
  }
  const pick = (v: number) => {
    const s = st.current, want = nums[s.k]
    if (want === undefined || (nums.indexOf(v) < s.k)) return
    if (v !== want) { sfx.tong(); if (!s.run) void talk([[N(want) + '!', 'en']], live, true); return }
    sfx.pop(); s.k++; setK(s.k); void go()
  }
  const again = (press = true) => { const s = st.current; if (!s.run && !done) void talk([[N(nums[s.k]) + '!', 'en']], live, press) }
  useHelp(8, String(k), !done, () => again(false))
  return (
    <>
      <div className={css.panel} data-steps={k}>
        <div className={css.count10} data-n={nums.length}>
          {nums.map((n, i) => <Tap key={n} className={css.num} data-v={n} data-on={i < k ? '' : undefined} data-now={i === k ? '' : undefined} data-ok={i === k ? '' : undefined} aria-label={N(n)} onTap={() => pick(n)}>{n}</Tap>)}
        </div>
      </div>
      <ListenButton onTap={() => again()} />
    </>
  )
}
