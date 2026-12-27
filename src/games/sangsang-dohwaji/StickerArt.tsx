import type { ReactNode } from 'react'
import { friendSVG, PALETTE, type Kind } from '../../shared/art/svg'
import type { AvatarPick } from '../../shared/settings'
import { Monster } from '../monster-maker/MonsterArt'
import { parseId } from '../monster-maker/logic'
import { SvgMonster } from '../monster-lab/SvgMonster'
import { isRecipeId } from '../monster-lab/recipe'
import { ToyFish } from './fishing/FishArt'
import { fishById } from './fishing/logic'
import { Cloud, O, TreeShape } from './WorldArt'
import type { Season } from './logic'
import { stickerPic } from './stickerPic'
import css from './dohwaji.module.css'
import { Cheek as SoftCheek, Eye as NewEye } from '../../shared/art/parts'

/* 스티커 그림 (오리지널 SVG). 한 장 = 높이 200 상자, 기준점 = 발 밑 가운데 (100, 200). 오른쪽을 보고 있음
   night: 창문·전조등 불 켜짐, rain: 사람이 우산을 씀, season: 나무 모양 */
export type ArtCtx = { night?: boolean; season: Season; rain?: boolean; avatars?: Record<'hyeong' | 'dong', AvatarPick>; monster?: { id: string; color?: string } }
const S = { stroke: O, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/* ---------- 작은 부품 ---------- */
/* 19차 B: 새 그림체 눈·볼 (shared/art/parts) */
const Eye = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <NewEye cx={x} cy={y} r={r * 1.1} lash={r >= 4} />
const Smile = ({ x, y, w = 10 }: { x: number; y: number; w?: number }) => <path d={`M${x - w} ${y} Q${x} ${y + w * 0.9} ${x + w} ${y}`} fill="none" stroke="#7A2E3B" strokeWidth="3.5" strokeLinecap="round" />
const Cheek = ({ x, y }: { x: number; y: number }) => <SoftCheek cx={x} cy={y} rx={8} />
const Win = ({ x, y, w = 26, h = 26, night }: { x: number; y: number; w?: number; h?: number; night?: boolean }) => (
  <g><rect x={x} y={y} width={w} height={h} rx="4" fill={night ? '#FFE27A' : '#CFEBFF'} {...S} strokeWidth={3} />{night && <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx="8" fill="#FFE27A" opacity=".25" />}<path d={`M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`} stroke={O} strokeWidth="2" opacity=".5" /></g>
)
const Wheel = ({ x, y, r = 16 }: { x: number; y: number; r?: number }) => <g className={css.wheel}><circle cx={x} cy={y} r={r} fill="#4A4560" {...S} /><circle cx={x} cy={y} r={r * 0.4} fill="#D8D4E6" /></g>
const Door = ({ x, w = 34, h = 50, c = '#B07A50' }: { x: number; w?: number; h?: number; c?: string }) => <g><rect x={x - w / 2} y={200 - h} width={w} height={h} rx="6" fill={c} {...S} /><circle cx={x + w / 4} cy={200 - h / 2} r="3" fill={O} /></g>

/* ---------- 건물 ---------- */
function Building({ w, h, wall, roof, roofKind = 'tri', night, cols = 2, rows = 1, children, door = true }: {
  w: number; h: number; wall: string; roof: string; roofKind?: 'tri' | 'flat' | 'none'; night?: boolean; cols?: number; rows?: number; children?: ReactNode; door?: boolean
}) {
  const x0 = 100 - w / 2, y0 = 200 - h
  const ws: ReactNode[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const gx = x0 + 16 + c * ((w - 32 - 26) / Math.max(1, cols - 1))
    const gy = y0 + 18 + r * 40
    if (door && r === rows - 1 && Math.abs(gx + 13 - 100) < 26) continue
    ws.push(<Win key={r + '-' + c} x={gx} y={gy} night={night} />)
  }
  return (
    <g>
      {roofKind === 'tri' && <path d={`M${x0 - 14} ${y0 + 4} L100 ${y0 - w * 0.42} L${x0 + w + 14} ${y0 + 4}Z`} fill={roof} {...S} />}
      <rect x={x0} y={y0} width={w} height={h} rx="6" fill={wall} {...S} />
      {roofKind === 'flat' && <rect x={x0 - 8} y={y0 - 14} width={w + 16} height="20" rx="6" fill={roof} {...S} />}
      {ws}
      {door && <Door x={100} />}
      {children}
    </g>
  )
}
const Sign = ({ y, c, children }: { y: number; c: string; children: ReactNode }) => <g><circle cx="100" cy={y} r="20" fill="#fff" stroke={c} strokeWidth="5" />{children}</g>

function buildings(id: string, n?: boolean): ReactNode {
  switch (id) {
    case 'house': return <Building w={150} h={110} wall="#FFE7C2" roof="#F48C7F" night={n} cols={2}><rect x="132" y="48" width="18" height="34" fill="#C9A27E" {...S} /></Building>
    case 'apartment': return <Building w={130} h={190} wall="#DCD3F5" roof="#B5A6E6" roofKind="flat" night={n} cols={3} rows={4} />
    case 'daycare': return (
      <Building w={170} h={110} wall="#FFF3B0" roof="#8FD3A8" night={n} cols={2}>
        <Sign y={58} c="#F2B84B"><circle cx="100" cy="58" r="9" fill="#FFCB2F" />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M100 44 v-4" stroke="#F2B84B" strokeWidth="3" transform={`rotate(${i * 45} 100 58)`} />)}</Sign>
        {[40, 160].map((x) => <circle key={x} cx={x} cy="186" r="8" fill={x < 100 ? '#FF9EC4' : '#9ED1FF'} />)}
      </Building>
    )
    case 'school': return (
      <Building w={180} h={130} wall="#FFD9B8" roof="#E9786A" roofKind="flat" night={n} cols={4} rows={2}>
        <rect x="80" y="16" width="40" height="44" fill="#FFD9B8" {...S} /><circle cx="100" cy="38" r="13" fill="#fff" {...S} strokeWidth={3} /><path d="M100 38 v-8 M100 38 h6" stroke={O} strokeWidth="3" strokeLinecap="round" />
        <path d="M100 16 v-24" stroke={O} strokeWidth="4" /><path d="M100 -8 l24 6 l-24 6Z" fill="#7FC0E2" {...S} strokeWidth={3} />
      </Building>
    )
    case 'hospital': return (
      <Building w={170} h={160} wall="#FFFFFF" roof="#9ED1E8" roofKind="flat" night={n} cols={3} rows={3}>
        <Sign y={22} c="#7FC0E2"><path d="M100 10 v24 M88 22 h24" stroke="#F2797B" strokeWidth="8" strokeLinecap="round" /></Sign>
      </Building>
    )
    case 'firestation': return (
      <Building w={180} h={150} wall="#F7A29C" roof="#E9786A" roofKind="flat" night={n} cols={3} rows={1} door={false}>
        <rect x="40" y="110" width="120" height="90" rx="8" fill="#FFE9C9" {...S} />
        {[124, 144, 164, 184].map((y) => <path key={y} d={`M44 ${y} h112`} stroke={O} strokeWidth="2.5" opacity=".4" />)}
        <Sign y={80} c="#E9786A"><path d="M100 70 q10 10 0 22 q-10 -12 0 -22Z" fill="#FFB067" /></Sign>
      </Building>
    )
    case 'policestation': return (
      <Building w={170} h={140} wall="#C8DDF6" roof="#6E98D8" roofKind="flat" night={n} cols={3} rows={2}>
        <Sign y={24} c="#6E98D8"><path d="M100 12 l4 8 h8 l-6 6 l2 9 l-8 -5 l-8 5 l2 -9 l-6 -6 h8Z" fill="#FFCB2F" stroke={O} strokeWidth="2" /></Sign>
      </Building>
    )
    case 'bakery': return (
      <Building w={160} h={110} wall="#FFF0DC" roof="#E8B27A" night={n} cols={2}>
        <path d="M22 96 h156 l-8 16 h-140Z" fill="#F7C6D9" {...S} strokeWidth={3} />
        <Sign y={62} c="#E8B27A"><ellipse cx="100" cy="62" rx="13" ry="8" fill="#E8B27A" /><path d="M93 58 l3 6 M100 57 l3 6 M107 58 l-1 6" stroke="#fff" strokeWidth="2.5" /></Sign>
      </Building>
    )
    case 'mart': return (
      <Building w={190} h={110} wall="#D9F2DC" roof="#7DC88A" roofKind="flat" night={n} cols={4}>
        <Sign y={72} c="#7DC88A"><path d="M88 66 h4 l4 12 h12 l3 -9 h-17" fill="none" stroke={O} strokeWidth="2.5" strokeLinejoin="round" /><circle cx="97" cy="82" r="2.5" fill={O} /><circle cx="107" cy="82" r="2.5" fill={O} /></Sign>
      </Building>
    )
    case 'castle': return (
      <g>
        {[30, 170].map((x) => <g key={x}><rect x={x - 22} y="40" width="44" height="160" fill="#E9DDF8" {...S} /><path d={`M${x - 28} 44 L${x} -4 L${x + 28} 44Z`} fill="#B9A0EA" {...S} /><Win x={x - 10} y={70} w={20} h={30} night={n} /></g>)}
        <rect x="46" y="80" width="108" height="120" fill="#F2EAFB" {...S} />
        {[52, 74, 96, 118, 140].map((x) => <rect key={x} x={x} y="66" width="14" height="18" fill="#F2EAFB" {...S} strokeWidth={3} />)}
        <path d="M78 200 v-40 a22 22 0 0 1 44 0 v40Z" fill="#C9A27E" {...S} />
        <path d="M30 -4 v-20 l18 6 l-18 6 M170 -4 v-20 l18 6 l-18 6" fill="#FF9EC4" stroke={O} strokeWidth="3" />
      </g>
    )
    case 'lighthouse': return (
      <g>
        <path d="M70 200 L82 50 H118 L130 200Z" fill="#fff" {...S} />
        {[160, 110].map((y) => <path key={y} d={`M${73 + (200 - y) * 0.03} ${y} L${127 - (200 - y) * 0.03} ${y} L${126 - (200 - y + 26) * 0.03} ${y - 26} L${74 + (200 - y + 26) * 0.03} ${y - 26}Z`} fill="#F2797B" />)}
        <rect x="80" y="20" width="40" height="32" rx="4" fill={n ? '#FFE27A' : '#CFEBFF'} {...S} />
        <path d="M74 20 L100 0 L126 20Z" fill="#F2797B" {...S} />
        {n && <path d="M120 30 L240 0 L240 60Z M80 30 L-40 0 L-40 60Z" fill="#FFF3A8" opacity=".35" className={css.beam} />}
        <Door x={100} w={22} h={34} />
      </g>
    )
    case 'igloo': return (
      <g>
        <path d="M10 200 A90 90 0 0 1 190 200Z" fill="#F4FAFF" {...S} />
        <path d="M30 160 h140 M18 180 h164 M52 134 h96 M80 116 h40" stroke="#B8D4EA" strokeWidth="3" />
        <path d="M70 200 v-26 a30 30 0 0 1 60 0 v26Z" fill={n ? '#FFE9A0' : '#9FC7E2'} {...S} />
      </g>
    )
    case 'barn': return (
      <g>
        <path d="M14 90 L100 30 L186 90 V200 H14Z" fill="#F08C80" {...S} />
        <path d="M6 96 L100 22 L194 96" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
        <rect x="60" y="120" width="80" height="80" fill="#FFE7C2" {...S} /><path d="M60 120 L140 200 M140 120 L60 200" stroke={O} strokeWidth="4" />
        <Win x={88} y={60} w={24} h={24} night={n} />
      </g>
    )
  }
  return null
}

/* ---------- 탈것 (오른쪽을 봄) ---------- */
function Car({ body, top, n, siren, kind = 'car' }: { body: string; top?: string; n?: boolean; siren?: string[]; kind?: 'car' | 'van' }) {
  return (
    <g>
      {kind === 'car' ? (
        <>
          <path d="M20 160 Q24 110 60 106 L80 70 Q86 62 96 62 H136 Q150 62 156 74 L170 106 Q190 110 190 140 V160Z" fill={body} {...S} />
          <path d="M88 76 H118 V104 H76Z M126 76 H146 L158 104 H126Z" fill={top ?? '#CFEBFF'} {...S} strokeWidth={3} />
        </>
      ) : (
        <>
          <path d="M14 162 V80 Q14 66 28 66 H140 Q156 66 164 82 L188 120 V162Z" fill={body} {...S} />
          <path d="M142 80 H156 L176 116 H142Z" fill="#CFEBFF" {...S} strokeWidth={3} />
        </>
      )}
      {siren && <g className={css.siren}><rect x={kind === 'car' ? 96 : 60} y={kind === 'car' ? 50 : 54} width="24" height="13" rx="5" fill={siren[0]} {...S} strokeWidth={3} /></g>}
      <circle cx="186" cy="134" r="7" fill={n ? '#FFE27A' : '#FFF6D2'} stroke={O} strokeWidth="2.5" />
      {n && <path d="M192 128 L260 116 L260 160Z" fill="#FFF3A8" opacity=".35" />}
      <Wheel x={56} y={166} r={20} /><Wheel x={154} y={166} r={20} />
    </g>
  )
}
function vehicles(id: string, n?: boolean): ReactNode {
  switch (id) {
    case 'car': return <Car body="#F48C7F" n={n} />
    case 'policecar': return <g><Car body="#FFFFFF" n={n} siren={['#7FB6E8']} /><path d="M24 132 H188" stroke="#6E98D8" strokeWidth="10" /></g>
    case 'ambulance': return <g><Car body="#FFFFFF" kind="van" n={n} siren={['#F2797B']} /><path d="M70 104 v28 M56 118 h28" stroke="#F2797B" strokeWidth="9" strokeLinecap="round" /></g>
    case 'firetruck': return (
      <g>
        <Car body="#F2797B" kind="van" n={n} siren={['#FFCB2F']} />
        <path d="M20 56 H120 M28 46 v20 M48 46 v20 M68 46 v20 M88 46 v20 M108 46 v20" stroke="#D8D4E6" strokeWidth="6" strokeLinecap="round" />
        <circle cx="60" cy="120" r="14" fill="#FFE27A" {...S} strokeWidth={3} />
      </g>
    )
    case 'bus': return (
      <g>
        <rect x="-20" y="50" width="220" height="116" rx="22" fill="#FFCB2F" {...S} />
        {[0, 44, 88, 132].map((x) => <rect key={x} x={x - 4} y="66" width="34" height="34" rx="6" fill={n ? '#FFE9A0' : '#CFEBFF'} {...S} strokeWidth={3} />)}
        <rect x="172" y="66" width="20" height="56" rx="5" fill="#CFEBFF" {...S} strokeWidth={3} />
        <path d="M-20 124 H200" stroke="#F2A13A" strokeWidth="8" />
        <circle cx="196" cy="142" r="6" fill={n ? '#FFE27A' : '#FFF6D2'} stroke={O} strokeWidth="2.5" />
        <Wheel x={24} y={168} r={20} /><Wheel x={156} y={168} r={20} />
      </g>
    )
    case 'truck': return (
      <g>
        <rect x="-10" y="56" width="140" height="104" rx="8" fill="#9ED1A8" {...S} />
        <path d="M134 160 V90 Q134 80 144 80 H170 Q180 80 186 92 L196 120 V160Z" fill="#7FB6E8" {...S} />
        <path d="M148 92 H168 L180 118 H148Z" fill="#CFEBFF" {...S} strokeWidth={3} />
        <circle cx="194" cy="140" r="6" fill={n ? '#FFE27A' : '#FFF6D2'} stroke={O} strokeWidth="2.5" />
        <Wheel x={30} y={166} r={20} /><Wheel x={100} y={166} r={20} /><Wheel x={166} y={166} r={20} />
      </g>
    )
    case 'excavator': return (
      <g>
        <rect x="20" y="150" width="140" height="34" rx="17" fill="#6A6480" {...S} />
        {[44, 76, 108, 136].map((x) => <circle key={x} cx={x} cy="167" r="9" fill="#D8D4E6" />)}
        <rect x="34" y="82" width="110" height="70" rx="10" fill="#FFCB2F" {...S} />
        <rect x="46" y="92" width="40" height="34" rx="5" fill="#CFEBFF" {...S} strokeWidth={3} />
        <g className={css.digArm}>
          <path d="M140 100 L184 40 L210 90" fill="none" stroke="#FFCB2F" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M140 100 L184 40 L210 90" fill="none" stroke={O} strokeWidth="3" strokeLinejoin="round" opacity=".5" />
          <path d="M196 86 L232 90 L224 124 L200 116Z" fill="#E8B23A" {...S} />
        </g>
      </g>
    )
    case 'train': return (
      <g>
        {[-120, 0].map((x, i) => (
          <g key={x}>
            <rect x={x - 10} y="70" width="112" height="96" rx="12" fill={i ? '#7FB6E8' : '#F7B4C4'} {...S} />
            <rect x={x + 8} y="86" width="30" height="28" rx="5" fill={n ? '#FFE9A0' : '#CFEBFF'} {...S} strokeWidth={3} />
            <rect x={x + 52} y="86" width="30" height="28" rx="5" fill={n ? '#FFE9A0' : '#CFEBFF'} {...S} strokeWidth={3} />
            <Wheel x={x + 14} y={168} r={16} /><Wheel x={x + 78} y={168} r={16} />
          </g>
        ))}
        <rect x="104" y="50" width="96" height="116" rx="14" fill="#F48C7F" {...S} />
        <rect x="120" y="22" width="26" height="34" rx="4" fill="#6A6480" {...S} />
        <g className={css.smoke}><circle cx="134" cy="0" r="12" fill="#fff" /><circle cx="118" cy="-20" r="16" fill="#fff" /></g>
        <rect x="150" y="68" width="34" height="34" rx="6" fill={n ? '#FFE9A0' : '#CFEBFF'} {...S} strokeWidth={3} />
        <circle cx="198" cy="140" r="7" fill={n ? '#FFE27A' : '#FFF6D2'} stroke={O} strokeWidth="2.5" />
        <Wheel x={128} y={168} r={18} /><Wheel x={178} y={168} r={18} />
      </g>
    )
    case 'boat': return (
      <g>
        <path d="M10 140 H190 L166 190 H34Z" fill="#F48C7F" {...S} />
        <path d="M10 140 H190" stroke="#fff" strokeWidth="6" />
        <path d="M100 136 V20" stroke={O} strokeWidth="6" />
        <path d="M104 26 L170 120 H104Z" fill="#FFF6D2" {...S} /><path d="M96 40 L44 120 H96Z" fill="#CFEBFF" {...S} />
        {[60, 100, 140].map((x) => <circle key={x} cx={x} cy="164" r="7" fill="#CFEBFF" {...S} strokeWidth={3} />)}
      </g>
    )
    case 'airplane': return (
      <g>
        <path d="M10 120 Q20 90 60 92 H170 Q200 96 200 116 Q196 136 166 138 H50 Q20 138 10 120Z" fill="#fff" {...S} />
        <path d="M86 112 L60 170 H86 L120 120Z" fill="#7FB6E8" {...S} /><path d="M92 96 L74 50 H94 L120 96Z" fill="#7FB6E8" {...S} />
        <path d="M14 116 L0 70 H20 L40 100Z" fill="#F48C7F" {...S} />
        {[124, 146].map((x) => <circle key={x} cx={x} cy="110" r="7" fill="#CFEBFF" {...S} strokeWidth={3} />)}
        <path d="M180 106 Q192 110 196 118 H180Z" fill="#CFEBFF" {...S} strokeWidth={3} />
      </g>
    )
    case 'balloon-air': return (
      <g>
        <path d="M100 4 C40 4 26 60 46 96 Q64 128 84 140 H116 Q136 128 154 96 C174 60 160 4 100 4Z" fill="#F7B4C4" {...S} />
        <path d="M100 4 C76 30 74 100 88 140 M100 4 C124 30 126 100 112 140" fill="none" stroke="#FFE27A" strokeWidth="10" />
        <path d="M100 4 C40 4 26 60 46 96 Q64 128 84 140 H116 Q136 128 154 96 C174 60 160 4 100 4Z" fill="none" {...S} />
        <path d="M86 140 L80 166 M114 140 L120 166" stroke={O} strokeWidth="3" />
        <rect x="76" y="164" width="48" height="34" rx="6" fill="#C9A27E" {...S} />
      </g>
    )
    case 'bicycle': return (
      <g>
        <circle cx="46" cy="160" r="34" fill="none" {...S} strokeWidth={7} /><circle cx="154" cy="160" r="34" fill="none" {...S} strokeWidth={7} />
        <path d="M46 160 L84 108 H140 L154 160 M84 108 L100 160 L140 108 M76 94 H100 M140 108 L134 84 H154" fill="none" stroke="#6EC6B8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="100" cy="160" r="6" fill={O} />
      </g>
    )
    case 'tractor': return (
      <g>
        <rect x="40" y="92" width="110" height="60" rx="10" fill="#8FD3A8" {...S} />
        <rect x="56" y="34" width="58" height="62" rx="6" fill="#CFEBFF" {...S} /><rect x="50" y="26" width="70" height="14" rx="5" fill="#8FD3A8" {...S} />
        <rect x="150" y="104" width="30" height="40" rx="6" fill="#8FD3A8" {...S} />
        <rect x="168" y="60" width="10" height="44" fill="#6A6480" {...S} strokeWidth={3} />
        <g className={css.wheel}><circle cx="70" cy="152" r="40" fill="#4A4560" {...S} /><circle cx="70" cy="152" r="18" fill="#FFCB2F" {...S} strokeWidth={3} /></g>
        <Wheel x={166} y={172} r={24} />
      </g>
    )
  }
  return null
}

/* ---------- 사람 ---------- */
type PersonOpt = { skin?: string; hair?: 'short' | 'long' | 'bun' | 'curly' | 'none' | 'bob'; hc?: string; shirt: string; pants?: string; hat?: 'fire' | 'doctor' | 'police' | 'chef' | 'keeper'; small?: boolean; rain?: boolean; prop?: ReactNode; beard?: boolean; glasses?: boolean }
function Person({ skin = '#FFE0C7', hair = 'short', hc = '#5A4236', shirt, pants = '#6E98D8', hat, small, rain, prop, beard, glasses }: PersonOpt) {
  const k = small ? 0.78 : 1
  return (
    <g transform={`translate(${100 - 100 * k} ${200 - 200 * k}) scale(${k})`}>
      {rain && <g><path d="M100 30 V2" stroke={O} strokeWidth="4" /><path d="M30 34 Q100 -40 170 34 Q152 22 135 34 Q118 22 100 34 Q82 22 65 34 Q48 22 30 34Z" fill="#9ED1FF" {...S} /></g>}
      <rect x="78" y="150" width="18" height="48" rx="8" fill={pants} {...S} /><rect x="104" y="150" width="18" height="48" rx="8" fill={pants} {...S} />
      <path d="M64 162 Q60 108 80 98 H120 Q140 108 136 162Z" fill={shirt} {...S} />
      <g className={css.arm}><path d="M132 112 Q156 120 160 96" fill="none" stroke={O} strokeWidth="15" strokeLinecap="round" /><path d="M132 112 Q156 120 160 96" fill="none" stroke={shirt} strokeWidth="9" strokeLinecap="round" /><circle cx="160" cy="92" r="9" fill={skin} {...S} strokeWidth={3} /></g>
      <path d="M68 112 Q52 132 58 150" fill="none" stroke={O} strokeWidth="15" strokeLinecap="round" /><path d="M68 112 Q52 132 58 150" fill="none" stroke={shirt} strokeWidth="9" strokeLinecap="round" />
      {hair === 'long' && <path d="M58 62 Q56 124 76 120 H124 Q144 124 142 62Z" fill={hc} {...S} />}
      <circle cx="100" cy="64" r="38" fill={skin} {...S} />
      {hair === 'short' && <path d="M62 60 Q64 22 100 24 Q136 22 138 60 Q122 42 100 46 Q78 42 62 60Z" fill={hc} {...S} />}
      {hair === 'long' && <path d="M62 64 Q60 24 100 24 Q140 24 138 64 Q126 40 100 42 Q74 40 62 64Z" fill={hc} {...S} />}
      {hair === 'bob' && <path d="M58 80 Q54 22 100 22 Q146 22 142 80 Q136 56 128 48 Q100 50 72 48 Q64 56 58 80Z" fill={hc} {...S} />}
      {hair === 'bun' && <><circle cx="100" cy="22" r="16" fill={hc} {...S} /><path d="M62 58 Q66 26 100 28 Q134 26 138 58 Q120 44 100 46 Q80 44 62 58Z" fill={hc} {...S} /></>}
      {hair === 'curly' && [[70, 40], [86, 28], [104, 24], [122, 30], [134, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="15" fill={hc} {...S} />)}
      {hat === 'fire' && <path d="M56 50 Q60 10 100 10 Q140 10 144 50 H160 Q160 60 140 60 H60 Q40 60 40 50Z" fill="#FFCB2F" {...S} />}
      {hat === 'doctor' && <path d="M84 102 Q80 140 100 150 Q120 140 116 102" fill="none" stroke="#6A6480" strokeWidth="5" />}
      {hat === 'police' && <><path d="M62 44 Q64 14 100 12 Q136 14 138 44Z" fill="#4E6FB0" {...S} /><rect x="56" y="40" width="88" height="12" rx="5" fill="#2F3B66" {...S} strokeWidth={3} /><circle cx="100" cy="28" r="7" fill="#FFCB2F" /></>}
      {hat === 'chef' && <><circle cx="80" cy="18" r="18" fill="#fff" {...S} /><circle cx="120" cy="18" r="18" fill="#fff" {...S} /><circle cx="100" cy="8" r="20" fill="#fff" {...S} /><rect x="70" y="18" width="60" height="22" fill="#fff" {...S} /></>}
      {hat === 'keeper' && <path d="M60 46 Q62 18 100 16 Q138 18 140 46 Q160 46 164 54 H36 Q40 46 60 46Z" fill="#C9A27E" {...S} />}
      <Eye x={86} y={66} /><Eye x={114} y={66} />
      {glasses && <path d="M72 66 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M104 66 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M96 66 h8" fill="none" stroke={O} strokeWidth="3" />}
      <Cheek x={76} y={80} /><Cheek x={124} y={80} />
      {beard ? <path d="M78 84 Q100 112 122 84 Q100 96 78 84Z" fill="#E8E4EE" {...S} strokeWidth={3} /> : <Smile x={100} y={82} w={9} />}
      {prop}
    </g>
  )
}
function people(id: string, rain?: boolean): ReactNode {
  switch (id) {
    case 'baby': return (
      <g transform="translate(20 70) scale(.65)">
        <ellipse cx="100" cy="160" rx="50" ry="40" fill="#FFF3B0" {...S} />
        <circle cx="100" cy="88" r="50" fill="#FFE0C7" {...S} />
        <path d="M52 84 Q52 34 100 34 Q148 34 148 84 Q130 60 100 60 Q70 60 52 84Z" fill="#9ED1FF" {...S} />
        <Eye x={84} y={92} /><Eye x={116} y={92} /><Cheek x={72} y={106} /><Cheek x={128} y={106} />
        <circle cx="100" cy="112" r="7" fill="#F7B4C4" {...S} strokeWidth={3} />
      </g>
    )
    case 'kid-a': return <Person small hair="short" shirt="#9ED1FF" pants="#F2A13A" rain={rain} />
    case 'kid-b': return <Person small hair="bob" hc="#3E2E28" shirt="#F7B4C4" pants="#8FD3A8" rain={rain} />
    case 'mom': return <Person hair="long" hc="#6B4A3A" shirt="#F7B4C4" pants="#B5A6E6" rain={rain} />
    case 'dad': return <Person hair="short" hc="#3E2E28" shirt="#8FD3A8" pants="#6E98D8" rain={rain} />
    case 'grandma': return <Person hair="bun" hc="#D8D4E6" shirt="#D9C7F5" pants="#B07A50" glasses rain={rain} />
    case 'grandpa': return <Person hair="none" shirt="#C9A27E" pants="#6A6480" beard glasses rain={rain} />
    case 'firefighter': return <Person hair="short" shirt="#F2A13A" pants="#F2A13A" hat="fire" rain={rain} prop={<g className={css.hose}><path d="M150 100 q30 -10 40 -40" fill="none" stroke="#9ED1FF" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 12" /></g>} />
    case 'doctor': return <Person hair="bob" hc="#3E2E28" shirt="#FFFFFF" pants="#9ED1E8" hat="doctor" rain={rain} />
    case 'police': return <Person hair="short" shirt="#6E98D8" pants="#2F3B66" hat="police" rain={rain} />
    case 'chef': return <Person hair="none" shirt="#FFFFFF" pants="#6A6480" hat="chef" rain={rain} prop={<g className={css.flip}><path d="M160 92 L176 54" stroke={O} strokeWidth="5" strokeLinecap="round" /><ellipse cx="180" cy="46" rx="16" ry="8" fill="#D8D4E6" {...S} strokeWidth={3} /></g>} />
    case 'zookeeper': return <Person hair="short" shirt="#B6D98A" pants="#A8744A" hat="keeper" rain={rain} />
  }
  return null
}

/* ---------- 동물 ---------- */
function Quad({ body, legs, tail, children, w = 120, h = 70, y = 110 }: { body: string; legs?: string; tail?: ReactNode; children?: ReactNode; w?: number; h?: number; y?: number }) {
  const lc = legs ?? body
  return (
    <g>
      {tail}
      {[60, 80, 124, 144].map((x, i) => <rect key={i} x={x - 9} y={y + h / 2 - 14} width="18" height={200 - (y + h / 2) + 14 - 4} rx="8" fill={lc} {...S} className={i % 2 ? css.legA : css.legB} />)}
      <ellipse cx="100" cy={y + h / 2} rx={w / 2} ry={h / 2} fill={body} {...S} />
      {children}
    </g>
  )
}
function animals(id: string): ReactNode {
  switch (id) {
    case 'lion': return (
      <Quad body="#FFD27A" tail={<path d="M46 130 Q14 120 18 96" fill="none" stroke={O} strokeWidth="6" strokeLinecap="round" />}>
        <circle cx="18" cy="94" r="9" fill="#E8A03A" {...S} strokeWidth={3} />
        <g transform="translate(156 100)">
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={Math.cos(i / 12 * 6.283) * 40} cy={Math.sin(i / 12 * 6.283) * 40} r="18" fill="#E8A03A" {...S} strokeWidth={3} />)}
          <circle r="36" fill="#FFD27A" {...S} /><Eye x={-12} y={-6} /><Eye x={14} y={-6} /><ellipse cx="2" cy="8" rx="7" ry="5" fill={O} /><Smile x={2} y={16} w={8} />
        </g>
      </Quad>
    )
    case 'elephant': return (
      <Quad body="#C9D3EA" w={150} h={96} y={80}>
        <path d="M150 110 Q186 130 176 186 Q172 196 164 190 Q170 150 146 130Z" fill="#C9D3EA" {...S} className={css.trunk} />
        <circle cx="146" cy="92" r="40" fill="#C9D3EA" {...S} />
        <path d="M118 70 Q80 64 86 112 Q100 128 126 112Z" fill="#B7C3E0" {...S} />
        <Eye x={154} y={86} /><Cheek x={162} y={102} />
      </Quad>
    )
    case 'giraffe': return (
      <Quad body="#FFD98A" y={120} h={60} w={110}>
        <path d="M128 136 L150 30 L172 34 L152 140Z" fill="#FFD98A" {...S} />
        {[[90, 140], [110, 152], [70, 148], [150, 80], [158, 50], [142, 112]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="8" ry="6" fill="#E8A03A" />)}
        <ellipse cx="170" cy="26" rx="28" ry="18" fill="#FFD98A" {...S} />
        <path d="M156 10 v-14 M170 8 v-14" stroke={O} strokeWidth="4" strokeLinecap="round" /><circle cx="156" cy="-6" r="5" fill="#E8A03A" /><circle cx="170" cy="-8" r="5" fill="#E8A03A" />
        <Eye x={172} y={22} /><Smile x={184} y={32} w={6} />
      </Quad>
    )
    case 'monkey': return (
      <g>
        <path d="M60 170 Q20 170 30 120 Q36 100 52 110" fill="none" stroke={O} strokeWidth="8" strokeLinecap="round" /><path d="M60 170 Q20 170 30 120 Q36 100 52 110" fill="none" stroke="#B7835A" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="100" cy="158" rx="40" ry="38" fill="#B7835A" {...S} />
        <ellipse cx="100" cy="164" rx="24" ry="24" fill="#F3D3B0" />
        {[60, 140].map((x) => <circle key={x} cx={x} cy="84" r="16" fill="#F3D3B0" {...S} />)}
        <circle cx="100" cy="88" r="40" fill="#B7835A" {...S} />
        <path d="M74 96 Q74 70 100 76 Q126 70 126 96 Q126 118 100 118 Q74 118 74 96Z" fill="#F3D3B0" />
        <Eye x={88} y={88} /><Eye x={112} y={88} /><Smile x={100} y={104} w={9} />
      </g>
    )
    case 'zebra': return (
      <Quad body="#FFFFFF" tail={<path d="M46 120 Q30 130 34 150" fill="none" stroke={O} strokeWidth="5" strokeLinecap="round" />}>
        {[72, 92, 112, 132].map((x) => <path key={x} d={`M${x} 112 q6 18 0 34`} stroke={O} strokeWidth="6" fill="none" strokeLinecap="round" />)}
        <path d="M140 120 L160 60 Q170 50 186 62 L180 100 L156 130Z" fill="#fff" {...S} />
        <path d="M150 70 L166 50 M156 86 h18 M152 102 h18" stroke={O} strokeWidth="5" strokeLinecap="round" />
        <path d="M152 62 L144 40 L160 54Z" fill="#fff" {...S} strokeWidth={3} />
        <Eye x={170} y={72} /><ellipse cx="182" cy="96" rx="9" ry="7" fill="#6A6480" />
      </Quad>
    )
    case 'panda': return (
      <g>
        <ellipse cx="100" cy="156" rx="54" ry="44" fill="#fff" {...S} />
        <path d="M50 150 Q46 120 66 116 L134 116 Q154 120 150 150 Q150 136 100 134 Q50 136 50 150Z" fill="#4A4560" />
        {[64, 136].map((x) => <ellipse key={x} cx={x} cy="190" rx="20" ry="12" fill="#4A4560" {...S} strokeWidth={3} />)}
        {[62, 138].map((x) => <circle key={x} cx={x} cy="56" r="16" fill="#4A4560" {...S} />)}
        <circle cx="100" cy="86" r="44" fill="#fff" {...S} />
        <ellipse cx="82" cy="86" rx="12" ry="15" fill="#4A4560" transform="rotate(-20 82 86)" /><ellipse cx="118" cy="86" rx="12" ry="15" fill="#4A4560" transform="rotate(20 118 86)" />
        <circle cx="84" cy="84" r="4" fill="#fff" /><circle cx="116" cy="84" r="4" fill="#fff" />
        <ellipse cx="100" cy="102" rx="7" ry="5" fill={O} /><Smile x={100} y={110} w={7} />
      </g>
    )
    case 'penguin': return (
      <g>
        <ellipse cx="100" cy="126" rx="50" ry="70" fill="#4A5680" {...S} />
        <ellipse cx="100" cy="136" rx="34" ry="54" fill="#fff" />
        <path d="M52 120 Q30 140 44 160 M148 120 Q170 140 156 160" fill="none" stroke={O} strokeWidth="14" strokeLinecap="round" /><path d="M52 120 Q30 140 44 160 M148 120 Q170 140 156 160" fill="none" stroke="#4A5680" strokeWidth="8" strokeLinecap="round" />
        <Eye x={86} y={92} /><Eye x={114} y={92} />
        <path d="M92 104 L108 104 L100 116Z" fill="#F2A13A" {...S} strokeWidth={3} />
        <Cheek x={78} y={110} /><Cheek x={122} y={110} />
        {[80, 120].map((x) => <ellipse key={x} cx={x} cy="194" rx="16" ry="7" fill="#F2A13A" {...S} strokeWidth={3} />)}
      </g>
    )
    case 'polarbear': return (
      <Quad body="#FAFCFF" w={130} h={80}>
        <g transform="translate(158 104)">
          <circle cx="-18" cy="-30" r="12" fill="#FAFCFF" {...S} /><circle cx="18" cy="-30" r="12" fill="#FAFCFF" {...S} />
          <circle r="34" fill="#FAFCFF" {...S} /><Eye x={-11} y={-6} /><Eye x={13} y={-6} /><ellipse cx="4" cy="10" rx="8" ry="6" fill={O} /><Cheek x={-18} y={10} /><Cheek x={24} y={10} />
        </g>
      </Quad>
    )
    case 'whale': return (
      <g>
        <g className={css.spout}><path d="M110 40 Q100 10 80 0 M110 40 Q112 6 110 -10 M110 40 Q122 10 140 2" fill="none" stroke="#9ED1FF" strokeWidth="7" strokeLinecap="round" /></g>
        <path d="M10 130 Q12 60 110 56 Q190 58 196 130 Q196 186 110 190 Q40 190 22 160 L-10 186 L-6 120 L14 132Z" fill="#7FB6E8" {...S} />
        <path d="M40 160 Q110 196 180 150 Q160 184 110 184 Q60 184 40 160Z" fill="#CFEBFF" />
        <Eye x={160} y={110} /><Smile x={170} y={140} w={12} /><Cheek x={150} y={128} />
      </g>
    )
    case 'fish': return (
      <g className={css.swim}>
        <path d="M30 140 L0 110 V170Z" fill="#FFB067" {...S} />
        <ellipse cx="100" cy="140" rx="74" ry="46" fill="#FFCB2F" {...S} />
        <path d="M90 100 Q100 80 120 98" fill="#FFB067" {...S} strokeWidth={3} />
        <path d="M80 110 Q90 140 80 170 M100 104 Q110 140 100 176" stroke="#FFB067" strokeWidth="5" fill="none" />
        <Eye x={140} y={130} r={7} /><Smile x={156} y={148} w={7} />
      </g>
    )
    case 'duck': return (
      <g>
        <path d="M20 140 Q20 110 60 112 H120 Q150 112 160 140 Q160 180 100 182 Q30 182 20 140Z" fill="#FFE27A" {...S} />
        <path d="M60 140 Q80 120 110 140" fill="none" stroke={O} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="140" cy="88" r="34" fill="#FFE27A" {...S} />
        <path d="M168 90 Q196 92 192 104 Q176 108 166 102Z" fill="#F2A13A" {...S} strokeWidth={3} />
        <Eye x={148} y={80} /><Cheek x={146} y={102} />
      </g>
    )
    case 'bird': return (
      <g>
        <ellipse cx="100" cy="140" rx="54" ry="40" fill="#9ED1FF" {...S} />
        <g className={css.flapWing}><path d="M80 130 Q60 80 120 100 Q110 130 80 130Z" fill="#7FB6E8" {...S} /></g>
        <path d="M48 134 L20 120 L26 150Z" fill="#7FB6E8" {...S} strokeWidth={3} />
        <path d="M150 132 L176 140 L150 148Z" fill="#F2A13A" {...S} strokeWidth={3} />
        <Eye x={138} y={128} />
      </g>
    )
    case 'dog': return (
      <Quad body="#F3D3B0" w={110} h={60} y={124} tail={<path d="M46 140 Q28 120 36 104" fill="none" stroke={O} strokeWidth="7" strokeLinecap="round" className={css.wag} />}>
        <g transform="translate(150 112)">
          <circle r="32" fill="#F3D3B0" {...S} />
          <path d="M-30 -14 Q-44 10 -30 30 Q-18 20 -20 -10Z M30 -14 Q44 10 30 30 Q18 20 20 -10Z" fill="#B7835A" {...S} strokeWidth={3} />
          <Eye x={-10} y={-4} /><Eye x={12} y={-4} /><ellipse cx="2" cy="10" rx="7" ry="5" fill={O} /><path d="M2 16 q0 10 8 8" fill="#F7B4C4" stroke={O} strokeWidth="2.5" />
        </g>
      </Quad>
    )
    case 'cat': return (
      <Quad body="#FFD9A8" w={100} h={56} y={130} tail={<path d="M52 150 Q20 140 30 100" fill="none" stroke={O} strokeWidth="7" strokeLinecap="round" />}>
        <g transform="translate(148 118)">
          <path d="M-28 -12 L-26 -44 L-6 -26Z M28 -12 L26 -44 L6 -26Z" fill="#FFD9A8" {...S} />
          <circle r="30" fill="#FFD9A8" {...S} />
          <Eye x={-10} y={-4} /><Eye x={12} y={-4} /><path d="M-2 8 l3 3 l3 -3" fill="none" stroke={O} strokeWidth="2.5" />
          <path d="M-14 10 h-18 M-14 14 l-16 6 M16 10 h18 M16 14 l16 6" stroke={O} strokeWidth="2" />
        </g>
      </Quad>
    )
    case 'rabbit': return (
      <g>
        <ellipse cx="100" cy="160" rx="46" ry="38" fill="#FAFCFF" {...S} />
        <circle cx="56" cy="166" r="12" fill="#fff" {...S} strokeWidth={3} />
        {[86, 114].map((x, i) => <g key={x}><ellipse cx={x} cy="44" rx="14" ry="38" fill="#FAFCFF" {...S} transform={`rotate(${i ? 10 : -10} ${x} 70)`} /><ellipse cx={x} cy="46" rx="6" ry="26" fill="#F7B4C4" transform={`rotate(${i ? 10 : -10} ${x} 70)`} /></g>)}
        <circle cx="100" cy="104" r="36" fill="#FAFCFF" {...S} />
        <Eye x={88} y={100} /><Eye x={112} y={100} /><ellipse cx="100" cy="114" rx="5" ry="4" fill="#F7B4C4" /><Cheek x={80} y={116} /><Cheek x={120} y={116} />
      </g>
    )
    case 'cow': return (
      <Quad body="#FFFFFF" w={130} h={76}>
        {[[80, 114, 16], [118, 140, 12], [70, 144, 10]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#4A4560" />)}
        <g transform="translate(160 100)">
          <path d="M-22 -26 q-12 -12 -4 -18 M22 -26 q12 -12 4 -18" stroke="#E8D8A8" strokeWidth="7" strokeLinecap="round" fill="none" />
          <ellipse rx="30" ry="32" fill="#fff" {...S} />
          <ellipse cy="18" rx="24" ry="14" fill="#F7C6D9" {...S} strokeWidth={3} /><circle cx="-8" cy="18" r="3" fill={O} /><circle cx="8" cy="18" r="3" fill={O} />
          <Eye x={-11} y={-8} /><Eye x={11} y={-8} />
        </g>
      </Quad>
    )
    case 'pig': return (
      <Quad body="#F7C6D9" w={120} h={70} y={116} tail={<path d="M40 140 q-12 -6 -6 -14 q8 -4 4 6" fill="none" stroke={O} strokeWidth="4" strokeLinecap="round" />}>
        <g transform="translate(152 136)">
          <path d="M-22 -26 L-26 -46 L-8 -32Z M22 -26 L26 -46 L8 -32Z" fill="#F7C6D9" {...S} />
          <circle r="32" fill="#F7C6D9" {...S} />
          <ellipse cx="4" cy="8" rx="14" ry="10" fill="#F4A7C0" {...S} strokeWidth={3} /><circle cx="-1" cy="8" r="3" fill={O} /><circle cx="9" cy="8" r="3" fill={O} />
          <Eye x={-12} y={-10} /><Eye x={14} y={-10} />
        </g>
      </Quad>
    )
    case 'chicken': return (
      <g>
        <path d="M40 120 Q20 90 40 80 Q46 100 60 104" fill="#fff" {...S} />
        <ellipse cx="96" cy="140" rx="54" ry="44" fill="#fff" {...S} />
        <path d="M70 140 Q90 120 110 142" fill="none" stroke={O} strokeWidth="3.5" />
        <circle cx="136" cy="92" r="30" fill="#fff" {...S} />
        <path d="M120 64 q4 -16 14 -6 q6 -14 14 -2 q10 -6 8 10" fill="#F2797B" {...S} strokeWidth={3} />
        <path d="M162 92 L180 98 L162 104Z" fill="#F2A13A" {...S} strokeWidth={3} /><path d="M150 106 q4 14 -6 14" fill="#F2797B" stroke={O} strokeWidth="2.5" />
        <Eye x={144} y={88} />
        {[82, 108].map((x) => <path key={x} d={`M${x} 182 v16 l-8 2 M${x} 198 l8 2`} stroke="#F2A13A" strokeWidth="5" strokeLinecap="round" fill="none" />)}
      </g>
    )
    case 'sheep': return (
      <Quad body="#FFFFFF" legs="#6A6480" w={120} h={70} y={112}>
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={52 + (i % 5) * 24} cy={i < 5 ? 112 : 150} r="18" fill="#fff" {...S} strokeWidth={3} />)}
        <g transform="translate(160 112)"><ellipse rx="22" ry="28" fill="#6A6480" {...S} /><Eye x={-8} y={-4} r={4} /><Eye x={8} y={-4} r={4} /><circle cy="-26" r="14" fill="#fff" {...S} strokeWidth={3} /></g>
      </Quad>
    )
  }
  return null
}

/* ---------- 자연 ---------- */
function natureArt(id: string, season: Season, n?: boolean): ReactNode {
  switch (id) {
    case 'tree': return <TreeShape season={season} x={100} y={200} h={200} />
    case 'flower': return (
      <g>
        <path d="M100 200 V110" stroke="#5C9E4A" strokeWidth="8" /><path d="M100 160 Q70 150 66 126 Q92 130 100 160Z" fill="#7CC36A" {...S} strokeWidth={3} />
        {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx="100" cy="72" rx="16" ry="28" fill={['#FF9EC4', '#FFD84A', '#B9A0EA'][Math.abs(season.length) % 3]} {...S} strokeWidth={3} transform={`rotate(${i * 60} 100 100)`} />)}
        <circle cx="100" cy="100" r="16" fill="#FFE27A" {...S} strokeWidth={3} />
      </g>
    )
    case 'mushroom': return (
      <g><rect x="78" y="120" width="44" height="80" rx="16" fill="#FFF3E0" {...S} /><path d="M20 130 Q20 50 100 50 Q180 50 180 130Z" fill="#F2797B" {...S} />{[[70, 90, 12], [120, 80, 14], [150, 110, 9]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" />)}</g>
    )
    case 'rock': return <g><path d="M20 200 Q10 130 60 110 Q90 70 140 100 Q190 120 182 200Z" fill="#C3BFD3" {...S} /><path d="M60 140 q20 -10 30 4" stroke={O} strokeWidth="3" fill="none" opacity=".4" /></g>
    case 'pond': return <g><ellipse cx="100" cy="150" rx="190" ry="50" fill="#9FD8F2" stroke="#7FC0E2" strokeWidth="8" /><path d="M30 148 q20 -8 40 0 M120 160 q20 -8 40 0" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
    case 'cloud': return <Cloud x={100} y={150} s={1} />
    case 'sun': return <g transform="translate(100 100)"><g className={css.sunSpin}>{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -96 L12 -72 L-12 -72Z" fill="#FFD84A" transform={`rotate(${i * 36})`} />)}</g><circle r="62" fill="#FFE27A" stroke="#F2B84B" strokeWidth="5" /><Eye x={-20} y={-6} r={6} /><Eye x={20} y={-6} r={6} /><Smile x={0} y={16} w={14} /><Cheek x={-34} y={14} /><Cheek x={34} y={14} /></g>
    case 'moon': return <g transform="translate(100 100)"><path d="M30 -80 A86 86 0 1 0 30 80 A66 66 0 1 1 30 -80Z" fill="#FFF2B3" {...S} /><Eye x={-30} y={-6} r={5} /><Smile x={-26} y={16} w={9} /></g>
    case 'rainbow': return <g>{['#F7A6A0', '#FFD08A', '#FFF19A', '#A8E2B8', '#A8C8F0', '#C9B2EE'].map((c, i) => <path key={c} d={`M${-100 + i * 18} 200 A${200 - i * 18} ${190 - i * 18} 0 0 1 ${300 - i * 18} 200`} fill="none" stroke={c} strokeWidth="19" />)}<Cloud x={-90} y={196} s={0.55} /><Cloud x={290} y={196} s={0.55} /></g>
    case 'snowman': return (
      <g>
        <circle cx="100" cy="150" r="50" fill="#fff" {...S} /><circle cx="100" cy="74" r="36" fill="#fff" {...S} />
        <path d="M74 98 h52 l-6 12 h-40Z" fill="#F2797B" {...S} strokeWidth={3} />
        <path d="M72 46 h56 M80 46 v-30 h40 v30" fill="#4A4560" stroke={O} strokeWidth="4" strokeLinejoin="round" />
        <Eye x={88} y={70} /><Eye x={112} y={70} /><path d="M100 80 l18 6 l-18 2Z" fill="#F2A13A" />
        {[130, 154].map((y) => <circle key={y} cx="100" cy={y} r="5" fill={O} />)}
        <g className={css.arm}><path d="M136 140 L176 104 M166 112 l14 -2" stroke="#8A5A3A" strokeWidth="6" strokeLinecap="round" /></g>
      </g>
    )
    case 'garden': return (
      <g>
        <path d="M-60 200 L-30 140 H230 L260 200Z" fill="#B07A50" {...S} />
        {[-10, 50, 110, 170, 230].map((x, i) => <g key={x} className={css.grow} style={{ animationDelay: i * 0.3 + 's' }}><path d={`M${x} 168 q-14 -26 0 -40 q14 14 0 40`} fill="#7CC36A" {...S} strokeWidth={3} />{i % 2 ? <circle cx={x} cy="176" r="10" fill="#F2A13A" {...S} strokeWidth={3} /> : <circle cx={x} cy="176" r="9" fill="#F2797B" {...S} strokeWidth={3} />}</g>)}
      </g>
    )
  }
  return null
}

/* ---------- 놀이·공원 ---------- */
function playArt(id: string, n?: boolean): ReactNode {
  switch (id) {
    case 'slide': return <g><path d="M40 200 V60 M70 200 V60" stroke="#7FB6E8" strokeWidth="8" />{[90, 120, 150, 180].map((y) => <path key={y} d={`M40 ${y} h30`} stroke="#7FB6E8" strokeWidth="6" />)}<rect x="30" y="50" width="50" height="16" rx="6" fill="#F2797B" {...S} /><path d="M80 60 Q120 70 150 150 Q160 190 196 196" fill="none" stroke={O} strokeWidth="26" strokeLinecap="round" /><path d="M80 60 Q120 70 150 150 Q160 190 196 196" fill="none" stroke="#FFCB2F" strokeWidth="18" strokeLinecap="round" /></g>
    case 'swing': return <g><path d="M20 200 L44 20 L68 200 M132 200 L156 20 L180 200 M44 20 H156" fill="none" stroke="#F2797B" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /><g className={css.swingSeat}><path d="M80 24 V150 M120 24 V150" stroke={O} strokeWidth="3" /><rect x="72" y="146" width="56" height="12" rx="5" fill="#8FD3A8" {...S} /></g></g>
    case 'seesaw': return <g><path d="M80 200 L100 150 L120 200Z" fill="#B5A6E6" {...S} /><g className={css.seesaw}><rect x="-30" y="140" width="260" height="16" rx="8" fill="#FFCB2F" {...S} /><rect x="-20" y="118" width="8" height="24" fill={O} /><rect x="212" y="118" width="8" height="24" fill={O} /></g></g>
    case 'sandbox': return <g><path d="M-40 200 L-10 150 H210 L240 200Z" fill="#C9A27E" {...S} /><path d="M-24 196 L0 160 H200 L224 196Z" fill="#F6E1A8" /><path d="M120 176 q20 -26 40 0Z" fill="#E5C77E" /><path d="M40 180 l14 -24 l8 4 l-10 22Z" fill="#7FB6E8" {...S} strokeWidth={3} /></g>
    case 'carousel': return (
      <g>
        <path d="M0 70 L100 0 L200 70Z" fill="#F7B4C4" {...S} /><path d="M0 70 Q25 84 50 70 Q75 84 100 70 Q125 84 150 70 Q175 84 200 70" fill="#fff" {...S} strokeWidth={3} />
        <rect x="94" y="70" width="12" height="110" fill="#FFE27A" {...S} strokeWidth={3} />
        <g className={css.bob}>{[40, 160].map((x) => <g key={x}><path d={`M${x} 70 V180`} stroke="#E8B23A" strokeWidth="5" /><ellipse cx={x} cy="140" rx="30" ry="18" fill="#fff" {...S} /><circle cx={x + 26} cy="124" r="12" fill="#fff" {...S} /></g>)}</g>
        <rect x="-10" y="180" width="220" height="20" rx="8" fill="#B9A0EA" {...S} />
        {n && [20, 60, 100, 140, 180].map((x) => <circle key={x} cx={x} cy="74" r="5" fill="#FFF3A8" className={css.bulb} />)}
      </g>
    )
    case 'ferris': return (
      <g>
        <path d="M100 100 L50 200 M100 100 L150 200" stroke="#B5A6E6" strokeWidth="10" strokeLinecap="round" />
        <g transform="translate(100 100)"><g className={css.ferris}>
          <circle r="90" fill="none" stroke="#7FB6E8" strokeWidth="6" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M0 0 L${Math.cos(i * 0.785) * 90} ${Math.sin(i * 0.785) * 90}`} stroke="#7FB6E8" strokeWidth="3" />)}
          {Array.from({ length: 8 }, (_, i) => <rect key={i} x={Math.cos(i * 0.785) * 90 - 11} y={Math.sin(i * 0.785) * 90 - 8} width="22" height="18" rx="5" fill={['#F7B4C4', '#FFE27A', '#8FD3A8', '#B9A0EA'][i % 4]} {...S} strokeWidth={3} />)}
        </g><circle r="10" fill="#FFCB2F" {...S} /></g>
        {n && Array.from({ length: 8 }, (_, i) => <circle key={i} cx={100 + Math.cos(i * 0.785 + 0.39) * 90} cy={100 + Math.sin(i * 0.785 + 0.39) * 90} r="4" fill="#FFF3A8" className={css.bulb} />)}
      </g>
    )
    case 'fountain': return <g><ellipse cx="100" cy="184" rx="96" ry="18" fill="#9FD8F2" {...S} /><rect x="86" y="110" width="28" height="74" fill="#D8D4E6" {...S} /><ellipse cx="100" cy="112" rx="40" ry="10" fill="#D8D4E6" {...S} /><g className={css.spout}><path d="M100 104 Q80 40 50 100 M100 104 Q120 40 150 100 M100 104 V30" fill="none" stroke="#9ED1FF" strokeWidth="8" strokeLinecap="round" /></g></g>
    case 'bench': return <g><rect x="10" y="120" width="180" height="16" rx="6" fill="#C9A27E" {...S} /><rect x="10" y="92" width="180" height="16" rx="6" fill="#C9A27E" {...S} /><path d="M30 136 V200 M170 136 V200" stroke={O} strokeWidth="8" /></g>
    case 'fence': return <g>{[-40, 10, 60, 110, 160, 210].map((x) => <path key={x} d={`M${x} 200 V80 L${x + 16} 64 L${x + 32} 80 V200Z`} fill="#F3E3C8" {...S} />)}<rect x="-50" y="110" width="300" height="16" rx="6" fill="#E8D1A8" {...S} /><rect x="-50" y="160" width="300" height="16" rx="6" fill="#E8D1A8" {...S} /></g>
    case 'zoogate': return (
      <g>
        <rect x="0" y="40" width="40" height="160" fill="#C9A27E" {...S} /><rect x="160" y="40" width="40" height="160" fill="#C9A27E" {...S} />
        <path d="M-10 70 Q100 -10 210 70 V90 Q100 10 -10 90Z" fill="#8FD3A8" {...S} />
        <g transform="translate(100 48)"><circle r="20" fill="#FFD27A" {...S} strokeWidth={3} /><Eye x={-7} y={-3} r={3.5} /><Eye x={7} y={-3} r={3.5} /><Smile x={0} y={6} w={5} /></g>
        <path d="M40 120 H160" stroke="#E8D1A8" strokeWidth="8" />
      </g>
    )
    case 'road': return <g><rect x="-700" y="130" width="1600" height="70" fill="#B9B4C9" /><path d="M-700 130 H900 M-700 200 H900" stroke={O} strokeWidth="4" /><path d="M-700 165 H900" stroke="#fff" strokeWidth="6" strokeDasharray="40 30" /></g>
    case 'road-curve': return <g><path d="M-200 200 Q100 60 400 140" fill="none" stroke={O} strokeWidth="84" /><path d="M-200 200 Q100 60 400 140" fill="none" stroke="#B9B4C9" strokeWidth="76" /><path d="M-200 200 Q100 60 400 140" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="30 24" /></g>
    case 'bridge': return <g><path d="M-80 200 Q100 60 280 200" fill="none" stroke="#C9A27E" strokeWidth="34" /><path d="M-80 200 Q100 60 280 200" fill="none" stroke={O} strokeWidth="4" />{[-30, 30, 100, 170, 230].map((x) => <path key={x} d={`M${x} ${200 - (1 - ((x - 100) / 180) ** 2) * 120} v-40`} stroke="#B07A50" strokeWidth="6" />)}</g>
    case 'balloons': return <g className={css.bob}>{[['#F7A6A0', 60, 40], ['#A8C8F0', 100, 20], ['#FFE27A', 140, 44], ['#A8E2B8', 84, 76], ['#C9B2EE', 120, 80]].map(([c, x, y], i) => <g key={i}><path d={`M${x} ${Number(y) + 34} Q${100} 150 100 200`} stroke={O} strokeWidth="2" fill="none" /><ellipse cx={x} cy={y} rx="26" ry="32" fill={String(c)} {...S} strokeWidth={3} /><ellipse cx={Number(x) - 8} cy={Number(y) - 10} rx="6" ry="9" fill="#fff" opacity=".6" /></g>)}</g>
    case 'parasol': return <g><path d="M100 200 V40" stroke={O} strokeWidth="6" /><path d="M10 70 Q100 -20 190 70 Q160 56 130 70 Q100 56 70 70 Q40 56 10 70Z" fill="#F7B4C4" {...S} /><path d="M100 8 Q80 40 70 70 M100 8 Q120 40 130 70" stroke="#fff" strokeWidth="8" fill="none" /></g>
    case 'rail': return <g>{Array.from({ length: 200 }, (_, i) => <rect key={i} x={-3900 + i * 40} y="160" width="16" height="44" rx="3" fill="#B07A50" />)}<path d="M-3900 170 H4100 M-3900 196 H4100" stroke="#8A8598" strokeWidth="8" /></g>
  }
  return null
}

/** 스티커 그림 하나 (상자 200, 기준점 (100,200)) */
export function StickerArt({ id, ctx, names }: { id: string; ctx: ArtCtx; names?: Record<string, string> }) {
  void names
  if (id.startsWith('fam-')) return <FamilyArt who={id.slice(4)} ctx={ctx} />
  if (id.startsWith('sea-')) { const f = fishById(id.slice(4)); return <g transform="translate(100 120) scale(.8)"><g className={css.swim}><ToyFish sp={f.id} color={f.colors[0]} /></g></g> }
  if (id === 'monster' && ctx.monster) {
    if (isRecipeId(ctx.monster.id)) return <SvgMonster id={ctx.monster.id} x={-12} y={-6} size={224} /> /* 16차: 형 방 새 괴물 (이미 저장한 그림 속 옛 괴물은 그대로) */
    const p = parseId(ctx.monster.id)
    return p ? <Monster pick={p} color={ctx.monster.color} phase="still" x={100 - 73.5} y={0} width={147} height={200} /> : null
  }
  const pic = stickerPic(id, ctx.season)
  if (pic) return <PicSticker id={id} ctx={ctx} pic={pic} />
  return <>{buildings(id, ctx.night) ?? vehicles(id, ctx.night) ?? people(id, ctx.rain) ?? animals(id) ?? natureArt(id, ctx.season, ctx.night) ?? playArt(id, ctx.night) ?? <Fallback />}</>
}

/** 21차 4-6: 그림 파일 스티커 (같은 상자 200, 발 밑 맞춤, 오른쪽을 봄). 밤이면 건물·놀이기구에 불빛, 가을 나무는 단풍 */
const GLOW = ['house', 'apartment', 'school', 'hospital', 'mart', 'castle', 'carousel', 'ferris']
/** 그림 파일이 옛 그림과 크기가 많이 다른 것만 맞춤 (예전 그림을 열어도 그대로 보이게 — 발 밑은 그대로) */
const FIT: Record<string, number> = { rainbow: 1.75, train: 1.4, baby: 0.7 }
function PicSticker({ id, ctx, pic }: { id: string; ctx: ArtCtx; pic: { url: string; flip: boolean } }) {
  const z = 200 * (FIT[id] ?? 1)
  return (
    <g>
      {ctx.night && GLOW.includes(id) && <g opacity=".3"><circle cx="100" cy="110" r="112" fill="#FFE27A" opacity=".45" /><circle cx="100" cy="110" r="86" fill="#FFE27A" opacity=".6" /></g>}
      <image href={pic.url} x={100 - z / 2} y={208 - z} width={z} height={z} preserveAspectRatio="xMidYMax meet" transform={pic.flip ? 'matrix(-1 0 0 1 200 0)' : undefined}
        style={id === 'tree' && ctx.season === 'autumn' ? { filter: 'hue-rotate(-62deg) saturate(1.35)' } : undefined} />
    </g>
  )
}

/* 우리 가족: 게임방 공통 아바타 그림 (사진 사용 안 함) */
function FamilyArt({ who, ctx }: { who: string; ctx: ArtCtx }) {
  let kind: Kind = 'bear', col
  if (who === 'hyeong' || who === 'dong') {
    const a = ctx.avatars?.[who as 'hyeong' | 'dong']
    kind = a?.kind ?? (who === 'hyeong' ? 'bear' : 'bunny')
    col = a ? PALETTE[a.color] : undefined
  } else kind = who as Kind
  const s = 200 / 166
  return (
    <g>
      {ctx.rain && <g><path d="M100 26 V0" stroke={O} strokeWidth="4" /><path d="M30 30 Q100 -44 170 30 Q152 18 135 30 Q118 18 100 30 Q82 18 65 30 Q48 18 30 30Z" fill="#9ED1FF" {...S} /></g>}
      <g transform={`translate(${100 - 60 * s} ${200 - 146 * s}) scale(${s})`} dangerouslySetInnerHTML={{ __html: friendSVG(kind, 'happy', col) }} />
    </g>
  )
}

/* 그림이 없는 스티커 (stickers.json 에 새로 넣은 것) — 동그란 판 */
function Fallback() {
  return <g><circle cx="100" cy="120" r="76" fill="#FFF3B0" {...S} /><path d="M100 80 l12 26 h28 l-22 18 l8 28 l-26 -16 l-26 16 l8 -28 l-22 -18 h28Z" fill="#FFCB2F" {...S} strokeWidth={3} /></g>
}
