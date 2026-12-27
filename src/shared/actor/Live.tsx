import type { ComponentProps, CSSProperties } from 'react'
import { useClay } from '../art/clay'
import { Dundun, Friend } from '../art/Art'
import type { Kind, Mood } from '../art/svg'
import { Tap } from '../Tap'
import { Actor, type ActorProps } from './Actor'
import type { Rest } from './engine'
import type { Act, Who } from './moves'

/* 15차 E: 예전 그림 부품(Friend·Dundun)을 크게 나오는 자리에서만 움직이는 캐릭터로 (형 방) — 다른 방·점토가 없는 그림은 예전 그대로 */
const KIND_WHO: Partial<Record<Kind, Who>> = { bear: 'bear', bunny: 'rabbit', chick: 'chick', dad: 'bear' } /* 19차 5장: 아빠(회색 곰 그림) → 점토 곰 */
const REST: Partial<Record<Mood, Rest>> = { sad: 'cry', upset: 'cry', surprised: 'surprise', scared: 'surprise', sleepy: 'sleep' }
const playOf = (mood: Mood, wave?: boolean): Act | undefined => (wave ? 'wave' : mood === 'joy' ? 'laugh' : undefined)
type Pic = { mood?: Mood; wave?: boolean; className?: string; style?: CSSProperties; onTap?: ActorProps['onTap']; play?: Act; playKey?: string | number; mouth?: boolean }

export function LiveFriend({ kind, color, mood = 'neutral', wave, className, style, ...a }: Pic & { kind: Kind; color?: { b: string; d: string; l: string } }) {
  const who = useClay() && mood !== 'angry' ? KIND_WHO[kind] : undefined
  if (!who) return <Friend kind={kind} color={color} mood={mood} wave={wave} className={className} style={style} />
  return <Actor who={who} rest={REST[mood] ?? 'basic'} play={a.play ?? playOf(mood, wave)} playKey={a.playKey ?? mood} onTap={a.onTap} pad={0.02} className={'dd-act ' + (className ?? '')} style={{ aspectRatio: '132 / 166', ...style }} />
}
export function LiveDundun({ mood = 'neutral', wave, className, style, ...a }: Pic) {
  if (!useClay()) return <Dundun mood={mood} wave={wave} className={className} style={style} />
  const act = a.play ?? (wave ? 'wave' : mood === 'joy' ? 'laugh' : mood === 'surprised' || mood === 'scared' ? 'surprise' : mood === 'sad' || mood === 'upset' || mood === 'angry' ? 'tilt' : undefined)
  return <Actor who="dundun" rest={mood === 'sleepy' ? 'sleep' : 'basic'} play={act} playKey={a.playKey ?? mood} onTap={a.onTap} mouth={a.mouth} pad={0.02} className={'dd-act ' + (className ?? '')} style={{ aspectRatio: '200 / 160', ...style }} />
}
/** 누르면 인사만 하던 캐릭터 버튼 → 형 방은 안의 캐릭터가 직접 반응 (버튼 아님, 두 번까지) */
export function CharTap({ children, className, style, ...rest }: ComponentProps<typeof Tap>) {
  if (useClay()) return <div className={className} style={style}>{children}</div>
  return <Tap className={className} style={style} {...rest}>{children}</Tap>
}
/** 놀이 고르는 화면 제목 옆 작은 친구 (형 방만) — 들어오면 손을 한 번 흔들고 깜빡깜빡 */
export function TitleFriend({ who = 'dundun', size = 1.5, play = 'wave' }: { who?: Who; size?: number; play?: Act }) {
  if (!useClay()) return null
  return <Actor who={who} play={play} noShadow style={{ display: 'inline-block', width: size + 'em', height: size * 1.15 + 'em', verticalAlign: 'middle', margin: '-.25em .18em -.1em 0' }} />
}
/** 불러오는 동안: 든든이가 손을 흔듦 (형 방만, 다른 방은 예전처럼 빈 화면) */
export function WaitDun() {
  if (!useClay()) return null
  return <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Actor who="dundun" play="wave" style={{ width: 200, height: 230 }} /></div>
}
