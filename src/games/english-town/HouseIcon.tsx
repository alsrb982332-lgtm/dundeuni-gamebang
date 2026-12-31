import { Pic } from '../../shared/art/Pic'
import type { ReactNode } from 'react'
import { Eye as PEye } from '../../shared/art/parts'
import type { PlayId } from './progress'

/* 영어 마을 집 그림 (지도 · 오늘 갈 길) — 이모지 대신 오리지널 SVG
   게임방 그림체: 파스텔 색 + 굵은 남색 테두리(#3B3651) + 하얀 반짝이. viewBox 0 0 100 100 */

const O = '#3B3651'
const S = { stroke: O, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const Shine = ({ x, y, rx = 6, ry = 3 }: { x: number; y: number; rx?: number; ry?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity=".6" transform={`rotate(-25 ${x} ${y})`} />
const T = ({ x, y, size = 20, fill = O, children }: { x: number; y: number; size?: number; fill?: string; children: ReactNode }) =>
  <text x={x} y={y} fontSize={size} textAnchor="middle" fill={fill} fontFamily="Jua, sans-serif">{children}</text>

const ART: Record<PlayId, () => ReactNode> = {
  /* 동물 풍선 팡: 풍선 두 개 */
  balloon: () => <>
    <path d="M36 64 Q32 78 40 94 M64 58 Q70 76 62 94" fill="none" stroke="#7A7590" strokeWidth="2.5" />
    <ellipse cx="36" cy="40" rx="22" ry="26" fill="#FF9AA8" {...S} /><path d="M32 66 h8 l-4 6z" fill="#FF9AA8" {...S} strokeWidth={3} />
    <ellipse cx="64" cy="34" rx="20" ry="24" fill="#FFE27A" {...S} /><path d="M60 58 h8 l-4 6z" fill="#FFE27A" {...S} strokeWidth={3} />
    <Shine x={28} y={30} /><Shine x={57} y={25} />
  </>,
  /* 알파벳 기차: 작은 기관차 */
  train: () => <>
    <rect x="58" y="16" width="14" height="18" rx="3" fill="#F47C7C" {...S} />
    <rect x="12" y="30" width="34" height="36" rx="6" fill="#7CC9D8" {...S} />
    <rect x="18" y="36" width="22" height="14" rx="3" fill="#E6F7FF" {...S} strokeWidth={3} />
    <rect x="44" y="40" width="44" height="26" rx="8" fill="#7CC9D8" {...S} />
    <path d="M88 66 l6 10 h-14z" fill="#F2B84B" {...S} strokeWidth={3} />
    {[26, 52, 76].map((x) => <circle key={x} cx={x} cy="74" r="10" fill="#5A5670" {...S} />)}
    {[26, 52, 76].map((x) => <circle key={'i' + x} cx={x} cy="74" r="3.5" fill="#E3E7EF" />)}
    <T x={66} y={60} size={18} fill="#fff">A</T>
  </>,
  /* 든든이 심부름: 바구니 + 사과 */
  errand: () => <>
    <path d="M28 46 Q50 6 72 46" fill="none" stroke={O} strokeWidth="6" strokeLinecap="round" />
    <circle cx="42" cy="44" r="12" fill="#F47C7C" {...S} /><path d="M42 32 q2 -6 8 -6" fill="none" stroke="#5FA35A" strokeWidth="4" strokeLinecap="round" />
    <circle cx="60" cy="46" r="10" fill="#FFD54F" {...S} />
    <path d="M12 48 H88 L78 88 H22 Z" fill="#E9B56B" {...S} />
    <path d="M18 62 H82 M21 76 H79" fill="none" stroke={O} strokeWidth="3" />
  </>,
  /* 별 잇기: 점선으로 이은 별 */
  star: () => <>
    <path d="M14 80 L30 60 L22 40" fill="none" stroke="#9D8BE0" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" />
    {[[14, 80], [30, 60], [22, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#fff" stroke={O} strokeWidth="3" />)}
    <path d="M62 14 L70 34 L92 35 L75 49 L81 70 L62 58 L43 70 L49 49 L32 35 L54 34 Z" fill="#FFE27A" {...S} />
    <Shine x={56} y={34} />
  </>,
  /* 앵무새 따라쟁이: 앵무새 얼굴 + 말풍선 */
  parrot: () => <>
    <path d="M56 12 h32 a8 8 0 0 1 8 8 v14 a8 8 0 0 1 -8 8 h-18 l-8 8 v-8 h-6 a8 8 0 0 1 -8 -8 v-14 a8 8 0 0 1 8 -8z" fill="#fff" {...S} strokeWidth={3} />
    <T x={72} y={34} size={16}>Hi!</T>
    <path d="M24 34 Q20 18 32 22 Q34 12 42 22" fill="#FFD166" {...S} strokeWidth={3} />
    <circle cx="38" cy="58" r="26" fill="#F07C6C" {...S} />
    <PEye cx={44} cy={52} r={6} />
    <path d="M60 52 Q80 54 76 74 Q68 66 60 66 Z" fill="#FFD166" {...S} />
    <path d="M18 82 Q30 96 50 86" fill="#5DBB6B" {...S} strokeWidth={3} />
  </>,
  /* 그림책 도서관: 펼친 책 */
  library: () => <>
    <path d="M50 26 Q32 16 10 20 V78 Q32 74 50 84 Z" fill="#FFF6E0" {...S} />
    <path d="M50 26 Q68 16 90 20 V78 Q68 74 50 84 Z" fill="#FFF6E0" {...S} />
    <path d="M6 24 V84 Q30 80 50 90 Q70 80 94 84 V24" fill="none" stroke="#E8A07A" strokeWidth="5" strokeLinejoin="round" />
    <T x={30} y={58} size={22} fill="#E8735A">A</T>
    <circle cx="70" cy="48" r="10" fill="#FFD54F" {...S} strokeWidth={3} /><path d="M60 68 Q70 58 80 68" fill="none" stroke="#7CCB8A" strokeWidth="5" strokeLinecap="round" />
  </>,
  /* 자주 보는 단어: 낱말 카드 + 돋보기 */
  sight: () => <>
    <rect x="8" y="20" width="62" height="40" rx="10" fill="#fff" {...S} />
    <T x={39} y={48} size={22} fill="#2F7DE1">the</T>
    <path d="M70 76 L88 94" stroke="#A8744A" strokeWidth="9" strokeLinecap="round" />
    <circle cx="60" cy="64" r="18" fill="#E6F4FF" fillOpacity=".75" {...S} />
    <Shine x={54} y={57} />
  </>,
  /* 소리 합치기 공장: 공장 + 글자 블록 */
  blend: () => <>
    <rect x="66" y="12" width="12" height="26" fill="#C9CEDA" {...S} />
    <path d="M10 88 V44 L30 32 V44 L50 32 V44 L70 32 V38 H86 V88 Z" fill="#B59BE0" {...S} />
    {[['c', 14, '#FF9AA8'], ['a', 38, '#FFE27A'], ['t', 62, '#9ED98F']].map(([l, x, c]) => <g key={l as string}><rect x={x as number} y="58" width="22" height="22" rx="4" fill={c as string} {...S} strokeWidth={3} /><T x={(x as number) + 11} y={75} size={17}>{l}</T></g>)}
    <circle cx="74" cy="6" r="5" fill="#fff" stroke="#C9CEDA" strokeWidth="2" />
  </>,
  /* 든든이 전화 놀이: 옛날 전화기 */
  talk: () => <>
    <path d="M20 30 Q50 12 80 30 L74 42 H60 L58 34 H42 L40 42 H26 Z" fill="#F49AC1" {...S} />
    <path d="M30 46 H70 L80 86 H20 Z" fill="#F49AC1" {...S} />
    <circle cx="50" cy="66" r="13" fill="#fff" {...S} strokeWidth={3} />
    <circle cx="50" cy="66" r="4" fill={O} />
    <path d="M86 18 q6 6 0 12 M92 12 q12 12 0 24" fill="none" stroke="#F49AC1" strokeWidth="4" strokeLinecap="round" />
  </>,
  /* 든든이 노래방: 마이크 + 음표 */
  song: () => <>
    <path d="M44 60 L30 90" stroke="#5A5670" strokeWidth="8" strokeLinecap="round" />
    <circle cx="52" cy="40" r="22" fill="#C9CEDA" {...S} />
    <path d="M36 30 H68 M34 42 H70 M38 54 H66" stroke="#A3A9B8" strokeWidth="3" />
    <path d="M74 20 V44" stroke={O} strokeWidth="4" /><ellipse cx="70" cy="46" rx="7" ry="5" fill="#F2B84B" {...S} strokeWidth={3} />
    <path d="M74 20 L86 16 V26 L74 30" fill={O} />
    <Shine x={44} y={30} />
  </>,
  /* 13번 D 스펠링 가게: 차양 + 글자 타일 c a t */
  spell: () => <>
    <path d="M8 30 H92 L86 44 H14 Z" fill="#F49AC1" {...S} />
    <path d="M22 30 L20 44 M36 30 L35 44 M50 30 V44 M64 30 L65 44 M78 30 L80 44" stroke="#fff" strokeWidth="4" />
    <rect x="10" y="52" width="24" height="26" rx="6" fill="#FFE27A" {...S} /><rect x="38" y="52" width="24" height="26" rx="6" fill="#FFE27A" {...S} /><rect x="66" y="52" width="24" height="26" rx="6" fill="#FFE27A" {...S} />
    <T x={22} y={72} size={20}>c</T><T x={50} y={72} size={20}>a</T><T x={78} y={72} size={20}>t</T>
  </>,
  /* 파닉스 2단계: sh 블록 두 개가 붙음 */
  plus: () => <>
    <rect x="10" y="30" width="38" height="40" rx="8" fill="#9CCB7E" {...S} />
    <rect x="52" y="30" width="38" height="40" rx="8" fill="#FFE27A" {...S} />
    <T x={29} y={60} size={28}>s</T><T x={71} y={60} size={28}>h</T>
    <path d="M40 82 Q50 92 60 82" fill="none" stroke={O} strokeWidth="4" strokeLinecap="round" />
    <path d="M44 20 L50 12 L56 20" fill="none" stroke="#F2B84B" strokeWidth="4" strokeLinecap="round" />
  </>,
  eggpop: () => null,
  sentrain: () => null,
  /* 영어 낚시: 낚싯대 + 물고기 + 물결 */
  fishing: () => <>
    <path d="M10 92 Q40 40 62 10" fill="none" stroke="#A8744A" strokeWidth="6" strokeLinecap="round" />
    <path d="M62 10 Q70 30 70 46" fill="none" stroke={O} strokeWidth="2.5" />
    <path d="M56 70 L40 58 L40 82 Z" fill="#F9A45C" {...S} strokeWidth={3} />
    <ellipse cx="70" cy="70" rx="20" ry="14" fill="#F9A45C" {...S} />
    <PEye cx={78} cy={66} r={4} lash={false} />
    <path d="M70 46 V56" stroke={O} strokeWidth="2.5" /><circle cx="70" cy="56" r="3.5" fill="none" stroke="#8A93A6" strokeWidth="3" />
    <path d="M6 90 q8 -6 16 0 t16 0 M58 92 q8 -6 16 0 t16 0" fill="none" stroke="#6BB3F0" strokeWidth="4" strokeLinecap="round" />
  </>,
}

/* 14차 E-3: 형 방 = Fluent 그림 (코드로 그린 집 그림 대신) */
const PIC: Record<PlayId, string> = { eggpop: '🥚', sentrain: '🚆', balloon: '🎈', train: '🚂', errand: '🛒', star: '⭐', parrot: '🦜', library: '📚', sight: '👀', blend: '🏭', talk: '📞', song: '🎤', spell: '🔤', plus: '➕', fishing: '🎣' }
export function HouseIcon({ id, className }: { id: PlayId; className?: string }) {
  return <Pic e={PIC[id]} className={className} fallback={<svg viewBox="0 0 100 100" className={className} aria-hidden="true">{ART[id]()}</svg>} />
}
