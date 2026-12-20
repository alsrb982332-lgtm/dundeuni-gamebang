import { useId, type CSSProperties } from 'react'
import { artStyle, CUSTOM_ICONS, dundunSVG, face, friendSVG, GAME_ART, soft, st, weatherSVG, type Kind, type Mood, type Weather } from './svg'
import { face2 } from './characters/friends'

/* 그림 컴포넌트 (svg.ts 의 문자열 그림을 화면에 보여 줌) */
type Box = { className?: string; style?: CSSProperties }
type Color = { b: string; d: string; l: string }

export function Dundun({ mood = 'neutral', wave = false, className, style }: { mood?: Mood; wave?: boolean } & Box) {
  return <svg viewBox="0 0 200 160" className={className} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: dundunSVG(mood, wave) }} />
}

export function Friend({ kind, mood = 'neutral', color, wave, className, style }: { kind: Kind; mood?: Mood; color?: Color; wave?: boolean } & Box) {
  return <svg viewBox="-6 -20 132 166" className={className} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: friendSVG(kind, mood, color, wave) }} />
}

export function WeatherIcon({ w, className, style }: { w: Weather } & Box) {
  return <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: soft(weatherSVG(w)) }} />
}

export function GameArt({ id, className, style }: { id: string } & Box) {
  const art = GAME_ART[id]
  return <svg viewBox="0 0 200 160" className={className} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: soft(art ? art() : dundunSVG('happy')) }} />
}

/* 별 스티커 (gold = 진짜 습관 같은 특별 스티커) — 4차: 얼굴 없이 반들반들한 별만 (배경 없음) */
export function StarSticker({ gold = false, className, style }: { gold?: boolean } & Box) {
  const id = 'st' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 ? 21 : 44
    return `${50 + Math.cos(a) * r},${53 + Math.sin(a) * r}`
  }).join(' ')
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={gold ? '#FFE98A' : '#FFEB85'} /><stop offset=".55" stopColor={gold ? '#F7B81F' : '#FFCC2E'} /><stop offset="1" stopColor={gold ? '#E08A00' : '#F5A915'} />
        </linearGradient>
      </defs>
      <polygon points={pts} fill={`url(#${id})`} stroke={gold ? '#D98200' : '#EDA316'} strokeWidth="5" strokeLinejoin="round" />
      <path d="M36 34 Q42 24 50 20" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
      {gold && <circle cx="72" cy="30" r="5" fill="#fff" opacity=".9" />}
    </svg>
  )
}

/* 기분 카드용 동그란 얼굴 */
export function EmotionFace({ mood, className }: { mood: Mood; className?: string }) {
  const html = artStyle() === 'old'
    ? `<circle cx="50" cy="50" r="40" fill="#FFF4E2" ${st(3)}/>` + face(36, 64, 46, 7, 64, mood)
    : `<defs><linearGradient id="ddemo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFBF2"/><stop offset="1" stop-color="#FFE6C7"/></linearGradient><radialGradient id="ddck"><stop offset="0" stop-color="#FF8FA3" stop-opacity=".75"/><stop offset="1" stop-color="#FFB0BE" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="url(#ddemo)" stroke="#E0B98C" stroke-width="3"/><path d="M26 32Q34 18 50 15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>` + face2(36, 64, 48, 7, 66, mood, '#FFF1DE', '#B98C5E')
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
}

/** 그림 문자 또는 직접 그린 소품(svg:이름) */
export function Glyph({ icon, className, style }: { icon: string } & Box) {
  if (icon.startsWith('svg:'))
    return (
      <span className={'glyph ' + (className || '')} style={style}>
        <svg viewBox="0 0 100 100" width="1em" height="1em" aria-hidden="true" dangerouslySetInnerHTML={{ __html: soft(CUSTOM_ICONS[icon.slice(4)] || '') }} />
      </span>
    )
  return <span className={'glyph ' + (className || '')} style={style}>{icon}</span>
}

export type { Kind, Mood, Weather }
export { PALETTE, KIND_COLORS } from './svg'
