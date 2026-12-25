import type { CSSProperties } from 'react'
import css from './ilgi.module.css'
import { useEffect, useRef } from 'react'
import { useClay } from '../../shared/art/clay'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import type { Rest } from '../../shared/actor/engine'
import type { Act } from '../../shared/actor/moves'
import { ArcEye, Cheek, Eye, Gloss } from '../../shared/art/parts'

/* 아기 공룡 「마음이」 (오리지널 SVG) — 연두색 둥근 몸, 말랑한 파스텔 등판, 별무늬 잠옷 모자, 큰 이빨 없음
   pose: 서 있기 · 말하기(입이 움직임) · 듣기(고개 갸웃 + 몸 기울임, level 에 따라 꼬리·등판 반응) · 박수 · 놀람 · 잠 */
export type Pose = 'idle' | 'talk' | 'listen' | 'clap' | 'wow' | 'sleep' | 'hide'
type Props = { pose?: Pose; level?: number; className?: string; style?: CSSProperties; feel?: Rest; tap?: boolean }
export function Maeumi(p: Props) { return useClay() ? <MaeumiActor {...p} /> : <MaeumiOld {...p} /> }
/* 15차 E (형 방): 움직이는 마음이 — 말할 때 입, 들을 때 고개 끄덕(소리 없음), 고른 마음을 따라 하는 표정(feel) */
const POSE_ACT: Partial<Record<Pose, Act>> = { clap: 'cheer', wow: 'surprise', hide: 'wave' }
function MaeumiActor({ pose = 'idle', className, style, feel, tap }: Props) {
  const ref = useRef<ActorHandle>(null)
  useEffect(() => {
    if (pose !== 'listen') return
    void ref.current?.play('nod')
    const t = setInterval(() => void ref.current?.play('nod'), 2600)
    return () => clearInterval(t)
  }, [pose])
  return <Actor ref={ref} who="maeumi" rest={pose === 'sleep' ? 'sleep' : feel ?? 'basic'} play={POSE_ACT[pose]} playKey={pose} onTap={tap ? 'react' : 'none'} className={[pose === 'hide' ? css.p_hide : '', className].filter(Boolean).join(' ')} style={{ aspectRatio: '234 / 394', ...style }} />
}
function MaeumiOld({ pose = 'idle', level = 0, className, style }: Props) {
  const sleep = pose === 'sleep'
  const lv = Math.min(1, level * 6)
  return (
    <svg viewBox="0 0 240 240" className={[css.maeumi, css['p_' + pose], className].filter(Boolean).join(' ')} style={style} aria-hidden="true">
      {/* 꼬리 */}
      <g className={css.tail} style={{ ['--wag' as string]: `${8 + lv * 18}deg` }}>
        <path d="M150 170 Q200 168 222 132 Q212 170 160 186Z" fill="#9EDB8F" stroke="#5E9B54" strokeWidth="4" strokeLinejoin="round" />
      </g>
      <g className={css.body}>
        {/* 등판 */}
        {[0, 1, 2].map((i) => <path key={i} d={`M${142 + i * 12} ${108 + i * 18} l14 -6 -2 16Z`} fill={`hsl(${45 + lv * 280}, 90%, ${74 + lv * 8}%)`} stroke="#D9A93A" strokeWidth="2.5" strokeLinejoin="round" />)}
        {/* 몸 */}
        <ellipse cx="116" cy="172" rx="54" ry="46" fill="#9EDB8F" stroke="#5E9B54" strokeWidth="4.5" />
        <ellipse cx="114" cy="182" rx="32" ry="28" fill="#E9F8D9" />
        {/* 발 */}
        <ellipse cx="90" cy="214" rx="18" ry="11" fill="#8BCB7C" stroke="#5E9B54" strokeWidth="4" />
        <ellipse cx="140" cy="214" rx="18" ry="11" fill="#8BCB7C" stroke="#5E9B54" strokeWidth="4" />
        {/* 팔 */}
        <g className={css.armL}><path d="M72 160 Q56 150 54 136" stroke="#5E9B54" strokeWidth="15" strokeLinecap="round" fill="none" /><path d="M72 160 Q56 150 54 136" stroke="#9EDB8F" strokeWidth="9" strokeLinecap="round" fill="none" /></g>
        <g className={css.armR}><path d="M158 160 Q174 150 176 136" stroke="#5E9B54" strokeWidth="15" strokeLinecap="round" fill="none" /><path d="M158 160 Q174 150 176 136" stroke="#9EDB8F" strokeWidth="9" strokeLinecap="round" fill="none" /></g>
        {/* 머리 */}
        <g className={css.head}>
          <ellipse cx="112" cy="96" rx="58" ry="50" fill="#9EDB8F" stroke="#5E9B54" strokeWidth="4.5" />
          <Gloss x={84} y={66} w={16} h={7} /><Cheek cx={80} cy={110} rx={12} /><Cheek cx={144} cy={110} rx={12} />
          {sleep ? (
            <><ArcEye cx={92} cy={92} r={9} up={false} /><ArcEye cx={132} cy={92} r={9} up={false} /></>
          ) : pose === 'wow' ? (
            <><Eye cx={92} cy={90} r={10.5} /><Eye cx={132} cy={90} r={10.5} /></>
          ) : (
            <g className={css.eyes}><Eye cx={92} cy={92} r={9} /><Eye cx={132} cy={92} r={9} /></g>
          )}
          {pose === 'talk' ? <ellipse className={css.mouthTalk} cx="112" cy="116" rx="10" ry="8" fill="#C9584A" />
            : pose === 'wow' ? <ellipse cx="112" cy="118" rx="8" ry="10" fill="#C9584A" />
            : <path d="M100 114 q12 11 24 0" stroke="#7A2E3B" strokeWidth="4.5" fill="none" strokeLinecap="round" />}
          {/* 별무늬 잠옷 모자 */}
          <path d="M66 70 Q78 26 132 34 Q162 40 176 22 Q172 58 150 62 Q118 52 66 70Z" fill="#B9AEF0" stroke="#7F72C8" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="178" cy="20" r="10" fill="#fff" stroke="#7F72C8" strokeWidth="3" />
          <path d="M100 48 l3 6 6 1 -4 4 1 6 -6 -3 -6 3 1 -6 -4 -4 6 -1Z" fill="#FFE27A" />
          <path d="M136 44 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1Z" fill="#FFE27A" />
        </g>
      </g>
      {sleep && <text x="182" y="78" fontSize="28" className={css.zzz}>💤</text>}
    </svg>
  )
}
