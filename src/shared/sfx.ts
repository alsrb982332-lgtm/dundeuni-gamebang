/* 부드러운 효과음 (파일 없이 소리를 직접 만들어 냄). 큰 소리·버저 소리는 쓰지 않음
   앱개선 개발서 A-3 (2026-12-06): AudioContext 는 게임방 전체에서 「하나」 (1단계 복사본 게임도 window.ddTone 으로 같이 씀),
   동시에 울리는 소리 마디는 최대 MAX_VOICES 개 (넘으면 그 소리는 건너뜀), 잡음 소리 재료는 소리를 깨울 때 미리 만들어 둠 */
import { AUDIO } from './audioConfig'
import { isBabyRoom } from './room'
import { onHeld, sfxHeld, fromPress, interruptVoice, keepVoice, isQuiet, isStrictAudio, markSfx, onQuiet, onVoice, voiceActive, whenVoiceEnds } from './audioBus'
const MAX_VOICES = 10
let ends: number[] = []
/** 이 시각(when)에 소리 마디 하나를 더 낼 수 있나 */
function voiceFree(c: AudioContext, start: number, end: number) {
  ends = ends.filter((e) => e > c.currentTime)
  if (ends.filter((e) => e > start).length >= MAX_VOICES) return false
  ends.push(end)
  return true
}
let ac: AudioContext | null = null
let master: GainNode | null = null
let volume = 0.8

function ctx(): AudioContext | null {
  try {
    if (!ac) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ac = new AC()
      master = ac.createGain()
      master.gain.value = volume
      master.connect(ac.destination)
    }
    if (ac.state === 'suspended') void ac.resume()
    return ac
  } catch {
    return null
  }
}

/** 19차: 공통 소리 장치와 출력 (댄스파티 악보 연주용 — AudioContext 는 하나만) */
export function audioOut(): { c: AudioContext; out: GainNode } | null {
  const c = ctx()
  return c && master ? { c, out: master } : null
}

export function setSfxVolume(v: number) {
  volume = v
  if (master) master.gain.value = v
}

/* iOS·안드로이드는 첫 터치 때 소리를 깨워 둬야 함 */
let unlocked = false
export function unlockAudio() {
  const c = ctx()
  if (c && !unlocked) {
    try {
      const b = c.createBuffer(1, 1, 22050)
      const s = c.createBufferSource()
      s.buffer = b
      s.connect(master!)
      s.start(0)
      unlocked = true
      setTimeout(() => warmNoise(c), 0) /* 박수 소리 재료를 미리 (축하 순간에 만들지 않게) */
      if (isStrictAudio()) setTimeout(() => void prerenderAll(), 400) /* 14차 A-2: 효과음을 한 번 만들어 저장 */
    } catch { /* 무시 */ }
  }
  try {
    if ('speechSynthesis' in window && !unlocked && !isStrictAudio()) {
      const u = new SpeechSynthesisUtterance(' ')
      u.volume = 0
      speechSynthesis.speak(u)
    }
  } catch { /* 무시 */ }
}

/* 14차 A-2: 미리 만들기 — 렌더링할 때는 소리 재료를 OfflineAudioContext 로 보냄 (tgt) */
type Tgt = { c: BaseAudioContext; out: AudioNode }
let tgt: Tgt | null = null
const dest = () => (tgt ? tgt.out : master!)
function tone(f: number, d = 0.15, type: OscillatorType = 'sine', v = 0.14, when = 0, slideTo?: number) {
  const c: BaseAudioContext | null = tgt ? tgt.c : ctx()
  if (!c || (!tgt && volume <= 0)) return
  const t = c.currentTime + when
  if (!tgt && !voiceFree(c as AudioContext, t, t + d)) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(dest())
  o.start(t)
  o.stop(t + d + 0.03)
}

let noiseBuf: AudioBuffer | null = null
function warmNoise(c: BaseAudioContext) {
  if (noiseBuf) return
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const ch = noiseBuf.getChannelData(0)
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
}
function noise(d = 0.1, v = 0.08, when = 0, freq = 2000, q = 1, type: BiquadFilterType = 'bandpass') {
  const c: BaseAudioContext | null = tgt ? tgt.c : ctx()
  if (!c || (!tgt && volume <= 0)) return
  warmNoise(c)
  const t = c.currentTime + when
  if (!tgt && !voiceFree(c as AudioContext, t, t + d)) return
  const s = c.createBufferSource()
  s.buffer = noiseBuf
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(dest())
  s.start(t, Math.random() * 0.5)
  s.stop(t + d + 0.03)
}

export const sfx = {
  /** 띠링 */
  ding() { tone(880, 0.18, 'sine', 0.12); tone(1320, 0.28, 'sine', 0.09, 0.09) },
  /** 뽀옹 */
  boing() { tone(330, 0.22, 'sine', 0.13, 0, 660) },
  /** 톡 (누를 때) */
  pop() { tone(620, 0.07, 'triangle', 0.08) },
  /** 부드러운 '음~' (다시 생각해 보자) */
  hmm() { tone(392, 0.25, 'sine', 0.07); tone(349, 0.3, 'sine', 0.06, 0.18) },
  /** 반짝 */
  sparkle() { [1568, 1976, 2349, 2637].forEach((f, i) => tone(f, 0.16, 'sine', 0.05, i * 0.07)) },
  /** 축하 (작고 부드럽게) */
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, 'sine', 0.1, i * 0.12)) },
  /** 짝! (하이파이브) */
  clap() { noise(0.12, 0.25, 0, 1800, 0.8); noise(0.08, 0.15, 0.02, 3000, 1) },
  /** 쿵 (블록 놓기) */
  thunk() { tone(180, 0.16, 'triangle', 0.14, 0, 110); noise(0.05, 0.05, 0, 600, 1) },
  /** 슝 */
  whoosh() { noise(0.35, 0.06, 0, 900, 0.7) },
  /** 치카치카 */
  chika() { for (let i = 0; i < 6; i++) noise(0.07, 0.07, i * 0.13, 4200, 2) },
  /** 쏴아 (물) */
  water() { noise(1.0, 0.07, 0, 1400, 0.4, 'lowpass') },
  /** 뽀글뽀글 (거품) */
  bubble() { for (let i = 0; i < 6; i++) tone(500 + Math.random() * 500, 0.08, 'sine', 0.06, i * 0.09, 900 + Math.random() * 600) },
  /** 냠냠 */
  nyam() { [0, 0.28].forEach((w) => { tone(300, 0.1, 'triangle', 0.09, w, 240); tone(260, 0.1, 'triangle', 0.08, w + 0.12, 200) }) },
  /** 쓱쓱 */
  sseuk() { noise(0.18, 0.08, 0, 2500, 0.6); noise(0.18, 0.08, 0.26, 2200, 0.6) },
  /** 딸깍 (상자·뚜껑) */
  click() { tone(1400, 0.04, 'square', 0.04); tone(900, 0.05, 'square', 0.03, 0.05) },
  /** 꽥꽥 (오리발) */
  quack() { [0, 0.2].forEach((w) => tone(520, 0.12, 'sawtooth', 0.035, w, 380)) },
  /** 통! (튕겨 나가기·용수철) */
  tong() { tone(240, 0.14, 'sine', 0.12, 0, 520) },
  /** 슥 (크레용) */
  crayon() { noise(0.09, 0.05, 0, 3200, 0.8) },
  /** 쿵 (도장) */
  stamp() { tone(150, 0.12, 'sine', 0.13, 0, 90) },
  /** 스르륵 (배경 바뀜) */
  swish() { noise(0.6, 0.04, 0, 1200, 0.5) },
  /** 빵빵 (작게) */
  beep() { [0, 0.22].forEach((w) => tone(440, 0.12, 'triangle', 0.06, w)) },
  /** 뿌우 (기적) */
  /** 25번: 문장 기차 출발 — 짧고 작게 (문장이 바로 이어지게 목소리를 기다리게 하지 않음) */
  tootSoft() { [311, 370, 466].forEach((f) => tone(f, 0.2, 'triangle', 0.03)) },
  toot() { [0, 0.24].forEach((w, i) => [311, 370, 466].forEach((f) => tone(f, i ? 0.5 : 0.16, 'triangle', 0.045, w))) },
}

export type SfxName = keyof typeof sfx

/* ---------- 소리 관리자 (형 방, 2026-12-25 수정의뢰서 요청 0) ----------
   - 목소리가 나오는 중: 짧은 터치음은 건너뜀, 정답음(띠링·반짝·축하·박수)은 목소리가 끝난 뒤 순서대로
   - 효과음이 울리는 동안 시작하려는 목소리는 효과음이 끝나고 (markSfx)
   - 배경 소리(악보 연주)는 목소리가 나오는 동안 AUDIO.DUCK 크기로 */
const SEQ_SFX = new Set<string>(['ding', 'sparkle', 'fanfare', 'clap'])
const SFX_MS: Record<SfxName, number> = {
  ding: 400, boing: 220, pop: 70, hmm: 480, sparkle: 370, fanfare: 620, clap: 140, thunk: 160, whoosh: 350, chika: 850, water: 1000,
  bubble: 550, nyam: 520, sseuk: 440, click: 100, quack: 320, tong: 140, crayon: 90, stamp: 120, swish: 600, beep: 340, toot: 740, tootSoft: 0,
}
function gated(name: string, ms: number, seqAfterVoice: boolean, play: () => void, cap?: number) {
  if (isQuiet() || sfxHeld()) return /* 녹화 중엔 아무 소리도 안 냄 */
  if (!isStrictAudio()) return play()
  if (voiceActive()) {
    /* 14차 B: 안내 중에 답을 고름 → 안내를 끊고 바로 정답 소리 (그다음 칭찬) */
    if (seqAfterVoice && fromPress() && !keepVoice()) { interruptVoice(); play(); markSfx(ms, cap); return }
    if (seqAfterVoice) whenVoiceEnds(() => { play(); markSfx(ms, cap) })
    return
  }
  play()
  markSfx(ms, cap)
}
const RAW: Record<string, () => void> = {}
for (const k of Object.keys(sfx) as SfxName[]) {
  const raw = sfx[k]
  RAW[k] = raw
  /* 14차 A-2: 형 방은 미리 만든 소리(AudioBuffer)를 틀기만 함 — 아직 못 만들었으면 그때만 계산 */
  ;(sfx as Record<string, () => void>)[k] = () => gated(k, SFX_MS[k] ?? 300, SEQ_SFX.has(k), () => { if (!playBuf(k)) raw() })
}

/* ---------- 14차 A-2: 효과음 미리 만들어 두기 (OfflineAudioContext → AudioBuffer) ----------
   - 앱을 켜고 첫 터치 때 한 번 만들어 두고, 누르면 그 소리를 틀기만 함 (누른 뒤 0.05초 안)
   - 효과음은 동시에 2개까지, 목소리의 절반 크기 이하
   - 축하 소리는 박수·가락·반짝을 미리 섞은 한 덩어리: 작은 축하 0.6초 3가지 · 큰 축하 1.5초 4가지 */
const bufs = new Map<string, AudioBuffer>()
let playing = 0
const SFX_GAIN = 0.9
function playBuf(key: string, force = false, vol = 1): boolean {
  const b = bufs.get(key)
  const c = b && ctx()
  if (!b || !c || !master) return false
  if (volume <= 0) return true
  if (playing >= 2 && !force) return true /* 동시에 2개까지 — 넘으면 건너뜀 */
  try {
    const s = c.createBufferSource()
    s.buffer = b
    const g = c.createGain()
    g.gain.value = SFX_GAIN * vol
    s.connect(g).connect(master)
    playing++
    s.onended = () => { playing = Math.max(0, playing - 1) }
    s.start()
    return true
  } catch { return false }
}
const SR = 22050
async function render(key: string, dur: number, fn: () => void) {
  if (bufs.has(key)) return
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext }
  const OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext
  if (!OAC) return
  const oc = new OAC(1, Math.ceil(SR * dur), SR)
  const g = oc.createGain()
  g.connect(oc.destination)
  tgt = { c: oc, out: g }
  try { fn() } finally { tgt = null }
  try { bufs.set(key, await oc.startRendering()) } catch { /* 못 만들면 그때 계산 */ }
}
const clapAt = (w: number) => { noise(0.12, 0.25, w, 1800, 0.8); noise(0.08, 0.15, w + 0.02, 3000, 1) }
const SMALL: number[][] = [[659, 784, 1046], [784, 988, 1175], [523, 784, 1046]]
const BIG: [number | 0, number][][] = JINGLES_ALL()
function JINGLES_ALL(): [number | 0, number][][] {
  return [
    [[523, 0.11], [659, 0.11], [784, 0.11], [0, 0.04], [1046, 0.36]],
    [[784, 0.09], [880, 0.09], [988, 0.09], [1175, 0.09], [1568, 0.38]],
    [[659, 0.12], [523, 0.12], [784, 0.12], [1046, 0.36]],
    [[392, 0.1], [523, 0.1], [659, 0.1], [784, 0.4]],
  ]
}
let prerendering = false
async function prerenderAll() {
  if (prerendering) return
  prerendering = true
  const idle = () => new Promise<void>((r) => ('requestIdleCallback' in window ? window.requestIdleCallback(() => r(), { timeout: 800 }) : setTimeout(r, 50)))
  for (const k of Object.keys(RAW)) { await idle(); await render(k, Math.min(1.6, (SFX_MS[k as SfxName] ?? 300) / 1000 + 0.15), RAW[k]) }
  for (let i = 0; i < SMALL.length; i++) {
    await idle()
    await render('cheer-s' + i, 0.6, () => { clapAt(0); clapAt(0.14); SMALL[i].forEach((f, k) => tone(f, 0.16, 'triangle', 0.08, 0.12 + k * 0.1)) })
  }
  for (let i = 0; i < BIG.length; i++) {
    await idle()
    await render('cheer-b' + i, 1.5, () => {
      ;[0, 0.16, 0.32].forEach(clapAt)
      let at = 0.2
      for (const [f, d] of BIG[i]) { if (f) { tone(f, d * 1.6, 'triangle', 0.085, at); tone(f * 2, d, 'sine', 0.022, at) } at += d }
      ;[1568, 1976, 2349].forEach((f, k) => tone(f, 0.16, 'sine', 0.03, at + k * 0.06))
    })
  }
}
let lastCheer = -1
/** 14차 A-3: 축하 소리 한 덩어리 (형 방). 아직 못 만들었으면 false */
export function cheerOnce(big: boolean): boolean {
  if (isQuiet() || sfxHeld()) return true
  /* 17차 B-2: 아기 방은 큰 축하도 짧은 한 덩어리(0.6초)로, 소리 크기 70% */
  const baby = isBabyRoom()
  if (baby) big = false
  const n = big ? BIG.length : SMALL.length
  let i = Math.floor(Math.random() * n)
  if (i === lastCheer) i = (i + 1) % n
  lastCheer = i
  const key = (big ? 'cheer-b' : 'cheer-s') + i
  if (!bufs.has(key)) return false
  const go = () => { playBuf(key, true, baby ? 0.7 : 1); markSfx(big ? 1500 : 600, 1500) }
  if (voiceActive()) whenVoiceEnds(go); else go()
  return true
}
if (typeof window !== 'undefined') {
  onVoice((on) => {
    if (!isStrictAudio() || !ac || !master) return
    try { master.gain.setTargetAtTime(sfxHeld() ? 0 : volume * (on ? AUDIO.DUCK : 1), ac.currentTime, 0.05) } catch { /* 무시 */ }
  })
  onHeld(() => { if (!ac || !master) return; try { master.gain.setTargetAtTime(sfxHeld() ? 0 : volume, ac.currentTime, 0.05) } catch { /* 무시 */ } })
  /* 녹화 중엔 연주 중인 소리까지 0 */
  onQuiet((on) => { if (!ac || !master) return; try { master.gain.setTargetAtTime(on ? 0 : volume, ac.currentTime, 0.03) } catch { /* 무시 */ } })
  /* 앱이 뒤로 갔다 돌아오면 소리 장치를 다시 깨움 */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') void ac.resume().catch(() => {}) })
}
export const playSfx = (n?: string) => { if (n && n in sfx) sfx[n as SfxName]() }

/* 노래: 음 높이 배열을 박자에 맞춰 연주 (오리지널 멜로디만 사용) */
export function playMelody(notes: (number | 0)[], beat = 0.32, v = 0.07) {
  notes.forEach((f, i) => { if (f) tone(f, beat * 0.9, 'triangle', v, i * beat) })
  return notes.length * beat * 1000
}

/* 1단계 복사본(iframe) 게임의 삑·띵 소리도 게임방의 AudioContext 하나로 */
declare global { interface Window { ddTone?: (f: number, d?: number, type?: OscillatorType, v?: number, when?: number) => boolean } }
if (typeof window !== 'undefined') window.ddTone = (f, d, type, v, when) => {
  if (isQuiet()) return false
  if (sfxHeld()) return true
  /* 형 방: 목소리가 나오는 중이면 복사본의 삑·띵은 건너뜀 */
  if (isStrictAudio() && voiceActive()) return true
  tone(f, d, type, v, when)
  if (isStrictAudio()) markSfx(((when ?? 0) + (d ?? 0.15)) * 1000)
  return true
}

/* ---------- 16차 (2026-12-08): 동물·공룡 울음소리 (파일 없이 만들어 냄) ----------
   목소리처럼 들리게: 톱니파·세모파 → 입 모양 필터(formant) → 떨림(vibrato). 너무 크지 않게 (최대 0.13)
   글자로 읽는 울음소리(「음매~」)는 src/shared/critters.ts 가 고급 목소리로 같이 들려줌 */
type Pt = [number, number] /* [초, 높이 Hz] */
function voiced(pts: Pt[], o: { type?: OscillatorType; v?: number; when?: number; formant?: number; q?: number; vib?: number; vibHz?: number; filter?: BiquadFilterType } = {}) {
  const c: BaseAudioContext | null = tgt ? tgt.c : ctx()
  if (!c || (!tgt && volume <= 0) || !pts.length) return
  const t = c.currentTime + (o.when ?? 0)
  const d = pts[pts.length - 1][0]
  if (!tgt && !voiceFree(c as AudioContext, t, t + d)) return
  const osc = c.createOscillator()
  osc.type = o.type ?? 'sawtooth'
  osc.frequency.setValueAtTime(pts[0][1], t)
  for (const [s, f] of pts.slice(1)) osc.frequency.linearRampToValueAtTime(f, t + s)
  if (o.vib) {
    const l = c.createOscillator(); const lg = c.createGain()
    l.frequency.value = o.vibHz ?? 6; lg.gain.value = o.vib
    l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d + 0.05)
  }
  const f = c.createBiquadFilter()
  f.type = o.filter ?? 'bandpass'; f.frequency.value = o.formant ?? 900; f.Q.value = o.q ?? 1.2
  const g = c.createGain()
  const v = o.v ?? 0.12
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.06, d / 4))
  g.gain.setValueAtTime(v, t + d * 0.7)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  osc.connect(f).connect(g).connect(dest())
  osc.start(t); osc.stop(t + d + 0.05)
}
/** 으르렁 (공룡·사자): 낮은 톱니파 + 거친 바람 소리 */
function roar(big: number, when = 0) {
  const d = 0.9 + big * 0.5
  voiced([[0, 120 - big * 20], [d * 0.3, 150 - big * 25], [d, 70 - big * 15]], { v: 0.13, formant: 420 - big * 80, q: 0.8, vib: 9, vibHz: 22, when, filter: 'lowpass' })
  noise(d, 0.09, when, 380 - big * 60, 0.6, 'lowpass')
}

export const cries = {
  cow() { voiced([[0, 150], [0.25, 165], [1.1, 118]], { formant: 520, q: 1.4, vib: 3 }) },
  dog() { [0, 0.3].forEach((w) => { voiced([[0, 420], [0.06, 470], [0.14, 260]], { formant: 900, q: 1, when: w, v: 0.12 }); noise(0.1, 0.05, w, 900, 1) }) },
  cat() { voiced([[0, 520], [0.25, 820], [0.75, 560]], { type: 'triangle', formant: 1400, q: 1.6, vib: 6, when: 0, v: 0.11 }) },
  pig() { [0, 0.26].forEach((w) => { voiced([[0, 170], [0.16, 140]], { type: 'square', formant: 650, q: 2, when: w, v: 0.08 }); noise(0.15, 0.05, w, 500, 1.5) }) },
  duck() { [0, 0.22].forEach((w) => voiced([[0, 560], [0.13, 400]], { formant: 1300, q: 3, when: w, v: 0.07 })) },
  chicken() { voiced([[0, 620], [0.18, 880], [0.32, 800], [0.6, 1020], [1.0, 720]], { formant: 1500, q: 1.5, vib: 10, vibHz: 9, v: 0.09 }) },
  sheep() { voiced([[0, 330], [0.9, 300]], { formant: 950, q: 1.6, vib: 28, vibHz: 7, v: 0.1 }) },
  horse() { voiced([[0, 980], [0.3, 1100], [1.0, 480]], { formant: 1300, q: 1.2, vib: 45, vibHz: 13, v: 0.08 }) },
  frog() { [0, 0.32].forEach((w) => [0, 0.06, 0.12].forEach((x) => voiced([[0, 130], [0.05, 110]], { type: 'square', formant: 500, q: 3, when: w + x, v: 0.08 }))) },
  bird() { [0, 0.16, 0.32].forEach((w) => tone(2600, 0.09, 'sine', 0.06, w, 3500)) },
  mouse() { [0, 0.18].forEach((w) => tone(3100, 0.07, 'sine', 0.05, w, 3900)) },
  owl() { [0, 0.5].forEach((w) => voiced([[0, 400], [0.12, 420], [0.38, 340]], { type: 'sine', formant: 600, q: 0.7, when: w, v: 0.13, filter: 'lowpass' })) },
  bee() { voiced([[0, 220], [1.0, 240]], { formant: 1100, q: 0.9, vib: 18, vibHz: 30, v: 0.06 }) },
  monkey() { [0, 0.14, 0.28].forEach((w) => voiced([[0, 520], [0.1, 900]], { type: 'triangle', formant: 1200, when: w, v: 0.09 })); voiced([[0, 900], [0.3, 600]], { type: 'triangle', formant: 1000, when: 0.48, v: 0.09 }) },
  elephant() { voiced([[0, 440], [0.2, 620], [0.9, 500]], { formant: 1200, q: 1.3, vib: 14, vibHz: 8, v: 0.1 }) },
  lion() { roar(0.4) },
  /* 공룡 (진짜 소리는 아무도 몰라요 — 상상한 소리) */
  trex() { roar(1); tone(55, 0.5, 'sine', 0.1, 0.1, 45) },
  longneck() { voiced([[0, 70], [0.5, 82], [1.6, 62]], { type: 'sine', formant: 300, q: 0.7, vib: 3, vibHz: 4, v: 0.13, filter: 'lowpass' }); voiced([[0, 140], [1.6, 124]], { formant: 400, v: 0.04, filter: 'lowpass' }) },
  herbi() { voiced([[0, 170], [0.3, 190], [0.9, 130]], { formant: 480, q: 1.2, vib: 5, v: 0.11 }) },
  raptor() { [0, 0.15, 0.3].forEach((w) => voiced([[0, 950], [0.1, 1350]], { formant: 1800, q: 1.5, when: w, v: 0.07 })) },
  ptero() { voiced([[0, 1500], [0.15, 1700], [0.7, 820]], { formant: 2200, q: 1, vib: 40, vibHz: 16, v: 0.07 }); noise(0.6, 0.04, 0, 2600, 1) },
  sea() { for (let i = 0; i < 5; i++) tone(300 + Math.random() * 300, 0.1, 'sine', 0.05, i * 0.1, 700); voiced([[0, 95], [1.2, 75]], { type: 'sine', formant: 280, v: 0.1, filter: 'lowpass', when: 0.3 }) },
}
export type CryName = keyof typeof cries
/* 15차 C: 캐릭터(배우)가 내는 소리 — 따로 된 통로라 다른 캐릭터를 누르면 바로 끌 수 있음. 목소리보다 크지 않게(0.8배).
   웃음 3종(0.6초)·울음 2종(1초)은 만든 소리 */
const ACTOR_FX = {
  laugh0() { [0, 0.13, 0.26, 0.39].forEach((w, i) => voiced([[0, 430 + i * 25], [0.05, 540 + i * 25], [0.11, 400]], { type: 'triangle', formant: 1100, q: 1, when: w, v: 0.12 })) },
  laugh1() { [0, 0.11, 0.22, 0.33, 0.44].forEach((w) => voiced([[0, 620], [0.04, 760], [0.09, 580]], { type: 'triangle', formant: 1600, q: 1.2, when: w, v: 0.1 })) },
  laugh2() { [0, 0.2, 0.4].forEach((w) => voiced([[0, 210], [0.07, 260], [0.17, 180]], { formant: 620, q: 1, when: w, v: 0.12 })) },
  sob0() { [0, 0.52].forEach((w) => voiced([[0, 430], [0.16, 620], [0.48, 360]], { formant: 1100, q: 1.4, vib: 14, vibHz: 7, when: w, v: 0.1 })) },
  sob1() { [0, 0.3, 0.6].forEach((w) => voiced([[0, 520], [0.1, 600], [0.26, 420]], { type: 'triangle', formant: 1300, q: 1.3, vib: 10, when: w, v: 0.1 })) },
  nyam() { RAW.nyam() },
}
export type ActorFx = keyof typeof ACTOR_FX | CryName
const RAW_CRIES = { ...cries }
let actorNode: GainNode | null = null
export function stopActorSound() {
  const g = actorNode
  actorNode = null
  if (!g || !ac) return
  try { g.gain.setTargetAtTime(0, ac.currentTime, 0.02); setTimeout(() => g.disconnect(), 200) } catch { /* 무시 */ }
}
/** ms 만큼만 내고 부드럽게 줄임. 소리를 낼 수 없으면 0 */
export function actorSound(k: ActorFx, ms: number): number {
  const c = ctx()
  if (!c || !master || isQuiet() || sfxHeld() || volume <= 0) return 0
  stopActorSound()
  const g = c.createGain()
  g.gain.value = 0.8
  g.connect(master)
  actorNode = g
  tgt = { c, out: g }
  try { (k in ACTOR_FX ? ACTOR_FX[k as keyof typeof ACTOR_FX] : RAW_CRIES[k as CryName])() } finally { tgt = null }
  const end = c.currentTime + ms / 1000
  g.gain.setValueAtTime(0.8, Math.max(c.currentTime, end - 0.15))
  g.gain.linearRampToValueAtTime(0.0001, end)
  setTimeout(() => { if (actorNode === g) actorNode = null; try { g.disconnect() } catch { /* 무시 */ } }, ms + 100)
  return ms
}
/* 소리 관리자: 울음소리는 목소리 뒤에 순서대로, 울리는 동안 목소리는 기다림 */
for (const k of Object.keys(cries) as CryName[]) {
  const raw = cries[k]
  ;(cries as Record<string, () => void>)[k] = () => gated('cry', 1400, true, raw, 2000)
}

/* ---------- 축하 소리 여러 가지 (오리지널 짧은 가락 — 매번 같은 소리만 나지 않게) ---------- */
const JINGLES: [number | 0, number][][] = [
  [[523, 0.13], [659, 0.13], [784, 0.13], [0, 0.06], [659, 0.13], [784, 0.13], [1046, 0.4]],
  [[784, 0.1], [880, 0.1], [988, 0.1], [1175, 0.1], [1568, 0.42]],
  [[659, 0.16], [523, 0.16], [784, 0.16], [1046, 0.16], [988, 0.12], [1046, 0.4]],
  [[392, 0.12], [523, 0.12], [659, 0.12], [523, 0.12], [659, 0.12], [784, 0.45]],
  [[1046, 0.1], [784, 0.1], [880, 0.1], [988, 0.1], [1046, 0.1], [1318, 0.45]],
]
let lastJ = -1
/** 축하 가락 하나 (지난번과 다른 것) — 마림바 느낌 */
export function jingle(big = true): number {
  if (isStrictAudio()) {
    if (voiceActive()) { whenVoiceEnds(() => { const d = jingle0(big); markSfx(d * 1000, 2000) }); return 1 }
    const d = jingle0(big)
    markSfx(d * 1000, 2000)
    return d
  }
  return jingle0(big)
}
function jingle0(big: boolean) {
  let i = Math.floor(Math.random() * JINGLES.length)
  if (i === lastJ) i = (i + 1) % JINGLES.length
  lastJ = i
  let at = 0
  for (const [f, d] of JINGLES[i]) { if (f) { tone(f, d * 1.6, 'triangle', 0.09, at); if (big) tone(f * 2, d, 'sine', 0.025, at) } at += d }
  if (big) [1568, 1976, 2349].forEach((f, k) => tone(f, 0.18, 'sine', 0.035, at + k * 0.07))
  return at
}

/* ---------- 오르골 가락 (영어 동요 — src/games/english-town/courses/song-room/rhymes.ts) ----------
   음표를 차례로 울림 (멈출 수 있게 하나씩). onNote(i) = 지금 음표 (가사 소리마디에 불 켜기) */
export function playTune(notes: { f: number; beats: number }[], bpm: number, onNote?: (i: number) => void): { done: Promise<void>; stop: () => void } {
  const beat = 60000 / bpm
  let stopped = false
  let timer = 0
  let finish: () => void = () => {}
  const done = new Promise<void>((resolve) => { finish = resolve })
  const step = (i: number) => {
    if (stopped) return
    if (i >= notes.length) { finish(); return }
    const n = notes[i]
    const d = (n.beats * beat) / 1000
    if (n.f) {
      tone(n.f, Math.max(0.18, d * 0.95), 'triangle', 0.1)
      tone(n.f * 2, Math.min(0.35, d * 0.6), 'sine', 0.025) /* 반짝이는 오르골 느낌 */
    }
    onNote?.(i)
    timer = window.setTimeout(() => step(i + 1), n.beats * beat)
  }
  step(0)
  return { done, stop: () => { stopped = true; clearTimeout(timer); finish() } }
}
