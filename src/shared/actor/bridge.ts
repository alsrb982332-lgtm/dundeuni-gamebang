import { ActorCore, cores, quake, type CoreOpts, type Rest } from './engine'
import { actorLine, actorSay, bindTap, hush, roarSound, setInnerScreen, startle, tapActor } from './react'
import { habitat, sheetOf, type Act, type Who } from './moves'
import { introOf, type LineKind } from './cast'
import { has } from '../roomFeatures'

/* 15차 B-5: 공룡나라 복사본(iframe)이 같은 배우를 쓰는 다리 — 형 방만
   const a = window.parent.ddActor(자리 요소, 'dino:50', { tap: true })  → { play, say, line, roar, rest, tap, destroy } / 그림이 없는 공룡이면 null
   window.parent.ddActorScreen('이름')  화면이 바뀜 (누른 횟수를 새로 셈) */
export type BridgeOpts = CoreOpts & { tap?: boolean; limit?: number; silent?: boolean; screen?: string }
export type BridgeActor = {
  who: Who
  play: (a: Act) => Promise<boolean>
  rest: (r: Rest) => void
  say: (t: string, fx?: Parameters<typeof actorSay>[2]['fx']) => Promise<void>
  line: (k: LineKind) => Promise<void>
  intro: () => Promise<void>
  roar: (voice?: boolean) => Promise<void>
  tap: () => number
  big: () => Promise<void>
  kind: string
  destroy: () => void
}
const made = new WeakMap<HTMLElement, { core: ActorCore; api: BridgeActor }>()
export function ddActor(place: HTMLElement, name: string, o: BridgeOpts = {}): BridgeActor | null {
  const who = name as Who
  if (!place || !sheetOf(who)) return null
  const had = made.get(place)
  if (had && cores.has(had.core)) { if (had.core.who === who && had.core.inPlace) return had.api; had.core.destroy() }
  place.textContent = ''
  const c = new ActorCore(place, who, o)
  const off = o.tap ? bindTap(c, () => ({ limit: o.limit, silent: o.silent, screen: o.screen })) : null
  const api: BridgeActor = {
    who,
    kind: habitat(who),
    play: (a) => c.play(a),
    rest: (r) => c.setRest(r),
    say: (t, fx) => actorSay(c, who, { text: t, fx }),
    line: (k) => actorLine(c, who, k),
    intro: () => actorSay(c, who, { text: introOf(who) }),
    roar: (voice = true) => roarSound(c, who, voice),
    tap: () => tapActor(c, { limit: o.limit, silent: o.silent, screen: o.screen }),
    big: async () => { void c.play('roar'); quake(c); startle(c); await roarSound(c, who) },
    destroy: () => { off?.(); c.destroy() },
  }
  made.set(place, { core: c, api })
  return api
}
declare global { interface Window { ddActor?: typeof ddActor; ddActorScreen?: (name: string) => void; ddActorHush?: () => void } }
if (typeof window !== 'undefined' && has('actors')) {
  window.ddActor = ddActor
  window.ddActorScreen = setInnerScreen
  window.ddActorHush = hush
}
