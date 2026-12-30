import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

/* 소리 관리자 (형 방) 규칙 시험 — 2026-12-25 수정의뢰서 요청 0 완료 기준
   가짜 오디오: 파일 하나 = 120ms. 실제로 틀어진 문장을 played 에 적음 */
const played: string[] = []
let playing = 0
let maxPlaying = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Mod = typeof import('./useVoice')
type Bus = typeof import('./audioBus')
let V: Mod
let B: Bus

beforeAll(async () => {
  const listeners: Record<string, ((e: unknown) => void)[]> = {}
  const target = {
    addEventListener: (t: string, f: (e: unknown) => void) => { (listeners[t] ??= []).push(f) },
    removeEventListener: () => {},
  }
  Object.assign(globalThis, { window: Object.assign(globalThis, target, { __ROOM__: 'hyeong' }), document: { ...target, hidden: false } })
  class FakeAudio {
    src: string
    volume = 1
    playbackRate = 1
    paused = true
    duration = 0.12
    onended: (() => void) | null = null
    onerror: (() => void) | null = null
    onloadedmetadata: (() => void) | null = null
    private t: ReturnType<typeof setTimeout> | null = null
    constructor(src: string) { this.src = src }
    play() {
      this.paused = false
      played.push(this.src)
      playing++
      maxPlaying = Math.max(maxPlaying, playing)
      this.onloadedmetadata?.()
      this.t = setTimeout(() => { this.stop(); this.onended?.() }, 120)
      return Promise.resolve()
    }
    pause() { this.stop() }
    private stop() { if (!this.paused) { this.paused = true; playing-- } if (this.t) clearTimeout(this.t); this.t = null }
  }
  const files: Record<string, string> = { 't:ko:안내 하나.': 'g1.mp3', 't:ko:안내 둘.': 'g2.mp3', 't:ko:지읒!': 'p1.mp3', 't:ko:기역!': 'p2.mp3', 't:ko:니은!': 'p3.mp3', 't:ko:한글 마을': 'n1.mp3' }
  Object.assign(globalThis, {
    Audio: FakeAudio,
    fetch: async (u: string) => (u.endsWith('manifest.json')
      ? { ok: true, json: async () => ({ files }) }
      : { ok: true, blob: async () => new Blob([u]) }),
  })
  const urls = new Map<Blob, string>()
  URL.createObjectURL = ((b: Blob) => { const k = 'blob:' + urls.size; urls.set(b, k); return k }) as typeof URL.createObjectURL
  B = await import('./audioBus')
  V = await import('./useVoice')
  B.setStrictAudio(true)
  await V.loadPremade()
  /* blob 주소 → 원래 파일 이름 */
  const orig = URL.createObjectURL
  URL.createObjectURL = ((b: Blob) => { const k = orig(b); void b.text().then((t) => names.set(k, t.split('/').pop()!)); return k }) as typeof URL.createObjectURL
})
const names = new Map<string, string>()
const heard = () => played.map((p) => names.get(p) ?? p)
const press = () => B.notePointer()

beforeEach(() => { V.stopVoice(); played.length = 0; maxPlaying = 0 })

describe('소리 관리자 (형 방)', () => {
  it('14차 B: 안내 중 빈 곳 연타는 안내를 끊지 않고, 듣기를 누르면 안내를 끄고 누른 말 (겹침 없음)', async () => {
    const g = V.sayText('안내 하나.')
    await sleep(30)
    for (let i = 0; i < 10; i++) press()
    press(); void V.sayText('지읒!')
    await g
    await sleep(500)
    expect(heard()).toEqual(['g1.mp3', 'p1.mp3'])
    expect(maxPlaying).toBe(1)
  })
  it('같은 스피커를 빠르게 5번 → 한 번만', async () => {
    for (let i = 0; i < 5; i++) { press(); void V.sayText('지읒!'); await sleep(20) }
    await sleep(600)
    expect(heard()).toEqual(['p1.mp3'])
  })
  it('말하는 중 여러 개를 누르면 마지막 1개만 기다림', async () => {
    const g = V.sayText('안내 하나.')
    await sleep(20)
    press(); void V.sayText('지읒!')
    press(); void V.sayText('기역!')
    press(); void V.sayText('니은!')
    await g
    await sleep(600)
    expect(heard()).toEqual(['g1.mp3', 'p3.mp3'])
    expect(maxPlaying).toBe(1)
  })
  it('14차 B: 안내 중 듣기를 누르면 0.15초 안에 누른 소리, 남은 안내는 버림', async () => {
    await sleep(500)
    void V.sayText('안내 하나.')
    await sleep(20)
    void V.sayText('안내 둘.')
    for (let i = 0; i < 10; i++) press() /* 빈 곳 연타: 말을 부르지 않음 */
    await sleep(100)
    expect(heard()).toEqual(['g1.mp3'])
    const t0 = Date.now()
    press(); void V.sayText('지읒!')
    while (heard().length < 2 && Date.now() - t0 < 1000) await sleep(5)
    expect(Date.now() - t0).toBeLessThan(150)
    await sleep(800)
    expect(heard()).toEqual(['g1.mp3', 'p1.mp3'])
    expect(maxPlaying).toBe(1)
  })
  it('화면을 나가면(stopVoice) 기다리던 말도 버림', async () => {
    void V.sayText('안내 하나.')
    await sleep(20)
    press(); void V.sayText('지읒!')
    V.stopVoice()
    await sleep(500)
    expect(heard()).toEqual(['g1.mp3'])
  })
  it('22차 4-1: 놀이 이름을 말하는 동안 새 화면의 첫 말은 기다림 (이름을 끊지 않음, stopVoice 도)', async () => {
    await sleep(500)
    press(); void V.goThenSay(() => { setTimeout(() => { V.stopVoice(); void V.sayText('안내 하나.') }, 130) }, '__t__', { text: '한글 마을' })
    await sleep(800)
    expect(heard()).toEqual(['n1.mp3', 'g1.mp3'])
    expect(maxPlaying).toBe(1)
  })
  it('22차 4-1: 이름보다 새 화면의 말이 먼저 불려도 이름 → 안내', async () => {
    await sleep(500)
    press(); void V.goThenSay(() => { void V.sayText('안내 하나.') }, '__t__', { text: '한글 마을' })
    await sleep(800)
    expect(heard()).toEqual(['n1.mp3', 'g1.mp3'])
  })
  it('22차 4-1: 이름이 나오는 중에 누르면 기다리지 않음', async () => {
    await sleep(500)
    press(); void V.goThenSay(() => {}, '__t__', { text: '한글 마을' })
    await sleep(130)
    press(); void V.sayText('지읒!')
    await sleep(500)
    expect(heard()).toEqual(['n1.mp3', 'p1.mp3'])
    expect(maxPlaying).toBe(1)
  })
  it('22차 4-1: 이름과 겹치는 환영 말은 뒷문장만, 뒷문장이 없으면 하지 않음', () => {
    expect(V.afterName('x', '상상도화지에 온 걸 환영해! 오늘은 어떤 나라를 만들까?', '상상도화지', () => true)).toBe('오늘은 어떤 나라를 만들까?')
    expect(V.afterName('x', '내 괴물들!', '내 괴물들', () => true)).toBe('')
    expect(V.afterName('x', '다음에 올 구슬은 뭘까?', '규칙 목걸이', () => true)).toBe('다음에 올 구슬은 뭘까?')
  })
  it('22차 4-3: 같은 말을 잇달아 누르면 두 번까지, 그다음은 통통', async () => {
    await sleep(500)
    let again = 0
    const off = B.onRepeat(() => { again++ })
    for (let i = 0; i < 5; i++) { press(); void V.sayText('기역!'); await sleep(250) }
    off()
    expect(heard()).toEqual(['p2.mp3', 'p2.mp3'])
    expect(again).toBe(3)
  })
  it('말하는 중에 온 안내는 끝난 뒤에 (두 목소리가 동시에 나오지 않음)', async () => {
    await sleep(500) /* 누른 때 기록이 지나가게 */
    void V.sayText('안내 하나.')
    await sleep(30)
    await V.sayText('안내 둘.')
    await sleep(200)
    expect(heard()).toEqual(['g1.mp3', 'g2.mp3'])
    expect(maxPlaying).toBe(1)
  })
})
