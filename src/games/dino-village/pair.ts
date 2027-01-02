import { useSyncExternalStore } from 'react'
import { autoNow, isHeld, onVoicePlay, sleepUnheld, withAuto } from '../../shared/audioBus'
import { noteHeard } from '../../shared/heard'
import { freeRepeat, prefetchSay, say, stopVoice, textKey, TONE_PITCH } from '../../shared/useVoice'
import { sayPhonics } from '../english-town/voice'
import { easyEn } from '../../shared/learn/engine'
import T from './data.json'
import { nameLine, P, toneOfPair, type PairId } from './lines'

/* 29번 1장: 공룡 마을의 모든 말은 여기 한 곳 — 영어와 우리말이 꼭 짝으로 (예외: 공룡 이름·글자 소리)
   - 한 줄로 서서 차례로. 짝의 중간에 다른 짝이 끼어들지 않음
   - 첫 말이 끝나기 전에는 lock (카드를 누를 수 없음). 둘째 말 중에 누르면(press) 그 말이 끝난 뒤에 이어짐 — 길어도 1.5초
   - 누르면 뒤에 서 있던 말은 버림 (모아 두지 않음). 소리가 3초 안에 안 나오면 넘어가고 빠진 목록에 적음 */
const { gapThinkMs: THINK, gapShortMs: SHORT, maxWaitMs: MAX_WAIT } = T.timing
const LATE = 3000, LONGEST = 9000
type Lang = 'en' | 'ko'
export type Now = { id: PairId | null; name: string; part: Lang | null; /** 영어만 듣고 생각하는 동안 우리말 줄을 비움 */ hideKo: boolean; lock: boolean }
let now: Now = { id: null, name: '', part: null, hideKo: false, lock: false }
const subs = new Set<() => void>()
const set = (p: Partial<Now>) => { now = { ...now, ...p }; for (const f of [...subs]) f() }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const usePairNow = () => useSyncExternalStore(sub, () => now, () => now)
/** 첫 말이 끝났나 (누를 수 있나) */
export const canPress = () => !now.lock

let gen = 0, waiting = 0
let tail: Promise<unknown> = Promise.resolve()
let part: Promise<unknown> | null = null
const wakes = new Set<() => void>()
/** 말하는 중·말하려고 기다리는 중·생각할 틈 */
export const talking = () => waiting > 0
const log = (id: string, what: string) => { const w = window as unknown as { __ddPairs?: [string, string, number][] }; w.__ddPairs?.push([id, what, performance.now()]) }

/** 한 마디. 소리가 늦으면 3초에 넘어감 */
async function speak(id: string, l: Lang, run: () => Promise<unknown>, text: string, tag: string | null) {
  let started = false
  const off = onVoicePlay((on) => { if (on) started = true }), t0 = performance.now()
  log(id, l)
  const said = Promise.resolve(tag ? withAuto(tag, () => freeRepeat(run)) : freeRepeat(run)).then(() => 'ok', () => 'ok')
  const r = await (part = Promise.race([said, sleepUnheld(LATE).then(() => (started || isHeld() ? Promise.race([said, sleepUnheld(LONGEST)]) : 'late'))]))
  part = null; off()
  if (r === 'late') { stopVoice(); noteHeard(textKey(text, l === 'en' ? 'en-US' : 'ko-KR'), text, l === 'en' ? 'en-US' : 'ko-KR', 'dino-village'); log(id, 'late') }
  else if (!started) await sleepUnheld(Math.max(0, 700 - (performance.now() - t0))) /* 조용한 때에도 글자를 읽을 틈 */
  log(id, '/' + l)
}
/** 누른 말의 차례: 나오던 마디가 끝날 때까지, 길어도 1.5초 */
async function cutIn() {
  const p = part
  if (!p) return
  let over = false
  await Promise.race([p, sleepUnheld(MAX_WAIT).then(() => { over = true })])
  if (over && part === p) { log('', 'cut'); stopVoice(); await p }
}
const nap = (ms: number) => new Promise<void>((res) => {
  let t = 0
  const end = () => { clearTimeout(t); wakes.delete(end); res() }
  const go = (left: number) => { t = window.setTimeout(() => (left <= 250 ? end() : go(isHeld() ? left : left - 250)), Math.min(250, left)) }
  wakes.add(end); go(ms)
})
function line(press: boolean, run: (on: () => boolean) => Promise<void>): Promise<void> {
  if (press) { gen++; for (const w of [...wakes]) w() }
  const my = gen, before = press ? cutIn() : tail, on = () => my === gen
  waiting++
  const p = (async () => { try { await before; if (on()) await run(on) } finally { waiting--; if (on() && now.lock) set({ lock: false }) } })()
  tail = p
  return p
}
export type PairOpt = { first?: Lang; /** 두 말 사이 (생각할 틈이면 'think') */ gap?: number | 'think'; /** 아이가 눌러서 나는 말 */ press?: boolean; /** 첫 말이 끝나 누를 수 있게 된 때 */ onOpen?: () => void; /** 둘째 말이 나오기 시작한 때 */ onSecond?: () => void }
/** 짝으로 말하기 — 공룡 마을에서 말하는 길은 이것 하나 */
/* 33번 2-1: 쉬운 단계는 우리말 먼저, 영어는 뒤에 */
export function sayPair(id: PairId, { first = easyEn() ? 'ko' : 'en', gap = SHORT, press = false, onOpen, onSecond }: PairOpt = {}): Promise<void> {
  const tag = press ? null : autoNow() ?? 'first', think = gap === 'think', ms = think ? THINK : (gap as number), pitch = toneOfPair(id) ? TONE_PITCH.high : undefined
  const one = (l: Lang) => speak(id, l, () => say('__pair__', { text: P[id][l === 'en' ? 0 : 1], lang: l === 'en' ? 'en-US' : 'ko-KR', pitch }), P[id][l === 'en' ? 0 : 1], tag)
  return line(press, async (on) => {
    const second: Lang = first === 'en' ? 'ko' : 'en'
    set({ id, name: '', part: first, hideKo: think && first === 'en', lock: true })
    await one(first)
    if (!on()) return
    if (think) { set({ part: null, lock: false }); onOpen?.() }
    await nap(ms)
    if (!on()) return
    set({ part: second, hideKo: false, lock: false }); if (second === 'ko') onSecond?.(); if (!think) onOpen?.()
    await one(second)
    if (on()) { set({ part: null }); await nap(120) }
  })
}
/** 32번: 여러 말을 이어서 — 영어를 모두 듣고 생각할 틈(이때부터 누를 수 있음)을 둔 뒤 우리말 */
export function saySplit(ids: PairId[], { press = false, onOpen, onSecond, onEach }: Pick<PairOpt, 'press' | 'onOpen' | 'onSecond'> & { /** k 번째 말(영어)이 시작됨 */ onEach?: (k: number) => void } = {}): Promise<void> {
  const tag = press ? null : autoNow() ?? 'first'
  const one = (id: PairId, l: Lang) => speak(id, l, () => say('__pair__', { text: P[id][l === 'en' ? 0 : 1], lang: l === 'en' ? 'en-US' : 'ko-KR', pitch: toneOfPair(id) ? TONE_PITCH.high : undefined }), P[id][l === 'en' ? 0 : 1], tag)
  return line(press, async (on) => {
    const [A, B]: Lang[] = easyEn() ? ['ko', 'en'] : ['en', 'ko']
    for (const [k, id] of ids.entries()) { set({ id, name: '', part: A, hideKo: A === 'en', lock: true }); onEach?.(k); await one(id, A); if (!on()) return; await nap(120); if (!on()) return }
    set({ part: null, lock: false }); onOpen?.()
    await nap(THINK); if (!on()) return
    if (B === 'ko') onSecond?.()
    for (const id of ids) { set({ id, part: B, hideKo: false }); await one(id, B); if (!on()) return; await nap(120); if (!on()) return }
    set({ part: null })
  })
}
/** 공룡 이름 (우리말만) */
export const sayName = (name: string, press = false) => line(press, async (on) => { set({ id: null, name, part: 'ko', hideKo: false, lock: false }); await speak('name', 'ko', () => say('__pair__', { text: nameLine(name), lang: 'ko-KR' }), nameLine(name), null); if (on()) set({ part: null }) })
/** 글자를 눌렀을 때의 글자 소리 */
export const sayLetter = (l: string, press = true) => line(press, async () => { await speak('letter', 'en', () => sayPhonics(l), l, press ? null : autoNow() ?? 'first') })
/** 글자 이름 「B」 */
export const sayAbc = (l: string, press = true) => line(press, async () => { await speak('letter', 'en', () => say('__pair__', { text: l.toUpperCase() + '.', lang: 'en-US' }), l.toUpperCase() + '.', press ? null : autoNow() ?? 'first') })
/** 화면을 나감: 모두 멈춤 */
export function hushAll() { gen++; for (const w of [...wakes]) w(); stopVoice(); tail = Promise.resolve(); set({ id: null, name: '', part: null, hideKo: false, lock: false }) }
/** 다음에 할 말의 소리 파일을 미리 */
export const warmPairs = (ids: (PairId | undefined)[]) => { for (const id of ids) if (id) { const pitch = toneOfPair(id) ? TONE_PITCH.high : undefined; prefetchSay(() => say('__pair__', { text: P[id][0], lang: 'en-US', pitch })); prefetchSay(() => say('__pair__', { text: P[id][1], lang: 'ko-KR', pitch })) } }
if (import.meta.env.MODE === 'check') (window as unknown as { __pairTalk?: () => boolean }).__pairTalk = talking
