import { useId, type ReactNode } from 'react'
import css from './scenery.module.css'

/* 동화책 장면 배경 (19차 B) — 예전엔 그라디언트 + 이모지 3개(밤 = 🌙⭐✨)만 둥둥 떠 있었음.
   장소마다 그린 풍경: 하늘(해 빛무리·흘러가는 구름 / 밤 = 반짝이는 별밭·빛나는 달) + 먼 언덕 + 장소 소품 + 움직이는 것들.
   움직임은 transform·opacity 만, 천천히(4~40초). 그림 변환(restyle)이 손대지 않게 data-raw. */

export type SceneId =
  | 'volcano' | 'nest' | 'lake' | 'jungle' | 'zoo' | 'farm' | 'icy' | 'town' | 'tower' | 'park' | 'beach'
  | 'moon' | 'stars' | 'rainbow' | 'reef' | 'deep' | 'island' | 'home' | 'night'

const W = 400, H = 700, GY = 470 // 땅 높이

/* 정해진 씨앗으로 늘 같은 자리 (다시 그려도 별이 튀지 않게) */
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

type Sky = { top: string; mid: string; low: string }
const SKY: Record<string, Sky> = {
  day: { top: '#8FD0FF', mid: '#C4E8FF', low: '#FFF3DA' },
  warm: { top: '#FFB98A', mid: '#FFD9B0', low: '#FFF1D6' },
  ice: { top: '#A9DBFF', mid: '#DDF2FF', low: '#F6FCFF' },
  night: { top: '#1E2452', mid: '#36407A', low: '#5B5F9E' },
  space: { top: '#1A1640', mid: '#3B2F78', low: '#6E4E9E' },
  dusk: { top: '#2E2A6E', mid: '#7A5AA8', low: '#E8A9C8' },
  sea: { top: '#9FDEFF', mid: '#5DB8EA', low: '#2F86C4' },
  deep: { top: '#3F95CF', mid: '#21679F', low: '#123F6E' },
}

function Defs({ id, sky }: { id: string; sky: Sky }) {
  return (
    <defs>
      <linearGradient id={id + 'sky'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky.top} /><stop offset=".55" stopColor={sky.mid} /><stop offset="1" stopColor={sky.low} />
      </linearGradient>
      <radialGradient id={id + 'sun'} cx=".42" cy=".38" r=".6">
        <stop offset="0" stopColor="#FFFDF0" /><stop offset=".5" stopColor="#FFE680" /><stop offset="1" stopColor="#FFC23D" />
      </radialGradient>
      <radialGradient id={id + 'glow'}>
        <stop offset="0" stopColor="#FFF6C8" stopOpacity=".9" /><stop offset=".4" stopColor="#FFF0A8" stopOpacity=".35" /><stop offset="1" stopColor="#FFF0A8" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + 'moon'} cx=".38" cy=".35" r=".7">
        <stop offset="0" stopColor="#FFFDF2" /><stop offset=".6" stopColor="#FFF1BF" /><stop offset="1" stopColor="#F4D98A" />
      </radialGradient>
      <radialGradient id={id + 'mglow'}>
        <stop offset="0" stopColor="#FFF7D6" stopOpacity=".55" /><stop offset=".5" stopColor="#C9C4FF" stopOpacity=".18" /><stop offset="1" stopColor="#C9C4FF" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id + 'cloud'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#E4EEFB" />
      </linearGradient>
      <linearGradient id={id + 'ray'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity=".42" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={id + 'water'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7FD0F5" /><stop offset="1" stopColor="#3C9AD6" />
      </linearGradient>
      <linearGradient id={id + 'sand'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FCE9BE" /><stop offset="1" stopColor="#F0CF8C" />
      </linearGradient>
      <radialGradient id={id + 'bub'} cx=".35" cy=".3" r=".7">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity=".9" /><stop offset=".35" stopColor="#E6F7FF" stopOpacity=".25" /><stop offset="1" stopColor="#BFE8FF" stopOpacity=".6" />
      </radialGradient>
    </defs>
  )
}

/* ---------- 하늘 ---------- */
function Sun({ id, x = 320, y = 110, r = 38 }: { id: string; x?: number; y?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 3} fill={`url(#${id}glow)`} className={css.breathe} />
      <g className={css.spinSlow}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M-5 ${-r - 8} Q0 ${-r - 30} 5 ${-r - 8}Z`} fill="#FFE27A" opacity=".75" transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle r={r} fill={`url(#${id}sun)`} />
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity=".7" transform="rotate(-30)" />
    </g>
  )
}
function Cloud({ id, x, y, s = 1, dur = 60, delay = 0 }: { id: string; x: number; y: number; s?: number; dur?: number; delay?: number }) {
  return (
    <g className={css.drift} style={{ animationDuration: dur + 's', animationDelay: -delay + 's' }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-52 14 C-66 14 -66 -8 -48 -8 C-46 -28 -18 -32 -8 -16 C0 -34 34 -30 34 -8 C52 -10 58 14 40 14Z" fill={`url(#${id}cloud)`} />
        <path d="M-50 12 C-40 18 30 18 40 12" stroke="#D3E2F5" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="-20" cy="-14" rx="12" ry="5" fill="#fff" opacity=".9" />
      </g>
    </g>
  )
}
function DayClouds({ id }: { id: string }) {
  return <><Cloud id={id} x={80} y={90} s={1} dur={70} /><Cloud id={id} x={230} y={170} s={0.7} dur={90} delay={30} /><Cloud id={id} x={360} y={250} s={0.55} dur={110} delay={60} /></>
}
function StarField({ seed = 7, n = 46, maxY = 420 }: { seed?: number; n?: number; maxY?: number }) {
  const r = rnd(seed)
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * W, y = r() * maxY, big = i % 7 === 0, s = big ? 7 + r() * 4 : 1.2 + r() * 1.8
        return big ? (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <g className={css.twinkle} style={{ animationDelay: -(r() * 4).toFixed(2) + 's', animationDuration: (3 + r() * 3).toFixed(2) + 's' }}>
              <circle r={s * 1.6} fill="#FFF6C8" opacity=".18" />
              <path d={`M0 ${-s} Q${s * 0.14} ${-s * 0.14} ${s} 0 Q${s * 0.14} ${s * 0.14} 0 ${s} Q${-s * 0.14} ${s * 0.14} ${-s} 0 Q${-s * 0.14} ${-s * 0.14} 0 ${-s}Z`} fill="#FFF8DA" />
              <circle r={s * 0.22} fill="#fff" />
            </g>
          </g>
        ) : (
          <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={s.toFixed(2)} fill={['#FFFFFF', '#FFF3C4', '#D9E4FF'][i % 3]} className={css.twinkle}
            style={{ animationDelay: -(r() * 5).toFixed(2) + 's', animationDuration: (2.5 + r() * 4).toFixed(2) + 's' }} />
        )
      })}
      <g className={css.shoot}>
        <path d="M0 0 L-70 -28" stroke="#FFF6D6" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
        <circle r="3" fill="#fff" />
      </g>
    </g>
  )
}
function Moon({ id, x = 300, y = 120, r = 44 }: { id: string; x?: number; y?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 3.2} fill={`url(#${id}mglow)`} className={css.breathe} />
      <circle r={r} fill={`url(#${id}moon)`} />
      <circle cx={-r * 0.3} cy={r * 0.25} r={r * 0.16} fill="#EBCB7A" opacity=".45" />
      <circle cx={r * 0.32} cy={-r * 0.18} r={r * 0.11} fill="#EBCB7A" opacity=".4" />
      <circle cx={r * 0.18} cy={r * 0.45} r={r * 0.08} fill="#EBCB7A" opacity=".4" />
      {/* 잠든 달님 얼굴 */}
      <path d={`M${-r * 0.42} ${-r * 0.05} q${r * 0.12} ${r * 0.12} ${r * 0.24} 0`} stroke="#B98F3E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d={`M${r * 0.06} ${-r * 0.05} q${r * 0.12} ${r * 0.12} ${r * 0.24} 0`} stroke="#B98F3E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <ellipse cx={-r * 0.45} cy={r * 0.18} rx={r * 0.1} ry={r * 0.06} fill="#FFB3A8" opacity=".6" />
      <ellipse cx={r * 0.4} cy={r * 0.18} rx={r * 0.1} ry={r * 0.06} fill="#FFB3A8" opacity=".6" />
    </g>
  )
}
function Planet({ x, y, r, c1, c2, ring }: { x: number; y: number; r: number; c1: string; c2: string; ring?: string }) {
  const id = 'pl' + Math.round(x) + Math.round(y)
  return (
    <g transform={`translate(${x} ${y})`} className={css.bob} style={{ animationDuration: '7s' }}>
      <defs><radialGradient id={id} cx=".35" cy=".3" r=".75"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient></defs>
      {ring && <ellipse rx={r * 1.8} ry={r * 0.45} fill="none" stroke={ring} strokeWidth={r * 0.16} opacity=".85" transform="rotate(-16)" />}
      <circle r={r} fill={`url(#${id})`} />
      <path d={`M${-r * 0.8} ${-r * 0.2} q${r * 0.8} ${r * 0.3} ${r * 1.6} 0`} stroke={c1} strokeWidth={r * 0.12} fill="none" opacity=".5" />
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.28} ry={r * 0.15} fill="#fff" opacity=".55" transform="rotate(-30)" />
      {ring && <path d={`M${-r * 1.75} ${r * 0.1} A${r * 1.8} ${r * 0.45} 0 0 0 ${r * 1.75} ${-r * 0.1}`} fill="none" stroke={ring} strokeWidth={r * 0.16} transform="rotate(-16)" />}
    </g>
  )
}

/* ---------- 땅 ---------- */
function Hills({ far, near, ground }: { far: string; near: string; ground: string }) {
  return (
    <g>
      <path d={`M0 ${GY - 70} C60 ${GY - 130} 130 ${GY - 120} 190 ${GY - 70} C250 ${GY - 140} 340 ${GY - 140} 400 ${GY - 80} L400 ${H} L0 ${H}Z`} fill={far} />
      <path d={`M0 ${GY - 20} C90 ${GY - 70} 180 ${GY - 40} 240 ${GY - 30} C310 ${GY - 60} 370 ${GY - 50} 400 ${GY - 30} L400 ${H} L0 ${H}Z`} fill={near} />
      <path d={`M0 ${GY} C120 ${GY - 16} 280 ${GY - 16} 400 ${GY} L400 ${H} L0 ${H}Z`} fill={ground} />
      <path d={`M0 ${GY + 2} C120 ${GY - 14} 280 ${GY - 14} 400 ${GY + 2}`} stroke="#fff" strokeOpacity=".35" strokeWidth="4" fill="none" />
    </g>
  )
}
function Grass({ y = GY + 30, c = '#6DBF5B', seed = 3 }: { y?: number; c?: string; seed?: number }) {
  const r = rnd(seed)
  return <g>{Array.from({ length: 14 }, (_, i) => { const x = 10 + i * 29 + r() * 10, yy = y + r() * 160; return <path key={i} d={`M${x} ${yy} q-3 -12 -8 -16 M${x} ${yy} q1 -14 0 -20 M${x} ${yy} q4 -10 9 -14`} stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".8" /> })}</g>
}
function Flower({ x, y, c = '#FF9CC2', s = 1 }: { x: number; y: number; c?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 q-2 -14 0 -26" stroke="#5BAE4E" strokeWidth="3" fill="none" />
      <path d="M0 -10 q-10 -6 -12 2 q8 2 12 -2" fill="#6DBF5B" />
      <g transform="translate(0 -30)" className={css.sway} style={{ animationDuration: '4s' }}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-7" rx="5.5" ry="8" fill={c} transform={`rotate(${a})`} />)}
        <circle r="5" fill="#FFD84D" /><circle cx="-1.5" cy="-1.5" r="1.6" fill="#fff" opacity=".8" />
      </g>
    </g>
  )
}
function RoundTree({ x, y, s = 1, c = '#5DBB63' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-7 0 L-5 -48 L5 -48 L7 0Z" fill="#B07A4F" />
      <path d="M-2 -20 L-12 -32 M2 -30 L12 -40" stroke="#9A6640" strokeWidth="3" strokeLinecap="round" />
      <g className={css.sway} style={{ animationDuration: '6s' }}>
        <circle cx="-22" cy="-62" r="24" fill={c} /><circle cx="22" cy="-62" r="24" fill={c} /><circle cy="-86" r="30" fill={c} />
        <circle cx="-10" cy="-96" r="12" fill="#fff" opacity=".22" />
        <circle cx="-18" cy="-60" r="4" fill="#FF8A80" /><circle cx="16" cy="-74" r="4" fill="#FF8A80" /><circle cx="4" cy="-52" r="4" fill="#FF8A80" />
      </g>
    </g>
  )
}
function Palm({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-6 0 C-4 -40 4 -80 16 -120 L24 -118 C14 -80 8 -40 8 0Z" fill="#C58B55" />
      {[-110, -90, -70, -50, -30].map((yy) => <path key={yy} d={`M${(yy + 130) * -0.12 + 4} ${yy} l12 -2`} stroke="#A06A3C" strokeWidth="2" />)}
      <g transform="translate(20 -120)" className={css.sway} style={{ animationDuration: '5s' }}>
        {[-160, -120, -60, -20, 20, -90].map((a, i) => (
          <path key={i} d="M0 0 C20 -18 50 -14 64 6 C46 -2 24 0 0 0Z" fill={i % 2 ? '#4FAF5C' : '#62C46B'} transform={`rotate(${a + 90})`} />
        ))}
        <circle cx="-6" cy="6" r="6" fill="#8A5A34" /><circle cx="5" cy="8" r="6" fill="#7A4E2C" />
      </g>
    </g>
  )
}
function Butterfly({ x, y, c = '#FF9CC2', delay = 0 }: { x: number; y: number; c?: string; delay?: number }) {
  return (
    <g className={css.flutterPath} style={{ animationDelay: -delay + 's' }}>
      <g transform={`translate(${x} ${y})`}>
        <g className={css.flap}>
          <ellipse cx="-7" cy="-4" rx="8" ry="10" fill={c} /><ellipse cx="7" cy="-4" rx="8" ry="10" fill={c} />
          <ellipse cx="-6" cy="7" rx="5" ry="6" fill={c} opacity=".85" /><ellipse cx="6" cy="7" rx="5" ry="6" fill={c} opacity=".85" />
          <circle cx="-7" cy="-5" r="3" fill="#fff" opacity=".6" /><circle cx="7" cy="-5" r="3" fill="#fff" opacity=".6" />
        </g>
        <rect x="-1.6" y="-8" width="3.2" height="18" rx="1.6" fill="#5B4A6E" />
      </g>
    </g>
  )
}
function Bubbles({ id, n = 10, seed = 5 }: { id: string; n?: number; seed?: number }) {
  const r = rnd(seed)
  return <g>{Array.from({ length: n }, (_, i) => {
    const x = 20 + r() * 360, s = 4 + r() * 10
    return <circle key={i} cx={x.toFixed(1)} cy={H + 20} r={s.toFixed(1)} fill={`url(#${id}bub)`} stroke="#E9F8FF" strokeOpacity=".7" className={css.rise}
      style={{ animationDuration: (8 + r() * 8).toFixed(1) + 's', animationDelay: -(r() * 16).toFixed(1) + 's' }} />
  })}</g>
}
function Waves({ y, c1, c2 }: { y: number; c1: string; c2: string }) {
  const wave = (yy: number) => `M-400 ${yy} ` + Array.from({ length: 16 }, (_, i) => 'q25 -12 50 0 q25 12 50 0').join(' ') + ` L1200 ${H} L-400 ${H}Z`
  return (
    <g>
      <path d={wave(y)} fill={c1} className={css.waveA} />
      <path d={wave(y + 18)} fill={c2} className={css.waveB} />
      <path d={`M-400 ${y + 6} ` + Array.from({ length: 16 }, () => 'q25 -10 50 0 q25 10 50 0').join(' ')} stroke="#fff" strokeOpacity=".55" strokeWidth="3" fill="none" className={css.waveA} />
    </g>
  )
}
function Seaweed({ x, h = 140, c = '#4FB37A' }: { x: number; h?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${H - 40})`}>
      <g className={css.sway} style={{ animationDuration: '5s' }}>
        <path d={`M0 0 C-14 ${-h * 0.25} 14 ${-h * 0.5} 0 ${-h * 0.75} C-10 ${-h * 0.88} 6 ${-h} 0 ${-h} C14 ${-h * 0.85} 10 ${-h * 0.5} 12 ${-h * 0.3} C18 ${-h * 0.15} 10 0 10 0Z`} fill={c} />
        <path d={`M5 -6 C-4 ${-h * 0.3} 10 ${-h * 0.55} 2 ${-h * 0.85}`} stroke="#fff" strokeOpacity=".25" strokeWidth="2" fill="none" />
      </g>
    </g>
  )
}
function Coral({ x, c = '#FF8FA3', s = 1 }: { x: number; c?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${H - 40}) scale(${s})`}>
      <path d="M0 0 L0 -40 M0 -24 L-18 -48 M0 -30 L16 -56 M-18 -48 L-24 -66 M-18 -48 L-6 -64 M16 -56 L26 -72 M16 -56 L8 -74" stroke={c} strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M-3 -6 L-3 -36" stroke="#fff" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}
function Rays({ id }: { id: string }) {
  return <g className={css.breathe} style={{ animationDuration: '7s' }}>{[40, 140, 250, 340].map((x, i) => <path key={i} d={`M${x} -10 L${x + 50} -10 L${x - 20 + i * 10} ${H} L${x - 90 + i * 10} ${H}Z`} fill={`url(#${id}ray)`} />)}</g>
}
function House({ x, y, s = 1, wall = '#FFF1DC', roof = '#F2836B', lit = false }: { x: number; y: number; s?: number; wall?: string; roof?: string; lit?: boolean }) {
  const win = lit ? '#FFE27A' : '#BFE6FF'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-50" y="-70" width="100" height="70" rx="6" fill={wall} />
      <path d="M-62 -66 L0 -118 L62 -66 Q64 -60 58 -60 L-58 -60 Q-64 -60 -62 -66Z" fill={roof} />
      <rect x="22" y="-118" width="14" height="30" rx="3" fill="#C9705C" />
      <rect x="-12" y="-40" width="24" height="40" rx="10" fill="#C98A5B" /><circle cx="6" cy="-20" r="2.4" fill="#FFD84D" />
      <rect x="-40" y="-52" width="22" height="20" rx="4" fill={win} /><path d="M-29 -52 v20 M-40 -42 h22" stroke="#fff" strokeWidth="2" />
      <rect x="18" y="-52" width="22" height="20" rx="4" fill={win} /><path d="M29 -52 v20 M18 -42 h22" stroke="#fff" strokeWidth="2" />
      {lit && <>
        <defs><radialGradient id="litGlow"><stop offset="0" stopColor="#FFE9A0" stopOpacity=".55" /><stop offset="1" stopColor="#FFE9A0" stopOpacity="0" /></radialGradient></defs>
        <circle cx="-29" cy="-42" r="30" fill="url(#litGlow)" className={css.breathe} /><circle cx="29" cy="-42" r="30" fill="url(#litGlow)" className={css.breathe} style={{ animationDelay: '-2s' }} />
      </>}
    </g>
  )
}
function Building({ x, w, h, c, wins = '#D6EEFF' }: { x: number; w: number; h: number; c: string; wins?: string }) {
  const cols = Math.max(2, Math.floor(w / 22)), rows = Math.floor(h / 28)
  return (
    <g>
      <rect x={x} y={GY - h} width={w} height={h} rx="6" fill={c} />
      <rect x={x} y={GY - h} width={w * 0.22} height={h} rx="6" fill="#fff" opacity=".18" />
      {Array.from({ length: rows * cols }, (_, i) => {
        const cx = x + 8 + (i % cols) * ((w - 16) / cols), cy = GY - h + 12 + Math.floor(i / cols) * 28
        return <rect key={i} x={cx} y={cy} width={(w - 16) / cols - 6} height="14" rx="3" fill={wins} opacity={(i * 7) % 5 === 0 ? 1 : 0.75} />
      })}
    </g>
  )
}

/* ---------- 장소별 풍경 ---------- */
function Place({ p, id }: { p: SceneId; id: string }) {
  switch (p) {
    case 'volcano': return <>
      <Sun id={id} x={70} y={100} r={32} /><DayClouds id={id} />
      <g transform={`translate(270 ${GY - 60})`}>
        {[0, 1, 2].map((i) => <circle key={i} cx={i * 6 - 6} cy={-170} r={22 + i * 6} fill="#E9E1EF" className={css.smoke} style={{ animationDelay: -i * 2 + 's' }} />)}
        <path d="M-120 60 L-28 -150 Q0 -164 28 -150 L120 60Z" fill="#B7836A" />
        <path d="M-28 -150 Q0 -164 28 -150 L16 -126 Q6 -110 0 -132 Q-8 -108 -16 -128Z" fill="#FF8C5A" />
        <path d="M-28 -150 L-60 -70 M28 -150 L50 -90" stroke="#9A6A55" strokeWidth="6" strokeLinecap="round" opacity=".5" />
        <path d="M-6 -140 C-10 -110 4 -100 -2 -70" stroke="#FFB070" strokeWidth="7" strokeLinecap="round" fill="none" className={css.breathe} />
      </g>
      <Hills far="#A7D98C" near="#8CCB72" ground="#9DD47E" /><Grass />
      <Palm x={50} y={GY + 6} s={1} /><Palm x={360} y={GY + 14} s={0.8} flip />
      <path d={`M120 ${GY + 30} q20 -40 40 0 q-20 -14 -40 0`} fill="#4FAF5C" /><path d={`M300 ${GY + 40} q-24 -36 -44 4 q24 -12 44 -4`} fill="#62C46B" />
    </>
    case 'nest': return <>
      <Sun id={id} x={320} y={100} /><DayClouds id={id} />
      <Hills far="#CFE6A0" near="#B9DC8C" ground="#D7E9A5" /><Grass c="#B4A35A" />
      <g transform={`translate(330 ${GY + 30})`}>
        <ellipse rx="70" ry="24" fill="#C9A06A" />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${-66 + i * 10} ${-4 + (i % 3) * 6} q10 -10 22 0`} stroke="#A57B48" strokeWidth="3" fill="none" />)}
        {[[-26, -24, '#FFF4DC'], [4, -30, '#E6F4FF'], [32, -22, '#FFE6EE']].map(([ex, ey, c], i) => (
          <g key={i} transform={`translate(${ex} ${ey})`} className={css.wobble} style={{ animationDelay: -i * 0.8 + 's' }}>
            <ellipse rx="16" ry="21" fill={c as string} /><circle cx="-4" cy="-6" r="3" fill="#B9D9A0" /><circle cx="6" cy="4" r="2.4" fill="#B9D9A0" />
            <ellipse cx="-6" cy="-10" rx="4" ry="6" fill="#fff" opacity=".8" />
          </g>
        ))}
      </g>
      <RoundTree x={50} y={GY + 6} s={0.9} c="#7CC36A" /><Flower x={150} y={GY + 60} c="#FFD84D" /><Flower x={200} y={GY + 90} />
    </>
    case 'lake': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Hills far="#A9D9A0" near="#8FCB86" ground="#9ED48E" />
      <ellipse cx="200" cy={GY + 70} rx="230" ry="60" fill={`url(#${id}water)`} />
      <g className={css.waveA}><path d={`M-20 ${GY + 60} q30 -8 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0`} stroke="#fff" strokeOpacity=".6" strokeWidth="3" fill="none" /></g>
      <ellipse cx="160" cy={GY + 80} rx="26" ry="8" fill="#6FCF7C" /><ellipse cx="260" cy={GY + 100} rx="20" ry="6" fill="#6FCF7C" />
      <Flower x={160} y={GY + 78} c="#FFC4DC" s={0.6} />
      <Palm x={40} y={GY + 20} s={0.9} /><path d={`M370 ${GY + 30} l-6 -50 M376 ${GY + 30} l4 -56 M382 ${GY + 30} l12 -44`} stroke="#6E9E4A" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="374" cy={GY - 22} rx="4" ry="10" fill="#8B5E3C" /><ellipse cx="392" cy={GY - 12} rx="4" ry="10" fill="#8B5E3C" />
    </>
    case 'jungle': return <>
      <Sun id={id} x={200} y={90} r={30} />
      <Hills far="#7FC77A" near="#62B565" ground="#7CC36A" />
      {[[-10, 0.95, false], [90, 0.75, true], [300, 0.85, false], [400, 1, true]].map(([x, s, f], i) => <Palm key={i} x={x as number} y={GY + 20} s={s as number} flip={f as boolean} />)}
      <path d={`M0 0 C30 60 10 120 40 180`} stroke="#4E9E4A" strokeWidth="5" fill="none" className={css.sway} />
      <path d={`M380 0 C350 80 380 140 350 210`} stroke="#4E9E4A" strokeWidth="5" fill="none" className={css.sway} style={{ animationDelay: '-2s' }} />
      {[[40, 180], [350, 210]].map(([x, y], i) => <g key={i}>{[0, 1, 2].map((k) => <ellipse key={k} cx={x + (k - 1) * 10} cy={y - 20 - k * 30} rx="9" ry="5" fill="#62C46B" transform={`rotate(${k % 2 ? 30 : -30} ${x} ${y - 20 - k * 30})`} />)}</g>)}
      <Grass c="#3F8F45" /><Butterfly x={120} y={300} /><Butterfly x={280} y={360} c="#FFD84D" delay={3} />
      <Flower x={170} y={GY + 70} c="#FF8A80" /><Flower x={240} y={GY + 110} c="#C9A2FF" />
    </>
    case 'zoo': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Hills far="#BFE3A4" near="#A6D88E" ground="#BEE29C" /><Grass />
      <g>{Array.from({ length: 11 }, (_, i) => <g key={i}><rect x={i * 38} y={GY - 30} width="14" height="50" rx="5" fill="#E8B97F" /><path d={`M${i * 38} ${GY - 30} l7 -10 l7 10`} fill="#E8B97F" /></g>)}
        <rect x="0" y={GY - 16} width="400" height="8" rx="4" fill="#D9A469" /><rect x="0" y={GY + 4} width="400" height="8" rx="4" fill="#D9A469" /></g>
      {[[80, '#FF9CC2'], [110, '#7FC8FF'], [320, '#FFD84D']].map(([x, c], i) => (
        <g key={i} className={css.bob} style={{ animationDelay: -i + 's' }}>
          <path d={`M${x} ${GY - 120} q-6 40 4 90`} stroke="#9A8FB0" strokeWidth="1.5" fill="none" />
          <ellipse cx={x as number} cy={GY - 150} rx="20" ry="25" fill={c as string} /><path d={`M${x} ${GY - 125} l-5 6 h10z`} fill={c as string} />
          <ellipse cx={(x as number) - 7} cy={GY - 160} rx="5" ry="8" fill="#fff" opacity=".6" />
        </g>
      ))}
      <RoundTree x={200} y={GY - 10} s={0.8} /><Flower x={30} y={GY + 70} c="#FFD84D" /><Flower x={370} y={GY + 90} />
    </>
    case 'farm': return <>
      <Sun id={id} x={80} y={100} /><DayClouds id={id} />
      <Hills far="#D6E8A0" near="#C3DE88" ground="#D9E9A5" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${-40 + i * 20} ${H} L200 ${GY + 10}`} stroke="#B8CC70" strokeWidth="10" opacity=".55" />)}
      <g transform={`translate(310 ${GY + 10})`}>
        <rect x="-56" y="-80" width="112" height="80" fill="#E8735E" /><path d="M-66 -76 L0 -126 L66 -76Z" fill="#C9544A" />
        <rect x="-22" y="-50" width="44" height="50" fill="#FFF3E0" /><path d="M-22 -50 L22 0 M22 -50 L-22 0" stroke="#E8735E" strokeWidth="5" />
        <circle cy="-92" r="10" fill="#FFF3E0" />
      </g>
      {[[50, 1], [90, 0.8], [130, 0.9]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} ${GY + 60}) scale(${s})`}>
          <path d="M0 0 L0 -70" stroke="#5BAE4E" strokeWidth="5" /><path d="M0 -30 q-18 -6 -20 6 q12 2 20 -6" fill="#6DBF5B" />
          <g transform="translate(0 -78)" className={css.sway}>{Array.from({ length: 12 }, (_, k) => <ellipse key={k} cy="-14" rx="5" ry="11" fill="#FFCD3C" transform={`rotate(${k * 30})`} />)}<circle r="10" fill="#8B5E3C" /></g>
        </g>
      ))}
      <Grass c="#9DB85A" />
    </>
    case 'icy': return <>
      <Hills far="#E6F4FD" near="#D6ECFA" ground="#F4FBFF" />
      <path d={`M10 ${GY} L60 ${GY - 120} L90 ${GY - 80} L120 ${GY - 140} L180 ${GY}Z`} fill="#DDF0FC" /><path d={`M60 ${GY - 120} L70 ${GY} M120 ${GY - 140} L110 ${GY}`} stroke="#B9DDF5" strokeWidth="4" />
      <path d={`M260 ${GY} L300 ${GY - 90} L340 ${GY - 60} L400 ${GY - 110} L400 ${GY}Z`} fill="#CFE8F9" />
      <ellipse cx="200" cy={GY + 90} rx="120" ry="24" fill="#B8E2F7" /><path d={`M100 ${GY + 90} q100 -14 200 0`} stroke="#fff" strokeWidth="3" fill="none" opacity=".7" />
      <g transform={`translate(330 ${GY + 30})`}>
        <circle cy="-20" r="26" fill="#fff" /><circle cy="-62" r="18" fill="#fff" />
        <circle cx="-6" cy="-66" r="2.6" fill="#2A2740" /><circle cx="6" cy="-66" r="2.6" fill="#2A2740" /><path d="M0 -60 l12 4 l-12 2z" fill="#FF9A4D" />
        <path d="M-18 -50 q18 10 36 0 l0 8 q-18 8 -36 0z" fill="#FF8A80" />
      </g>
      <Snow />
    </>
    case 'town': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Hills far="#C7E2B5" near="#B5D9A0" ground="#C9E4B2" />
      <House x={90} y={GY + 10} s={0.9} /><House x={300} y={GY + 4} s={0.75} wall="#E6F4FF" roof="#7FB5E8" />
      <rect x="0" y={GY + 40} width="400" height="40" fill="#D9D3E4" /><path d={`M0 ${GY + 60} h400`} stroke="#fff" strokeWidth="4" strokeDasharray="20 18" />
      <RoundTree x={200} y={GY + 20} s={0.7} /><Flower x={30} y={GY + 120} c="#FFD84D" /><Flower x={370} y={GY + 130} />
    </>
    case 'tower': return <>
      <Sun id={id} x={70} y={90} r={30} />
      <Building x={20} w={80} h={260} c="#AFC6EA" /><Building x={110} w={70} h={340} c="#C7B7EA" /><Building x={190} w={90} h={220} c="#9FD3D8" /><Building x={290} w={90} h={300} c="#F2C7A8" />
      <DayClouds id={id} />
      <rect x="0" y={GY} width="400" height={H - GY} fill="#CBD8E8" /><path d={`M0 ${GY + 40} h400`} stroke="#fff" strokeWidth="4" strokeDasharray="20 18" />
      <RoundTree x={60} y={GY + 100} s={0.6} /><RoundTree x={340} y={GY + 110} s={0.6} />
    </>
    case 'park': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Hills far="#B8E2A0" near="#9FD58A" ground="#AEDC93" /><Grass />
      <RoundTree x={60} y={GY + 10} s={1.1} /><RoundTree x={360} y={GY + 6} s={0.9} c="#7CC36A" />
      <path d={`M140 ${GY + 160} C180 ${GY + 60} 230 ${GY + 60} 260 ${GY}`} stroke="#F4E3C4" strokeWidth="40" fill="none" strokeLinecap="round" />
      <g transform={`translate(250 ${GY - 6})`}><rect x="-30" y="-18" width="60" height="8" rx="3" fill="#C98A5B" /><rect x="-30" y="-6" width="60" height="8" rx="3" fill="#C98A5B" /><path d="M-24 2 v14 M24 2 v14" stroke="#8A5A34" strokeWidth="4" /></g>
      <Flower x={110} y={GY + 70} /><Flower x={300} y={GY + 90} c="#FFD84D" /><Flower x={340} y={GY + 140} c="#C9A2FF" /><Butterfly x={180} y={340} />
    </>
    case 'beach': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Waves y={GY - 70} c1="#7FD0F5" c2="#5DB8EA" />
      <path d={`M0 ${GY - 10} C120 ${GY - 30} 260 ${GY - 30} 400 ${GY - 6} L400 ${H} L0 ${H}Z`} fill={`url(#${id}sand)`} />
      <g transform={`translate(320 ${GY + 30})`}>
        <path d="M0 0 L-8 -110" stroke="#9A8FB0" strokeWidth="4" />
        <path d="M-70 -96 Q-8 -150 54 -110 Q-8 -118 -70 -96Z" fill="#FF8A80" /><path d="M-30 -116 Q-10 -140 14 -126 L-8 -110Z" fill="#fff" opacity=".8" />
      </g>
      <g transform={`translate(80 ${GY + 70})`}><path d="M-16 0 C-16 -22 16 -22 16 0Z" fill="#FFC4DC" />{[-10, -4, 2, 8].map((x) => <path key={x} d={`M0 0 L${x} -14`} stroke="#F48FB1" strokeWidth="1.6" />)}</g>
      <g transform={`translate(190 ${GY + 120})`}><path d="M0 -14 L4 -4 L14 -4 L6 2 L9 12 L0 6 L-9 12 L-6 2 L-14 -4 L-4 -4Z" fill="#FFB36B" /></g>
      <Palm x={30} y={GY + 10} s={0.8} />
    </>
    case 'island': return <>
      <Sun id={id} /><DayClouds id={id} />
      <Waves y={GY - 80} c1="#7FD0F5" c2="#4FAEE2" />
      <ellipse cx="200" cy={GY + 60} rx="230" ry="80" fill={`url(#${id}sand)`} />
      <Palm x={90} y={GY + 20} s={1} /><Palm x={330} y={GY + 30} s={0.8} flip />
      <g transform={`translate(240 ${GY + 40})`}>
        <rect x="-30" y="-26" width="60" height="30" rx="5" fill="#B9773F" /><path d="M-30 -26 Q0 -50 30 -26Z" fill="#9A5E2E" />
        <rect x="-30" y="-14" width="60" height="5" fill="#FFCD3C" /><rect x="-5" y="-22" width="10" height="12" rx="2" fill="#FFCD3C" />
        <circle cx="-14" cy="-34" r="4" fill="#FFE27A" className={css.twinkle} /><circle cx="16" cy="-38" r="3" fill="#fff" className={css.twinkle} style={{ animationDelay: '-1s' }} />
      </g>
    </>
    case 'moon': return <>
      <StarField seed={11} />
      <Planet x={80} y={140} r={22} c1="#FFC4DC" c2="#E68AB0" ring="#FFE3A8" />
      <path d={`M-20 ${GY - 10} C100 ${GY - 60} 300 ${GY - 60} 420 ${GY - 10} L420 ${H} L-20 ${H}Z`} fill="#D9D4EC" />
      {[[80, GY + 40, 34], [260, GY + 20, 22], [320, GY + 110, 40], [150, GY + 130, 18]].map(([x, y, r], i) => <g key={i}><ellipse cx={x} cy={y} rx={r} ry={r * 0.4} fill="#BDB5DA" /><ellipse cx={x} cy={y - r * 0.08} rx={r * 0.8} ry={r * 0.28} fill="#ADA4CE" /></g>)}
      <g transform={`translate(330 ${GY - 30})`}><path d="M0 0 L0 -60" stroke="#E7E3F2" strokeWidth="3" /><path d="M0 -60 L34 -50 L0 -40Z" fill="#FF8A80" className={css.sway} /></g>
      <g transform="translate(280 220)" className={css.bob} style={{ animationDuration: '9s' }}><circle r="24" fill="#FFF1BF" opacity=".9" /><circle cx="8" cy="-4" r="20" fill="#36407A" /></g>
    </>
    case 'stars': return <>
      <StarField seed={23} n={60} maxY={600} />
      <Planet x={300} y={160} r={34} c1="#B9E4FF" c2="#6F9FE0" ring="#FFD8A8" /><Planet x={70} y={330} r={18} c1="#FFE3A8" c2="#F2A65A" />
      <g transform={`translate(200 ${GY + 40})`}>
        {[-120, -40, 40, 120].map((x, i) => <g key={i} transform={`translate(${x} ${(i % 2) * 30})`} className={css.bob} style={{ animationDelay: -i + 's' }}>
          <ellipse rx="46" ry="14" fill="#B6A8E8" /><ellipse cy="-4" rx="38" ry="9" fill="#D6CCF6" />
        </g>)}
      </g>
    </>
    case 'rainbow': return <>
      <StarField seed={31} n={36} maxY={360} />
      <g transform={`translate(200 ${GY + 40})`} opacity=".9">
        {['#FF9AAE', '#FFC27A', '#FFE47A', '#9EE6A0', '#8FCBFF', '#B9A2FF'].map((c, i) => <path key={i} d={`M${-220 + i * 14} 0 A${220 - i * 14} ${220 - i * 14} 0 0 1 ${220 - i * 14} 0`} stroke={c} strokeWidth="15" fill="none" />)}
      </g>
      <Planet x={70} y={120} r={20} c1="#FFE3A8" c2="#F2A65A" ring="#FFC4DC" />
      <path d={`M-20 ${GY + 20} C100 ${GY - 30} 300 ${GY - 30} 420 ${GY + 20} L420 ${H} L-20 ${H}Z`} fill="#E6CCEF" />
      <Cloud id={id} x={60} y={GY + 30} s={0.9} dur={80} /><Cloud id={id} x={330} y={GY + 40} s={0.8} dur={100} delay={40} />
    </>
    case 'reef': return <>
      <Rays id={id} />
      <path d={`M0 ${H - 60} C100 ${H - 90} 300 ${H - 80} 400 ${H - 60} L400 ${H} L0 ${H}Z`} fill={`url(#${id}sand)`} />
      <Coral x={60} /><Coral x={130} c="#FFB36B" s={0.8} /><Seaweed x={200} /><Coral x={300} c="#C9A2FF" s={1.1} /><Seaweed x={360} h={110} c="#62C46B" />
      <Fish x={90} y={260} c="#FFB36B" /><Fish x={260} y={360} c="#7FC8FF" delay={4} /><Fish x={180} y={180} c="#FF9CC2" delay={8} s={0.7} />
      <Bubbles id={id} />
    </>
    case 'deep': return <>
      <Rays id={id} />
      <path d={`M0 ${H - 50} C100 ${H - 70} 300 ${H - 70} 400 ${H - 50} L400 ${H} L0 ${H}Z`} fill="#2C5A86" />
      <Seaweed x={40} h={180} c="#3E9C72" /><Seaweed x={340} h={160} c="#3E9C72" />
      {[[100, 200], [300, 300], [180, 420]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`} className={css.bob} style={{ animationDelay: -i * 2 + 's', animationDuration: '6s' }}>
        <circle r="16" fill="#BFE8FF" opacity=".25" className={css.breathe} /><path d="M-12 0 Q0 -16 12 0Z" fill="#E6CCFF" opacity=".9" />{[-8, -3, 2, 7].map((t) => <path key={t} d={`M${t} 0 q-3 10 0 18`} stroke="#E6CCFF" strokeWidth="2" fill="none" />)}
      </g>)}
      <Fish x={240} y={180} c="#FFE27A" delay={2} /><Bubbles id={id} n={8} seed={9} />
    </>
    case 'home': return <>
      <Sun id={id} x={330} y={90} r={30} /><DayClouds id={id} />
      <Hills far="#BFE3A4" near="#A6D88E" ground="#B9DF9C" />
      <House x={200} y={GY + 6} s={1.3} /><RoundTree x={50} y={GY + 20} s={0.9} />
      <path d={`M180 ${H} C190 ${GY + 120} 200 ${GY + 60} 200 ${GY + 10}`} stroke="#F4E3C4" strokeWidth="30" fill="none" />
      <Flower x={110} y={GY + 70} /><Flower x={290} y={GY + 70} c="#FFD84D" /><Flower x={340} y={GY + 100} c="#C9A2FF" /><Grass />
    </>
    case 'night': return <>
      <StarField seed={41} n={54} />
      <Moon id={id} x={300} y={120} />
      <path d={`M0 ${GY - 60} C80 ${GY - 110} 160 ${GY - 100} 220 ${GY - 60} C290 ${GY - 110} 360 ${GY - 110} 400 ${GY - 70} L400 ${H} L0 ${H}Z`} fill="#3A4383" />
      <path d={`M0 ${GY} C120 ${GY - 16} 280 ${GY - 16} 400 ${GY} L400 ${H} L0 ${H}Z`} fill="#4B5596" />
      <House x={110} y={GY + 6} s={0.9} wall="#7A80BD" roof="#5A5FA0" lit />
      {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={40 + i * 52} cy={GY + 30 + (i % 3) * 40} r="3" fill="#FFF3A0" className={css.firefly} style={{ animationDelay: -i * 1.3 + 's' }} />)}
    </>
  }
}
function Snow() {
  const r = rnd(17)
  return <g>{Array.from({ length: 18 }, (_, i) => {
    const x = r() * W, s = 2 + r() * 3
    return <circle key={i} cx={x.toFixed(1)} cy={-10} r={s.toFixed(1)} fill="#fff" className={css.fall} style={{ animationDuration: (9 + r() * 8).toFixed(1) + 's', animationDelay: -(r() * 17).toFixed(1) + 's' }} />
  })}</g>
}
function Fish({ x, y, c, delay = 0, s = 1 }: { x: number; y: number; c: string; delay?: number; s?: number }) {
  return (
    <g className={css.swim} style={{ animationDelay: -delay + 's' }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-22 0 C-12 -16 14 -16 22 0 C14 16 -12 16 -22 0Z" fill={c} />
        <path d="M-20 0 L-36 -12 L-32 0 L-36 12Z" fill={c} className={css.flap} />
        <path d="M-4 -12 q6 -10 14 -4" fill={c} />
        <circle cx="12" cy="-3" r="3.6" fill="#fff" /><circle cx="12.6" cy="-3" r="2" fill="#2A2740" /><circle cx="13.4" cy="-4" r=".8" fill="#fff" />
        <ellipse cx="0" cy="-6" rx="8" ry="3" fill="#fff" opacity=".35" />
      </g>
    </g>
  )
}

const SKY_OF: Record<SceneId, keyof typeof SKY> = {
  volcano: 'warm', nest: 'day', lake: 'day', jungle: 'day', zoo: 'day', farm: 'warm', icy: 'ice', town: 'day', tower: 'day', park: 'day',
  beach: 'day', island: 'day', moon: 'night', stars: 'space', rainbow: 'dusk', reef: 'sea', deep: 'deep', home: 'day', night: 'night',
}

export function Scenery({ place, className }: { place: SceneId; className?: string }): ReactNode {
  const id = 'sc' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const sky = SKY[SKY_OF[place] ?? 'day']
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={[css.scenery, className].filter(Boolean).join(' ')} aria-hidden="true" data-raw="">
      <Defs id={id} sky={sky} />
      <rect width={W} height={H} fill={`url(#${id}sky)`} />
      <Place p={place} id={id} />
    </svg>
  )
}
