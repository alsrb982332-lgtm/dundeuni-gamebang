import type { CSSProperties } from 'react'
import type { Weather } from '../../../shared/art/svg'
import { weatherSVG } from '../../../shared/art/svg'
import fx from './weatherFx.module.css'

/* 기분을 맞혔을 때 장면 전체에 나오는 날씨 효과 (약 3초, 번쩍임 없이 부드럽게)
   해: 햇살이 퍼지며 따뜻해짐 · 비: 빗방울 · 천둥: 먹구름 + 번개가 흔들 · 안개: 안개 띠가 흘러감
   무지개: 무지개가 그려짐 · 구름: 구름이 천천히 지나감 */
const rnd = (i: number, k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1

/* 19차 B: ✦ 글자 대신 빛나는 4갈래 반짝 그림 */
function Glint() {
  return (
    <svg viewBox="-30 -30 60 60" style={{ display: 'block', width: '100%', overflow: 'visible' }} data-raw="">
      <defs>
        <radialGradient id="wfxG"><stop offset="0" stopColor="#FFF6C8" stopOpacity=".9" /><stop offset="1" stopColor="#FFE27A" stopOpacity="0" /></radialGradient>
        <radialGradient id="wfxF" cx=".5" cy=".5" r=".55"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#FFF1A8" /><stop offset="1" stopColor="#FFC93C" /></radialGradient>
      </defs>
      <circle r="26" fill="url(#wfxG)" />
      <path d="M0 -28 Q2.6 -2.6 28 0 Q2.6 2.6 0 28 Q-2.6 2.6 -28 0 Q-2.6 -2.6 0 -28Z" fill="url(#wfxF)" />
      <path d="M0 -12 Q1.2 -1.2 12 0 Q1.2 1.2 0 12 Q-1.2 1.2 -12 0 Q-1.2 -1.2 0 -12Z" fill="url(#wfxF)" transform="rotate(45)" opacity=".8" />
      <circle r="4" fill="#fff" />
    </svg>
  )
}

export function WeatherFx({ w }: { w: Weather }) {
  return (
    <div className={fx.fx + ' ' + fx[w]} aria-hidden="true">
      {w === 'sun' && (
        <>
          <div className={fx.warm} />
          <svg className={fx.sunBig} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: weatherSVG('sun') }} />
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={fx.sparkle} style={{ left: `${10 + rnd(i, 1) * 80}%`, top: `${15 + rnd(i, 2) * 60}%`, animationDelay: `${0.3 + rnd(i, 3) * 1.2}s`, width: `clamp(${22 + (i % 3) * 8}px, ${3 + (i % 3)}vw, ${40 + (i % 3) * 12}px)` } as CSSProperties}><Glint /></span>
          ))}
        </>
      )}
      {(w === 'rain' || w === 'thunder') && (
        <>
          <div className={fx.dim} />
          {Array.from({ length: 34 }, (_, i) => (
            <i key={i} className={fx.drop} style={{ left: `${rnd(i, 4) * 100}%`, animationDelay: `${rnd(i, 5) * 1.4}s`, animationDuration: `${0.9 + rnd(i, 6) * 0.5}s` } as CSSProperties} />
          ))}
          <svg className={fx.cloudL} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: weatherSVG(w === 'thunder' ? 'thunder' : 'rain') }} />
          <svg className={fx.cloudR} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: weatherSVG(w === 'thunder' ? 'thunder' : 'rain') }} />
        </>
      )}
      {w === 'fog' && [0, 1, 2, 3].map((i) => <div key={i} className={fx.band} style={{ top: `${12 + i * 20}%`, animationDelay: `${i * 0.35}s` } as CSSProperties} />)}
      {w === 'rainbow' && (
        <svg className={fx.arc} viewBox="0 0 200 110">
          {['#FF9A8C', '#FFC36B', '#FFE27A', '#9EDB8E', '#8EC5F5', '#BBA2EE'].map((c, i) => (
            <path key={c} d={`M${10 + i * 9} 105 A${90 - i * 9} ${90 - i * 9} 0 0 1 ${190 - i * 9} 105`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" pathLength={1} style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </svg>
      )}
      {w === 'cloud' && [0, 1, 2].map((i) => (
        <svg key={i} className={fx.drift} viewBox="0 0 100 100" style={{ top: `${6 + i * 22}%`, animationDelay: `${i * 0.5}s`, width: `${30 - i * 5}%` } as CSSProperties} dangerouslySetInnerHTML={{ __html: weatherSVG('cloud') }} />
      ))}
    </div>
  )
}
