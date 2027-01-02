import type { CSSProperties } from 'react'
import { useFace } from '../../shared/face'
import { roomKid } from '../../shared/room'
import type { Role } from '../../shared/settings'
import type { Hat, Outfit } from './data'
import { picURL } from '../../shared/art/pics'
import { ArcEye, Cheek, Eye, Gloss } from '../../shared/art/parts'

/** 옷·모자 표시 — 이모지 글자 대신 그림 (공룡 = 점토) */
function Mark({ e, x, y, s }: { e: string; x: number; y: number; s: number }) {
  const u = picURL(e)
  return u ? <image href={u} x={x - s / 2} y={y - s / 2} width={s} height={s} /> : <text x={x} y={y + s * 0.35} textAnchor="middle" fontSize={s * 0.86}>{e}</text>
}

/* 동화책 주인공 = 내 얼굴 사진(부모 설정 「내 얼굴 친구」) + 그림 몸 + 모자·헬멧·후드
   의뢰서 7-1: 모자가 얼굴 윗부분·가장자리를 덮어 사진과 그림의 경계를 가림, 얼굴은 크게(2등신), 분홍 볼 터치
   사진이 없으면 그림 얼굴 */
export function Hero({ outfit, kid = roomKid(), mood = 'happy', className, style }: { outfit: Outfit; kid?: Role; mood?: 'happy' | 'wow' | 'sleep'; className?: string; style?: CSSProperties }) {
  const url = useFace(kid)
  const cid = `hc-${kid}`
  return (
    <svg viewBox="0 0 200 250" className={className} style={style} aria-hidden="true">
      <defs><clipPath id={cid}><circle cx="100" cy="96" r="60" /></clipPath></defs>
      {/* 몸 */}
      <path d="M56 248 Q50 170 100 164 Q150 170 144 248 Z" fill={outfit.body} stroke="rgba(0,0,0,.18)" strokeWidth="3" />
      <path d="M62 186 L30 214" stroke={outfit.body} strokeWidth="20" strokeLinecap="round" />
      <path d="M138 186 L170 214" stroke={outfit.body} strokeWidth="20" strokeLinecap="round" />
      <circle cx="28" cy="216" r="12" fill="#FFD9B8" /><circle cx="172" cy="216" r="12" fill="#FFD9B8" />
      <Mark e={outfit.e} x={100} y={212} s={34} />
      {/* 얼굴 */}
      <circle cx="100" cy="96" r="64" fill="#FFE2C8" />
      {url ? <image href={url} x="40" y="36" width="120" height="120" clipPath={`url(#${cid})`} preserveAspectRatio="xMidYMid slice" /> : <><DrawnFace mood={mood} /><Hair hat={outfit.hat} /></>}
      {/* 볼 터치 */}
      <Cheek cx={66} cy={118} rx={14} /><Cheek cx={134} cy={118} rx={14} />
      <HatArt hat={outfit.hat} />
    </svg>
  )
}

function DrawnFace({ mood }: { mood: 'happy' | 'wow' | 'sleep' }) {
  return (
    <g>
      {mood === 'sleep'
        ? <><ArcEye cx={80} cy={98} r={9} up={false} /><ArcEye cx={120} cy={98} r={9} up={false} /></>
        : <><Eye cx={80} cy={98} r={9} /><Eye cx={120} cy={98} r={9} /><Gloss x={70} y={58} w={16} h={6} /></>}
      {mood === 'wow' ? <ellipse cx="100" cy="124" rx="9" ry="11" fill="#C9584A" /> : <path d="M88 120 q12 12 24 0" stroke="#7A2E3B" strokeWidth="4.5" fill="none" strokeLinecap="round" />}
    </g>
  )
}

/** 33번 2-6: 사진이 없을 때 기본 짧은 머리 (모자를 쓰면 모자가 위를 덮음) */
function Hair({ hat }: { hat: Hat }) {
  /* 머리를 덮는 모자(헬멧·모자·챙 모자) 밖으로는 옆머리만 */
  return <g clipPath={['helmet', 'cap', 'brim'].includes(hat.kind) ? 'url(#hero-side)' : undefined}>
    <clipPath id="hero-side"><rect x="0" y="80" width="200" height="60" /></clipPath>
    <path d="M36 104 Q26 28 100 27 Q174 28 164 104 Q157 96 155 82 Q147 72 142 62 Q120 74 94 65 Q74 76 60 70 Q47 80 45 92 Q42 100 36 104 Z" fill="#5A3E2E" />
    <path d="M62 50 Q78 38 104 38" stroke="#8A6550" strokeWidth="6" fill="none" strokeLinecap="round" />
  </g>
}

/** 모자 그림 (얼굴 원 cx100 cy96 r60 윗부분·테두리를 덮음) */
function HatArt({ hat }: { hat: Hat }) {
  const { color: c, dark: d, mark } = hat
  const M = mark ? <Mark e={mark} x={100} y={50} s={27} /> : null
  switch (hat.kind) {
    case 'helmet': /* 소방관 헬멧: 둥근 돔 + 넓은 챙 */
      return <g><path d="M38 80 Q40 18 100 16 Q160 18 162 80 Z" fill={c} stroke={d} strokeWidth="4" /><path d="M26 80 Q100 64 174 80 Q178 92 166 92 Q100 80 34 92 Q22 92 26 80 Z" fill={d} /><rect x="90" y="20" width="20" height="58" rx="8" fill={d} opacity=".55" />{M}</g>
    case 'cap': /* 모자: 반구 + 앞 챙 */
      return <g><path d="M42 78 Q44 24 100 22 Q156 24 158 78 Q100 66 42 78 Z" fill={c} stroke={d} strokeWidth="4" /><path d="M40 76 Q100 62 160 76 Q166 90 150 88 Q100 78 50 88 Q34 90 40 76 Z" fill={d} />{M}</g>
    case 'brim': /* 탐험가·선장 모자: 넓은 챙 */
      return <g><ellipse cx="100" cy="72" rx="86" ry="16" fill={d} /><path d="M50 72 Q52 22 100 20 Q148 22 150 72 Z" fill={c} stroke={d} strokeWidth="4" /><rect x="50" y="58" width="100" height="10" fill={d} opacity=".7" />{M}</g>
    case 'hood': /* 후드: 얼굴을 둘러싸는 큰 고리 + 귀/뿔 */
      return (
        <g>
          {hat.ears === 'bear' && <><circle cx="42" cy="38" r="22" fill={c} stroke={d} strokeWidth="4" /><circle cx="158" cy="38" r="22" fill={c} stroke={d} strokeWidth="4" /><circle cx="42" cy="38" r="10" fill="#F3C9A8" /><circle cx="158" cy="38" r="10" fill="#F3C9A8" /></>}
          {hat.ears === 'spikes' && [60, 84, 108, 132].map((x, i) => <path key={i} d={`M${x - 12} 34 L${x} ${8 + (i % 2) * 4} L${x + 12} 34 Z`} fill="#F6D36B" stroke={d} strokeWidth="3" />)}
          <path d="M100 18 A80 80 0 1 1 99.9 18 Z M100 40 A56 58 0 1 0 100.1 40 Z" fillRule="evenodd" fill={c} stroke={d} strokeWidth="4" />
        </g>
      )
    case 'bubble': /* 우주·잠수 헬멧: 투명 유리 + 테두리 */
      return <g><circle cx="100" cy="96" r="76" fill="#DFF0FF" opacity=".25" stroke={c} strokeWidth="12" /><circle cx="100" cy="96" r="76" fill="none" stroke={d} strokeWidth="3" /><path d="M54 50 Q70 32 92 28" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".8" />{mark && <Mark e={mark} x={100} y={179} s={23} />}</g>
    case 'crown': /* 왕관·별 머리띠 */
      return <g><path d="M48 58 L58 18 L80 44 L100 10 L120 44 L142 18 L152 58 Z" fill={c} stroke={d} strokeWidth="4" strokeLinejoin="round" /><rect x="46" y="52" width="108" height="14" rx="7" fill={d} />{mark && <Mark e={mark} x={100} y={39} s={22} />}</g>
  }
}
