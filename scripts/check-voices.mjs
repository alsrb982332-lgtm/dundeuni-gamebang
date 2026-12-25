/* 21차-소리 (2026-12-25, 형 방 수정의뢰서 요청 0): 게임이 말하는 문장 ↔ 고급 목소리 파일 맞춰 보기
   - collect-lines 가 모은 문장마다 manifest.json 에 파일이 있는지, 그 파일이 실제로 있는지 검사
   - 결과: 빠진 문장 수 (게임별 예시) · 목록 파일 scripts/voice-missing.json
   - 목록에 적힌 파일이 없으면 늘 실패(exit 1) · --strict 이면 아직 못 만든 문장이 있어도 실패 — 빌드 전에 쓰려면 npm run check:voices -- --strict
   실행: npm run check:voices */
import fs from 'node:fs'
import { collectLines } from './collect-lines.mjs'

const DIR = 'public/audio/tts'
const strict = process.argv.includes('--strict')
const man = JSON.parse(fs.readFileSync(DIR + '/manifest.json', 'utf8')).files || {}
const { items, textKey, toneKey } = await collectLines()
const missing = [], broken = []
for (const it of items) {
  const k = it.tone ? toneKey(it.text, it.lang, it.tone) : textKey(it.text, it.lang)
  const f = man[k]
  if (!f) missing.push(it)
  else if (!fs.existsSync(DIR + '/' + f)) broken.push({ ...it, file: f })
}
/* 파일이 있는데 너무 작은 것 (말이 잘렸을 수 있음) */
const tiny = Object.entries(man).filter(([, f]) => { try { return fs.statSync(DIR + '/' + f).size < 1500 } catch { return false } }).map(([k, f]) => ({ k, f }))
fs.writeFileSync('scripts/voice-missing.json', JSON.stringify({ missing, broken, tiny }, null, 1))
console.log(`문장 ${items.length}개 · 목록에 없음 ${missing.length} · 파일 없음 ${broken.length} · 너무 작은 파일 ${tiny.length}`)
for (const it of missing.slice(0, 25)) console.log('  없음:', it.lang, it.tone ?? '', it.text)
/* CI(빌드 전): 목록에 있는데 파일이 없으면 늘 실패. 아직 못 만든 문장은 경고 (--strict 이면 실패) */
if (process.env.GITHUB_ACTIONS) for (const it of missing.slice(0, 50)) console.log('::warning title=고급 목소리 없음::' + it.lang + ' ' + it.text)
/* 14차 D-5: 말 길이 — 4초 넘는 말 (동화책 제외). 파일 길이로 셈. 어디서 나오는 말인지 묶어서 보여 줌 (경고) */
if (!process.env.GITHUB_ACTIONS || process.argv.includes('--lengths')) {
  const { mp3dur } = await import('./voice-lengths.mjs')
  const long = []
  for (const it of items) {
    if (/동화책|storybook|그림책/.test(it.src ?? '')) continue
    const k = it.tone ? toneKey(it.text, it.lang, it.tone) : textKey(it.text, it.lang)
    const f = man[k]
    if (!f || !fs.existsSync(DIR + '/' + f)) continue
    if (fs.statSync(DIR + '/' + f).size < 16500) continue /* 32kbps 로 약 4초 = 16KB — 그보다 작으면 길이를 재지 않음 */
    const sec = mp3dur(DIR + '/' + f)
    if (sec > 4) long.push({ text: it.text, sec: Math.round(sec * 10) / 10, src: it.src ?? '' })
  }
  const by = {}
  for (const x of long) { const g = x.src.split(':').slice(0, 2).join(':') || '?'; by[g] = (by[g] ?? 0) + 1 }
  fs.writeFileSync('scripts/voice-long.json', JSON.stringify(long.sort((a, b) => b.sec - a.sec), null, 1))
  console.log(`4초 넘는 말 (동화책 제외, 두 방 모두·쓰이지 않는 조합 포함) ${long.length}개 → scripts/voice-long.json`)
  console.log('  ' + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([g, n]) => g + ' ' + n).join(' · '))
}
if (broken.length || (strict && missing.length)) process.exit(1)
