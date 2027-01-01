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
  if (l.t === 'abc') return <b className={css.big} data-abc=""><span>{l.s.toUpperCase()}</span><span>{l.s}</span></b>
  return <b className={css.big}>{l.s}</b>
}
/** 물건은 다섯 개씩 한 줄. gone = 빼서 흐려진 것 */
const Food = ({ e, n, gone = 0, hit = 0 }: { e: string; n: number; gone?: number; /** 같이 풀기: 지금까지 센 것 */ hit?: number }) => <span className={css.food}>{Array.from({ length: n }, (_, k) => <span key={k} data-gone={k >= n - gone ? '' : undefined} data-hit={k < hit && k < n - gone ? '' : undefined}><Pic e={e} /></span>)}</span>
/** 아직 소문자가 낯설어서: 큰 글자 먼저, 작은 글자도 같이 */
export const Both = ({ s }: { s: string }) => <span className={css.both} lang="en"><span>{s.toUpperCase()}</span><span>{s}</span></span>
const Hole = ({ v }: { v?: string }) => <i className={css.hole} data-full={v ? '' : undefined}>{v ?? '?'}</i>
function AskView({ a, fill, help, hit = 0 }: { a: Ask; fill?: string; help: boolean; hit?: number }) {
  if (a.t === 'text') return <>{a.look && <span className={a.look.t === 'abc' ? css.askAbc : css.askPic}><LookView l={a.look} /></span>}<span className={css.sen} lang="en">{a.s}<small>{a.s.toUpperCase()}</small></span></>
  if (a.t === 'word') return <><span className={css.askPic}><LookView l={a.look} /></span><span className={css.both} lang="en"><span>{a.before.toUpperCase()}<Hole v={fill?.toUpperCase()} />{a.after.toUpperCase()}</span><span>{a.before}<Hole v={fill} />{a.after}</span></span></>
  return <span className={css.sumBox} data-help={help || a.story ? '' : undefined}><span className={css.sum}>{a.a} {a.op === '+' ? '+' : '−'} {a.b} = <Hole v={fill} /></span>{(help || a.story) && <span className={css.count} data-count="">{a.op === '+' ? <><Food e={a.e} n={a.a} hit={hit} /><Food e={a.e} n={a.b} hit={hit - a.a} /></> : <Food e={a.e} n={a.a} gone={a.b} hit={hit} />}</span>}</span>
}
export function Panel({ q, off, hint, help, right, onPick }: { q: Q; off: Set<number>; hint: boolean; /** 셀 수 있는 그림 */ help: boolean; right: boolean; onPick: (k: number) => void }) {
  return (
    <div className={css.panel} data-right={right ? '' : undefined}>
      <div className={css.ask} data-kind={q.ask.t}><AskView a={q.ask} help={help} fill={right ? (q.opts[q.ok].v) : undefined} /></div>
      <div className={css.opts}>
        {q.opts.map((o, k) => (
          <Tap key={k} className={css.opt} data-paced="" data-v={o.v} data-ok={!right && k === q.ok ? '' : undefined} data-off={off.has(k) ? '' : undefined} data-hint={hint && k === q.ok && !right ? '' : undefined} data-yes={right && k === q.ok ? '' : undefined}
            aria-label={o.say.replace(/[.!]$/, '')} onTap={() => onPick(k)}><LookView l={o.look} /></Tap>
        ))}
      </div>
    </div>
  )
}
/** 31번 (형 방): 말이 끝나야 밝아지고, 틀려도 빼지 않고 자리를 섞음. together = 정답 한 장만 크게 */
export function FairPanel({ q, order, ready, help, right, together, hit, onPick }: { q: Q; order: number[]; ready: boolean; help: boolean; right: boolean; together: boolean; hit: number; onPick: (k: number) => void }) {
  return (
    <div className={css.panel} data-right={right ? '' : undefined} data-together={together ? '' : undefined}>
      <div className={css.ask} data-kind={q.ask.t}><AskView a={q.ask} help={help} hit={hit} fill={right ? q.opts[q.ok].v : undefined} /></div>
      <div className={css.opts + (together ? ' ' + css.one : '')}>
        {(together ? [q.ok] : order).map((k) => { const o = q.opts[k]; return (
          <Tap key={k} className={css.opt} data-v={o.v} data-wait={ready || right ? undefined : ''} data-ok={!right && k === q.ok ? '' : undefined} data-hint={together && ready ? '' : undefined} data-yes={right && k === q.ok ? '' : undefined}
            aria-label={o.say.replace(/[.!]$/, '')} onTap={() => onPick(k)}><LookView l={o.look} /></Tap>) })}
      </div>
    </div>
  )
}
/** 달리는 동안 아래에 남는 방금 맞힌 것 */
export const Done = ({ q }: { q: Q | null }) => <div className={css.panel} data-done="">{q && <div className={css.ask} data-kind={q.done.length > 12 ? 'text' : 'done'}>{q.pic && <span className={css.askPic}><LookView l={q.pic} /></span>}{q.word ? <Both s={q.done} /> : <span className={q.done.length > 12 ? css.sen : ''} lang="en">{q.done}</span>}</div>}</div>
