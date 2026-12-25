/* 구글 클라우드 음성(Text-to-Speech)으로 게임방 안내 문장을 미리 음성 파일로 만들기 — 이 PC에서만 (npm run voices)
   - 키: 저장소 맨 위 .google-tts-key.txt (저장소 제외 — 절대 커밋하지 않음)
   - 목소리: 한국어 ko-KR-Chirp3-HD-Despina · 영어 en-US-Chirp3-HD-Sulafat (2026-12-08 부모가 골라 들어 보고 정함)
   - 결과: public/audio/tts/<해시>.mp3 + manifest.json { voices, files: { 문장 이름표(textKey): 파일 이름 } }
   - 이미 있는 파일은 건너뜀 (새 문장만 만듦). 목소리를 바꾸려면 --force
   - 아이 이름·녹음은 보내지 않음: 보내는 건 게임 안내 문장뿐 ({형}{동생} 자리는 「형」「동생」으로 채움) */
import fs from 'node:fs'
import crypto from 'node:crypto'
import { collectLines } from './collect-lines.mjs'

const KEY_FILE = '.google-tts-key.txt'
const OUT = 'public/audio/tts'
const VOICES = { 'ko-KR': 'ko-KR-Chirp3-HD-Despina', 'en-US': 'en-US-Chirp3-HD-Sulafat' }
/* 16차: 캐릭터 목소리 (괴물·공룡) — Chirp3 는 높낮이를 못 바꿔서 높낮이가 되는 Neural2 목소리로 (useVoice 의 toneOf) */
const TONE_VOICES = {
  'ko-KR': { low: { name: 'ko-KR-Neural2-C', pitch: -6, rate: 0.85 }, mid: { name: 'ko-KR-Neural2-C', pitch: 2, rate: 0.95 }, high: { name: 'ko-KR-Neural2-B', pitch: 7, rate: 1 } },
  'en-US': { low: { name: 'en-US-Neural2-D', pitch: -6, rate: 0.85 }, mid: { name: 'en-US-Neural2-D', pitch: 2, rate: 0.95 }, high: { name: 'en-US-Neural2-F', pitch: 7, rate: 1 } },
}
/* 파일 만드는 방식이 바뀌면 올림 → 예전 파일을 모두 다시 만듦 (2: 첫 글자가 잘리던 문제 고침) */
const FORMAT = 2
const force = process.argv.includes('--force')

if (!fs.existsSync(KEY_FILE)) { console.error(`키 파일(${KEY_FILE})이 없어요. 부모 설정 안내대로 만들어 주세요.`); process.exit(1) }
const key = fs.readFileSync(KEY_FILE, 'utf8').trim()
fs.mkdirSync(OUT, { recursive: true })

const { items, textKey, toneKey } = await collectLines()
const old = fs.existsSync(OUT + '/manifest.json') ? JSON.parse(fs.readFileSync(OUT + '/manifest.json', 'utf8')) : null
const sameVoices = old && old.format === FORMAT && JSON.stringify(old.voices) === JSON.stringify(VOICES) && JSON.stringify(old.tones) === JSON.stringify(TONE_VOICES)
const files = {}
const todo = []
for (const it of items) {
  const lang = it.lang.startsWith('en') ? 'en-US' : 'ko-KR'
  const tk = it.tone ? toneKey(it.text, lang, it.tone) : textKey(it.text, lang)
  const spoken = tk.slice(tk.indexOf(':', 2) + 1) /* 읽기 좋게 다듬은 문장 (그림 글자 뺌) — 이름표 't:ko:' · 't:ko~low:' 다음부터 */
  if (!spoken || !/[\p{L}\p{N}]/u.test(spoken)) continue
  const name = crypto.createHash('sha1').update(tk).digest('hex').slice(0, 16) + '.mp3'
  files[tk] = name
  if (!force && sameVoices && fs.existsSync(`${OUT}/${name}`)) continue
  todo.push({ tk, spoken, lang, name, tone: it.tone })
}
console.log(`문장 ${Object.keys(files).length}개 · 새로 만들 것 ${todo.length}개`)

async function synth(t) {
  for (let tries = 0; tries < 5; tries++) {
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(t.tone
        ? { input: { text: t.spoken }, voice: { languageCode: t.lang, name: TONE_VOICES[t.lang][t.tone].name }, audioConfig: { audioEncoding: 'MP3', pitch: TONE_VOICES[t.lang][t.tone].pitch, speakingRate: TONE_VOICES[t.lang][t.tone].rate } }
        : { input: { text: t.spoken }, voice: { languageCode: t.lang, name: VOICES[t.lang] }, audioConfig: { audioEncoding: 'MP3' } }),
    })
    if (r.ok) { const j = await r.json(); fs.writeFileSync(`${OUT}/${t.name}`, Buffer.from(j.audioContent, 'base64')); return true }
    const body = await r.text()
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (tries + 1))); continue }
    console.error('실패', r.status, t.spoken, body.slice(0, 200)); return false
  }
  return false
}
let done = 0, fail = 0
const queue = [...todo]
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let t = queue.shift(); t; t = queue.shift()) {
    if (!(await synth(t))) { fail++; delete files[t.tk] }
    if (++done % 100 === 0) console.log(`  ${done}/${todo.length}`)
  }
}))
/* 더 이상 쓰지 않는 파일 지우기 */
const keep = new Set(Object.values(files))
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) fs.unlinkSync(`${OUT}/${f}`)
/* 14차 A-1: 앱은 이름 목록만 받음 (파일 이름 = sha1(이름표) 앞 16자리) */
fs.writeFileSync(OUT + '/names.txt', [...keep].filter((f) => fs.existsSync(`${OUT}/${f}`)).map((f) => f.slice(0, 16)).sort().join(''))
fs.writeFileSync(OUT + '/manifest.json', JSON.stringify({ version: 1, format: FORMAT, voices: VOICES, tones: TONE_VOICES, files }))
const bytes = [...keep].reduce((a, f) => a + (fs.existsSync(`${OUT}/${f}`) ? fs.statSync(`${OUT}/${f}`).size : 0), 0)
console.log(`끝: 파일 ${keep.size}개 · ${(bytes / 1048576).toFixed(1)}MB · 실패 ${fail}`)
