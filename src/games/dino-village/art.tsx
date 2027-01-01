import { useId } from 'react'
import { aspectOf } from '../../shared/actor/moves'
import { dinoImg } from '../../shared/myDino'
import type { Part } from './rules'

/* 29번: 발자국(옛 공룡나라 「발자국 주인」의 그림 그대로) · 공룡 그림에서 한 곳만 밝게 */
export type Print = 'sharp3' | 'blunt3' | 'round' | 'hoof'
/** 공룡마다의 발자국 모양 — 32번: 두 가지로 묶음 (세 발가락 · 둥근 발) */
export const PRINT: Record<number, Print> = { 50: 'sharp3', 98: 'sharp3', 80: 'sharp3', 71: 'round', 77: 'round', 26: 'round' }
const F = { fill: '#8A5E3B', stroke: '#6B4529', strokeWidth: 2.5, strokeLinejoin: 'round' } as const
export function FootPrint({ kind, className }: { kind: Print; className?: string }) {
  const g = kind === 'sharp3' ? <><ellipse cx="50" cy="84" rx="20" ry="22" {...F} /><path d="M42 72 Q46 22 50 6 Q54 22 58 72 Z" {...F} /><path d="M38 78 Q20 46 12 26 Q30 40 48 70 Z" {...F} /><path d="M62 78 Q80 46 88 26 Q70 40 52 70 Z" {...F} /></>
    : kind === 'blunt3' ? <><ellipse cx="50" cy="84" rx="25" ry="24" {...F} /><ellipse cx="50" cy="42" rx="11" ry="21" {...F} /><ellipse cx="25" cy="54" rx="10" ry="18" transform="rotate(-32 25 54)" {...F} /><ellipse cx="75" cy="54" rx="10" ry="18" transform="rotate(32 75 54)" {...F} /></>
      : kind === 'round' ? <><ellipse cx="50" cy="68" rx="40" ry="46" {...F} /><circle cx="28" cy="26" r="7" {...F} /><circle cx="50" cy="18" r="7" {...F} /><circle cx="72" cy="26" r="7" {...F} /></>
        : <><ellipse cx="50" cy="78" rx="33" ry="30" {...F} />{[[22, 46, -25], [39, 36, -8], [61, 36, 8], [78, 46, 25]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="12" transform={`rotate(${r} ${x} ${y})`} {...F} />)}</>
  return <svg viewBox="0 0 100 120" className={className} data-raw="" aria-hidden="true">{g}</svg>
}

/* 그림에서 그 자리 (가로·세로 백분율, 다각형) — 사람이 그림을 보고 잰 값 */
type Poly = [number, number][]
const AREA: Record<number, Record<Part, Poly>> = {
  31: { head: [[73, 0], [100, 0], [100, 18], [84, 18], [73, 13]], neck: [[75, 14], [84, 20], [84, 45], [78, 62], [71, 70], [62, 56], [70, 42], [72, 24]], body: [[28, 62], [44, 54], [62, 55], [72, 68], [70, 80], [50, 82], [30, 80]], tail: [[0, 70], [10, 73], [22, 78], [30, 70], [30, 86], [16, 88], [0, 78]], leg: [[29, 79], [76, 79], [76, 100], [29, 100]] },
  101: { head: [[83, 0], [100, 0], [100, 21], [86, 20], [82, 12]], neck: [[83, 10], [88, 20], [80, 30], [70, 50], [66, 58], [60, 42], [70, 26]], body: [[33, 52], [44, 39], [60, 41], [68, 56], [66, 70], [48, 73], [34, 70]], tail: [[0, 55], [14, 62], [32, 58], [34, 73], [18, 74], [0, 64]], leg: [[34, 70], [68, 70], [68, 100], [34, 100]] },
  26: { head: [[73, 0], [100, 0], [100, 17], [85, 17], [73, 13]], neck: [[75, 13], [85, 18], [81, 42], [73, 62], [58, 50], [68, 34], [72, 20]], body: [[14, 68], [30, 54], [50, 46], [66, 52], [73, 66], [70, 78], [44, 82], [20, 78]], tail: [[0, 69], [9, 73], [16, 68], [22, 79], [12, 83], [0, 76]], leg: [[21, 77], [78, 74], [78, 100], [21, 100]] },
}
const D = (p: Poly, h: number) => 'M' + p.map(([x, y]) => `${x} ${(y / 100) * h}`).join('L') + 'Z'
/** 공룡 그림 — lit 의 자리만 밝고 나머지는 흐림 */
export function PartPic({ no, lit, ghost = 0.22, className }: { no: number; lit: Part[]; ghost?: number; className?: string }) {
  const id = useId().replace(/\W/g, ''), h = 100 / aspectOf(`dino:${no}`), src = dinoImg(no), A = AREA[no]
  return (
    <svg viewBox={`0 0 100 ${h}`} className={className} data-raw="" aria-hidden="true">
      <clipPath id={id}>{lit.map((p) => <path key={p} d={D(A[p], h)} />)}</clipPath>
      <image href={src} width="100" height={h} opacity={ghost} />
      <g clipPath={`url(#${id})`}><image href={src} width="100" height={h} /></g>
    </svg>
  )
}
/** 그 조각만 크게 잘라서 (4단계: 크고 작은 것 견주기 — 꼬리·목은 길이만, 나머지는 통째로) */
export function PartCrop({ no, part, big = true, className }: { no: number; part: Part; big?: boolean; className?: string }) {
  const id = useId().replace(/\W/g, ''), h = 100 / aspectOf(`dino:${no}`), P = AREA[no][part], xs = P.map(([x]) => x), ys = P.map(([, y]) => (y / 100) * h)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, hh = y1 - y0, z = Math.max(w, hh), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const sx = big ? 1 : part === 'neck' ? 0.85 : 0.5, sy = big ? 1 : part === 'tail' ? 0.85 : 0.5
  return (
    <svg viewBox={`${cx - z / 2} ${cy - z / 2} ${z} ${z}`} className={className} data-raw="" aria-hidden="true">
      <clipPath id={id}><path d={D(P, h)} /></clipPath>
      <g transform={`translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`}><g clipPath={`url(#${id})`}><image href={dinoImg(no)} width="100" height={h} /></g></g>
    </svg>
  )
}
