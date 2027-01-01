import type { ReactNode } from 'react'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import type { Ask, Look, Q } from './quiz'
import css from './race.module.css'

/* 27번: 문 앞 문제 카드와 보기 4개 */
export function LookView({ l }: { l: Look }): ReactNode {
  if (l.t === 'pal') return <PalPic id={l.id} className={css.art} />
  if (l.t === 'pic') return <span className={css.emo}><Pic e={l.e} /></span>
  if (l.t === 'txt') return <b className={css.big}>{l.s}</b>
  if (l.t === 'many') return <span className={css.mini} data-n={l.n}>{Array.from({ length: l.n }, (_, k) => <PalPic key={k} id={l.id} />)}</span>
  return <span className={css.mini} data-n="f"><PalPic id={l.b} /><PalPic id={l.a} /><i><Pic e="🏁" /></i></span>
}
/** 물건은 다섯 개씩 한 줄 */
const Food = ({ e, n }: { e: string; n: number }) => <span className={css.food} data-two={n > 5 ? '' : undefined}>{Array.from({ length: n }, (_, k) => <Pic key={k} e={e} />)}</span>
const Hole = ({ v }: { v?: string }) => <i className={css.hole} data-full={v ? '' : undefined}>{v ?? '?'}</i>
function AskView({ a, fill }: { a: Ask; fill?: string }) {
  if (a.t === 'ear') return <><Pic e="👂" className={css.ear} /><Hole v={fill} /></>
  if (a.t === 'text') return <span className={css.sen} lang="en">{a.s}</span>
  if (a.t === 'word') return <><span className={css.askPic}><LookView l={a.look} /></span><span lang="en">{a.before}<Hole v={fill} />{a.after}</span></>
  if (a.t === 'seq') return <span className={css.seq}>{a.l.map((n, k) => (n === null ? <Hole key={k} v={fill} /> : <span key={k}>{n}</span>))}</span>
  if (a.make) return <><Food e={a.e} n={a.a} /><span>+</span><Hole v={fill} /><span>= {a.make}</span></>
  return <><Food e={a.e} n={a.a} />{a.b !== undefined && <><span>+</span><Food e={a.e} n={a.b} /></>}</>
}
export function Panel({ q, off, hint, right, onPick }: { q: Q; off: Set<number>; hint: boolean; right: boolean; onPick: (k: number) => void }) {
  return (
    <div className={css.panel} data-right={right ? '' : undefined}>
      <div className={css.ask} data-kind={q.ask.t}><AskView a={q.ask} fill={right ? (q.ask.t === 'ear' ? q.done : q.opts[q.ok].v) : undefined} /></div>
      <div className={css.opts}>
        {q.opts.map((o, k) => (
          <Tap key={k} className={css.opt} data-paced="" data-v={o.v} data-ok={!right && k === q.ok ? '' : undefined} data-off={off.has(k) ? '' : undefined} data-hint={hint && k === q.ok && !right ? '' : undefined} data-yes={right && k === q.ok ? '' : undefined}
            aria-label={o.say.replace(/[.!]$/, '')} onTap={() => onPick(k)}><LookView l={o.look} /></Tap>
        ))}
      </div>
    </div>
  )
}
/** 달리는 동안 아래에 남는 방금 맞힌 것 */
export const Done = ({ q }: { q: Q | null }) => <div className={css.panel} data-done="">{q && <div className={css.ask} data-kind={q.done.length > 12 ? 'text' : 'done'}>{q.pic && <span className={css.askPic}><LookView l={q.pic} /></span>}<span className={q.done.length > 12 ? css.sen : ''} lang="en">{q.done}</span></div>}</div>
