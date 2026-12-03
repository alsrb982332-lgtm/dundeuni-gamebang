import { memo, type CSSProperties, type ReactNode } from 'react'
import { H, landOf, W, type Season, type Weather, type World } from './logic'
import css from './dohwaji.module.css'

/* 나라 배경 (오리지널 SVG): 하늘 → 땅(계절 적용) 레이어를 조합해서 그림 — 72장을 따로 그리지 않음
   무섭지 않게: 화산은 둥근 산 + 몽글 연기, 용암은 흐르지 않는 반짝 주황 웅덩이 */

export const O = '#3B3651'
export const SEASON_COL: Record<Season, { g: string; gd: string; leaf: string; leaf2: string; dot: string }> = {
  spring: { g: '#C4E89C', gd: '#A8D981', leaf: '#FFC9DE', leaf2: '#FFB0CC', dot: '#FF9EC4' },
  summer: { g: '#94D57C', gd: '#78C262', leaf: '#6CC35C', leaf2: '#55AE48', dot: '#FFD84A' },
  autumn: { g: '#F3D085', gd: '#E8B75F', leaf: '#F4A04E', leaf2: '#E9784A', dot: '#E9784A' },
  winter: { g: '#F4F8FF', gd: '#DCE6F4', leaf: '#FFFFFF', leaf2: '#E6EEF8', dot: '#FFFFFF' },
}

/** 계절 나무 (배경·스티커 공용). (x, y) = 밑동 가운데 */
export function TreeShape({ season, x = 0, y = 0, h = 200 }: { season: Season; x?: number; y?: number; h?: number }) {
  const c = SEASON_COL[season]
  const k = h / 200
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-14 0 L-10 -90 L10 -90 L14 0Z" fill="#B07A50" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      {season === 'winter' ? (
        <>
          <path d="M0 -196 L-62 -110 Q-66 -96 -50 -96 L50 -96 Q66 -96 62 -110Z" fill="#7FB58E" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d="M0 -196 L-30 -152 Q-10 -140 0 -150 Q12 -138 30 -152Z" fill="#fff" />
          <path d="M-58 -108 Q-30 -120 0 -110 Q30 -120 58 -108 L50 -98 L-50 -98Z" fill="#fff" />
        </>
      ) : (
        <>
          <circle cx="-38" cy="-112" r="42" fill={c.leaf2} stroke={O} strokeWidth="4" />
          <circle cx="38" cy="-112" r="42" fill={c.leaf2} stroke={O} strokeWidth="4" />
          <circle cx="0" cy="-148" r="52" fill={c.leaf} stroke={O} strokeWidth="4" />
          <circle cx="-30" cy="-104" r="30" fill={c.leaf} />
          <circle cx="30" cy="-104" r="30" fill={c.leaf} />
          {season === 'spring' && [[-24, -160], [18, -170], [36, -128], [-46, -122], [4, -126]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="7" fill="#fff" opacity=".8" />)}
          {season === 'summer' && [[-20, -150], [24, -136]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="8" fill="#E9584A" />)}
          {season === 'autumn' && [[-26, -150], [22, -166], [40, -124]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="9" fill="#F7D35A" />)}
        </>
      )}
    </g>
  )
}

function Sky({ w }: { w: World }) {
  const hz = landOf(w.land).horizon
  if (w.sky === 'night') return (
    <g>
      <rect width={W} height={H} fill="url(#dhNight)" />
      {[[120, 90], [300, 200], [520, 70], [700, 160], [900, 60], [1100, 210], [1250, 110], [1480, 220], [420, 300], [1000, 320]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 3.5 : 5} fill="#FFF7C2" className={css.star} style={{ animationDelay: i * 0.6 + 's' }} />
      ))}
      <g transform="translate(1360 140)"><circle r="62" fill="#FFF2B3" /><circle cx="26" cy="-14" r="56" fill="url(#dhNightC)" /></g>
    </g>
  )
  if (w.sky === 'sunset') return (
    <g>
      <rect width={W} height={H} fill="url(#dhSunset)" />
      <circle cx="1240" cy={hz - 30} r="96" fill="#FFB36B" opacity=".9" />
      <circle cx="1240" cy={hz - 30} r="70" fill="#FFD08A" />
    </g>
  )
  return (
    <g>
      <rect width={W} height={H} fill="url(#dhDay)" />
      <g transform="translate(1390 130)">
        <g className={css.sunSpin}>{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -86 L10 -66 L-10 -66Z" fill="#FFD84A" transform={`rotate(${i * 36})`} />)}</g>
        <circle r="56" fill="#FFE27A" stroke="#F2B84B" strokeWidth="5" />
      </g>
      {[[260, 140, 1], [760, 90, 0.8], [1060, 220, 0.7]].map(([x, y, s], i) => <Cloud key={i} x={x} y={y} s={s} />)}
    </g>
  )
}
export function Cloud({ x, y, s = 1, fill = '#fff' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><g className={css.drift}>
      <ellipse cx="0" cy="0" rx="90" ry="34" fill={fill} />
      <circle cx="-40" cy="-16" r="34" fill={fill} /><circle cx="14" cy="-30" r="44" fill={fill} /><circle cx="56" cy="-10" r="30" fill={fill} />
    </g></g>
  )
}

function Land({ w }: { w: World }) {
  const L = landOf(w.land)
  const hz = L.horizon
  const c = SEASON_COL[w.season]
  const win = w.season === 'winter'
  const ground = <rect x="0" y={hz} width={W} height={H - hz} fill={c.g} />
  const hills = (col: string) => (
    <g>
      <ellipse cx="240" cy={hz + 20} rx="380" ry="110" fill={col} />
      <ellipse cx="1000" cy={hz + 30} rx="460" ry="120" fill={col} />
      <ellipse cx="1550" cy={hz + 20} rx="300" ry="100" fill={col} />
    </g>
  )
  const dots = (y0: number, y1: number) => (
    <g>
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 263) % W, y = y0 + ((i * 97) % Math.max(1, y1 - y0))
        if (w.season === 'spring') return <g key={i}><circle cx={x} cy={y} r="7" fill={c.dot} /><circle cx={x} cy={y} r="3" fill="#FFE27A" /></g>
        if (w.season === 'summer') return i % 4 ? <path key={i} d={`M${x} ${y} q6 -14 12 0`} stroke={c.gd} strokeWidth="4" fill="none" strokeLinecap="round" /> : <g key={i}><path d={`M${x} ${y} v-30`} stroke="#5C9E4A" strokeWidth="4" /><circle cx={x} cy={y - 34} r="12" fill="#FFCB2F" stroke="#E89B1E" strokeWidth="3" /><circle cx={x} cy={y - 34} r="5" fill="#9A6A3A" /></g>
        if (w.season === 'autumn') return <ellipse key={i} cx={x} cy={y} rx="10" ry="6" fill={i % 2 ? '#E9784A' : '#F7C64A'} transform={`rotate(${i * 40} ${x} ${y})`} />
        return <ellipse key={i} cx={x} cy={y} rx="26" ry="8" fill="#fff" />
      })}
    </g>
  )

  let body
  switch (L.id) {
    case 'mountain': {
      const m = w.season === 'autumn' ? ['#E98A5A', '#D9704A'] : win ? ['#C9D6E8', '#B3C3DA'] : ['#9CCBB0', '#86B89C']
      body = (
        <g>
          <path d={`M-40 ${hz} L300 180 Q330 160 360 180 L700 ${hz}Z`} fill={m[1]} stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d={`M480 ${hz} L860 130 Q890 110 920 130 L1300 ${hz}Z`} fill={m[0]} stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d={`M1100 ${hz} L1380 230 Q1410 210 1440 230 L1700 ${hz}Z`} fill={m[1]} stroke={O} strokeWidth="4" strokeLinejoin="round" />
          {[[330, 170], [890, 120], [1410, 220]].map(([x, y], i) => <path key={i} d={`M${x - 46} ${y + 50} L${x} ${y - 4} L${x + 46} ${y + 50} Q${x + 20} ${y + 40} ${x} ${y + 56} Q${x - 20} ${y + 40} ${x - 46} ${y + 50}Z`} fill="#fff" />)}
          {ground}{hills(c.gd)}{dots(hz + 140, H - 40)}
        </g>
      )
      break
    }
    case 'sea': {
      const water = L.water as { top: number }
      body = (
        <g>
          <rect x="0" y={hz} width={W} height={water.top - hz} fill={win ? '#EEF2F8' : '#F6E1A8'} />
          {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 131) % W} cy={hz + 30 + ((i * 53) % (water.top - hz - 50))} r="4" fill={win ? '#fff' : '#E5C77E'} />)}
          <rect x="0" y={water.top} width={W} height={H - water.top} fill="url(#dhSea)" />
          <path d={`M0 ${water.top} Q100 ${water.top - 18} 200 ${water.top} T400 ${water.top} T600 ${water.top} T800 ${water.top} T1000 ${water.top} T1200 ${water.top} T1400 ${water.top} T1600 ${water.top} V${water.top + 20} H0Z`} fill="#fff" opacity=".7" />
          {[[200, 720], [620, 800], [1040, 700], [1380, 860], [380, 900], [900, 930]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q20 -14 40 0 q20 14 40 0`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />)}
          {win && [[300, 760, 70], [860, 840, 50], [1300, 720, 60]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.32} fill="#fff" stroke="#B8D4EA" strokeWidth="4" className={css.floe} />)}
        </g>
      )
      break
    }
    case 'volcano': {
      const rock = win ? '#E8ECF4' : '#D9B39A'
      body = (
        <g>
          <rect x="0" y={hz} width={W} height={H - hz} fill={rock} />
          <path d={`M450 ${hz + 10} Q640 300 720 220 Q800 200 880 220 Q960 300 1150 ${hz + 10}Z`} fill={win ? '#C7B2A6' : '#B98B74'} stroke={O} strokeWidth="4" strokeLinejoin="round" />
          {win && <path d="M690 232 Q800 196 910 232 L880 280 Q840 262 800 286 Q760 262 720 280Z" fill="#fff" />}
          <ellipse cx="800" cy="226" rx="78" ry="16" fill="#FFB067" stroke={O} strokeWidth="4" />
          <g className={css.smoke}>
            {[[790, 170, 30], [830, 130, 38], [780, 90, 44], [840, 50, 50]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#F2EEF6" opacity=".9" style={{ animationDelay: i * 0.5 + 's' }} />)}
          </g>
          {[[300, 780, 60], [1260, 700, 50], [620, 900, 44]].map(([x, y, r], i) => <g key={i}><ellipse cx={x} cy={y} rx={r} ry={r * 0.36} fill="#FFA24C" stroke="#E8743A" strokeWidth="4" /><ellipse cx={x - r * 0.3} cy={y - 4} rx={r * 0.25} ry={r * 0.08} fill="#FFE1A3" className={css.shine} /></g>)}
          {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={(i * 211) % W} cy={hz + 60 + ((i * 89) % 380)} rx="16" ry="9" fill={win ? '#D3DAE6' : '#C49A80'} />)}
        </g>
      )
      break
    }
    case 'ice': {
      const lake = L.water as { cx: number; cy: number; rx: number; ry: number }
      body = (
        <g>
          <rect x="0" y={hz} width={W} height={H - hz} fill={w.season === 'summer' ? '#DDF1F8' : '#EAF6FC'} />
          <path d={`M-20 ${hz + 10} L120 ${hz - 120} L210 ${hz - 60} L330 ${hz - 160} L470 ${hz + 10}Z`} fill="#CFEAF6" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d={`M1180 ${hz + 10} L1300 ${hz - 140} L1400 ${hz - 70} L1500 ${hz - 180} L1640 ${hz + 10}Z`} fill="#BFE2F2" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <path d={`M600 ${hz + 10} L640 ${hz - 70} L720 ${hz - 90} L760 ${hz + 10}Z`} fill="#E3F4FB" stroke={O} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx={lake.cx} cy={lake.cy} rx={lake.rx} ry={lake.ry} fill="#9FD8F2" stroke="#7FC0E2" strokeWidth="6" />
          <path d={`M${lake.cx - 120} ${lake.cy - 10} q30 -12 60 0 M${lake.cx + 40} ${lake.cy + 30} q30 -12 60 0`} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
          {w.season === 'summer' && [[300, 760], [700, 900], [520, 680]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="46" ry="12" fill="#B9E3F4" />)}
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${(i * 173) % W} ${hz + 80 + ((i * 71) % 300)} l14 -10 l14 10`} stroke="#C2DDEC" strokeWidth="4" fill="none" />)}
        </g>
      )
      break
    }
    case 'forest': {
      body = (
        <g>
          {ground}{hills(c.gd)}
          {[60, 220, 400, 560, 1040, 1200, 1360, 1530].map((x, i) => <TreeShape key={'b' + i} season={w.season} x={x} y={hz + 40 + (i % 2) * 20} h={250 + (i % 3) * 30} />)}
          {[-10, 120, 1480, 1610].map((x, i) => <TreeShape key={'f' + i} season={w.season} x={x} y={H - 40 - (i % 2) * 120} h={380} />)}
          {dots(hz + 160, H - 60)}
        </g>
      )
      break
    }
    default:
      body = <g>{ground}{hills(c.gd)}{dots(hz + 120, H - 30)}</g>
  }
  return (
    <g>
      {body}
      {w.sky === 'night' && <rect x="0" y={hz - 200} width={W} height={H - hz + 200} fill="#1D2350" opacity=".28" />}
      {w.sky === 'sunset' && <rect x="0" y={hz} width={W} height={H - hz} fill="#FF9A6A" opacity=".12" />}
    </g>
  )
}

/** 특별한 나라 작은 연출 */
export function SpecialFx({ fx, w }: { fx: string | null; w: World }) {
  const hz = landOf(w.land).horizon
  if (fx === 'spring') return (
    <g>
      <ellipse cx="1180" cy={hz + 120} rx="120" ry="34" fill="#A8DDF0" stroke="#7FC0E2" strokeWidth="5" />
      <g className={css.smoke}>{[1130, 1180, 1230].map((x, i) => <circle key={i} cx={x} cy={hz + 70} r="22" fill="#fff" opacity=".85" style={{ animationDelay: i * 0.6 + 's' }} />)}</g>
    </g>
  )
  if (fx === 'drip') return <g>{[[180, hz - 40], [1320, hz - 50], [700, hz - 20]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q-8 14 0 18 q8 -4 0 -18Z`} fill="#8FD0EE" className={css.drip} style={{ animationDelay: i * 0.7 + 's' }} />)}</g>
  if (fx === 'fireflies') return <g>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={(i * 137) % W} cy={hz - 80 + ((i * 61) % 300)} r="7" fill="#FFF59A" className={css.firefly} style={{ animationDelay: i * 0.4 + 's' }} />)}</g>
  if (fx === 'leaves') return <g>{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={(i * 171) % W} cy="-20" rx="12" ry="7" fill={i % 2 ? '#E9784A' : '#F7C64A'} className={css.leafFall} style={{ animationDelay: i * 0.8 + 's' }} />)}</g>
  if (fx === 'waves') return <g className={css.waves}>{[640, 700, 780].map((y, i) => <path key={i} d={`M0 ${y} q50 -16 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0`} fill="none" stroke="#fff" strokeWidth="4" opacity=".6" />)}</g>
  return null
}

/** 날씨 (스티커 위 레이어) */
export function WeatherFx({ weather, w }: { weather: Weather; w: World }) {
  const hz = landOf(w.land).horizon
  if (weather === 'rain') return <g className={css.rain}>{Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${(i * 97) % W} ${((i * 173) % H) - H} l-10 34`} stroke="#7FB6E8" strokeWidth="5" strokeLinecap="round" />)}{Array.from({ length: 60 }, (_, i) => <path key={'b' + i} d={`M${(i * 97 + 40) % W} ${(i * 173) % H} l-10 34`} stroke="#7FB6E8" strokeWidth="5" strokeLinecap="round" />)}</g>
  if (weather === 'snow') return <g className={css.snow}>{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={(i * 113) % W} cy={((i * 157) % H) - H} r={6 + (i % 3) * 2} fill="#fff" />)}{Array.from({ length: 50 }, (_, i) => <circle key={'b' + i} cx={(i * 113 + 50) % W} cy={(i * 157) % H} r={6 + (i % 3) * 2} fill="#fff" />)}</g>
  if (weather === 'wind') return <g className={css.wind}>{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-200 + (i * 190) % W} ${80 + (i * 83) % (H - 160)} q60 -20 120 0 t120 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".75" />)}</g>
  if (weather === 'rainbow') return (
    <g className={css.rainbowIn} opacity=".85">
      {['#FFB7B2', '#FFDAC1', '#FFF5BA', '#B5EAD7', '#C7CEEA', '#E2C6F2'].map((c, i) => <path key={c} d={`M${200 + i * 26} ${hz} A${600 - i * 26} ${460 - i * 26} 0 0 1 ${1400 - i * 26} ${hz}`} fill="none" stroke={c} strokeWidth="26" />)}
    </g>
  )
  return null
}

export function WorldDefs() {
  return (
    <defs>
      <linearGradient id="dhDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9DBFF" /><stop offset=".6" stopColor="#E3F4FF" /></linearGradient>
      <linearGradient id="dhSunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9A7E8" /><stop offset=".35" stopColor="#FFB4A2" /><stop offset=".6" stopColor="#FFD9A8" /></linearGradient>
      <linearGradient id="dhNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262E5E" /><stop offset=".6" stopColor="#46508A" /></linearGradient>
      <linearGradient id="dhNightC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2C3466" /><stop offset="1" stopColor="#3A427A" /></linearGradient>
      <linearGradient id="dhSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ED6F2" /><stop offset="1" stopColor="#5AAEDD" /></linearGradient>
      <linearGradient id="dhRainbow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
        <stop offset="0" stopColor="#F26B6B" /><stop offset=".2" stopColor="#F7A541" /><stop offset=".4" stopColor="#F2D43C" /><stop offset=".6" stopColor="#5FC46B" /><stop offset=".8" stopColor="#4F94E8" /><stop offset="1" stopColor="#9A6AE0" />
      </linearGradient>
    </defs>
  )
}

/** 배경 전체 (하늘 + 땅), 바뀔 때 1초 동안 부드럽게 */
export const Background = memo(function Background({ w }: { w: World }) {
  return <g key={w.season + w.land + w.sky} className={css.bgIn}><Sky w={w} /><Land w={w} /></g>
})

/* ---------- 계절·나라 분위기 효과 (8차, 2026-12-03) ----------
   늘 천천히 움직임 (번쩍임 없음). 떨어지는 것들은 묶음 하나를 통째로 내려서 가볍게 (요소마다 애니메이션 X)
   봄 = 꽃잎 날림 · 여름 = 해 쨍쨍(웃는 해 + 햇살) · 가을 = 낙엽 · 겨울 = 눈 / 화산 = 폭발(용암 방울·연기) · 바다 = 파도 · 얼음나라 = 반짝 */
const fall = (n: number, f: (x: number, y: number, i: number) => ReactNode) => (
  <>{Array.from({ length: n }, (_, i) => f((i * 167 + 40) % W, ((i * 241) % H) - H, i))}{Array.from({ length: n }, (_, i) => f((i * 167 + 120) % W, (i * 241 + 500) % H, i + n))}</>
)
const petal = (x: number, y: number, i: number) => <ellipse key={i} cx={x} cy={y} rx="17" ry="9" fill={i % 3 ? '#FFC9DE' : '#FFE3EE'} stroke="#F7A8C6" strokeWidth="1.5" transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />
const leaf = (x: number, y: number, i: number) => <path key={i} d={`M${x} ${y - 16} Q${x + 18} ${y} ${x} ${y + 16} Q${x - 18} ${y} ${x} ${y - 16}Z`} fill={['#F4A04E', '#E9784A', '#F7C64A'][i % 3]} transform={`rotate(${(i * 61) % 180} ${x} ${y})`} />
const flake = (x: number, y: number, i: number) => <circle key={i} cx={x} cy={y} r={4 + (i % 3) * 2.5} fill="#fff" opacity=".95" />

/** layer: 'back' = 스티커 뒤 (해·화산·파도·얼음), 'front' = 스티커 앞 (꽃잎·낙엽·눈) */
export function AmbientFx({ w, special, weather, layer }: { w: World; special: string | null; weather: Weather; layer: 'back' | 'front' }) {
  const hz = landOf(w.land).horizon
  const parts: ReactNode[] = []
  if (layer === 'front') {
  if (w.season === 'spring') parts.push(<g key="sp" className={css.petalFall}>{fall(14, petal)}</g>)
  if (w.season === 'autumn' && special !== 'leaves') parts.push(<g key="au" className={css.leafLoop}>{fall(10, leaf)}</g>)
  if (w.season === 'winter' && weather !== 'snow') parts.push(<g key="wi" className={css.snowSoft}>{fall(22, flake)}</g>)
  } else {
  if (w.season === 'summer' && w.sky === 'day') parts.push(
    <g key="su">
      <g className={css.sunBeams} opacity=".22">
        {[0, 1, 2].map((i) => <path key={i} d={`M${1390 - i * 40} 130 L${560 - i * 260} ${H} L${760 - i * 260} ${H}Z`} fill="#FFF3B0" style={{ animationDelay: i * 1.3 + 's' }} />)}
      </g>
      <g transform="translate(1390 130)">
        <circle r="92" fill="#FFE27A" opacity=".35" className={css.sunHalo} />
        <circle r="56" fill="#FFE27A" stroke="#F2B84B" strokeWidth="5" />
        <circle cx="-18" cy="-8" r="6" fill={O} /><circle cx="18" cy="-8" r="6" fill={O} />
        <path d="M-20 12 Q0 30 20 12" fill="none" stroke={O} strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="-32" cy="10" rx="9" ry="6" fill="#FF9E7A" opacity=".6" /><ellipse cx="32" cy="10" rx="9" ry="6" fill="#FF9E7A" opacity=".6" />
      </g>
    </g>,
  )
  /* 나라 */
  if (w.land === 'volcano') parts.push(
    <g key="vo">
      {/* 흘러내리는 용암 (천천히 반짝) */}
      <g className={css.lavaFlow}>
        <path d="M748 226 Q730 270 700 300 Q680 330 690 360 Q700 380 670 420" fill="none" stroke="#FF9A52" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M850 226 Q872 280 900 310 Q930 350 912 400 Q904 430 930 470" fill="none" stroke="#FF9A52" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M800 230 Q806 280 790 320" fill="none" stroke="#FF9A52" strokeWidth="18" strokeLinecap="round" />
        <path d="M748 226 Q730 270 700 300 Q680 330 690 360 Q700 380 670 420 M850 226 Q872 280 900 310 Q930 350 912 400 Q904 430 930 470 M800 230 Q806 280 790 320" fill="none" stroke="#FFE08A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
      </g>
      <ellipse cx="800" cy="224" rx="80" ry="16" fill="#FFE08A" className={css.craterGlow} />
      <ellipse cx="800" cy="200" rx="120" ry="60" fill="#FFB067" opacity=".25" className={css.sunHalo} />
      {[[-150, 0], [-70, 0.4], [20, 0.8], [110, 1.2], [170, 1.6], [-20, 2.0], [60, 2.4], [-110, 2.7]].map(([dx, d], i) => (
        <circle key={i} cx="800" cy="222" r={14 + (i % 3) * 6} fill={i % 2 ? '#FFB067' : '#FF8F5A'} stroke="#E8743A" strokeWidth="3"
          className={css.lava} style={{ '--dx': dx + 'px', animationDelay: d + 's' } as CSSProperties} />
      ))}
      <g className={css.bigSmoke}>
        {[[800, 150, 40], [760, 90, 52], [830, 40, 62], [790, -20, 70]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#E9E3EE" opacity=".85" style={{ animationDelay: i * 0.7 + 's' }} />)}
      </g>
    </g>,
  )
  if (w.land === 'sea' && special !== 'waves') parts.push(
    <g key="se" className={css.waves}>{[650, 740, 850].map((y, i) => <path key={i} d={`M-100 ${y} q50 -16 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />)}</g>,
  )
  if (w.land === 'ice') parts.push(
    <g key="ic">{[[150, hz - 60], [1320, hz - 90], [690, hz - 40], [1100, hz + 300], [420, hz + 220], [900, hz + 380]].map(([x, y], i) => (
      <path key={i} d={`M${x} ${y - 14} Q${x + 2} ${y - 2} ${x + 14} ${y} Q${x + 2} ${y + 2} ${x} ${y + 14} Q${x - 2} ${y + 2} ${x - 14} ${y} Q${x - 2} ${y - 2} ${x} ${y - 14}Z`} fill="#fff" className={css.iceTwinkle} style={{ animationDelay: i * 0.6 + 's' }} />
    ))}</g>,
  )
  }
  if (!parts.length) return null
  return <g className={css.ambient}>{parts}</g>
}
