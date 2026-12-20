import { barMs, type Song } from '../../course'
import { hasSongFile, hushEnglish, sayEn, sayPhonics, songFileURL } from '../../voice'
import { hasPhonicsSound } from '../../voice'

/* 🎤 노래방 재생 엔진 (과정 A — 지금은 꺼 둠, course.ts SONG_ROOM)
   소리 순서: ① public/audio/en/songs/<id>.mp3 (manifest.json songs) ② 노래 목소리(SongVoice — 나중에 음성 AI 를 여기 붙임) ③ 기계 목소리로 박자 맞춰 읽기
   반주: Web Audio 로 만든 아주 작은 드럼(쿵·짝) + 마림바 톤 — 오리지널 4박 무늬. 큰 소리·빠른 깜빡임 없음 */

/** 한 줄을 노래하는 목소리. 기본은 기계 목소리 리듬 읽기.
    음성 AI 를 붙일 때: setSongVoice(async (text, o) => { …API 로 만든 소리를 틀고 끝나면 resolve… })
    API 열쇠는 저장소(공개)에 넣지 말고 부모 설정에서 입력 → 이 기기 localStorage 에만 두기 */
export type SongVoice = (text: string, o: { bpm: number; phonics?: string }) => Promise<void>
const ttsVoice: SongVoice = async (text, o) => {
  if (o.phonics && hasPhonicsSound(o.phonics)) {
    for (let i = 0; i < 3; i++) await sayPhonics(o.phonics)
    return
  }
  await sayEn(o.phonics ? `${o.phonics.toUpperCase()}… ${o.phonics.toUpperCase()}… ${o.phonics.toUpperCase()}` : text)
}
let voice: SongVoice = ttsVoice
export const setSongVoice = (v: SongVoice | null) => { voice = v ?? ttsVoice }

/* ---------- 반주 ---------- */
let ctx: AudioContext | null = null
const ac = () => {
  if (!ctx) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ctx = new C() }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
function hit(t: number, kind: 'kick' | 'clap' | 'note', f = 523) {
  const c = ac()
  const g = c.createGain()
  g.connect(c.destination)
  if (kind === 'clap') {
    const buf = c.createBuffer(1, c.sampleRate * 0.08, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
    const s = c.createBufferSource(); s.buffer = buf
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800
    g.gain.setValueAtTime(0.05, t)
    s.connect(bp).connect(g); s.start(t)
    return
  }
  const o = c.createOscillator()
  o.type = kind === 'kick' ? 'sine' : 'triangle'
  o.frequency.setValueAtTime(kind === 'kick' ? 140 : f, t)
  if (kind === 'kick') o.frequency.exponentialRampToValueAtTime(55, t + 0.12)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(kind === 'kick' ? 0.12 : 0.05, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'kick' ? 0.18 : 0.3))
  o.connect(g); o.start(t); o.stop(t + 0.35)
}
/* 마림바 무늬 (도 미 솔 미 / 레 파 라 파 …) — 새로 만든 4마디 반복 */
const NOTES = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 784, 659, 587, 523]

export type Playback = { stop: () => void; done: Promise<void> }
/** 노래 한 곡: onLine(줄 번호), onBeat(박 번호) — 끝나면 done */
export function playSong(song: Song, cb: { onLine: (i: number) => void; onBeat?: (b: number) => void }): Playback {
  let stopped = false
  const timers: number[] = []
  const beat = barMs(song.bpm) / 4
  const total = song.lines.length * 4
  let file: HTMLAudioElement | null = null
  const done = new Promise<void>((resolve) => {
    if (hasSongFile(song.id)) {
      file = new Audio(songFileURL(song.id)) /* effects-ok: 녹음·노래 파일 재생 (효과음 아님) */
      const tick = window.setInterval(() => {
        if (!file) return
        const ms = file.currentTime * 1000
        let i = -1; song.lines.forEach((l, j) => { if (ms >= l.t) i = j })
        cb.onLine(i); cb.onBeat?.(Math.floor(ms / beat))
      }, 120)
      timers.push(tick)
      file.onended = () => resolve()
      file.onerror = () => resolve()
      file.play().catch(() => resolve())
      return
    }
    const c = ac()
    const t0 = c.currentTime + 0.25
    for (let b = 0; b < total; b++) {
      const t = t0 + (b * beat) / 1000
      hit(t, b % 2 === 0 ? 'kick' : 'clap')
      hit(t, 'note', NOTES[b % NOTES.length])
      timers.push(window.setTimeout(() => { if (!stopped) cb.onBeat?.(b) }, 250 + b * beat))
    }
    /* 가사: 줄마다 정해진 박에 시작 (앞 줄이 길면 끝나고 바로) */
    let chain = Promise.resolve()
    song.lines.forEach((l, i) => {
      timers.push(window.setTimeout(() => {
        chain = chain.then(async () => { if (stopped) return; cb.onLine(i); await voice(l.text, { bpm: song.bpm, phonics: l.phonics }) })
      }, 250 + l.t))
    })
    timers.push(window.setTimeout(() => { void chain.then(() => resolve()) }, 250 + total * beat))
  })
  return {
    done,
    stop() {
      stopped = true
      timers.forEach((t) => { clearTimeout(t); clearInterval(t) })
      if (file) { try { (file as HTMLAudioElement).pause() } catch { /* 무시 */ } }
      hushEnglish()
    },
  }
}
