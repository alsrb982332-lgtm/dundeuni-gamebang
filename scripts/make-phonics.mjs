/* 13번 D: 알파벳 26자 「글자 소리」 파일 만들기 — 이 PC에서만 (node scripts/make-phonics.mjs)
   - 글자 이름(에이·비)이 아니라 소리(/æ/ /b/ …). 구글 TTS 의 SSML <phoneme alphabet="ipa"> 로 소리 기호를 직접 읽힘
     (Chirp3 고급 목소리는 SSML 을 못 써서, 소리 기호를 읽을 수 있는 en-US-Neural2-F 목소리로)
   - 소리 기호에 모음이 없으면 구글이 무시하고 글자 이름을 읽어서(2026-12-25 시험), 자음은 모두 아주 짧은 「ə」를 붙임 (b=「브」 s=「스」) · r = /ɝ/ · x = /əks/
   - 검사: 같은 글자를 그냥 읽힌 파일(글자 이름)과 똑같으면 소리 기호가 무시된 것 → 실패로 알림
   - 결과: public/audio/en/phonics/<글자>.mp3 + public/audio/en/manifest.json 의 "phonics" 목록
   - 키: .google-tts-key.txt (저장소 제외 — 절대 커밋하지 않음). 보내는 건 소리 기호뿐 */
import fs from 'node:fs'
import crypto from 'node:crypto'

const KEY_FILE = '.google-tts-key.txt'
const OUT = 'public/audio/en/phonics'
const MAN = 'public/audio/en/manifest.json'
const VOICE = 'en-US-Neural2-F'
export const IPA = {
  a: 'æ', b: 'bə', c: 'kə', d: 'də', e: 'ɛ', f: 'fə', g: 'ɡə', h: 'hə', i: 'ɪ', j: 'dʒə', k: 'kə', l: 'lə', m: 'mə',
  n: 'nə', o: 'ɑ', p: 'pə', q: 'kwə', r: 'ɝ', s: 'sə', t: 'tə', u: 'ʌ', v: 'və', w: 'wə', x: 'əks', y: 'jə', z: 'zə',
}
if (!fs.existsSync(KEY_FILE)) { console.error(`키 파일(${KEY_FILE})이 없어요.`); process.exit(1) }
const key = fs.readFileSync(KEY_FILE, 'utf8').trim()
fs.mkdirSync(OUT, { recursive: true })

async function synth(input) {
  for (let tries = 0; tries < 5; tries++) {
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, voice: { languageCode: 'en-US', name: VOICE }, audioConfig: { audioEncoding: 'MP3', speakingRate: 0.8 } }),
    })
    if (r.ok) return Buffer.from((await r.json()).audioContent, 'base64')
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (tries + 1))); continue }
    console.error('실패', r.status, (await r.text()).slice(0, 200)); return null
  }
  return null
}
const hash = (b) => crypto.createHash('sha1').update(b).digest('hex')
const ok = []
const report = []
for (const [l, ph] of Object.entries(IPA)) {
  const snd = await synth({ ssml: `<speak><phoneme alphabet="ipa" ph="${ph}">${l}</phoneme></speak>` })
  const name = await synth({ text: l.toUpperCase() })
  if (!snd) { report.push(`${l}: 만들기 실패`); continue }
  const same = name && hash(name) === hash(snd)
  fs.writeFileSync(`${OUT}/${l}.mp3`, snd)
  if (same) { report.push(`${l}: 글자 이름과 똑같음 — 소리 기호가 무시됨 (미확인)`); continue }
  ok.push(l)
  report.push(`${l}: /${ph}/ ${snd.length}B (글자 이름 ${name?.length ?? '?'}B)`)
}
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'))
man.phonics = [...new Set([...(man.phonics ?? []).filter((x) => x.length > 1), ...ok])].sort()
fs.writeFileSync(MAN, JSON.stringify(man, null, 2) + '\n')
console.log(report.join('\n'))
console.log(`끝: ${ok.length}/26 · 목소리 ${VOICE}`)
