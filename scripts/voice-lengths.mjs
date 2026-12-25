/* 14차 D: 말 길이 재기 — 문장마다 고급 목소리 파일 길이(초). node scripts/voice-lengths.mjs [--json out.json]
   check-voices.mjs 가 이 함수를 써서 「동화책을 뺀 형 방 말 중 4초 넘는 것」을 셈 */
import fs from 'node:fs'
import crypto from 'node:crypto'
import { collectLines } from './collect-lines.mjs'

const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
const BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
const SRS = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }
export function mp3dur(f) {
  const b = fs.readFileSync(f)
  let i = 0
  if (b.slice(0, 3).toString() === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9])
  let t = 0
  while (i + 4 < b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) { i++; continue }
    const ver = (b[i + 1] >> 3) & 3, br = (b[i + 2] >> 4) & 15, sr = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1
    if (ver === 1 || br === 0 || br === 15 || sr === 3) { i++; continue }
    const v1 = ver === 3
    const kbps = (v1 ? BR1 : BR2)[br], rate = SRS[ver][sr], spf = v1 ? 1152 : 576
    t += spf / rate
    i += Math.floor((spf / 8 * kbps * 1000) / rate) + pad
  }
  return t
}
export async function voiceLengths() {
  const { items, textKey, toneKey } = await collectLines()
  const out = []
  for (const it of items) {
    const lang = it.lang.startsWith('en') ? 'en-US' : 'ko-KR'
    const tk = it.tone ? toneKey(it.text, lang, it.tone) : textKey(it.text, lang)
    const f = `public/audio/tts/${crypto.createHash('sha1').update(tk).digest('hex').slice(0, 16)}.mp3`
    out.push({ ...it, tk, sec: fs.existsSync(f) ? Math.round(mp3dur(f) * 100) / 100 : null })
  }
  return out
}
if (process.argv[1]?.endsWith('voice-lengths.mjs')) {
  const all = await voiceLengths()
  const long = all.filter((x) => x.sec > 4)
  console.log('문장', all.length, '4초 넘음', long.length, '7초 넘음', all.filter((x) => x.sec > 7).length)
  const by = {}
  for (const x of long) { const k = (x.src ?? '?').split(':').slice(0, 2).join(':'); by[k] = (by[k] ?? 0) + 1 }
  console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 40))
  const j = process.argv.indexOf('--json')
  if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(long.sort((a, b) => b.sec - a.sec), null, 1))
}
