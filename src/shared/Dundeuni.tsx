import { useMemo, type CSSProperties } from 'react'
import { Dundun } from './art/Art'
import type { Mood } from './art/svg'
import { dundeuniInner, ensureDunCSS, type DunFace, type DunPose } from './art/characters/dundeuni'
import { useArtImage } from './art/manifest'
import { useSettings } from './settings'
import { dunURL, useClay, type ClayPose } from './art/clay'

/* 마스코트 든든이 (오리지널 초록 아기 공룡)
   표정: 기본 · 기쁨 · 놀람 · 응원 · 잠 (19차 B: 새 그림체는 생각 중 · 수줍음도)
   그림 순서: art-manifest.json 에 그림 파일이 있으면 그것 → 부모 설정 그림체(기본 말랑 젤리) → 「예전 그림」이면 옛 SVG */
export type Expression = 'basic' | 'joy' | 'surprise' | 'cheer' | 'sleep' | 'think' | 'shy'

const OLD: Record<Expression, { mood: Mood; wave: boolean }> = {
  basic: { mood: 'neutral', wave: false },
  joy: { mood: 'joy', wave: false },
  surprise: { mood: 'surprised', wave: false },
  cheer: { mood: 'happy', wave: true },
  sleep: { mood: 'sleepy', wave: false },
  think: { mood: 'neutral', wave: false },
  shy: { mood: 'happy', wave: false },
}
const NEW: Record<Expression, DunFace> = { basic: 'happy', joy: 'joy', surprise: 'surprise', cheer: 'cheer', sleep: 'sleepy', think: 'think', shy: 'shy' }

/* 14차 E-2: 형 방 = 점토 그림 (표정 → 몸짓). act 로 몸짓을 직접 고를 수도 (말할 때 wave · 문제 낼 때 point · 듣기 listen · 맞히면 clap·hooray · 끝 jump)
   숨쉬기는 발끝 기준 scaleY(1→1.02) 만 (rotate 없음) */
const CLAY_FACE: Record<Expression, ClayPose> = { basic: 'stand', joy: 'hooray', surprise: 'surprise', cheer: 'cheer', sleep: 'sleep', think: 'think', shy: 'listen' }
export function Dundeuni({ face = 'basic', pose, act, className, style }: { face?: Expression; pose?: DunPose; act?: ClayPose; className?: string; style?: CSSProperties }) {
  if (useClay()) {
    const p = act ?? (pose === 'wave' ? 'wave' : CLAY_FACE[face])
    return <span className={className} style={{ display: 'inline-block', position: 'relative', ...style }}><img src={dunURL(p)} alt="" draggable={false} className="dd-clay-dun" style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', display: 'block' }} /></span>
  }
  return <DundeuniOld face={face} pose={pose} className={className} style={style} />
}
function DundeuniOld({ face = 'basic', pose, className, style }: { face?: Expression; pose?: DunPose; className?: string; style?: CSSProperties }) {
  const art = useSettings().dunArt ?? 'jelly'
  const img = useArtImage('dundeuni.' + NEW[face])
  const html = useMemo(() => (art === 'old' ? '' : (ensureDunCSS(), dundeuniInner({ style: art, face: NEW[face], pose }))), [art, face, pose])
  const box: CSSProperties = { display: 'inline-block', position: 'relative', ...style }
  if (img) return <span className={className} style={box}><img src={img} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} /></span>
  if (art !== 'old') return <span className={className} style={box}><svg viewBox="0 0 220 250" aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: html }} /></span>
  const m = OLD[face]
  return (
    <span className={className} style={box}>
      <Dundun mood={m.mood} wave={m.wave} style={{ width: '100%', height: '100%', display: 'block' }} />
      {face === 'sleep' && <span aria-hidden="true" style={{ position: 'absolute', right: '4%', top: '-6%', fontSize: '1.4em' }}>💤</span>}
    </span>
  )
}
