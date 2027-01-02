import { enOf } from '../../shared/spell'
import { animal } from './lines'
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
/** 보기 그림 밑 영어 글자 */
function OptView({ o }: { o: Q['opts'][number] }) {
  const l = o.look, w = o.say.replace(/[.!]$/, ''), en = l.t === 'pal' ? animal(l.id).en : l.t === 'pic' ? (/^[a-z ]+$/i.test(w) ? w.toLowerCase() : enOf(w)) : undefined
  return en ? <span className={css.cap}><LookView l={l} /><b lang="en" style={{ ['--n' as string]: Math.max(6, en.length) }}>{en}</b></span> : <LookView l={l} />
}
/** 물건은 다섯 개씩 한 줄. gone = 빼서 흐려진 것 */
const Food = ({ e, n, gone = 0, hit = 0 }: { e: string; n: number; gone?: number; /** 같이 풀기: 지금까지 센 것 */ hit?: number }) => <span className={css.food}>{Array.from({ length: n }, (_, k) => <span key={k} data-gone={k >= n - gone ? '' : undefined} data-hit={k < hit && k < n - gone ? '' : undefined}><Pic e={e} /></span>)}</span>
/** 아직 소문자가 낯설어서: 큰 글자 먼저, 작은 글자도 같이 */
export const Both = ({ s }: { s: string }) => <span className={css.both} lang="en"><span>{s.toUpperCase()}</span><span>{s}</span></span>
const Hole = ({ v }: { v?: string }) => <i className={css.hole} data-full={v ? '' : undefined}>{v ?? '?'}</i>
/** 형 방 이야기 셈: beat 0 = 처음 있는 것, 1 = 냠냠 먹음·더 옴, 2 = 지금 있는 것만. 수식은 보여 주지 않음 */
function Tale({ a, beat, hit }: { a: Extract<Ask, { t: 'sum' }>; beat: number; hit: number }) {
  const minus = a.op === '-', all = minus ? a.a : a.a + a.b, keep = minus ? a.a - a.b : a.a
  return <span className={css.tale} data-tale={beat}><span className={css.fruits}>{Array.from({ length: all }, (_, k) => { const x = k >= keep; return <span key={k} style={{ ['--k' as string]: k - keep }} data-hide={x && (minus ? beat >= 2 : beat < 1) ? '' : undefined} data-eat={x && minus && beat === 1 ? '' : undefined} data-come={x && !minus && beat === 1 ? '' : undefined} data-hit={k < hit ? '' : undefined}><Pic e={a.e} /></span> })}</span><p>{a.tale![beat]}</p></span>
}
function AskView({ a, fill, help, hit = 0, beat = 2 }: { a: Ask; fill?: string; help: boolean; hit?: number; beat?: number }) {
  if (a.t === 'sum' && a.tale) return <Tale a={a} beat={beat} hit={hit} />
  if (a.t === 'name') return <>{a.look && <span className={css.askPic}><LookView l={a.look} /></span>}<Both s={a.s.replace(/!$/, '').toLowerCase()} /></>
  if (a.t === 'text') return <>{a.look && <span className={a.look.t === 'abc' ? css.askAbc : css.askPic}><LookView l={a.look} /></span>}{/[가-힣]/.test(a.s) ? <span className={css.sen}>{a.s}</span> : <span className={css.sen} lang="en">{a.s}<small>{a.s.toUpperCase()}</small></span>}</>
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
            aria-label={o.say.replace(/[.!]$/, '')} onTap={() => onPick(k)}><OptView o={o} /></Tap>
        ))}
      </div>
    </div>
  )
}
/** 31번 (형 방): 말이 끝나야 밝아지고, 틀려도 빼지 않고 자리를 섞음. together = 정답 한 장만 크게 */
export function FairPanel({ q, order, ready, help, right, together, hit, beat, onPick }: { q: Q; order: number[]; ready: boolean; /** 이야기 셈의 몇째 마디 */ beat?: number; help: boolean; right: boolean; together: boolean; hit: number; onPick: (k: number) => void }) {
  return (
    <div className={css.panel} data-right={right ? '' : undefined} data-together={together ? '' : undefined}>
      <div className={css.ask} data-kind={q.ask.t}><AskView a={q.ask} help={help} hit={hit} beat={beat} fill={right ? q.opts[q.ok].v : undefined} /></div>
      <div className={css.opts + (together ? ' ' + css.one : '')}>
        {(together ? [q.ok] : order).map((k) => { const o = q.opts[k]; return (
          <Tap key={k} className={css.opt} data-v={o.v} data-wait={ready || right ? undefined : ''} data-ok={!right && k === q.ok ? '' : undefined} data-hint={together && ready ? '' : undefined} data-yes={right && k === q.ok ? '' : undefined}
            aria-label={o.say.replace(/[.!]$/, '')} onTap={() => onPick(k)}><OptView o={o} /></Tap>) })}
      </div>
    </div>
  )
}
/** 달리는 동안 아래에 남는 방금 맞힌 것 */
export const Done = ({ q }: { q: Q | null }) => <div className={css.panel} data-done="">{q && <div className={css.ask} data-kind={q.done.length > 12 ? 'text' : 'done'}>{q.pic && <span className={css.askPic}><LookView l={q.pic} /></span>}{q.word ? <Both s={q.done} /> : <span className={q.done.length > 12 ? css.sen : ''} lang="en">{q.done}</span>}</div>}</div>
