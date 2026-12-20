import { useMemo, type CSSProperties } from 'react'
import { Dundun } from './art/Art'
import type { Mood } from './art/svg'
import { dundeuniInner, ensureDunCSS, type DunFace, type DunPose } from './art/characters/dundeuni'
import { useArtImage } from './art/manifest'
import { useSettings } from './settings'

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

export function Dundeuni({ face = 'basic', pose, className, style }: { face?: Expression; pose?: DunPose; className?: string; style?: CSSProperties }) {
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
