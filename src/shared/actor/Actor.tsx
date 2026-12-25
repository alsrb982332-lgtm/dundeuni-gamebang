import { useImperativeHandle, useLayoutEffect, useRef, type CSSProperties, type Ref } from 'react'
import { ActorCore, type Rest } from './engine'
import { bindTap, actorSay, actorLine, roarSound } from './react'
import { nameOfWho, type LineKind } from './cast'
import type { Act, Who } from './moves'
import type { ActorFx } from '../sfx'

/* 15차 B: <Actor> — 게임방 화면에 캐릭터를 놓는 부품 (형 방만). 규칙은 engine.ts · 누르기와 소리는 react.ts
   <Actor who="dino:50" ref={r} onTap="react" tapLimit={2} />   r.current.play('laugh')  → 끝나면 Promise */
export type ActorHandle = {
  play: (a: Act) => Promise<boolean>
  setRest: (r: Rest) => void
  /** 캐릭터 말 (안내 목소리가 나오는 중이면 조용히) */
  say: (text: string, fx?: ActorFx) => Promise<void>
  line: (k: LineKind, fx?: ActorFx) => Promise<void>
  roar: () => Promise<void>
  core: () => ActorCore | null
}
export type ActorProps = {
  who: Who
  ref?: Ref<ActorHandle>
  /** 'react' = 누르면 반응(두 번까지) · 'none' = 못 누름 · 함수 = 화면이 직접 */
  onTap?: 'react' | 'none' | (() => void)
  tapLimit?: number
  /** 문지르기(쓰다듬기)도 누르기로 셈 */
  rub?: boolean
  rest?: Rest
  /** 나올 때(또는 playKey 가 바뀔 때) 한 번 하는 동작 */
  play?: Act
  playKey?: string | number
  pointTalk?: boolean
  mouth?: boolean
  noShadow?: boolean
  pad?: number
  still?: boolean
  className?: string
  style?: CSSProperties
}
export function Actor({ who, ref, onTap = 'react', tapLimit, rub, rest = 'basic', play, playKey, pointTalk, mouth, noShadow, pad, still, className, style }: ActorProps) {
  const host = useRef<HTMLSpanElement>(null)
  const core = useRef<ActorCore | null>(null)
  const tap = useRef({ onTap, tapLimit, rub })
  tap.current = { onTap, tapLimit, rub }
  const canTap = onTap !== 'none'
  useLayoutEffect(() => {
    const c = new ActorCore(host.current!, who, { rest, pointTalk, mouth, noShadow, pad, still })
    core.current = c
    const off = canTap ? bindTap(c, () => ({ limit: tap.current.tapLimit, rub: tap.current.rub, onTap: typeof tap.current.onTap === 'function' ? tap.current.onTap : undefined })) : undefined
    return () => { off?.(); c.destroy(); core.current = null }
  }, [who, canTap, noShadow, pad]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const c = core.current; if (c) { c.setRest(rest); c.opts.pointTalk = pointTalk; c.opts.mouth = mouth } }, [who, rest, pointTalk, mouth])
  useLayoutEffect(() => {
    if (!play) return
    /* 동작 그림을 받을 틈을 주고 (이미 받아 둔 그림이면 바로) */
    const c = core.current
    const t = setTimeout(() => { if (c && core.current === c) void c.play(play) }, c?.shown ? 0 : 160)
    return () => clearTimeout(t)
  }, [who, play, playKey])
  useImperativeHandle(ref, () => ({
    play: (a) => core.current?.play(a) ?? Promise.resolve(false),
    setRest: (r) => core.current?.setRest(r),
    say: (text, fx) => actorSay(core.current, who, { text, fx }),
    line: (k, fx) => actorLine(core.current, who, k, fx),
    roar: () => roarSound(core.current, who),
    core: () => core.current,
  }), [who])
  return <span ref={host} className={className} role="img" aria-label={nameOfWho(who)} style={{ display: 'inline-block', position: 'relative', ...style }} />
}
