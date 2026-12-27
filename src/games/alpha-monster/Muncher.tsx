import { forwardRef } from 'react'
import { useClay } from '../../shared/art/clay'
import { MonsterView } from '../monster-lab/MonsterView'
import type { Recipe } from '../monster-lab/recipe'
import css from './alpha.module.css'

/* 23차: 얼굴 여드름(몸의 둥근 점 4개 — 새 그림체에서 볼록 공처럼 보이던 것)을 없애고 눈·볼을 예전 모습으로
   알파벳 몬스터 「냠냠이」 (오리지널 SVG) — 둥근 연두 몸 + 보라 뿔, 큰 입 (끌어다 놓는 목표가 잘 보이게)
   mood: idle 숨쉬기 · hungry 배 문지르기 · open 입 크게 · expect 눈 커지고 침 · chew 냠냠 + 하트 · yuck 퉤 · full 배부름 춤 · clap 박수 · tilt 갸웃
   mouthRef: 입 판정용 투명 상자 (화면에서는 1.5배로 넓혀서 씀) */
export type Mood = 'idle' | 'hungry' | 'open' | 'expect' | 'chew' | 'yuck' | 'full' | 'clap' | 'tilt'
const O = '#3B3651'

/* 19차 5장: 점토 그림 방에서는 괴물 연구소의 점토 괴물(초록 공 몸 + 뿔 둘)로 — 기분은 입 모양 + 몸 움직임(css m_기분), 입 판정 상자는 그대로 */
const MOUTH: Partial<Record<Mood, string>> = { open: 'o', expect: 'o', chew: 'teeth', yuck: 'tongue', full: 'teeth', clap: 'teeth' }
const clayOf = (m: Mood): Recipe => ({ v: 2, body: 'ball', color: 'green', eye: m === 'yuck' ? 'sleepy' : 'two', mouth: MOUTH[m] ?? 'smile', head: 'horn2', arm: 'stub', foot: 'two', back: null, deco: 'belly' })
export const Muncher = forwardRef<SVGRectElement, { mood: Mood; className?: string }>(function Muncher({ mood, className }, mouthRef) {
  const clay = useClay()
  if (clay) return (
    <span className={[css.mon, css.clayMon, css['m_' + mood], className].filter(Boolean).join(' ')} aria-hidden="true">
      <span className={css.whole}><MonsterView recipe={clayOf(mood)} className={css.clayMonPic} /></span>
      <svg viewBox="0 0 300 300" className={css.clayMouth}><rect ref={mouthRef} x="90" y="150" width="120" height="80" fill="transparent" /></svg>
    </span>
  )
  const open = mood === 'open' || mood === 'expect'
  return (
    <svg viewBox="0 0 300 300" className={[css.mon, css['m_' + mood], className].filter(Boolean).join(' ')} aria-hidden="true">
      <g className={css.whole}>
        {/* 발 */}
        <ellipse cx="105" cy="280" rx="34" ry="14" fill="#9CD486" stroke={O} strokeWidth="4" />
        <ellipse cx="195" cy="280" rx="34" ry="14" fill="#9CD486" stroke={O} strokeWidth="4" />
        {/* 팔 */}
        <g className={css.armL}><ellipse cx="34" cy="190" rx="20" ry="30" fill="#A9DC92" stroke={O} strokeWidth="4" transform="rotate(20 34 190)" /></g>
        <g className={css.armR}><ellipse cx="266" cy="190" rx="20" ry="30" fill="#A9DC92" stroke={O} strokeWidth="4" transform="rotate(-20 266 190)" /></g>
        {/* 뿔 */}
        <path d="M84 84 Q80 40 104 30 Q112 58 116 76Z" fill="#C9B3EE" stroke={O} strokeWidth="4" strokeLinejoin="round" />
        <path d="M216 84 Q220 40 196 30 Q188 58 184 76Z" fill="#C9B3EE" stroke={O} strokeWidth="4" strokeLinejoin="round" />
        {/* 몸 */}
        <ellipse cx="150" cy="172" rx="122" ry="110" fill="#B6E3A0" stroke={O} strokeWidth="5" />
        <g className={css.belly}><ellipse cx="150" cy="226" rx="70" ry="44" fill="#E4F6D8" /></g>
        {/* 눈 */}
        <g className={css.eyes}>
          {mood === 'yuck' ? (
            <path d="M92 108 l20 10 l-20 10 M208 108 l-20 10 l20 10" fill="none" stroke={O} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            [110, 190].map((x) => (
              <g key={x} className={css.eye}>
                <circle cx={x} cy="112" r="27" fill="#fff" stroke={O} strokeWidth="4" />
                <circle cx={x + 3} cy="116" r={mood === 'expect' ? 15 : 12} fill={O} />
                <circle cx={x + 8} cy="110" r="4.5" fill="#fff" />
              </g>
            ))
          )}
        </g>
        <ellipse cx="72" cy="160" rx="14" ry="9" fill="#FF9EB5" opacity=".55" />
        <ellipse cx="228" cy="160" rx="14" ry="9" fill="#FF9EB5" opacity=".55" />
        {/* 입 */}
        {open ? (
          <g>
            <ellipse cx="150" cy="178" rx="60" ry="44" fill="#6B3D5E" stroke={O} strokeWidth="4" />
            <ellipse cx="150" cy="202" rx="34" ry="16" fill="#FF9EB5" />
            <path d="M120 138 l8 12 l8 -12Z M164 138 l8 12 l8 -12Z" fill="#fff" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
            {mood === 'expect' && <path className={css.drool} d="M200 196 q6 14 0 22 q-6 -8 0 -22Z" fill="#9ED8F0" stroke="#6FB8DA" strokeWidth="2" />}
          </g>
        ) : mood === 'chew' ? (
          <g className={css.chew}><ellipse cx="150" cy="180" rx="30" ry="16" fill="#6B3D5E" stroke={O} strokeWidth="4" /></g>
        ) : mood === 'yuck' ? (
          <g>
            <path d="M112 182 q10 -10 19 0 q10 10 19 0 q10 -10 19 0 q10 10 19 0" fill="none" stroke={O} strokeWidth="5" strokeLinecap="round" />
            <path d="M138 186 q12 30 24 0Z" fill="#FF9EB5" stroke={O} strokeWidth="3" />
          </g>
        ) : (
          <path d="M112 170 Q150 212 188 170" fill="#6B3D5E" stroke={O} strokeWidth="4" strokeLinejoin="round" />
        )}
        <rect ref={mouthRef} x="88" y="132" width="124" height="92" fill="transparent" />
        {mood === 'chew' && <g className={css.hearts}>{[[96, 70], [204, 60], [150, 40]].map(([x, y], i) => <path key={i} d={`M${x} ${y + 8} c-14 -12 -4 -26 0 -14 c4 -12 14 2 0 14Z`} fill="#FF7FA5" style={{ animationDelay: i * 0.25 + 's' }} />)}</g>}
      </g>
    </svg>
  )
})
