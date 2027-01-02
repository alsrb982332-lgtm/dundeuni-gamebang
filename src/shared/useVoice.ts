import { recordingURL, voiceRecording } from './recordings'
import { babyLine } from './baby/lines'
import { noteHeard } from './heard'
import { sha1hex } from './sha1'
import { AUDIO } from './audioConfig'
import { autoNow, holdOk, isHeld, onHeld, overHold, audioLog, bounceLast, keepVoice, dropAfterVoice, fromPress, listenPress, pressedSince, sameAgain, isQuiet, soundOk, isStrictAudio, onPointer, onQuiet, setInterruptHook, setVoiceActive, sfxWait, voicePlay } from './audioBus'
import { audioOut } from './sfx'

/* 게임방 공통 목소리 안내
   0순위 (2026-12-08): 구글 고급 목소리로 미리 만든 파일 (public/audio/tts — PC 에서 npm run voices, 문장 이름표 textKey 로 찾음)
     파일은 처음 들을 때 내려받아 태블릿에 저장 (서비스 워커 캐시 dd-tts) → 그다음엔 비행기 모드에서도. 없거나 못 받으면 아래 순서
   1순위: 부모 설정에서 녹음한 목소리 (이 기기 IndexedDB) — 지금은 꺼 둠 (recordings.ts 의 PARENT_RECORDINGS_ON)
   2순위: 브라우저 읽어주기(TTS) — 한국어(ko-KR), 속도 0.85, 조금 높은 톤
   문장은 이름표(key)로 부르고, {이름} {형} {동생} 자리표시자를 지원 (조사 자동: {형이} → 「형이」/「민수가」)
   출처: legacy/maeum-nalssi/src/hooks/useVoice.ts 를 옮겨 와 녹음 방식을 IndexedDB 로 바꿈 (2026-11-22) */

const LINES: Record<string, string> = {}

/* ---------- 미리 만든 고급 목소리 (public/audio/tts/manifest.json) ---------- */
let premade: Record<string, string> = {}
/* 19차 (2026-12-21, 부모: 「기계음이 고급 목소리와 섞여 겹친다」): 고급 목소리 목록을 받았으면 기기(기계) 목소리는 절대 쓰지 않음.
   미리 만든 파일이 없는 문장은 문장·쉼표 마디로 나눠 있는 마디만 고급 목소리로 (이름처럼 빠진 마디는 건너뜀).
   기기 목소리는 목록조차 못 받은 경우(첫 실행이 오프라인)에만 */
let premadeReady = false
export const isPremadeReady = () => premadeReady
const TTS_DIR = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/') + 'audio/tts/'
let premadeLoading: Promise<void> | null = null
export function loadPremade() { return (premadeLoading ??= loadPremade0()) }
/* 14차 A-1: 「있는 파일 이름」 목록(names.txt — 16자리씩 이어 붙인 글자)만 받고, 이름표 → 파일 이름은 sha1 로 계산
   (예전 manifest.json 1.6MB 를 켤 때마다 받아 풀던 것 → 약 0.4MB 글자 하나). names.txt 가 없으면 예전 목록으로 */
let names: Set<string> | null = null
async function loadPremade0() {
  try {
    const r = await fetch(TTS_DIR + 'names.txt')
    if (r.ok && typeof r.text === 'function') {
      const t = (await r.text()).trim()
      if (t && /^[0-9a-f]{32}/.test(t)) {
        const set = new Set<string>()
        for (let i = 0; i + 16 <= t.length; i += 16) set.add(t.slice(i, i + 16))
        names = set
        premadeReady = set.size > 0
        return
      }
    }
  } catch { /* 아래 예전 목록 */ }
  try {
    const r = await fetch(TTS_DIR + 'manifest.json')
    if (r.ok) premade = ((await r.json()) as { files?: Record<string, string> }).files ?? {}
    premadeReady = Object.keys(premade).length > 0
  } catch { /* 오프라인 첫 실행 */ }
}
/** 이 문장(이름표 textKey)의 고급 목소리 파일 주소 */
export const premadeURL = (tk: string) => {
  if (names) { const n = sha1hex(tk).slice(0, 16); return names.has(n) ? TTS_DIR + n + '.mp3' : undefined }
  return premade[tk] ? TTS_DIR + premade[tk] : undefined
}
/** 25번 1-2: 이 영어 말의 목소리 파일이 있나 (목록을 아직 못 받았으면 있다고 봄) */
export const hasVoice = (text: string, lang = 'en-US') => !premadeReady || !!premadeURL(textKey(text, lang))
/** 부모 설정 「고급 목소리 모두 내려받기」용 */
export const premadeFiles = () => (names ? [...names].map((n) => TTS_DIR + n + '.mp3') : Object.values(premade).map((f) => TTS_DIR + f))
let volume = 1
let vars: Record<string, string> = {}

const GROUPS = new Map<string, string[]>()
const LANGS: Record<string, string> = {}

/** 게임마다 문장 모음(voice.json)을 등록. 이름표가 겹치면 나중 것이 우선. group 은 부모 녹음 화면의 묶음 이름
    lang: 영어 문장 모음이면 'en-US' (알파벳 몬스터) */
export function registerLines(lines: Record<string, string>, group = '게임방', lang?: string) {
  Object.assign(LINES, lines)
  if (lang) for (const k of Object.keys(lines)) LANGS[k] = lang
  GROUPS.set(group, [...new Set([...(GROUPS.get(group) || []), ...Object.keys(lines)])])
}
/** 등록된 문장 (17차: 아기 방은 짧은 아기 말이 먼저 — shared/baby/lines.json) */
const textOf = (key: string) => babyLine(key) ?? LINES[key] ?? key
export const allLines = () => ({ ...LINES })
export const langOf = (key: string) => LANGS[key] ?? 'ko-KR'
/** 문장으로 찾는 녹음 이름표 (이름표 없이 나오는 문장·1단계 게임 문장) */
export const textKey = (text: string, lang = 'ko-KR') => 't:' + lang.slice(0, 2).toLowerCase() + ':' + clean(text)
/* 16차: 캐릭터 목소리 (괴물·공룡) — 높낮이(pitch)를 정한 말은 높낮이를 3가지로 나눠 따로 만든 고급 목소리 파일로
   low = 굵고 낮게 (공룡·사자), mid = 장난스럽게 (도깨비), high = 높고 가늘게 (외눈박이) — scripts/make-voices.mjs 의 TONE_VOICES */
export type Tone = 'low' | 'mid' | 'high'
export const toneOf = (pitch: number): Tone => (pitch < 0.9 ? 'low' : pitch > 1.3 ? 'high' : 'mid')
export const toneKey = (text: string, lang: string, tone: Tone) => 't:' + lang.slice(0, 2).toLowerCase() + '~' + tone + ':' + clean(text)
/** 캐릭터 목소리의 높낮이 대표값 (게임에서 pitch 로 넘김) */
export const TONE_PITCH: Record<Tone, number> = { low: 0.7, mid: 1.05, high: 1.6 }
const gameNow = () => (typeof location !== 'undefined' ? location.hash.match(/\/play\/([^/?]+)/)?.[1] ?? '' : '')
/** 부모 녹음 화면용: [묶음 이름, [이름표, 문장][]][] */
export const voiceGroups = () => [...GROUPS.entries()].map(([g, keys]) => [g, keys.map((k) => [k, LINES[k]] as [string, string])] as const)

/* ---------- 이름 자리표시자 + 조사 ---------- */
const PAIRS: [string, string][] = [
  ['이', '가'], ['은', '는'], ['을', '를'], ['과', '와'], ['아', '야'],
  ['이랑', '랑'], ['이야', '야'], ['이에요', '예요'], ['으로', '로'], ['이나', '나'],
]
export function hasBatchim(word: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00
  return c >= 0 && c <= 11171 && c % 28 !== 0
}
export function josa(word: string, tail: string) {
  const p = PAIRS.find(([a, b]) => a === tail || b === tail)
  if (!p) return word + tail
  return word + (hasBatchim(word) ? p[0] : p[1])
}
export function fill(text: string, extra?: Record<string, string>) {
  const all = { ...vars, ...extra }
  const keys = Object.keys(all).sort((a, b) => b.length - a.length)
  return text.replace(/\{([^{}]+)\}/g, (m, inner: string) => {
    for (const k of keys) {
      if (inner === k) return all[k]
      if (inner.startsWith(k)) return josa(all[k], inner.slice(k.length))
    }
    return m
  })
}

/** 목소리 파일을 찾을 때 쓰는 기본 이름 — 파일은 「형」「동생」으로 만들어 둠 (아이 실제 이름은 글자로만 보이고 소리로는 「형/동생」) */
function defaultVars(): Record<string, string> {
  const dongRoom = !!vars['이름'] && vars['이름'] === vars['동생'] && vars['동생'] !== vars['형']
  return { 형: '형', 동생: '동생', 이름: dongRoom ? '동생' : '형' }
}
function fillVoice(text: string, extra?: Record<string, string>) {
  const saved = vars
  /* 빈칸 값이 아이 실제 이름이면 그것도 「형/동생」으로 (예: 색칠 놀이 {누구}) */
  const real: Record<string, string> = {}
  if (saved['형']) real[saved['형']] = '형'
  if (saved['동생']) real[saved['동생']] = '동생'
  const ex = extra ? Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, real[v] ?? v])) : undefined
  vars = { ...saved, ...defaultVars() }
  try { return fill(text, ex) } finally { vars = saved }
}

export function line(key: string, extra?: Record<string, string>) {
  return fill(textOf(key), extra)
}

/* ---------- 읽어주기(TTS) ---------- */
let voices: SpeechSynthesisVoice[] = []
const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window
function loadVoices() {
  try { voices = speechSynthesis.getVoices() || [] } catch { /* 무시 */ }
}
if (hasTTS) {
  loadVoices()
  try { speechSynthesis.addEventListener('voiceschanged', loadVoices) } catch { /* 무시 */ }
}
/* 4차 (2026-11-30): 더 자연스러운 한국어 목소리
   - 기기에 있는 한국어 목소리 중 자연스러운 것을 먼저 고름 (Natural·Neural·Online → Google·Samsung → 나머지)
   - 부모 설정에서 목소리·빠르기를 직접 고를 수 있음 (setVoicePrefs)
   - 톤을 과하게 올리지 않고(1.2 → 1.05), 문장마다 끊어 읽어 쉼이 자연스럽게
   ※ Piper TTS 는 한국어 목소리가 없어 쓰지 못함 */
const vlang = (v: SpeechSynthesisVoice) => (v.lang || '').replace('_', '-').toLowerCase()
function score(v: SpeechSynthesisVoice) {
  const n = v.name.toLowerCase()
  let s = 0
  if (/natural|neural|online|premium|enhanced|향상/.test(n)) s += 40
  if (/google/.test(n)) s += 20
  if (/samsung|smt|sunhi|injoon|yuna/.test(n)) s += 12
  if (/heami/.test(n)) s -= 6 /* 윈도우 기본 목소리 (딱딱함) */
  if (vlang(v) === 'ko-kr') s += 5
  return s
}
export function koVoices() {
  if (!voices.length) loadVoices()
  return voices.filter((v) => vlang(v).startsWith('ko')).sort((a, b) => score(b) - score(a))
}
let prefs: { name: string; rate: number; pitch: number; enName: string; enRate: number } = { name: '', rate: 0.92, pitch: 1.05, enName: '', enRate: 0.9 }
export function setVoicePrefs(p: Partial<typeof prefs>) { prefs = { ...prefs, ...p } }
function koVoice() {
  const list = koVoices()
  return (prefs.name && list.find((v) => v.name === prefs.name)) || list[0] || null
}
export const hasKoreanVoice = () => !!koVoice()
/* 10차 (2026-12-06): 영어는 원어민 여자 목소리, 아나운서처럼 또박또박 (높낮이 그대로, 조금 천천히)
   - 자연스러운 목소리(Natural·Neural·Online·Enhanced) → 여자 목소리 이름(Aria·Jenny·Samantha …) → 미국 영어 순
   - 남자 목소리 이름은 뒤로. 부모 설정에서 직접 고를 수도 있음 */
const FEMALE = /female|woman|aria|jenny|\bava\b|emma|michelle|\bana\b|sonia|libby|natasha|clara|samantha|allison|susan|karen|moira|tessa|serena|victoria|zira|hazel|catherine|nicky|joanna|salli|kendra|kimberly|\bivy\b|sfg|tpf|tpc|us english/
const MALE = /\bmale|\bguy\b|davis|tony|jason|eric|christopher|roger|steffan|brian|andrew|ryan|thomas|daniel|\balex\b|fred|aaron|arthur|david|\bmark\b|george|james|matthew|justin|joey|iom|iol|tpd/
export function enScore(v: SpeechSynthesisVoice) {
  const n = v.name.toLowerCase()
  let s = 0
  if (/natural|neural|online|premium|enhanced/.test(n)) s += 40
  if (/google/.test(n)) s += 14
  if (FEMALE.test(n)) s += 25
  if (MALE.test(n) && !/female/.test(n)) s -= 30
  if (vlang(v) === 'en-us') s += 8
  else if (vlang(v) === 'en-gb') s += 3
  if (v.localService === false) s += 2
  return s
}
export function enVoices() {
  if (!voices.length) loadVoices()
  return voices.filter((v) => vlang(v).startsWith('en')).sort((a, b) => enScore(b) - enScore(a))
}
/** 영어 등 다른 말 목소리 (알파벳 몬스터) */
function langVoice(lang: string) {
  if (lang.startsWith('ko')) return koVoice()
  if (lang.startsWith('en')) {
    const list = enVoices()
    return (prefs.enName && list.find((v) => v.name === prefs.enName)) || list[0] || null
  }
  if (!voices.length) loadVoices()
  const p = lang.slice(0, 2).toLowerCase()
  return voices.filter((v) => vlang(v).startsWith(p)).sort((a, b) => score(b) - score(a))[0] || null
}

/** 문장 단위로 나누기 (문장마다 따로 읽어야 쉼이 자연스럽고, 긴 문장이 중간에 끊기지 않음) */
export const sentences = (t: string) => (t.match(/[^.!?]+[.!?]*/g) || [t]).map((s) => s.trim()).filter(Boolean)

/* 1단계 복사본(iframe) 게임도 같은 목소리·빠르기·다듬기를 쓰게 */
/* 앱개선 B: en()·enRate — 복사본이 영어 낱말까지 한국어 목소리로 읽던 문제 (lang 이 en 이면 영어 목소리) */
declare global { interface Window { ddVoice?: { name: () => string | null; en: () => string | null; rate: number; enRate: number; pitch: number; clean: (t: string) => string } } }
declare global { interface Window { ddSpeak?: (parts: [string, string][], game?: string) => Promise<void> | null; ddHush?: () => void } }
if (typeof window !== 'undefined') {
  window.ddSpeak = (parts, game) => { try { return game === 'trace' ? overHold(() => speakParts(parts, game)) : speakParts(parts, game) } catch { return null } }
  window.ddHush = () => stopVoice()
  window.ddVoice = { name: () => koVoice()?.name ?? null, en: () => langVoice('en-US')?.name ?? null, get rate() { return prefs.rate }, get enRate() { return prefs.enRate }, get pitch() { return prefs.pitch }, clean: (t: string) => clean(t) }
}

/** 읽기 좋게 다듬기: 그림 글자·물결 빼고, 말줄임표는 쉼표로, 느낌표 여러 개는 하나로 */
function clean(t: string) {
  return t.replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .replace(/~+/g, '')
    .replace(/…|\.\.\./g, ', ')
    .replace(/([!?])[!?]+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

let clip: HTMLAudioElement | null = null
let finishCurrent: (() => void) | null = null

/* 17차: 목소리 효과음(voiceFx — 「와아~!」)도 말이 시작되면 멈춤 (겹치지 않게) */
let fxClip: HTMLAudioElement | null = null
export const trackFx = (a: HTMLAudioElement | null) => { fxClip = a }
/** 지금 무슨 말을 하는 중인가 (고급 목소리 파일 · 기기 목소리) */
export const isSpeaking = () => !!cur || !!curNode || !!(clip && !clip.paused) || !!finishCurrent || (hasTTS && (() => { try { return speechSynthesis.speaking } catch { return false } })())

export function stopVoice() {
  if (prefetching) return /* 19차: 다음 문제를 미리 받는 중에 부른 stopVoice 가 지금 문제 말을 끊지 않게 */
  if (isStrictAudio()) {
    if (isHeld() && !holdOk() && !overHold(holdOk)) return /* 쉬는 시간·배움 질문 창이 떠 있는 동안 뒤 놀이가 창의 말을 끊지 않게 */
    /* 22차 4-1: 새 화면이 저절로 부른 stopVoice 는 놀이 이름을 끊지 않음 (기다리던 말만 버림) */
    if (cur?.name && nameOn()) { pendG?.done(); pendG = null; return }
    return hardStop(true)
  }
  seq++
  if (fxClip) { try { fxClip.pause() } catch { /* 무시 */ } fxClip = null }
  try { if (hasTTS) speechSynthesis.cancel() } catch { /* 무시 */ }
  if (clip) {
    try { clip.pause() } catch { /* 무시 */ }
    clip = null
  }
  const f = finishCurrent
  finishCurrent = null
  f?.()
}

function speakTTS(text: string, tone?: { pitch?: number; rate?: number }, lang = 'ko-KR'): Promise<void> {
  return new Promise((res) => {
    let done = false
    const fin = () => { if (!done) { done = true; if (finishCurrent === fin) finishCurrent = null; res() } }
    finishCurrent = fin
    const t = clean(text)
    if (!t || volume <= 0) return fin()
    setTimeout(fin, Math.min(25000, 1800 + t.length * 210))
    if (!hasTTS) return void setTimeout(fin, 500 + t.length * 120)
    try {
      const ss = speechSynthesis
      try { ss.cancel() } catch { /* 무시 */ }
      try { ss.resume() } catch { /* 무시 */ }
      let started = false
      const parts = sentences(t)
      const mk = (text: string, last: boolean) => {
        const u = new SpeechSynthesisUtterance(text)
        u.lang = lang
        const v = langVoice(lang)
        if (v) u.voice = v
        /* 괴물 목소리처럼 따로 정한 높낮이는 기본값 대비 비율로. 영어는 아나운서처럼: 높낮이 1, 빠르기는 영어 빠르기 */
        const en = lang.startsWith('en')
        u.rate = Math.max(0.5, Math.min(1.6, (en ? prefs.enRate : prefs.rate) * ((tone?.rate ?? 0.85) / 0.85)))
        u.pitch = en ? 1 : Math.max(0.5, Math.min(2, prefs.pitch * ((tone?.pitch ?? 1.2) / 1.2)))
        u.volume = volume
        u.onstart = () => { started = true }
        if (last) u.onend = fin
        u.onerror = (e) => { if (started || (e.error !== 'interrupted' && e.error !== 'canceled')) fin() }
        return u
      }
      const speakAll = () => parts.forEach((p, i) => ss.speak(mk(p, i === parts.length - 1)))
      speakAll()
      /* 안드로이드 크롬에서 가끔 첫 마디가 안 나오는 문제 대비: 한 번 더 시도 */
      setTimeout(() => {
        if (done || started || ss.speaking) return
        try { ss.cancel(); ss.resume() } catch { /* 무시 */ }
        speakAll()
      }, 700)
    } catch {
      fin()
    }
  })
}

/* 17차 (2026-12-08): 목소리 겹침 고침
   예전: 새 말이 시작되며 앞 파일을 멈추면(pause) 앞 파일의 play() 가 「중단됨」 오류로 끝나고 → 그 오류를 「파일 고장」으로 보고
         앞 문장을 기기 목소리로 다시 읽음 → 새 고급 목소리와 옛 기계 목소리가 겹침 (빨리 누르는 상상도화지에서 특히)
   지금: 이미 다른 말로 넘어갔으면(seq 가 바뀜) 아무것도 다시 읽지 않음. 멈춤(AbortError)도 고장으로 보지 않음 */
/* ---------- 14차 B: 목소리를 AudioBuffer 로 풀어 목소리 통로(GainNode) 하나로만 (형 방) ----------
   - 멈출 때 0.05초에 줄이고 완전히 멈춘 뒤 다음 소리 → 두 목소리가 겹치지 않음
   - 소리 장치를 못 쓰면(아주 오래된 브라우저·시험) 예전 오디오 태그로 */
let vGain: GainNode | null = null
let curNode: { s: AudioBufferSourceNode; g: GainNode } | null = null
const decoded = new Map<string, AudioBuffer>()
function waCtx(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window || 'webkitAudioContext' in window)) return null
  const o = audioOut()
  if (!o) return null
  if (!vGain) { vGain = o.c.createGain(); vGain.gain.value = volume; vGain.connect(o.c.destination) }
  return o.c
}
async function decodeURL(c: AudioContext, u: string) {
  const had = decoded.get(u)
  if (had) return had
  const ab = await (await fetch(u)).arrayBuffer()
  const b = await new Promise<AudioBuffer>((res, rej) => { const p = c.decodeAudioData(ab, res, rej); if (p && typeof p.catch === 'function') p.catch(rej) })
  decoded.set(u, b)
  if (decoded.size > 40) decoded.delete(decoded.keys().next().value as string)
  return b
}
/** 2027-01-02: 어떤 문장이 정말 소리 나기 시작했나 — 다른 말이 난 것을 이 말이 난 것으로 잘못 세지 않게 (문장 → 시작한 때) */
const startedAt = new Map<string, number>()
let playing = ''
const noteStart = () => { starts++; if (playing) { startedAt.delete(playing); startedAt.set(playing, performance.now()); if (startedAt.size > 60) startedAt.delete(startedAt.keys().next().value as string) } }
/** t 뒤로 이 문장(나눠 말하는 문장이면 첫 마디)이 정말 났나 */
export const voiceStarted = (text: string, lang: string, t: number) => { const p = piecesOf(fillVoice(text), lang).filter((x) => x.url); return !p.length || p.some((x) => (startedAt.get(clean(x.t)) ?? -1) >= t) }
const stopped = new WeakSet<AudioBufferSourceNode>()
/** 33번: 지금까지 정말 소리가 나기 시작한 말의 수 (놀이가 「말이 났나」를 확인) */
let starts = 0
export const voiceStarts = () => starts
/** 일부러 끊은 횟수 (아이가 다른 것을 누름·화면을 나감) — 끊은 말은 다시 하지 않음 */
let stops = 0
export const voiceStops = () => stops
let voiceAt = -1 /* 마지막 목소리가 나오기 시작한 때 */
let quietUntil = 0 /* 줄여 끄는 중인 말이 완전히 멈추는 때 — 그 전엔 새 말을 시작하지 않음 */
function stopNode(fadeMs: number) {
  const n = curNode
  curNode = null
  if (!n) return
  stopped.add(n.s)
  try {
    const t = n.g.context.currentTime
    n.g.gain.cancelScheduledValues(t)
    n.g.gain.setValueAtTime(n.g.gain.value, t)
    n.g.gain.linearRampToValueAtTime(0, t + fadeMs / 1000)
    n.s.stop(t + fadeMs / 1000 + 0.005)
  } catch { try { n.s.stop() } catch { /* 무시 */ } }
  quietUntil = Math.max(quietUntil, performance.now() + fadeMs + 5)
  audioLog('ve', performance.now() + fadeMs)
  voicePlay(false)
  audioLog('vx')
}
const playBufURL = (c: AudioContext, url: string, speed: number) => playBuf(c, () => decodeURL(c, url), speed)
function playBuf(c: AudioContext, load: () => Promise<AudioBuffer>, speed: number): Promise<void> {
  const my = seq
  return new Promise((res) => {
    let done = false
    const fin = () => { if (!done) { done = true; if (finishCurrent === fin) finishCurrent = null; res() } }
    finishCurrent = fin
    const ready = c.state === 'running' ? Promise.resolve() : Promise.race([c.resume().catch(() => {}), wait(300)])
    Promise.all([load(), ready]).then(([buf]) => {
      if (done || my !== seq) return fin()
      if (c.state !== 'running') { blocked = true; return fin() } /* 첫 터치 전: 첫 터치 때 다시 */
      const s = c.createBufferSource()
      s.buffer = buf
      if (speed !== 1) s.playbackRate.value = speed
      const g = c.createGain()
      s.connect(g).connect(vGain!)
      /* 통로 하나: 다른 길로 먼저 시작한 말이 아직 나오면 0.05초에 줄여 끄고 그 뒤에 시작 (겹침 0) */
      if (curNode) stopNode(AUDIO.FADE_MS)
      const lag = Math.max(0, Math.ceil(quietUntil - performance.now()))
      curNode = { s, g }
      s.onended = () => { if (!stopped.has(s)) { audioLog('ve'); voicePlay(false) } if (curNode?.s === s) curNode = null; fin() }
      s.start(lag ? c.currentTime + lag / 1000 : 0)
      voiceAt = performance.now() + lag
      noteStart()
      audioLog('vs', voiceAt)
      voicePlay(true, lag)
      setTimeout(fin, lag + (buf.duration / (speed || 1)) * 1000 + AUDIO.FALLBACK_EXTRA_MS)
    }).catch(() => fin())
  })
}

function playURL(url: string, fallbackText: string, tone?: { pitch?: number; rate?: number }, lang = 'ko-KR', speed = 1, robot = !premadeReady && !isStrictAudio()): Promise<void> {
  const my = seq
  const strict = isStrictAudio()
  if (strict) { const c = waCtx(); if (c) return playBufURL(c, url, speed) }
  return new Promise((res) => {
    let done = false
    const fin = () => { if (!done) { done = true; if (finishCurrent === fin) finishCurrent = null; res() } }
    finishCurrent = fin
    const fallback = (e?: unknown) => {
      /* 형 방: 첫 터치 전 자동재생이 막힌 말은 첫 터치 때 다시 (소리 관리자) */
      if (strict && e instanceof DOMException && e.name === 'NotAllowedError' && my === seq) blocked = true
      if (done || my !== seq || (e instanceof DOMException && e.name === 'AbortError') || !robot) return fin()
      clip = null; finishCurrent = null
      void speakTTS(fallbackText, tone, lang).then(fin)
    }
    try {
      const a = new Audio(url)
      a.volume = volume
      if (speed !== 1) a.playbackRate = speed
      clip = a
      a.onended = fin
      a.onerror = () => fallback()
      /* 끝 신호가 안 오면: 형 방은 파일 길이 + 1초 뒤 (모르면 20초), 동생 방은 예전대로 20초 */
      let guard = setTimeout(fin, AUDIO.FALLBACK_MAX_MS)
      if (strict) a.onloadedmetadata = () => {
        if (!isFinite(a.duration) || a.duration <= 0) return
        clearTimeout(guard)
        guard = setTimeout(fin, (a.duration / (speed || 1)) * 1000 + AUDIO.FALLBACK_EXTRA_MS)
      }
      if (fading) { try { fading.pause() } catch { /* 무시 */ } fading = null }
      a.play().then(noteStart, fallback)
    } catch {
      fallback()
    }
  })
}

/* 고급 목소리 파일: fetch 로 받아(서비스 워커 캐시에서 통째로) 메모리 주소로 틀기 — 오디오 태그가 직접 받으면 부분 요청이라 캐시가 안 됨 */
const blobs = new Map<string, string>()
async function forget(u: string) { blobs.delete(u); try { await (await caches.open('dd-tts')).delete(u) } catch { /* 무시 */ } }
/** 끝까지 받은 mp3 인가 (풀어 봄). 소리 장치를 못 쓰면 크기만 봄 */
async function goodAudio(b: Blob) {
  const c = waCtx()
  if (!c) return true
  if (b.size < 400) return null
  try { const d = await new Promise<AudioBuffer>((res, rej) => { void b.arrayBuffer().then((ab) => { const p = c.decodeAudioData(ab, res, rej); if (p && typeof p.catch === 'function') p.catch(rej) }, rej) }); return d.duration > 0.05 ? d : null } catch { return null }
}
async function blobURL(u: string) {
  const had = blobs.get(u)
  if (had) return had
  /* 33번: 받다가 끊기면 한 번 더 */
  const get = async () => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return r.blob() }
  let data = await get().catch(async () => { await wait(400); return get() })
  /* 2027-01-02: 받다가 깨진 파일이 태블릿에 저장되면 그 말만 계속 안 나왔음 → 소리 파일이 맞는지 보고, 아니면 저장한 것을 지우고 새로 받음 */
  let ok = await goodAudio(data)
  if (!ok) { await forget(u); data = await get(); ok = await goodAudio(data); if (!ok) { await forget(u); throw new Error('bad audio') } }
  const now = blobs.get(u)
  if (now) return now
  const b = URL.createObjectURL(data)
  blobs.set(u, b)
  if (ok !== true) { decoded.set(b, ok); if (decoded.size > 40) decoded.delete(decoded.keys().next().value as string) } /* 푼 것을 그대로 써서 두 번 풀지 않음 */
  if (blobs.size > 80) { const [k, v] = blobs.entries().next().value as [string, string]; URL.revokeObjectURL(v); blobs.delete(k) }
  return b
}
function playPremade(u: string, text: string, tone: { pitch?: number; rate?: number } | undefined, lang: string, speed = 1): Promise<void> {
  { const w = typeof window !== 'undefined' ? (window as unknown as { __ddSaid?: [string, number][] }) : null; if (w?.__ddSaid) w.__ddSaid.push([clean(text), performance.now()]) }
  const my = seq
  return new Promise((res) => {
    let done = false
    const fin = () => { if (!done) { done = true; if (finishCurrent === fin) finishCurrent = null; res() } }
    finishCurrent = fin
    blobURL(u)
      .then((b) => { if (done || my !== seq) return fin(); finishCurrent = null; playing = clean(text); void playURL(b, text, tone, lang, speed).then(fin) })
      .catch(() => { if (done || my !== seq || premadeReady || isStrictAudio()) return fin(); finishCurrent = null; void speakTTS(text, tone, lang).then(fin) })
  })
}

/** 이름표(key)로 말하기. text 를 주면 등록된 문장 대신 그 문장을 읽음 (녹음은 같은 이름표로 찾음)
    pitch·rate: 읽어주기 목소리 높낮이·빠르기 (괴물 목소리 등, 기본 1.2 · 0.85) */
export function say(key: string, opts?: { text?: string; vars?: Record<string, string>; pitch?: number; rate?: number; lang?: string }): Promise<void> {
  if (prefetching) { notePrefetch(key, opts); return NEVER }
  if (isStrictAudio()) return sayStrict(key, opts)
  stopVoice()
  if (volume <= 0) return Promise.resolve()
  const text = fill(opts?.text ?? textOf(key), opts?.vars)
  const tone = { pitch: opts?.pitch, rate: opts?.rate }
  const lang = opts?.lang ?? langOf(key)
  /* 9차: 이름표로 녹음한 것 → 문장으로 녹음한 것 → 기계 목소리 (그때 「들은 문장」에 적어 둠) */
  const custom = opts?.text !== undefined && opts.text !== textOf(key)
  const tk = textKey(text, lang)
  const url = (!custom && voiceRecording(key)) || voiceRecording(tk)
  if (url) return playURL(url, text, tone, lang)
  /* 고급 목소리. 빠르기는 재생 빠르기로 (느리게 = 0.72배 등). 괴물·공룡처럼 높낮이를 정한 말은 캐릭터 목소리 파일 → 없으면 보통 고급 목소리 */
  const vtext = fillVoice(opts?.text ?? textOf(key), opts?.vars)
  const t = opts?.pitch !== undefined ? toneOf(opts.pitch) : undefined
  const speed = t ? 1 : Math.max(0.6, Math.min(1.3, (opts?.rate ?? 0.85) / 0.85))
  const ps = piecesOf(vtext, lang, t)
  if (ps.some((p) => p.url)) return playPieces(ps, lang, speed)
  if (premadeReady) { noteHeard(textKey(vtext, lang), clean(vtext), lang, gameNow()); return Promise.resolve() }
  if (custom || !(key in LINES)) noteHeard(tk, clean(text), lang, gameNow())
  return speakTTS(text, tone, lang)
}

/* ---------- 14차 A-1: 다음 문제 소리만 미리 받기 ----------
   prefetchSay(() => 다음문제.ask()) — 그 안에서 부른 say 는 소리를 내지 않고 파일만 받아 둠 (한가할 때, 한 번에 몇 개만) */
let prefetching = false
/** 미리 받는 중인가 (효과음도 이때는 내지 않음) */
export const isPrefetching = () => prefetching
/* 19차 1-1: 미리 받기 중에 부른 말은 끝나지 않는 약속을 돌려줌 → ask 안에서 await 뒤에 오는 말이 나중에 진짜로 새지 않음 */
const NEVER: Promise<void> = new Promise(() => { /* 끝나지 않음 */ })
/** 검사용(check:ask): 미리 받기로 잡힌 문장 */
const probeNote = (t: string) => { const w = typeof window !== 'undefined' ? (window as unknown as { __ddPre?: string[] }) : null; if (w?.__ddPre) w.__ddPre.push(clean(t)) }
function notePrefetch(key: string, opts?: { text?: string; vars?: Record<string, string>; pitch?: number; lang?: string }) {
  const lang = opts?.lang ?? langOf(key)
  const vtext = fillVoice(opts?.text ?? textOf(key), opts?.vars)
  const t = opts?.pitch !== undefined ? toneOf(opts.pitch) : undefined
  probeNote(vtext)
  for (const p of piecesOf(vtext, lang, t)) if (p.url && !blobs.has(p.url)) prefetchQ.add(p.url)
}
const prefetchQ = new Set<string>()
let prefetchRunning = false
export function prefetchSay(fn: () => unknown) {
  if (typeof window === 'undefined') return
  if (!premadeReady) { if (!(window as unknown as { __ddPre?: string[] }).__ddPre) return }
  prefetching = true
  try { void fn() } catch { /* 무시 */ } finally { prefetching = false }
  if (prefetchRunning || !prefetchQ.size) return
  prefetchRunning = true
  const idle = (f: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300))
  const next = () => {
    const u = prefetchQ.values().next().value as string | undefined
    if (!u) { prefetchRunning = false; return }
    prefetchQ.delete(u)
    blobURL(u).catch(() => { /* 오프라인이면 다음에 */ }).finally(() => idle(next))
  }
  idle(next)
}

/* ---------- 문장 → 고급 목소리 마디 ---------- */
type Piece = { t: string; url?: string }
const TRAIL = /[\s.!?,~…]+$/
function findURL(t: string, lang: string, tone?: Tone) {
  const base = t.trim().replace(TRAIL, '')
  if (!base) return undefined
  const cands = [t.trim(), base + '!', base + '.', base, base + '?', base + ',', base + '~']
  if (tone) for (const c of cands) { const u = premadeURL(toneKey(c, lang, tone)); if (u) return u }
  for (const c of cands) { const u = premadeURL(textKey(c, lang)); if (u) return u }
  return undefined
}
/** 통째로 → 문장마다 → 쉼표 마디마다 찾아 봄. 못 찾은 마디는 url 없음 (건너뜀) */
export function piecesOf(text: string, lang = 'ko-KR', tone?: Tone): Piece[] {
  const whole = findURL(text, lang, tone)
  if (whole) return [{ t: text, url: whole }]
  const out: Piece[] = []
  for (const sn of sentences(text)) {
    const u = findURL(sn, lang, tone)
    if (u) { out.push({ t: sn, url: u }); continue }
    const cl = sn.split(/(?<=,)\s*/).map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x))
    if (cl.length < 2) { out.push({ t: sn }); continue }
    for (const c of cl) out.push({ t: c, url: findURL(c, lang, tone) })
  }
  return out
}
function playPieces(ps: Piece[], lang: string, speed: number): Promise<void> {
  const my = ++seq
  return (async () => {
    let first = true
    for (const p of ps) {
      if (my !== seq) return
      if (p.url && !first && isStrictAudio()) { await wait(AUDIO.GAP_MS); if (my !== seq) return }
      if (p.url) first = false
      if (!p.url) { noteHeard(textKey(p.t, lang), clean(p.t), lang, gameNow()); continue }
      await playPremade(p.url, p.t, undefined, lang, speed)
    }
  })()
}

/* 1단계 복사본 게임(공룡나라·따라 쓰기·블록)의 말: 게임방이 고급 목소리로 대신 읽음. 못 찾은 마디는 「들은 문장」에 적어 둠 */
let seq = 0
export function speakParts(parts: [string, string][], game = ''): Promise<void> | null {
  /* 19차 1-1: 다음 문제 미리 받기 중이면 파일만 예약 (이야기 셈이 다음 문제를 읽어 주던 오류) */
  if (prefetching) {
    for (const [t, l] of parts) if (t && t.trim()) { probeNote(t); for (const p of piecesOf(t, l || 'ko-KR')) if (p.url && !blobs.has(p.url)) prefetchQ.add(p.url) }
    return NEVER
  }
  /* 19차: 1단계 복사본도 늘 게임방이 대신 말함 (복사본이 자기 기계 목소리로 읽으면 게임방 목소리와 겹침) */
  if (isStrictAudio()) return speakPartsStrict(parts, game)
  stopVoice()
  if (volume <= 0) return Promise.resolve()
  const items = parts.filter(([t]) => t && t.trim()).map(([t, l]) => ({ t, lang: l || 'ko-KR' }))
  if (!premadeReady) {
    const my = ++seq
    return (async () => { for (const i of items) { if (my !== seq) return; noteHeard(textKey(i.t, i.lang), clean(i.t), i.lang, game || gameNow()); await speakTTS(i.t, undefined, i.lang) } })()
  }
  const my = ++seq
  return (async () => {
    for (const i of items) {
      for (const p of piecesOf(i.t, i.lang)) {
        if (my !== seq) return
        if (!p.url) { noteHeard(textKey(p.t, i.lang), clean(p.t), i.lang, game || gameNow()); continue }
        await playPremade(p.url, p.t, undefined, i.lang)
      }
    }
  })()
}
/* ======================================================================
   소리 관리자 — 형 방 목소리 규칙 (2026-12-25 수정의뢰서 요청 0 · 숫자는 audioConfig.ts)
   - 안내 음성(누르지 않았는데 나온 말): 한 번에 하나. 말하는 중에 새 안내가 오면 끝난 뒤에 (기다리는 안내는 마지막 1개, 누른 음성보다 먼저). 터치로는 끊기지 않음
   - 누른 음성(누르고 바로 나온 말 — 스피커·단어 카드·다시 듣기·정답 칭찬): 같은 말이 나오는 중이면 무시,
     다른 말이 나오는 중이면 끝난 뒤에 (대기는 마지막에 누른 1개만)
   - 기기(기계) 목소리는 쓰지 않음. 다음 말은 실제 끝 신호를 받고 0.25초 뒤 (끝 신호가 없으면 파일 길이 + 1초)
   - 효과음이 울리는 중이면 그 뒤에 시작 (sfx → audioBus.markSfx)
   - stopVoice() = 화면을 나갈 때: 짧게 줄이며 끄고, 기다리던 말·목소리 뒤 효과음도 버림
   - 첫 터치 전이라 자동재생이 막힌 안내는 첫 터치 때 다시
   ====================================================================== */
type Job = { sig: string; run: () => Promise<void>; done: () => void; promise: Promise<void>; at: number; name?: boolean; /** 창이 떠서 맡아 둔 말 */ kept?: boolean }
let cur: Job | null = null
let pendG: Job | null = null /* 기다리는 안내 음성 */
let pendP: Job | null = null /* 기다리는 누른 음성 */
/** 다음 안내 음성이 기다리는 중인가 */
export const voicePending = () => !!pendG || !!pendP
/* 2027-01-01: 창(쉬는 시간·쓰기 미션·배움 질문)이 떠 있는 동안 맡아 둔 뒤 놀이의 말 — 끊긴 말이 맨 앞, 셋까지. 닫히면 차례대로 */
let shelf: Job[] = []
let back: Job[] = [] /* 창이 닫혀 이제 차례대로 할 말 */
function shelve(job: Job) {
  job.kept = true
  shelf.push(job)
  if (shelf.length > 3) { const old = shelf.splice(1, 1)[0]; setTimeout(old.done, 300) }
}
function dropAll(l: Job[]) { for (const j of l.splice(0)) j.done() }
let blocked = false
let waitingTouch: Job | null = null
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
function mkJob(sig: string, run: () => Promise<void>): Job {
  let done!: () => void
  const promise = new Promise<void>((r) => { done = r })
  return { sig, run, done, promise, at: performance.now() }
}
/* 22차 4-1: 놀이 이름(goThenSay)을 말하는 동안 새 화면이 저절로 하는 첫 말은 이름이 끝날 때까지 기다림 (길어도 NAME_MAX).
   누르면 기다리지 않음. 이름과 뜻이 같은 환영 말은 하지 않음 */
const NAME_MAX = 1500, NAME_WAIT = 4000 /* 이름 소리가 끝내 안 나오면 */
let named: { at: number; stem: string; hold: boolean; fresh: boolean } | null = null
const nameOn = () => !!named && !pressedSince(named.at)
/** 이름 뒤의 첫 말에서 이름과 겹치는 앞문장을 뺌. '' = 말하지 않음 */
const SAME_AS_NAME = new Set(['sq_hello'])
export function afterName(key: string, text: string, stem: string, ok: (t: string) => boolean): string {
  if (SAME_AS_NAME.has(key)) return ''
  const ss = sentences(text)
  if (!stem || !ss[0].startsWith(stem)) return text
  const rest = ss.slice(1).join(' ')
  return rest && ok(rest) ? rest : ''
}
function takeOver(job: Job) {
  hardStop(true, true)
  cur = job
  setVoiceActive(true)
  setTimeout(() => { if (cur === job) void start(job) }, AUDIO.FADE_MS + 5)
}
function queueG(job: Job) {
  pendG?.done(); pendG = job
  /* 이름이 길면 NAME_MAX 에서 줄여 끄고 이어서 — 소리가 정말 나오기 시작한 때부터 셈 (느린 기기는 파일을 푸는 데 오래 걸려 이름이 막 시작하자마자 끊겼음) */
  if (cur?.name) {
    const nm = cur
    const look = () => {
      if (cur !== nm || pendG !== job) return
      const now = performance.now(), left = voiceAt >= nm.at ? voiceAt + NAME_MAX - now : nm.at + NAME_WAIT - now
      if (left > 0) return void setTimeout(look, voiceAt >= nm.at ? left : Math.min(left, 100))
      pendG = null; takeOver(job)
    }
    look()
  }
}
/* 25번 1-1: 누르는 간격(pace)이 따로 있는 놀이는 같은 낱말을 몇 번 눌러도 늘 말함 */
let repeatFree = false
export function freeRepeat<T>(f: () => T): T { repeatFree = true; try { return f() } finally { repeatFree = false } }
/* 22차 4-3: 같은 말을 잇달아 누르면 두 번까지만 (6초 안) */
let rep = { sig: '', n: 0, at: 0 }
let fading: HTMLAudioElement | null = null /* 줄여 끄는 중인 말 — 새 말을 틀기 직전에 확실히 끔 (타이머가 늦어도 겹치지 않게) */
function fadeOut(a: HTMLAudioElement) {
  fading = a
  const v0 = a.volume
  const steps = 6
  let i = 0
  const t = setInterval(() => {
    i++
    try { a.volume = Math.max(0, v0 * (1 - i / steps)) } catch { /* 무시 */ }
    if (i >= steps) { clearInterval(t); try { a.pause() } catch { /* 무시 */ } }
  }, AUDIO.FADE_MS / steps)
}
/** 지금 말·기다리던 말을 모두 끔. fade = 짧게 줄이며 (화면 나갈 때), keep = 다른 안내가 바로 이어받음 */
function hardStop(fade: boolean, keep = false) {
  seq++; stops++
  stopNode(fade ? AUDIO.FADE_MS : 8)
  if (fxClip) { try { fxClip.pause() } catch { /* 무시 */ } fxClip = null }
  try { if (hasTTS) speechSynthesis.cancel() } catch { /* 무시 */ }
  if (clip) { const a = clip; clip = null; if (fade) fadeOut(a); else try { a.pause() } catch { /* 무시 */ } }
  const f = finishCurrent
  finishCurrent = null
  f?.()
  const c = cur
  const g = pendG
  const p = pendP
  dropAll(back)
  cur = null
  pendG = null
  pendP = null
  waitingTouch = null
  c?.done()
  g?.done()
  p?.done()
  if (!keep) { dropAfterVoice(); setVoiceActive(false) }
}
async function start(job: Job, gap = 0) {
  cur = job
  setVoiceActive(true)
  if (gap) await wait(gap)
  const w = sfxWait()
  if (w > 0) await wait(w)
  if (cur !== job) return job.kept ? undefined : job.done()
  blocked = false
  /* 17차와 같이: 말이 시작되면 「와아~!」 같은 환호 목소리는 멈춤 */
  if (fxClip) { try { fxClip.pause() } catch { /* 무시 */ } fxClip = null }
  try { await job.run() } catch { /* 무시 */ }
  if (cur !== job) return job.kept ? undefined : job.done() /* 다른 안내가 이어받았거나 화면을 나감 */
  if (blocked) waitingTouch = mkJob(job.sig, job.run)
  job.done()
  const next = back.shift() ?? pendG ?? pendP
  if (next?.kept) next.kept = false; else if (next === pendG) pendG = null; else pendP = null
  if (next) { void start(next, AUDIO.GAP_MS); return }
  cur = null
  setVoiceActive(false)
}
function submit(sig: string, run: () => Promise<void>): Promise<void> {
  if (!isQuiet() && !holdOk() && !isNameSay) { /* 방금 누른 놀이 이름은 창이 떠도 끝까지 */
    if (autoNow() === 'idle') return Promise.resolve() /* 가만히 있을 때 도움말은 창이 떠 있으면 버림 */
    const had = shelf.find((j) => j.sig === sig)
    if (had) return had.promise
    const job = mkJob(sig, run)
    shelve(job)
    return job.promise
  }
  /* 18차 12번: 문지기 — 아무도 없거나(5분 안 누름·화면 꺼졌다 켜짐) 조용한 시간의 저절로 나온 말은 버림 */
  if (!soundOk(sig.slice(sig.lastIndexOf('|') + 1))) return Promise.resolve()
  if (isQuiet()) return Promise.resolve() /* 녹화 중 */
  /* 같은 말이 나오는 중이거나 기다리는 중이면 또 틀지 않음 (누른 것이면 버튼만 통통) */
  for (const j of [cur, pendG, pendP]) if (j && j.sig === sig) { if (fromPress()) bounceLast(); return j.promise }
  if (named?.hold) { const job = mkJob(sig, run); queueG(job); return job.promise } /* 곧 이름이 나옴 */
  const t = performance.now()
  if (!repeatFree && rep.sig === sig && t - rep.at < 6000 && fromPress() && !listenPress()) { if (rep.n >= 2) { rep.at = t; sameAgain(); return Promise.resolve() } rep = { sig, n: rep.n + 1, at: t } } else rep = { sig, n: 1, at: t }
  /* 22차 4-1: 앞말이 시작된 뒤로 새로 누르지 않았으면 「저절로 나온 말」 → 앞말을 끊지 않음 */
  const press = fromPress() && !keepVoice() && !(cur && !pressedSince(cur.at))
  /* 14차 B: 안내 중에 듣기·낱말 카드·답을 누름 → 안내를 0.05초에 줄여 끄고(남은 안내는 버림) 완전히 멈춘 뒤 바로 누른 소리.
     마구 누르면 마지막 것 하나만. 빈 곳·배경을 누른 것은 말을 부르지 않으니 안내가 끊기지 않음 */
  if (cur && press) {
    const job = mkJob(sig, run)
    takeOver(job)
    return job.promise
  }
  if (cur) {
    const job = mkJob(sig, run)
    queueG(job)
    return job.promise
  }
  const job = mkJob(sig, run)
  void start(job)
  return job.promise
}
if (typeof window !== 'undefined') {
  onPointer(() => { if (waitingTouch && !cur) { const j = waitingTouch; waitingTouch = null; void start(j) } })
  setInterruptHook(() => hardStop(true))
  if (isStrictAudio()) {
    /* 화면(주소)이 바뀌면 앞 화면 소리 정리 · 앱이 뒤로 가면 끄기 */
    window.addEventListener('hashchange', () => { dropAll(shelf); hardStop(true) })
    onHeld((on, drop) => {
      if (on) {
        const nm = cur?.name ? cur : null
        const l = [nm ? null : cur, ...back.splice(0), pendG, pendP].filter((j): j is Job => !!j)
        pendG = pendP = null
        for (const j of l) shelve(j)
        if (!nm) { cur = null; hardStop(true) }
      } else if (drop) dropAll(shelf)
      else {
        back = shelf; shelf = []
        if (!cur && back.length) { const j = back.shift()!; j.kept = false; void start(j, AUDIO.GAP_MS) }
      }
    })
    onQuiet((on) => { if (on) hardStop(false) })
    document.addEventListener('visibilitychange', () => { if (document.hidden) hardStop(false) })
  }
}
function sayStrict(key: string, opts?: { text?: string; vars?: Record<string, string>; pitch?: number; rate?: number; lang?: string }): Promise<void> {
  if (volume <= 0) return Promise.resolve()
  if (named?.fresh && !isNameSay) {
    named.fresh = false
    if (nameOn() && performance.now() - named.at < 4000) {
      const lang = opts?.lang ?? langOf(key), full = fillVoice(opts?.text ?? textOf(key), opts?.vars)
      const t = afterName(key, full, named.stem, (r) => piecesOf(r, lang).every((p) => p.url))
      if (!t) return Promise.resolve()
      if (t !== full) opts = { ...opts, text: t }
    }
  }
  const text = fill(opts?.text ?? textOf(key), opts?.vars)
  const tone = { pitch: opts?.pitch, rate: opts?.rate }
  const lang = opts?.lang ?? langOf(key)
  const custom = opts?.text !== undefined && opts.text !== textOf(key)
  const tk = textKey(text, lang)
  const vtext = fillVoice(opts?.text ?? textOf(key), opts?.vars)
  const t = opts?.pitch !== undefined ? toneOf(opts.pitch) : undefined
  const speed = t ? 1 : Math.max(0.6, Math.min(1.3, (opts?.rate ?? 0.85) / 0.85))
  const sig = lang + '|' + (t ?? '') + '|' + speed.toFixed(2) + '|' + clean(vtext)
  return submit(sig, async () => {
    await loadPremade()
    const url = (!custom && voiceRecording(key)) || voiceRecording(tk)
    if (url) return playURL(url, text, tone, lang)
    const ps = piecesOf(vtext, lang, t)
    if (ps.some((p) => p.url)) return playPieces(ps, lang, speed)
    noteHeard(textKey(vtext, lang), clean(vtext), lang, gameNow())
  })
}
function speakPartsStrict(parts: [string, string][], game: string): Promise<void> {
  if (prefetching) return speakParts(parts, game) as Promise<void>
  if (volume <= 0) return Promise.resolve()
  const items = parts.filter(([t]) => t && t.trim()).map(([t, l]) => ({ t, lang: l || 'ko-KR' }))
  const sig = 'p|' + items.map((i) => i.lang + ':' + clean(i.t)).join('|')
  return submit(sig, async () => {
    await loadPremade()
    const my = ++seq
    let first = true
    for (const i of items) {
      for (const p of piecesOf(i.t, i.lang)) {
        if (my !== seq) return
        if (!p.url) { noteHeard(textKey(p.t, i.lang), clean(p.t), i.lang, game || gameNow()); continue }
        if (!first) { await wait(AUDIO.GAP_MS); if (my !== seq) return }
        first = false
        await playPremade(p.url, p.t, undefined, i.lang)
      }
    }
  })
}
/* ---------- 16차 E-2: 조각을 이어서 한 문장처럼 (괴물 손님 주문·자기소개) ----------
   조각마다 앞뒤 빈 소리를 잘라 0.08초 간격으로 이어 붙인 소리 하나를 만들어 틂 (목소리 통로는 그대로 하나) */
const JOIN_GAP = 0.08
const joined = new Map<string, AudioBuffer>()
function bounds(b: AudioBuffer): [number, number] {
  const d = b.getChannelData(0), pad = Math.round(b.sampleRate * 0.012)
  let a = 0, z = d.length - 1
  while (a < z && Math.abs(d[a]) < 0.012) a++
  while (z > a && Math.abs(d[z]) < 0.012) z--
  return [Math.max(0, a - pad), Math.min(d.length, z + pad * 3)]
}
export function joinBuffers(c: BaseAudioContext, bufs: AudioBuffer[], marks?: number[]): AudioBuffer {
  const cut = bufs.map(bounds), gap = Math.round(c.sampleRate * JOIN_GAP)
  const out = c.createBuffer(1, Math.max(1, cut.reduce((n, [a, z]) => n + z - a, 0) + gap * (bufs.length - 1)), c.sampleRate)
  const o = out.getChannelData(0)
  let at = 0
  bufs.forEach((b, i) => { const [a, z] = cut[i]; o.set(b.getChannelData(0).subarray(a, z), at); marks?.push((at / c.sampleRate) * 1000); at += z - a + gap })
  return out
}
export type SayPiece = { t: string; lang?: string; tone?: Tone }
/** onStart: 소리가 시작될 때 길이(ms)와 마디마다 시작하는 때를 알려 줌 (25번 문장 기차 — 글자 불·기차 빠르기, 괴물 주문 카드 불) */
const joinedMarks = new WeakMap<AudioBuffer, number[]>()
export function sayPieces(list: (string | SayPiece)[], base: { lang?: string; tone?: Tone; onStart?: (ms: number, marks: number[]) => void } = {}): Promise<void> {
  const { onStart, ...rest } = base
  const ps = list.map((p) => ({ ...rest, ...(typeof p === 'string' ? { t: p } : p) })).filter((p) => p.t.trim())
  if (volume <= 0 || !ps.length) return Promise.resolve()
  const lang = (p: SayPiece) => p.lang ?? 'ko-KR'
  const find = () => ps.map((p) => ({ p, url: findURL(clean(p.t), lang(p), p.tone) }))
  if (prefetching) { for (const x of find()) { probeNote(x.p.t); if (x.url && !blobs.has(x.url)) prefetchQ.add(x.url) } return NEVER }
  const sig = 'j|' + ps.map((p) => lang(p) + (p.tone ?? '') + clean(p.t)).join('|')
  const run = async () => {
    await loadPremade()
    const got = find()
    for (const x of got) if (!x.url) noteHeard(textKey(x.p.t, lang(x.p)), clean(x.p.t), lang(x.p), gameNow())
    const urls = got.flatMap((x) => (x.url ? [x.url] : []))
    if (!urls.length) return
    { const w = window as unknown as { __ddPieces?: string[] }; if (w.__ddPieces) w.__ddPieces.push(...got.filter((x) => x.url).map((x) => clean(x.p.t))) } /* 검사용 (check:english) */
    const c = isStrictAudio() ? waCtx() : null
    if (!c) return playPieces(got.map((x) => ({ t: x.p.t, url: x.url })), lang(ps[0]), 1)
    await playBuf(c, async () => {
      const k = urls.join('|')
      let b = joined.get(k)
      if (!b) { const mk: number[] = []; b = joinBuffers(c, await Promise.all(urls.map((u) => decodeURL(c, u))), mk); joinedMarks.set(b, mk); joined.set(k, b); if (joined.size > 20) joined.delete(joined.keys().next().value as string) }
      onStart?.(b.duration * 1000, joinedMarks.get(b) ?? [0])
      return b
    }, 1)
  }
  if (!isStrictAudio()) { stopVoice(); return run() }
  return submit(sig, run)
}

/** 파일 하나를 소리 관리자 규칙대로 (영어 마을 녹음 파일). 파일이 없으면 false */
export function sayURL(url: string, speed = 1): Promise<boolean> {
  if (prefetching) { if (!blobs.has(url)) prefetchQ.add(url); return NEVER as unknown as Promise<boolean> }
  let ok = true
  return submit('f|' + speed.toFixed(2) + '|' + url, async () => {
    let b: string
    try { b = await blobURL(url) } catch { ok = false; return }
    await playURL(b, '', undefined, 'en-US', speed, false)
  }).then(() => ok)
}

/** 녹음 화면 미리 듣기: 문장 이름표(t:..)로 */
export function sayRecorded(key: string, text: string, lang = 'ko-KR') {
  stopVoice()
  const url = recordingURL(key)
  return url ? playURL(url, text, undefined, lang) : speakTTS(text, undefined, lang)
}

/** 14차 A-4: 누르면 바로 이동하고 놀이 이름은 이동하면서 읽음 (형 방).
    동생 방은 예전대로 이름을 다 읽은 뒤 이동. go 안에서 화면이 살아 있는지(alive) 확인할 것 */
let isNameSay = false
export async function goThenSay(go: () => void, key: string, opts?: { text?: string; vars?: Record<string, string>; lang?: string }) {
  if (!isStrictAudio()) { await say(key, opts); go(); return }
  const me: NonNullable<typeof named> = (named = { at: performance.now(), stem: clean(fillVoice(opts?.text ?? textOf(key), opts?.vars)).replace(TRAIL, ''), hold: true, fresh: true })
  go()
  setTimeout(() => { /* 주소가 바뀌며 앞 화면 소리를 정리한 뒤 */
    if (named !== me) return
    const g = pendG /* 새 화면이 벌써 부른 말은 이름 뒤로 */
    pendG = null
    me.hold = false
    if (pressedSince(me.at)) { if (g && !cur) void start(g); else g?.done(); return } /* 벌써 다른 것을 누름 */
    isNameSay = true
    try { void say(key, opts) } finally { isNameSay = false }
    const c = cur as Job | null
    if (c) c.name = true
    if (g) { if (c) queueG(g); else void start(g) }
  }, 90)
}

/** 이름표 없이 문장 그대로 읽기 */
export const sayText = (text: string) => say('__text__', { text })

export function setVoiceVolume(v: number) { volume = v; if (vGain) vGain.gain.value = v }
export function setVoiceVars(v: Record<string, string>) { vars = v }
export const voiceVars = () => ({ ...vars })

export function useVoice() {
  return { say, sayText, stopVoice, line, fill }
}
