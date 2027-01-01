/* 소리 관리자 — 목소리·효과음·배경 소리가 서로 알 수 있게 하는 작은 연결판 (형 방 수정의뢰서 2026-12-25, 요청 0)
   useVoice(목소리)와 sfx(효과음)가 둘 다 이 파일만 불러옴 (서로 부르지 않게)
   - 엄격한 소리 규칙(strict)은 roomFeatures.ts 의 strictAudio (17차: 두 방 모두)
   - 누른 때 기록 → 그 직후 나온 말은 「누른 음성」, 아니면 「안내 음성」
   - 목소리가 나오는 중인지 → 효과음은 건너뛰거나(짧은 터치음) 목소리 뒤로(정답음), 배경 소리는 줄임
   - 효과음이 울리는 중이면 → 목소리가 그 뒤에 시작 */
import { AUDIO } from './audioConfig'
import { has } from './roomFeatures'

let strict = has('strictAudio')
export const isStrictAudio = () => strict
/** 시험용 */
export const setStrictAudio = (on: boolean) => { strict = on }

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

/* ---------- 누른 때 ---------- */
let lastPointer = -1e9
const pointerHooks = new Set<() => void>()
export function notePointer(press = true) {
  if (press) lastPointer = now()
  for (const f of [...pointerHooks]) f()
}
/** 손가락을 댈 때마다 (자동재생이 막혔던 말 다시 틀기 등) */
export const onPointer = (f: () => void) => { pointerHooks.add(f); return () => pointerHooks.delete(f) }
/** 방금 누른 것 때문에 나온 소리인가 */
export const fromPress = () => now() - lastPointer < AUDIO.PRESS_WINDOW_MS
/** 22차 4-1: 이때(now 값) 뒤로 새로 누른 것이 있나 */
export const pressedSince = (t: number) => lastPointer > t
/** 22차 4-3: 듣기 버튼을 누른 것인가 (같은 말을 몇 번이고 다시 들을 수 있음) */
export const listenPress = () => !!lastTarget?.closest?.('[data-listen],.ask,.dd-listen,[aria-label*="듣기"]')
/** 같은 말을 세 번째 부름 → 말 대신 놀이가 맞는 것을 통통 (없으면 누른 것이 통통) */
const repeatHooks = new Set<() => void>()
export const onRepeat = (f: () => void) => { repeatHooks.add(f); return () => { repeatHooks.delete(f) } }
export function sameAgain() { if (repeatHooks.size) for (const f of [...repeatHooks]) f(); else bounceLast() }

/* 15차 C-4: 누르는 캐릭터(배우)를 누른 것은 「답·듣기를 누른 것」이 아님 → 읽던 문제 말을 끊지 않음 (버튼 안의 배우는 버튼을 누른 것) */
export function isActorTap(target: EventTarget | null) {
  const el = (target as Element | null)?.closest?.('[data-actor-tap]')
  return !!el && !el.closest('button,[role=button],a,[onclick],.card')
}

/* ---------- 목소리 상태 ---------- */
let voiceOn = false
const voiceHooks = new Set<(on: boolean) => void>()
let afterVoice: (() => void) | null = null
export const voiceActive = () => voiceOn
export const onVoice = (f: (on: boolean) => void) => { voiceHooks.add(f); return () => voiceHooks.delete(f) }
export function setVoiceActive(on: boolean) {
  if (on === voiceOn) return
  voiceOn = on
  for (const f of [...voiceHooks]) f(on)
  if (!on && afterVoice) { const f = afterVoice; afterVoice = null; setTimeout(f, AUDIO.GAP_MS) }
}
/* 15차 C-4: 스피커에서 실제로 말이 나오기 시작·끝난 때 (입 모양 맞추기) */
const playHooks = new Set<(on: boolean) => void>()
export const onVoicePlay = (f: (on: boolean) => void) => { playHooks.add(f); return () => playHooks.delete(f) }
let playTimer: ReturnType<typeof setTimeout> | undefined
export function voicePlay(on: boolean, lag = 0) {
  clearTimeout(playTimer)
  if (lag > 0) { playTimer = setTimeout(() => voicePlay(on), lag); return }
  for (const f of [...playHooks]) f(on)
}
/** 목소리가 끝나면 할 일 (마지막 1개만) — 정답음처럼 목소리 뒤에 순서대로 울릴 소리 */
export function whenVoiceEnds(f: () => void) {
  if (!voiceOn) { f(); return }
  afterVoice = f
}
/** 화면을 나갈 때: 목소리 뒤로 미뤄 둔 소리도 버림 */
export const dropAfterVoice = () => { afterVoice = null }

/* ---------- 14차 B: 검사용 기록 (npm run check:audio 가 window.__ddAudio 를 만들어 둘 때만) ---------- */
export function audioLog(kind: 'vs' | 've' | 'vx', extra?: number) {
  const w = typeof window !== 'undefined' ? (window as unknown as { __ddAudio?: [string, number][] }) : null
  if (w?.__ddAudio) w.__ddAudio.push([kind, extra ?? performance.now()])
}

/* ---------- 14차 B: 누른 것 때문에 안내를 끊기 ---------- */
let interruptHook: (() => void) | null = null
export const setInterruptHook = (f: () => void) => { interruptHook = f }
/* 25번: 누르는 간격 동안(낱말이 나오는 중)에는 다른 말·소리가 그 낱말을 끊지 못함 → 뒤에 이어서 */
let keep = false
export const setKeepVoice = (on: boolean) => { keep = on }
export const keepVoice = () => keep
/** 안내 중에 답·듣기를 누름 → 안내를 0.05초에 줄여 끔 (남은 안내는 버림) */
export const interruptVoice = () => interruptHook?.()
let lastTarget: Element | null = null
/** 마지막에 누른 것 (25번: 누르는 간격 고리) */
export const lastPressed = () => lastTarget
/** 나오고 있는 말의 듣기를 또 누름 → 버튼이 통통 (「나오는 중」) */
export function bounceLast() {
  const el = lastTarget?.closest?.('button,[role=button],.tile,.card') as HTMLElement | null
  if (!el) return
  el.classList.remove('dd-busy')
  void el.offsetWidth
  el.classList.add('dd-busy')
  setTimeout(() => el.classList.remove('dd-busy'), 450)
}

/* ---------- 효과음이 울리는 중 ---------- */
let sfxUntil = 0
export function markSfx(ms: number, cap: number = AUDIO.SFX_MAX_WAIT_MS) { sfxUntil = Math.max(sfxUntil, now() + Math.min(ms, cap)) }
/** 목소리가 시작하기 전에 기다릴 시간 */
export const sfxWait = () => Math.max(0, sfxUntil - now())

/* ---------- 연타 막기 (같은 것을 0.3초 안에 다시 누르면 무시) ---------- */
const lastHit = new WeakMap<object, number>()
/** true 면 이번 누름은 무시 */
export function tooSoon(target: object | null | undefined) {
  if (!strict || !target) return false
  const t = now()
  const prev = lastHit.get(target)
  if (prev !== undefined && t - prev < AUDIO.DEBOUNCE_MS) return true
  lastHit.set(target, t)
  return false
}

/** 문서(게임방·1단계 복사본 iframe)에 누른 때 기록 + click 연타 막기를 붙임 */
export function installTapGuard(doc: Document) {
  if (!strict) return
  const w = doc.defaultView as (Window & { __ddTapGuard?: boolean }) | null
  if (!w || w.__ddTapGuard) return
  w.__ddTapGuard = true
  doc.addEventListener('pointerdown', (e) => { lastTarget = e.target as Element | null; notePointer(!isActorTap(e.target)) }, true)
  doc.addEventListener('click', (e) => {
    if (isActorTap(e.target)) return
    notePointer()
    const el = (e.target as Element | null)?.closest?.('button,[role=button],a,[onclick],.tile,.card') ?? e.target
    if (el && tooSoon(el as object)) { e.stopImmediatePropagation(); e.preventDefault() }
  }, true)
}

/* ---------- 녹화 중 조용히 (마음일기 — 앱 소리가 영상에 섞이지 않게) ----------
   18차 12번: 아무도 없을 때(5분 동안 안 누름 · 화면이 꺼졌다 켜진 뒤 아직 안 누름 — shared/presence.ts)도 같은 「조용히」 */
let quiet = false
let away = false
const quietHooks = new Set<(on: boolean) => void>()
/** 지금 앱 소리(목소리·효과음·연주)를 모두 끈 상태인지 — 녹화 중이거나 아무도 없음 */
export const isQuiet = () => quiet || away
export const isAway = () => away
export const onQuiet = (f: (on: boolean) => void) => { quietHooks.add(f); return () => quietHooks.delete(f) }
function setBoth(q: boolean, a: boolean) {
  const was = quiet || away
  quiet = q
  away = a
  const on = quiet || away
  if (on) afterVoice = null
  if (on !== was) quietHooks.forEach((f) => f(on))
}
/* 2027-01-01: 하던 놀이 위에 쓰기 미션을 띄운 동안 — 밑에 둔 놀이의 말은 내지 않음 (미션의 말만 overHold 로). 밑의 놀이는 isHeld() 로 스스로 멈출 수도 있음 */
/* 쉬는 시간·배움 질문·잘 시간 창도 같음 (부모: 「원래 하던 게임의 질문이 겹쳐서 혼란스러워」). 뒤 놀이의 말은 useVoice 가 맡아 두었다가
   창이 닫히면 끊긴 말부터 다시 함 → 뒤 놀이는 그 말이 끝나기를 기다리느라 저절로 멈춤. drop = 놀이를 아예 나감 (맡아 둔 말도 버림) */
type Why = 'mission' | 'rest' | 'pop' | 'bed'
const holds: Why[] = []
let over: Why | null = null
const heldHooks = new Set<(on: boolean, drop: boolean) => void>()
export const onHeld = (f: (on: boolean, drop: boolean) => void) => { heldHooks.add(f) }
export function setHeld(why: Why, on: boolean, drop = false) {
  const was = holds.length > 0, k = holds.indexOf(why)
  if (on === k >= 0) return
  if (on) holds.push(why); else holds.splice(k, 1)
  const is = holds.length > 0
  if (is !== was) for (const f of heldHooks) f(is, drop)
}
export const isHeld = () => holds.length > 0
/** 맨 위에 뜬 창의 말인가 (창이 없으면 늘 됨) */
export const holdOk = () => !holds.length || over === holds[holds.length - 1]
export function overHold<T>(f: () => T, why: Why = 'mission'): T { const p = over; over = why; try { return f() } finally { over = p } }
/** 쉬는 시간·잘 시간: 뒤 놀이의 효과음·가락도 끔 */
export const sfxHeld = () => (holds.includes('rest') || holds.includes('bed')) && !holdOk()
/** ms 만큼 기다림 — 창이 떠 있는 동안은 세지 않음 */
export async function sleepUnheld(ms: number) { for (let t = 0; t < ms; t += 250) { await new Promise((r) => setTimeout(r, Math.min(250, ms - t))); while (holds.length) await new Promise((r) => setTimeout(r, 250)) } }
export function setQuiet(on: boolean) { if (quiet !== on) setBoth(on, away) }
export function setAway(on: boolean) { if (away !== on) setBoth(quiet, on) }

/* ---------- 18차 12번: 저절로 나오는 말의 문지기 ----------
   withAuto('rest', () => say(...)) 처럼 부르면 그 말은 「저절로 나온 말」 — presence.ts 의 규칙(자리에 있나 · 조용한 시간)을 거침.
   누른 직후의 말이 아닌데 아무도 없으면 버림 (나중에 몰아서 말하지도 않음) */
let autoTag: string | null = null
export function withAuto<T>(reason: string, f: () => T): T {
  const prev = autoTag
  autoTag = reason
  try { return f() } finally { autoTag = prev }
}
export const autoNow = () => autoTag
type Gate = (info: { auto: string | null; text: string; press: boolean }) => boolean
let gate: Gate | null = null
export const setSoundGate = (g: Gate) => { gate = g }
/** 이 말을 내도 되나 (기록도 여기서) */
export const soundOk = (text: string) => (gate ? gate({ auto: autoTag, text, press: fromPress() }) : true)
