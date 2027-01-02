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
/* 14차 C: 캐릭터 목소리 (괴물·공룡) — 예전 Neural2 + 높낮이 억지 조절(−6·+2·+7)은 로봇 같아서 없앰.
   안내 목소리와 같은 Chirp3-HD 계열에서 높낮이를 바꾸지 않고 목소리만 고름 (2026-12-26, 후보 비교: --compare)
   low = 큰 공룡·괴물(낮은 남자 Charon) · mid = 다정한(Puck) · high = 아기 공룡(밝은 여자 Leda) */
const TONE_VOICES = {
  'ko-KR': { low: { name: 'ko-KR-Chirp3-HD-Charon' }, mid: { name: 'ko-KR-Chirp3-HD-Puck' }, high: { name: 'ko-KR-Chirp3-HD-Leda' } },
  'en-US': { low: { name: 'en-US-Chirp3-HD-Charon' }, mid: { name: 'en-US-Chirp3-HD-Puck' }, high: { name: 'en-US-Chirp3-HD-Leda' } },
}
/* 14차 C-5: 무료 한도 지키기 — Chirp3-HD 는 한 달 100만 글자까지 무료. 한 번에 30만 글자를 넘기면 만들지 않고 멈춤 */
const MAX_CHARS = 300000
/* 16차 E-3: 이번 작업(16번 의뢰서)에서 만들 수 있는 글자 — 여러 번 나눠 돌려도 모두 더해 1만 글자를 넘기면 멈춤 */
const JOB = { id: 'job-read', max: 2000 }
/* 2027-01-02: 구글 목소리가 한 글자짜리 말(「문!」「집!」)에서 가끔 소리 없는 파일(0.3초)을 보냄 → 그런 파일은 다시 만듦. 빈 파일은 모두 1344바이트 이하 */
const BLANK = 1344
const REAL_SHORT = ['응', '꽃!'] /* 짧지만 소리가 있는 것 (재어 봄) */
const blank = (f, spoken) => fs.statSync(f).size <= BLANK && !REAL_SHORT.includes(spoken)
const COMPARE = { low: ['Charon', 'Algenib', 'Orus'], mid: ['Puck', 'Achird'], high: ['Leda', 'Zephyr'] }
const FORMAT = 2
const force = process.argv.includes('--force')
/* 21차: 모르는 옵션이면 아무것도 만들지 않음 (예전엔 --help 로도 실제로 만들어졌음) */
const KNOWN = ['--force', '--compare', '--dry', '--allow-fewer']
if (process.argv.slice(2).some((a) => !KNOWN.includes(a))) { console.log('쓰는 법: npm run voices [-- --dry | --force | --compare | --allow-fewer]'); process.exit(1) }

if (!fs.existsSync(KEY_FILE)) { console.error(`키 파일(${KEY_FILE})이 없어요. 부모 설정 안내대로 만들어 주세요.`); process.exit(1) }
const key = fs.readFileSync(KEY_FILE, 'utf8').trim()
fs.mkdirSync(OUT, { recursive: true })

/* 14차 C-1: 후보 목소리 비교 파일 (부모 설정 「목소리 비교 듣기」) — 「안녕! 나랑 놀자」 한 문장씩 */
if (process.argv.includes('--compare')) {
  const dir = 'public/audio/compare'
  fs.mkdirSync(dir, { recursive: true })
  const list = []
  for (const [tone, names] of Object.entries(COMPARE)) for (const n of names) {
    const name = `ko-KR-Chirp3-HD-${n}`
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input: { text: '안녕! 나랑 놀자.' }, voice: { languageCode: 'ko-KR', name }, audioConfig: { audioEncoding: 'MP3' } }) })
    if (!r.ok) { console.error('실패', name, r.status); continue }
    fs.writeFileSync(`${dir}/${n}.mp3`, Buffer.from((await r.json()).audioContent, 'base64'))
    list.push({ tone, voice: n, chosen: TONE_VOICES['ko-KR'][tone].name === name })
  }
  fs.writeFileSync(`${dir}/list.json`, JSON.stringify(list))
  console.log('비교 파일', list.length, '개')
  process.exit(0)
}
const { items, textKey, toneKey } = await collectLines()
const old = fs.existsSync(OUT + '/manifest.json') ? JSON.parse(fs.readFileSync(OUT + '/manifest.json', 'utf8')) : null
/* 14차: 안내 목소리와 캐릭터 목소리를 따로 비교 (캐릭터 목소리만 바뀌면 그 파일만 다시) */
const sameBase = old && old.format === FORMAT && JSON.stringify(old.voices) === JSON.stringify(VOICES)
const sameTones = old && old.format === FORMAT && JSON.stringify(old.tones) === JSON.stringify(TONE_VOICES)
const files = {}
const todo = []
for (const it of items) {
  const lang = it.lang.startsWith('en') ? 'en-US' : 'ko-KR'
  const tk = it.tone ? toneKey(it.text, lang, it.tone) : textKey(it.text, lang)
  const spoken = tk.slice(tk.indexOf(':', 2) + 1) /* 읽기 좋게 다듬은 문장 (그림 글자 뺌) — 이름표 't:ko:' · 't:ko~low:' 다음부터 */
  if (!spoken || !/[\p{L}\p{N}]/u.test(spoken)) continue
  const name = crypto.createHash('sha1').update(tk).digest('hex').slice(0, 16) + '.mp3'
  files[tk] = name
  if (!force && (it.tone ? sameTones : sameBase) && fs.existsSync(`${OUT}/${name}`) && !blank(`${OUT}/${name}`, spoken)) continue
  todo.push({ tk, spoken, lang, name, tone: it.tone })
}
if (process.argv.includes('--dry')) fs.writeFileSync('node_modules/.cache/voice-todo.txt', todo.map((t) => t.tk).join('\n'))
const chars = todo.reduce((a, t) => a + t.spoken.length, 0)
console.log(`문장 ${Object.keys(files).length}개 · 새로 만들 것 ${todo.length}개 · 글자 ${chars.toLocaleString()}자 (한 번 한도 ${MAX_CHARS.toLocaleString()}자)`)
if (chars > MAX_CHARS) { console.error('글자 수가 한도를 넘어서 만들지 않아요 (무료 한도 지키기). 문장을 줄이거나 나눠서 만들어 주세요.'); process.exit(2) }
{
  const u = fs.existsSync('.voice-usage.json') ? JSON.parse(fs.readFileSync('.voice-usage.json', 'utf8')) : {}
  const before = u[JOB.id] ?? 0
  console.log(`이번 작업(${JOB.id}) 글자: 지금까지 ${before.toLocaleString()}자 + ${chars.toLocaleString()}자 (한도 ${JOB.max.toLocaleString()}자)`)
  if (before + chars > JOB.max) { console.error('이번 작업 한도를 넘어서 만들지 않아요. 문장을 줄여 주세요.'); process.exit(2) }
}
/* 21차: 문장이 덜 모이면(모듈을 못 불러옴) 멀쩡한 파일을 지우게 되므로 멈춤 — 정말 줄인 것이면 --allow-fewer */
{
  const had = Object.keys(old?.files ?? {}).length, now = Object.keys(files).length
  if (now < had * 0.98 && !process.argv.includes('--allow-fewer')) { console.error(`문장이 ${had}개 → ${now}개로 많이 줄었어요. 덜 모인 것일 수 있어 멈춰요.`); process.exit(3) }
}
if (process.argv.includes('--dry')) process.exit(0)
/* 이번 달 만든 글자 수 기록 (이 PC 에만 — .voice-usage.json, 저장소 제외) */
const USAGE = '.voice-usage.json'
const month = new Date().toISOString().slice(0, 7)
const usage = fs.existsSync(USAGE) ? JSON.parse(fs.readFileSync(USAGE, 'utf8')) : {}
usage[month] = (usage[month] ?? 0) + chars
usage[JOB.id] = (usage[JOB.id] ?? 0) + chars
fs.writeFileSync(USAGE, JSON.stringify(usage, null, 1))
console.log(`이번 달(${month}) 이 PC 에서 만든 글자: ${usage[month].toLocaleString()}자`)

const redo = [], stillBlank = []
async function synth(t) {
  const again = fs.existsSync(`${OUT}/${t.name}`), base = t.spoken.replace(/[\s.!?,~…]+$/, '')
  /* 빈 소리면 끝 부호를 바꿔 가며 다시 */
  const K = t.lang.slice(0, 2) === 'ko' && !t.tone ? ['ko-KR-Chirp3-HD-Leda', 'ko-KR-Chirp3-HD-Aoede', 'ko-KR-Neural2-A'] : [] /* 안내 목소리로 끝내 안 나오는 글자(「이」「네」 …)는 비슷한 여자 목소리로 */
  for (const [spoken, voice] of [[t.spoken], [t.spoken], [base + '!'], [base + '.'], [base + '~'], ...K.flatMap((v) => [[base + '!', v], [base + '.', v], [base + '!', v]])]) {
    const b = await synth1({ ...t, spoken, voice })
    if (!b) continue
    if (b.length <= (voice ? 1700 : BLANK)) continue
    fs.writeFileSync(`${OUT}/${t.name}`, b); if (again) redo.push(t.name.slice(0, 16)); return true
  }
  stillBlank.push(t.tk); return fs.existsSync(`${OUT}/${t.name}`)
}
async function synth1(t) {
  for (let tries = 0; tries < 5; tries++) {
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(t.tone
        ? { input: { text: t.spoken }, voice: { languageCode: t.lang, name: TONE_VOICES[t.lang][t.tone].name }, audioConfig: { audioEncoding: 'MP3' } }
        : { input: { text: t.spoken }, voice: { languageCode: t.lang, name: t.voice ?? VOICES[t.lang] }, audioConfig: { audioEncoding: 'MP3' } }),
    })
    if (r.ok) return Buffer.from((await r.json()).audioContent, 'base64')
    const body = await r.text()
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (tries + 1))); continue }
    console.error('실패', r.status, t.spoken, body.slice(0, 200)); return null
  }
  return null
}
let done = 0, fail = 0
const queue = [...todo]
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let t = queue.shift(); t; t = queue.shift()) {
    if (!(await synth(t))) { fail++; delete files[t.tk] }
    if (++done % 100 === 0) console.log(`  ${done}/${todo.length}`)
  }
}))
if (stillBlank.length) console.log('아직 빈 소리', stillBlank.length, stillBlank.slice(0, 20).join(' '))
/* 같은 이름으로 다시 만든 파일: 태블릿에 저장된 옛 소리를 지우게 이름을 남김 (voiceCache.ts dropRedo) */
if (redo.length) { const f = `${OUT}/redo.txt`, had = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').match(/[0-9a-f]{16}/g) ?? [] : []; fs.writeFileSync(f, [...new Set([...had, ...redo])].sort().join('')) }
/* 더 이상 쓰지 않는 파일 지우기 */
const keep = new Set(Object.values(files))
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) fs.unlinkSync(`${OUT}/${f}`)
/* 14차 A-1: 앱은 이름 목록만 받음 (파일 이름 = sha1(이름표) 앞 16자리) */
fs.writeFileSync(OUT + '/names.txt', [...keep].filter((f) => fs.existsSync(`${OUT}/${f}`)).map((f) => f.slice(0, 16)).sort().join(''))
/* 28번 의뢰서: 공룡나라만 쓰는 소리 — 공룡나라를 숨긴 방은 「모두 내려받기」에서 뺌 (voiceCache.ts) */
const dinoOnly = items.filter((i) => /^(legacy|html):dino$/.test(i.src ?? '')).map((i) => files[i.tone ? toneKey(i.text, i.lang.startsWith('en') ? 'en-US' : 'ko-KR', i.tone) : textKey(i.text, i.lang.startsWith('en') ? 'en-US' : 'ko-KR')]).filter(Boolean)
fs.writeFileSync(OUT + '/names-dino.txt', [...new Set(dinoOnly)].map((f) => f.slice(0, 16)).sort().join(''))
fs.writeFileSync(OUT + '/manifest.json', JSON.stringify({ version: 1, format: FORMAT, voices: VOICES, tones: TONE_VOICES, files }))
const bytes = [...keep].reduce((a, f) => a + (fs.existsSync(`${OUT}/${f}`) ? fs.statSync(`${OUT}/${f}`).size : 0), 0)
console.log(`끝: 파일 ${keep.size}개 · ${(bytes / 1048576).toFixed(1)}MB · 실패 ${fail}`)
