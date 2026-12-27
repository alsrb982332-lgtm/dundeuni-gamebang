import type { ReactNode } from 'react'
import { Dundeuni } from '../../shared/Dundeuni'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { koLine, nameOf, slotOf, spotFor, askParts, type DunState, type Rel, type Tag } from './asks'
import type { Scene } from './logic'
import { StickerArt, type ArtCtx } from './StickerArt'
import css from './dohwaji.module.css'

/* 21차 4-2: 「든든이 부탁」 띠 — 든든이(누르면 다시 듣기) + 그림으로 본 부탁 + 그만. 글자를 몰라도 되게 그림이 먼저 */
const REL: Record<Rel, string> = { side: '↔️', up: '⬆️', down: '⬇️', front: '👇', back: '👆', between: '↔️' }
const TAG: Record<Tag, string> = { sky: '☁️', wheel: '🛞', animal: '🐾', water: '🌊', plant: '🌱', person: '🧑' }
export function AskRow({ d, ctx, count, onAgain, onStop, onWord }: { d: DunState; ctx: ArtCtx; count: number; onAgain: () => void; onStop?: () => void; onWord: (w: string) => void }) {
  const r = d.a.rule
  const S = ({ id, z = 1 }: { id: string; z?: number }) => <svg viewBox="-30 -20 260 230" style={z === 1 ? undefined : { transform: `scale(${z})` }}><StickerArt id={id} ctx={ctx} /></svg>
  const Q = <Pic e="❓" className={css.askMark} />
  let pics: ReactNode
  switch (r.k) {
    case 'rel': pics = r.b ? <><S id={r.a} /><S id={r.m} /><S id={r.b} /></> : r.r === 'up' ? <span className={css.askStack}><S id={r.m} /><S id={r.a} /></span> : r.r === 'down' ? <span className={css.askStack}><S id={r.a} /><S id={r.m} /></span> : <><S id={r.m} /><Pic e={REL[r.r]} className={css.askMark} /><S id={r.a} /></>; break
    case 'num': pics = <><S id={r.m} /><b className={css.askNum}>{r.n + (r.more && d.step ? 1 : 0)}</b><Dots n={r.n + (r.more && d.step ? 1 : 0)} on={count} /></>; break
    case 'pair': pics = <>{r.a === 'animals' ? <Pic e="🐾" className={css.askMark} /> : <S id={r.a} />}<b className={css.askNum}>＋</b><S id={r.m} /></>; break
    case 'adj': pics = <><S id={r.big} z={1.15} /><S id={r.small} z={0.55} /></>; break
    case 'sort': pics = <><Pic e={TAG[d.step && r.then ? r.then : r.by]} className={css.askMark} /><Dots n={r.n} on={count} /></>; break
    case 'pattern': pics = <>{Array.from({ length: Math.min(4, r.show) }, (_, i) => <S key={i} id={r.p[(i + Math.max(0, r.show - 4)) % r.p.length]} />)}{Q}</>; break
    case 'cause': pics = <>{r.weather && <Pic e={r.weather === 'snow' ? '❄️' : '🌧️'} className={css.askMark} />}<S id={r.who} />{Q}</>; break
    case 'label': { const l = [nameOf(r.a), r.x]; if (r.a.length % 2) l.reverse(); pics = <><S id={r.a} />{l.map((w) => <Tap key={w} data-opt="" className={css.askWord + (d.miss >= 2 && w === nameOf(r.a) ? ' ' + css.askGlow : '')} onTap={() => onWord(w)}>{w}</Tap>)}</>; break }
    case 'split': pics = <>{r.items.map((id) => <S key={id} id={id} />)}</>; break
    case 'grow': pics = <><b className={css.askNum}>1</b><b className={css.askNum}>2</b>{Q}</>; break
    default: pics = <><Pic e="🐾" className={css.askMark} />{Q}</>
  }
  return (
    <div className={css.askRow}>
      <Tap className={css.askMain} aria-label="든든이 부탁 다시 듣기" onTap={onAgain}><Dundeuni face="joy" className={css.askDun} /></Tap>
      <span className={css.askBody}>
        <span className={css.askPics}>{pics}</span>
        <span className={css.askText} lang={d.a.en ? 'en' : undefined}>{d.a.en ? askParts(d.a)[0][0] : d.step && d.a.line2 ? d.a.line2 : koLine(d.a)}</span>
      </span>
      {onStop && <Tap className={css.missionX} aria-label="부탁 그만" onTap={onStop}><Pic e="✖️" className={css.askX} /></Tap>}
    </div>
  )
}
const Dots = ({ n, on }: { n: number; on: number }) => <span className={css.askCount}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < on ? css.on : ''} />)}</span>

/** 도화지 위 덧그림: 이어 붙일 자리 · 나누는 줄 · (두 번 빗나가면) 놓을 곳 반짝 */
export function AskOver({ d, sc }: { d: DunState; sc: Scene }) {
  const r = d.a.rule
  const slot = r.k === 'pattern' ? slotOf(r, sc) : r.k === 'grow' ? { x: 1230, y: 640 } : null
  const p = d.miss >= 2 && r.k !== 'pattern' && r.k !== 'grow' ? spotFor(d, sc) : null
  return (
    <g pointerEvents="none">
      {r.k === 'split' && r.by === 'size' && <g><path d="M800 600 V980" stroke="#fff" strokeWidth="10" strokeDasharray="26 22" strokeLinecap="round" /><circle cx="110" cy="560" r="66" fill="#fff" opacity=".75" /><circle cx="110" cy="560" r="46" fill="#F7A541" /><circle cx="1490" cy="560" r="66" fill="#fff" opacity=".75" /><circle cx="1490" cy="560" r="18" fill="#F7A541" /></g>}
      {slot && <g className={css.spot}><rect x={slot.x - (r.k === 'grow' ? 210 : 95)} y={slot.y - 200} width={r.k === 'grow' ? 420 : 190} height={220} rx={34} fill="#fff" opacity=".55" /><rect x={slot.x - (r.k === 'grow' ? 210 : 95)} y={slot.y - 200} width={r.k === 'grow' ? 420 : 190} height={220} rx={34} fill="none" stroke="#FFCB2F" strokeWidth="10" strokeDasharray="24 18" /></g>}
      {p && <g className={css.spot}><ellipse cx={p.x} cy={p.y - 10} rx="86" ry="44" fill="#FFF3B0" opacity=".85" /><ellipse cx={p.x} cy={p.y - 10} rx="86" ry="44" fill="none" stroke="#FFCB2F" strokeWidth="10" /></g>}
    </g>
  )
}
