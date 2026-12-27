import { Pic } from '../../shared/art/Pic'
import type { ReactNode } from 'react'
import type { HouseId } from './store'

/* 13번 B 한글 마을 집 그림 — 오리지널 SVG (게임방 그림체: 파스텔 + 굵은 테두리 + 하얀 반짝이), viewBox 0 0 100 100 */
const O = '#3B3651'
const S = { stroke: O, strokeWidth: 3.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const Shine = ({ x, y }: { x: number; y: number }) => <ellipse cx={x} cy={y} rx={5} ry={2.5} fill="#fff" opacity=".65" transform={`rotate(-25 ${x} ${y})`} />
const Txt = ({ x, y, s = 22, c = O, children }: { x: number; y: number; s?: number; c?: string; children: ReactNode }) => <text x={x} y={y} fontSize={s} textAnchor="middle" fill={c} fontFamily="Jua, sans-serif">{children}</text>

const ART: Record<HouseId, () => ReactNode> = {
  write: () => <>
    <path d="M14 48 L50 14 L86 48 Z" fill="#7FB5E8" {...S} />
    <rect x="20" y="46" width="60" height="44" rx="6" fill="#FFF4D6" {...S} />
    <rect x="42" y="64" width="16" height="26" rx="4" fill="#C98F5B" {...S} />
    <g transform="rotate(35 70 30)"><rect x="64" y="8" width="12" height="40" rx="3" fill="#FFD66B" {...S} /><path d="M64 48 L70 60 L76 48 Z" fill="#F3D2A9" {...S} /><rect x="64" y="8" width="12" height="7" fill="#F28B82" {...S} /></g>
    <Txt x={31} y={64} s={16}>ㄱ</Txt><Shine x={30} y={36} />
  </>,
  market: () => <>
    <rect x="16" y="44" width="68" height="44" rx="6" fill="#FFF4D6" {...S} />
    <path d="M10 44 L18 22 H82 L90 44 Z" fill="#F7A8B8" {...S} />
    <path d="M27 22 L23 44 M44 22 L42 44 M56 22 L58 44 M73 22 L77 44" stroke={O} strokeWidth="3" />
    <path d="M10 44 q8.5 10 17 0 q8.5 10 17 0 q8.5 10 17 0 q8.5 10 17 0" fill="#FFE27A" {...S} />
    <circle cx="34" cy="74" r="9" fill="#F47C7C" {...S} /><circle cx="54" cy="76" r="8" fill="#FFD66B" {...S} /><circle cx="70" cy="74" r="8" fill="#9CCB7E" {...S} />
    <Shine x={31} y={70} />
  </>,
  expr: () => <>
    <path d="M18 88 L30 28 M62 88 L74 28 M24 30 H80" fill="none" {...S} strokeWidth={5} />
    <path d="M40 30 V62 M56 30 V62" stroke={O} strokeWidth="2.5" />
    <rect x="34" y="62" width="28" height="7" rx="3" fill="#F2B84B" {...S} />
    <path d="M56 8 h32 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-20 l-8 7 v-7 h-4 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6z" fill="#fff" {...S} />
    <Txt x={72} y={26} s={13}>쿵쿵</Txt>
    <circle cx="20" cy="18" r="9" fill="#F7A8B8" {...S} /><path d="M20 27 v10" stroke={O} strokeWidth="2" />
  </>,
  factory: () => <>
    <rect x="62" y="12" width="14" height="34" fill="#C7C2D9" {...S} />
    <path d="M12 88 V44 L32 32 V44 L52 32 V44 L72 32 V44 H88 V88 Z" fill="#9CCFDA" {...S} />
    <rect x="22" y="58" width="22" height="22" rx="4" fill="#7FB5E8" {...S} /><Txt x={33} y={76} s={18} c="#fff">ㄱ</Txt>
    <rect x="56" y="58" width="22" height="22" rx="4" fill="#F9A45C" {...S} /><Txt x={67} y={76} s={18} c="#fff">ㅏ</Txt>
    <circle cx="70" cy="8" r="5" fill="#fff" {...S} strokeWidth={2} /><circle cx="80" cy="4" r="3.5" fill="#fff" {...S} strokeWidth={2} />
  </>,
  bridge: () => <>
    <path d="M4 76 q12 -6 24 0 t24 0 t24 0 t24 0 V96 H4 Z" fill="#8FD0F2" {...S} />
    <path d="M10 58 Q50 26 90 58" fill="none" stroke="#C98F5B" strokeWidth="8" strokeLinecap="round" />
    <path d="M10 58 Q50 26 90 58" fill="none" stroke={O} strokeWidth="2.5" />
    {[22, 36, 50, 64, 78].map((x, i) => <rect key={x} x={x - 5} y={[48, 40, 37, 40, 48][i]} width="10" height="12" rx="2" fill="#F3D2A9" {...S} strokeWidth={2.5} />)}
    <path d="M10 58 V76 M90 58 V76" stroke={O} strokeWidth="3.5" />
    <Txt x={50} y={26} s={18}>곰</Txt>
  </>,
  train: () => <>
    <rect x="8" y="34" width="30" height="36" rx="6" fill="#F47C7C" {...S} />
    <rect x="14" y="40" width="18" height="12" rx="3" fill="#E6F7FF" {...S} strokeWidth={2.5} />
    <rect x="16" y="20" width="10" height="14" rx="2" fill="#5A5670" {...S} />
    <rect x="42" y="42" width="24" height="28" rx="5" fill="#FFE27A" {...S} /><Txt x={54} y={63} s={14}>토끼</Txt>
    <rect x="70" y="42" width="24" height="28" rx="5" fill="#9CCB7E" {...S} /><Txt x={82} y={63} s={13}>뛰어</Txt>
    {[18, 34, 54, 82].map((x) => <circle key={x} cx={x} cy="76" r="7" fill="#5A5670" {...S} />)}
    <path d="M4 86 H96" stroke={O} strokeWidth="3" />
  </>,
  errand: () => ART.market(),
  pond: () => <>
    <ellipse cx="50" cy="66" rx="42" ry="22" fill="#8FD0F2" {...S} />
    <ellipse cx="34" cy="64" rx="14" ry="7" fill="#7CC47F" {...S} />
    <path d="M34 64 L46 60" stroke={O} strokeWidth="2.5" />
    <ellipse cx="66" cy="72" rx="12" ry="6" fill="#7CC47F" {...S} />
    <circle cx="66" cy="54" r="12" fill="#9CCB7E" {...S} />
    <circle cx="61" cy="45" r="5" fill="#fff" {...S} strokeWidth={2.5} /><circle cx="71" cy="45" r="5" fill="#fff" {...S} strokeWidth={2.5} />
    <circle cx="61" cy="46" r="2" fill={O} /><circle cx="71" cy="46" r="2" fill={O} />
    <path d="M60 58 q6 4 12 0" fill="none" stroke={O} strokeWidth="2.5" />
    <Txt x={24} y={32} s={20}>?</Txt><Txt x={82} y={26} s={16}>가</Txt>
  </>,
}
/* 14차 E-3: 형 방 = Fluent 그림 (코드로 그린 집 대신) */
const PIC: Record<HouseId, string> = { write: '✏️', market: '🧺', expr: '🎈', factory: '🏭', bridge: '🪵', train: '🚂', pond: '🐸', errand: '🛍️' }
export const HouseArt = ({ id, className }: { id: HouseId; className?: string }) => (
  <Pic e={PIC[id]} className={className} fallback={<svg viewBox="0 0 100 100" className={className} aria-hidden="true">{ART[id]()}</svg>} />
)
