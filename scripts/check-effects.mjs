#!/usr/bin/env node
/* 이펙트 규칙 검사 (npm run check:effects) — 앱개선 개발서 A-5
   게임 폴더에서 렉을 만들기 쉬운 코드를 찾아 「경고」만 출력합니다 (배포는 막지 않음, 끝 코드 0).
   - new Audio( / new AudioContext( : 효과음은 공통 sfx(AudioContext 하나)를 써야 함
   - @keyframes 안에서 top·left·width·height·box-shadow·filter 를 움직임 : transform·opacity 만 써야 함
   - devicePixelRatio 를 2로 제한하지 않은 캔버스
   - 19차: 게임 폴더(src/games)에서 완료 처리(onComplete·onClear·setDone·onDone·finish…)가 있는데 useComplete·complete(·celebrate(·confetti( 를 안 쓰는 파일
   예외: src/shared/sfx.ts · src/shared/useVoice.ts (공통 모듈 자체) */
import fs from 'node:fs'
import path from 'node:path'

const ROOTS = ['src', 'public/legacy']
const SKIP = new Set(['src/shared/sfx.ts', 'src/shared/useVoice.ts', 'src/shared/recordings.ts'])
const EXT = /\.(tsx?|css|html|mjs|js)$/
const LAYOUT_PROPS = /(^|[;{\s])(top|left|right|bottom|width|height|box-shadow|filter)\s*:/

const files = []
const walk = (d) => {
  if (!fs.existsSync(d)) return
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (EXT.test(e.name)) files.push(p.split(path.sep).join('/'))
  }
}
ROOTS.forEach(walk)

const warns = []
for (const f of files) {
  if (SKIP.has(f) || /\.test\.ts$/.test(f)) continue
  const text = fs.readFileSync(f, 'utf8')
  const lines = text.split('\n')
  lines.forEach((l, i) => {
    if (/effects-ok/.test(l)) return /* 일부러 그렇게 한 줄 (이유를 주석에 적음) */
    if (/new\s+Audio\s*\(/.test(l)) warns.push([f, i + 1, 'new Audio( — 공통 sfx 를 쓰세요'])
    if (/new\s*\(?\s*(window\.)?(webkit)?AudioContext/.test(l) || /new\s+AudioContext\s*\(/.test(l)) warns.push([f, i + 1, 'AudioContext 를 새로 만듦 — 공통 sfx 하나만 쓰세요'])
    if (/devicePixelRatio/.test(l) && !/Math\.min\(\s*2|Math\.min\([^)]*,\s*2\)|dprCap|DPR_MAX/.test(l)) warns.push([f, i + 1, 'devicePixelRatio 를 2 로 제한하세요'])
  })
  /* @keyframes 블록 안 레이아웃·페인트 속성 */
  const re = /@keyframes\s+([\w-]+)\s*\{/g
  let m
  while ((m = re.exec(text))) {
    let depth = 1, j = re.lastIndex
    while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++ }
    const body = text.slice(re.lastIndex, j)
    const hit = body.match(LAYOUT_PROPS)
    if (hit) warns.push([f, text.slice(0, m.index).split('\n').length, `@keyframes ${m[1]} 에서 ${hit[2]} 를 움직임 — transform·opacity 만 쓰세요`])
  }
}

/* 19차 A-5: 완료 처리가 있는데 공통 완료(useComplete·celebrate)를 안 쓰는 게임 파일 */
const DONE_RE = /\b(onComplete|onClear|setDone|onDone|onFinish|finish\(|setCleared|setWon)\b/
const FX_RE = /\b(useComplete|complete\(|celebrate\(|confetti\(|ddCelebrate|ddCele\(|fanfare\()/
for (const f of files) {
  if (!f.startsWith('src/games/') || !/\.tsx$/.test(f) || /\.test\./.test(f)) continue
  const text = fs.readFileSync(f, 'utf8')
  if (/effects-ok-file/.test(text)) continue
  const m = text.match(DONE_RE)
  if (m && !FX_RE.test(text)) warns.push([f, text.slice(0, m.index).split('\n').length, `완료 처리(${m[1]})가 있는데 useComplete·celebrate 를 안 씀 — 공통 완료 훅을 쓰세요 (화면만 넘기는 파일이면 effects-ok-file 주석)`])
}

if (!warns.length) console.log('✅ 이펙트 규칙 검사: 경고 없음')
else {
  console.log(`⚠️  이펙트 규칙 경고 ${warns.length}개 (배포는 막지 않음)`)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 이펙트 규칙 경고 ${warns.length}개\n`)
  for (const [f, l, msg] of warns) {
    console.log(`  ${f}:${l}  ${msg}`)
    if (process.env.GITHUB_ACTIONS) console.log(`::warning file=${f},line=${l}::${msg}`)
  }
}
