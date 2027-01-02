import { animal } from '../animal-race/lines'
import type { ReactNode } from 'react'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { Ball, type BallColor } from '../../shared/art/characters/snackbots/SnackBot'
import { PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import type { Item, Look, Panel } from './rounds'
import css from './bots.module.css'

/* 26번: 놀이판 그림 조각 — 보기 · 5칸/10칸 틀 · 병(핀) · 사다리 · 색 섞는 통 */
/** 누르는 그림: 밑에 영어 글자도 */
export function ItemView({ i }: { i: Item }): ReactNode {
  const l = i.look
  if (l.t === 'pal') return <span className={css.pic} data-pal=""><PalPic id={l.id} className={css.palPic} /><b lang="en">{animal(l.id).en}</b></span>
  if (l.t === 'ball' && !l.text && i.word) return <><LookView l={l} /><b className={css.ballNm} lang="en">{i.word}</b></>
  const w = i.word ?? i.say.replace(/[.!]$/, '').toLowerCase()
  return <LookView l={l.t === 'pic' && !l.word && /^[a-z ]+$/.test(w) ? { ...l, word: w } : l} />
}
export function LookView({ l }: { l: Look }): ReactNode {
  if (l.t === 'ball') return <span className={css.ball} data-size={l.s}><Ball color={l.c} text={l.text} /></span>
  if (l.t === 'num') return <b className={css.num}>{l.n}</b>
  if (l.t === 'word') return <b className={css.word} lang="en" data-long={l.w.length > 5 ? '' : undefined}>{l.w}</b>
  if (l.t === 'btn') return <span className={css.act}><Pic e={l.e} /><b lang={l.lang}>{l.w}</b></span>
  if (l.t === 'frame') return <Frame size={5} a={l.n} c={l.c} small />
  if (l.t === 'pic') return <span className={css.pic}><Pic e={l.e} />{l.word && <b lang="en">{l.word}</b>}</span>
  if (l.t === 'pal') return <PalPic id={l.id} className={css.palPic} />
  return <span className={css.scn} data-n={l.n} data-size={l.s} data-mood={l.mood}>
    {l.c ? <Ball color={l.c} /> : Array.from({ length: l.n ?? 1 }, (_, k) => <Pic key={k} e={l.e!} />)}
    {l.mood && <i className={css.mood}><Pic e={l.mood === 'happy' ? '😊' : '😢'} /></i>}
  </span>
}
export function Frame({ size, a, b = 0, c = 'red', c2 = c, list, small, hit = 0 }: { /** 같이 풀기: 지금까지 센 빈칸 */ hit?: number; size: number; a: number; b?: number; c?: BallColor; c2?: BallColor; list?: BallColor[]; small?: boolean }) {
  return <div className={css.frame} data-size={size} data-small={small ? '' : undefined} data-have={a + b}>{Array.from({ length: size }, (_, k) => <span key={k} className={css.cell} data-hit={k >= a + b && k < a + b + hit ? '' : undefined}>{k < a ? <Ball color={c} /> : k < a + b ? <Ball color={list?.[k - a] ?? c2} /> : null}</span>)}</div>
}
/** 간식 병: 글자 없는 단순한 모양 */
export const Bottle = ({ k }: { k: number }) => {
  const c = ['#F6A5B8', '#8CC7F0', '#F9CF6B', '#A5D99A', '#C7AEEC'][k % 5]
  return <svg viewBox="0 0 60 92" aria-hidden="true" data-raw=""><path d="M19 15h22v7c0 5 13 8 13 21v34c0 8-5 12-13 12H19C11 89 6 85 6 77V43c0-13 13-16 13-21z" fill={c} /><path d="M6 46h48v26H6z" fill="#fff" opacity=".88" /><circle cx="30" cy="59" r="9" fill={c} /><rect x="15" y="3" width="30" height="14" rx="6" fill="#fff" stroke={c} strokeWidth="3" /><path d="M14 42c1-7 5-9 8-12" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".75" /></svg>
}
export function Pins({ p, rolled, side, seen, onPin }: { p: NonNullable<Panel['pins']>; rolled: boolean; side: number; seen: Set<number>; onPin: (k: number, down: boolean) => void }) {
  const all = Array.from({ length: p.total }, (_, k) => k)
  if (!rolled) return <div className={css.rack} data-total={p.total} data-side={side}>{all.map((k) => <span key={k} className={css.pin}><Bottle k={k} /></span>)}</div>
  const row = (list: number[], down: boolean) => <div className={css.group} data-down={down ? list.length : undefined} data-up={down ? undefined : list.length} data-many={list.length > 5 ? '' : undefined}>
    {list.map((k) => <Tap key={k} className={css.pin + (down ? ' ' + css.fell : '') + (seen.has(k) ? ' ' + css.seen : '')} data-pin="" aria-label={down ? '넘어진 병' : '선 병'} disabled={!down && p.curtain} onTap={() => onPin(k, down)}><Bottle k={k} /></Tap>)}
    {!down && p.curtain && <i className={css.cloud}><Pic e="☁️" /><Pic e="☁️" /></i>}
  </div>
  return <div className={css.rows}>{p.down > 0 && row(all.slice(0, p.down), true)}{p.total - p.down > 0 && row(all.slice(p.down), false)}</div>
}
export function Ladder({ n, at }: { n: number; at: number }) {
  return <div className={css.tree} data-steps={at}><Pic e="🌳" className={css.treePic} /><div className={css.ladder} style={{ ['--n' as string]: n }}><span className={css.top}><Ball color="red" /></span>{Array.from({ length: n }, (_, k) => <i key={k} className={n - k <= at ? css.on : ''} />)}</div></div>
}
export function Mixer({ got, out, swatch }: { got: BallColor[]; out?: BallColor; swatch?: BallColor }) {
  return <div className={css.mixer}>
    {out ? <span className={css.mixOut}><Ball color={out} /></span> : [0, 1].map((k) => <span key={k} className={css.slot}>{got[k] && <Ball color={got[k]} />}</span>)}
    {!out && swatch && <span className={css.want}><Ball color={swatch} /></span>}
  </div>
}
