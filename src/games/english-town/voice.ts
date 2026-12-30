import { registerLines, say, sayPieces, sayURL, stopVoice } from '../../shared/useVoice'
import { isStrictAudio } from '../../shared/audioBus'
import { ROOM } from '../../shared/room'
import { voiceRecording as recordingURL } from '../../shared/recordings'
import { sleep } from '../../shared/storage'
import { englishSettings } from './progress'
import { trainLetter, up, type Word } from './logic'
import { plusHint } from './course'
import { EN_GROUPS, WORD_LINES } from './lines'
import VOICE from './data/voice.json'

/* 영어 마을 목소리 (useEnglishVoice)
   - 안내는 한국어, 배울 말은 영어. 한 문장 안에 두 말을 섞지 않고 나눠서 읽음
   - 영어는 늘 두 번: 보통 빠르기 → 느리게
   - 소리 순서: ① 엄마·아빠 녹음(부모 설정 「목소리 녹음」, 이 기기에만) ② public/audio/en/ 녹음 파일(manifest.json 에 적힌 것) ③ 기기 영어 목소리(TTS)
   - 첫소리(/b/)는 기계 목소리가 글자 이름(비)으로 읽어 버려서, 녹음이 없으면 「B… bear」처럼 대표 낱말로 대신함 */

registerLines(VOICE, '든든 영어 마을')
/* 부모가 녹음할 수 있게 낱말·첫소리를 이름표로 등록 (lines.ts) */
for (const [, name, lines] of EN_GROUPS) registerLines(lines, name, 'en-US')

const SLOW = 0.85 * 0.72
let manifest: { words: string[]; phonics: string[]; songs: string[] } = { words: [], phonics: [], songs: [] }
let loaded = false
async function loadManifest() {
  if (loaded) return
  loaded = true
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'audio/en/manifest.json')
    if (r.ok) { const j = await r.json(); manifest = { words: j.words ?? [], phonics: j.phonics ?? [], songs: j.songs ?? [] } }
  } catch { /* 오프라인 첫 실행 등: 기계 목소리 */ }
}
void loadManifest()

let clip: HTMLAudioElement | null = null
function playFile(path: string, rate = 1): Promise<boolean> {
  /* 형 방: 소리 관리자 규칙대로 (따로 틀지 않음) */
  if (isStrictAudio()) return sayURL(import.meta.env.BASE_URL + path, rate)
  stopVoice()
  return new Promise((res) => {
    try {
      const a = new Audio(import.meta.env.BASE_URL + path) /* effects-ok: 영어 녹음 파일 재생 */
      clip = a
      a.playbackRate = rate
      let done = false
      const fin = (ok: boolean) => { if (!done) { done = true; res(ok) } }
      a.onended = () => fin(true)
      a.onerror = () => fin(false)
      setTimeout(() => fin(true), 8000)
      a.play().catch(() => fin(false))
    } catch { res(false) }
  })
}
export function hushEnglish() {
  stopVoice()
  if (clip) { try { clip.pause() } catch { /* 무시 */ } clip = null }
}

/** 영어 한 번. key 가 있으면 그 이름표의 녹음을 먼저 찾음 */
export async function sayEn(text: string, o: { slow?: boolean; key?: string; file?: string } = {}) {
  if (clip) { try { clip.pause() } catch { /* 무시 */ } clip = null }
  if (o.file && !(o.key && recordingURL(o.key))) {
    if (await playFile(o.file, o.slow ? 0.8 : 1)) return
  }
  /* 22차 4-2: That's a ○○. — 낱말마다 파일을 만들지 않고 앞마디 + 낱말 파일을 이어서 */
  const th = /^(That's(?: an?)?) ([a-z]+(?: [a-z]+)?)\.(.*)$/.exec(text)
  if (th && !o.key) { await sayPieces([th[1] + '…', up(th[2]) + '!', ...(th[3].trim() ? [th[3].trim()] : [])], { lang: 'en-US' }); return }
  await say(o.key ?? '__en__', { text, lang: 'en-US', rate: o.slow ? SLOW : undefined })
}
/** 영어 두 번 (보통 → 느리게) */
export async function sayEnTwice(text: string, alive: () => boolean, o: { key?: string; file?: string } = {}) {
  await sayEn(text, o)
  if (!alive()) return
  await sleep(350)
  if (!alive()) return
  await sayEn(text, { ...o, slow: true })
}
/** 낱말 하나 (Lion!) — 녹음·파일·기계 목소리 순 */
export const sayWord = (w: Word, slow = false) => {
  const key = 'etw_' + w.id
  const file = manifest.words.includes(w.id) ? `audio/en/words/${w.id}.mp3` : undefined
  return sayEn(up(w.en) + '!', { slow, key: key in WORD_LINES ? key : undefined, file })
}
export async function sayWordTwice(w: Word, alive: () => boolean) {
  await sayWord(w)
  if (!alive()) return
  await sleep(350)
  if (alive()) await sayWord(w, true)
}
/** 한국어 안내 (이름표) */
export const sayKo = (key: string, vars?: Record<string, string>) => say(key, { vars })
/** 정답 뒤 한국어 뜻 (부모 설정에서 끌 수 있음) */
export async function sayMeaning(w: Word) {
  if (!englishSettings.get().koMeaning) return
  await say('__ko__', { text: w.ko + '!', lang: 'ko-KR' })
}

/** 첫소리 /b/ — 녹음(etp_b)·파일(phonics/b.mp3)이 있으면 그 소리, 없으면 false (대표 낱말로 대신 읽기) */
/* 14차 C-3 (형 방): 글자 소리 26개 파일은 예전 목소리라 끝에 「어」가 붙음 → 낱소리만 따로 들려주지 않고 낱말로 (「B… bear」).
   엄마·아빠가 녹음해 둔 소리가 있으면 그것을 먼저 */
const oldPhonics = (l: string) => ROOM !== 'hyeong' && manifest.phonics.includes(l)
export const hasPhonicsSound = (l: string) => !!recordingURL('etp_' + l) || oldPhonics(l)
export async function sayPhonics(l: string) {
  if (recordingURL('etp_' + l)) return say('etp_' + l)
  if (oldPhonics(l)) { await playFile(`audio/en/phonics/${l}.mp3`); return }
  if (l.length > 1) { await sayEn(`${l}… ${plusHint(l) ?? ''}`); return }
  const t = trainLetter(l)
  await sayEn(`${l.toUpperCase()}… ${t.words[0]?.en ?? ''}`)
}
/** 블록 하나 소리 (소리 합치기): 첫소리 녹음·파일이 있으면 그 소리, 없으면 글자 이름 (이어 읽기용이라 대표 낱말은 빼고) */
export async function sayBlock(p: string) {
  if (hasPhonicsSound(p)) return sayPhonics(p)
  await sayEn(p.length > 1 ? p : p.toUpperCase() + '.', { slow: true })
}
/** 노래방 음원 (public/audio/en/songs/<id>.mp3, manifest.json songs 에 적힌 것만) */
export const hasSongFile = (id: string) => manifest.songs.includes(id)
export const songFileURL = (id: string) => import.meta.env.BASE_URL + `audio/en/songs/${id}.mp3`
