import { useMemo, type CSSProperties, type Ref } from 'react'
import { Dundun } from './art/Art'
import type { Mood } from './art/svg'
import { dundeuniInner, ensureDunCSS, type DunFace, type DunPose } from './art/characters/dundeuni'
import { useArtImage } from './art/manifest'
import { useSettings } from './settings'
import { useClay, type ClayPose } from './art/clay'
import { Actor, type ActorHandle } from './actor/Actor'
import type { Act } from './actor/moves'
import type { Rest } from './actor/engine'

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

/* 14차 E-2: 형 방 = 점토 그림 → 15차: 움직이는 캐릭터(배우) <Actor>
   face·act 는 예전 그대로 받아 안에서 동작으로 바꿈: cheer → 만세 뒤 기본 · joy → 웃기 · surprise → 놀람 · sleep → 눈 감고 숨쉬기 · point → 가리키며 말하기
   누르면 반응은 한 화면에서 두 번까지 (버튼 안에 있으면 버튼이 먼저). tap={false} 면 못 누름 */
const FACE_ACT: Partial<Record<Expression, Act>> = { joy: 'laugh', surprise: 'surprise', cheer: 'cheer', think: 'tilt', shy: 'nod' }
const POSE_ACT: Partial<Record<ClayPose, Act>> = { wave: 'wave', hooray: 'cheer', point: 'point', listen: 'nod', think: 'tilt', surprise: 'surprise', cheer: 'cheer', jump: 'laugh', clap: 'clap' }
export type DundeuniProps = { face?: Expression; pose?: DunPose; act?: ClayPose; className?: string; style?: CSSProperties; tap?: boolean; playKey?: string | number; ref?: Ref<ActorHandle>; rest?: Rest }
export function Dundeuni({ face = 'basic', pose, act, className, style, tap = true, playKey, ref, rest }: DundeuniProps) {
  if (useClay()) {
    const a = act ? POSE_ACT[act] : pose === 'wave' ? 'wave' : FACE_ACT[face]
    return <Actor ref={ref} who="dundun" rest={rest ?? (act === 'sleep' || (!act && face === 'sleep') ? 'sleep' : 'basic')} play={a} playKey={playKey ?? act ?? face} pointTalk={act === 'point'} onTap={tap ? 'react' : 'none'} className={className} style={style} />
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
