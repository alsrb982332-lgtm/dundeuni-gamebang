import { interruptVoice, isQuiet, isStrictAudio, markSfx, voiceActive } from '../audioBus'
import { actorSound, stopActorSound, type ActorFx } from '../sfx'
import { say, voicePending } from '../useVoice'
import { isBabyRoom } from '../room'
import { babyRoar, introOf, LINES, pickLine, pitchFor, type LineKind } from './cast'
import { cores, getSpeaker, motionLevel, quake, setSpeaker, type ActorCore } from './engine'
import { habitat, roarOf, type Act, type Who } from './moves'

/* 15차 C-4·D: 캐릭터 소리와 「누르면 반응」
   - 반응은 한 화면에서 캐릭터마다 두 번까지 (첫 번째와 두 번째는 다른 반응). 세 번째부터는 아무 일도 없음
   - 화면을 나갔다 들어와야 다시 셈. 문제가 넘어가는 것·부품이 다시 그려지는 것으로는 다시 세지 않음 → 셈은 부품이 아니라 여기(화면 주소 + 캐릭터)
   - 동작 중에 또 누르면 무시(세지 않음). 옆 친구가 놀라는 것은 그 친구 횟수에 안 들어감
   - 안내 목소리가 나오는 중에 누르면 움직임만 (목소리는 끊지 않음, 한 번으로 셈)
   - 다른 캐릭터를 누르면 앞 캐릭터 소리는 끊고 새 소리 하나만 */
export const TAP_LIMIT = 2
const counts = new Map<string, number>()
/** 게임방 화면 이름 = 주소. 공룡나라 안 화면은 복사본이 알려 줌 (ddActorScreen) */
let innerScreen = ''
const screenOf = (c: ActorCore | null, name?: string) => name ?? (c && c.doc !== document ? 'dino:' + innerScreen : location.hash)
export const countKey = (screen: string, who: Who) => screen + '|' + who
export function resetCounts(prefix?: string) {
  for (const k of [...counts.keys()]) if (prefix === undefined || k.startsWith(prefix)) counts.delete(k)
}
/** 공룡나라 복사본: 화면이 바뀜 (놀이 한 판 = 한 화면). keep = 잠깐 열었다 닫는 창 */
export function setInnerScreen(name: string) {
  if (name === innerScreen) return
  innerScreen = name
  resetCounts('dino:' + name)
  hush()
}
/** 한 번 셀 수 있으면 세고 몇 번째인지(1·2), 넘으면 0 */
export function takeTap(screen: string, who: Who, limit = TAP_LIMIT): number {
  const k = countKey(screen, who)
  const n = counts.get(k) ?? 0
  if (n >= limit) return 0
  counts.set(k, n + 1)
  return n + 1
}

/* ---------- 캐릭터 소리 (한 번에 하나) ---------- */
let token = 0
let voiceOf = 0 /* 지금 나오는 캐릭터 말의 번호 (0 = 안내 목소리) */
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
/** 앞 캐릭터 소리 끊기 (안내 목소리는 그대로) */
export function hush() {
  token++
  stopActorSound()
  if (voiceOf) { voiceOf = 0; setSpeaker(null); if (voiceActive()) interruptVoice() }
}
/** 지금 캐릭터가 소리를 내도 되나 — 안내 목소리가 나오는 중이면 안 됨 (다음 안내가 기다리는 중이어도) */
const free = () => isStrictAudio() && !isQuiet() && (!voiceActive() || (!!voiceOf && !voicePending()))

/** 소리(효과음) → 말 순서로. 안내 목소리가 나오는 중이면 아무 소리도 안 냄. 끝나면 돌아옴 */
export async function actorSay(c: ActorCore | null, who: Who, o: { fx?: ActorFx; fxMs?: number; text?: string }): Promise<void> {
  if (!free()) return
  hush()
  const my = token
  if (o.fx) {
    const ms = actorSound(o.fx, o.fxMs ?? 700)
    if (ms) { markSfx(ms, 1200); await wait(ms) }
    if (my !== token || voiceActive()) return
  }
  if (!o.text) return
  voiceOf = my
  if (c && cores.has(c)) setSpeaker(c)
  try { await say('__actor__', { text: o.text, pitch: pitchFor(who) }) } finally {
    if (voiceOf === my) { voiceOf = 0; if (getSpeaker() === c) setSpeaker(null) }
  }
}
export const actorLine = (c: ActorCore | null, who: Who, k: LineKind, fx?: ActorFx, fxMs?: number) => actorSay(c, who, { text: pickLine(k), fx, fxMs })
export const LAUGH_FX: ActorFx[] = ['laugh0', 'laugh1', 'laugh2']

/** 포효 (울음소리 + 흉내말). voice=false 면 울음소리만 */
export function roarSound(c: ActorCore | null, who: Who, voice = true) {
  const r = roarOf(who)
  if (!r) return Promise.resolve()
  /* 17차 B-2: 아기 방은 큰 울음소리 대신 짧은 말 한마디 */
  if (isBabyRoom()) return actorSay(c, who, { text: babyRoar(who) })
  return actorSay(c, who, { fx: r.cry, fxMs: r.cry === 'trex' || r.cry === 'longneck' ? 1000 : 800, text: voice ? r.word : undefined })
}

/** 가장 가까운 옆 친구가 깜짝 (횟수에 안 들어감, 소리 없음) */
export function startle(c: ActorCore) {
  const a = c.host.getBoundingClientRect()
  let best: ActorCore | null = null, d = 1e9
  for (const o of cores) {
    if (o === c || o.doc !== c.doc || !o.active || o.busy || o.getRest() !== 'basic') continue
    const b = o.host.getBoundingClientRect()
    const x = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top - b.top)
    if (x < d) { d = x; best = o }
  }
  if (best) { const o = best; setTimeout(() => { if (cores.has(o) && !o.busy) void o.play('surprise') }, 260) }
}

type Step = { act: Act; sound: (c: ActorCore) => Promise<void> }
const laughName = (who: Who): Step => ({ act: 'laugh', sound: (c) => actorSay(c, who, { fx: LAUGH_FX[who.length % 3], fxMs: 600, text: introOf(who) }) })
/** 캐릭터마다 1번째·2번째 반응 */
export function stepOf(who: Who, n: number): Step {
  const h = habitat(who)
  if (h === 'friend') {
    if (n === 1) return { act: 'wave', sound: (c) => actorSay(c, who, { text: who === 'dundun' ? '안녕!' : pickLine('hello') }) }
    return { act: who === 'dundun' ? 'clap' : 'laugh', sound: (c) => actorLine(c, who, 'laugh') }
  }
  if (n === 1) {
    if (h === 'meat') return { act: 'roar', sound: (c) => roarSound(c, who) }
    if (h === 'sky') return { act: 'flap', sound: (c) => roarSound(c, who) }
    if (h === 'sea') return { act: 'swim', sound: (c) => roarSound(c, who, false) }
    return { act: 'laugh', sound: (c) => actorLine(c, who, 'tickle') }
  }
  if (h === 'plant') return { act: 'call', sound: (c) => { if (isBabyRoom()) return actorSay(c, who, { text: introOf(who) }); const r = roarOf(who)!; return actorSay(c, who, { fx: r.cry, fxMs: 800, text: introOf(who) }) } }
  return laughName(who)
}

/** 아이가 캐릭터를 누름. 반응했으면 몇 번째인지, 아니면 0 */
export function tapActor(c: ActorCore, o: { limit?: number; screen?: string; silent?: boolean } = {}): number {
  if ((c.busy && c.act !== 'pass') || motionLevel() === 'off') return 0
  const n = takeTap(screenOf(c, o.screen), c.who, o.limit ?? TAP_LIMIT)
  if (!n) return 0
  const st = stepOf(c.who, n)
  void c.play(st.act, { tapped: true })
  if (st.act === 'roar' && !isBabyRoom()) { quake(c); startle(c) }
  if (o.silent !== true) void st.sound(c)
  return n
}

const SLOP = 40
/** 자리에 누르기 붙이기 (손을 뗄 때 반응 — 화면을 밀 때는 반응하지 않게). 버튼·답 카드 안이면 답이 먼저 → 아무 일도 안 함 */
export function bindTap(c: ActorCore, o: () => { limit?: number; screen?: string; silent?: boolean; onTap?: () => void; rub?: boolean }) {
  const el = c.host
  el.setAttribute('data-actor-tap', '')
  el.style.touchAction = o().rub ? 'none' : 'manipulation'
  el.style.cursor = 'pointer'
  el.style.pointerEvents = 'auto' /* 예전 그림 자리는 누름이 안 먹게 해 둔 곳이 있음 */
  const inButton = () => !!el.parentElement?.closest('button,[role=button],a,[onclick],.card')
  let at: { id: number; x: number; y: number } | null = null
  const down = (e: PointerEvent) => { if (!inButton()) at = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  const up = (e: PointerEvent) => {
    const a = at
    at = null
    if (!a || a.id !== e.pointerId) return
    const p = o()
    if (!p.rub && Math.hypot(e.clientX - a.x, e.clientY - a.y) > SLOP) return
    if (p.onTap) p.onTap(); else tapActor(c, p)
  }
  const cancel = () => { at = null }
  el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel)
  return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel); el.removeAttribute('data-actor-tap') }
}

/** 게임방 화면이 바뀜 (BackGuard 가 부름 — 화면 이동은 replace 라서 hashchange 가 오지 않음): 누른 횟수를 새로 셈 */
export function screenChanged() { resetCounts(); innerScreen = ''; hush() }
export { LINES }
