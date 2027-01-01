/* 21차 5장: npm run check:pics — 그림이 이름과 맞고 서로 헷갈리지 않나 (npm run build 뒤, 약 1분)
   ① 공룡 이름과 그림 번호가 다름 (도감 표 = public/legacy/dino/index.html 의 dexTxt)
   ② 한 화면에 이름은 다른데 그림이 같은 카드 ③ 한 화면에 닮은 공룡 둘 (src/shared/art/dino-groups.json, 박물관·도감은 예외)
   쓰는 법: node scripts/check-pics.mjs [hyeong|dong] [주소에 든 글자…] [--dist 폴더] */
import fs from 'node:fs'
import { walkAll } from './lib/walk.mjs'

const argv = process.argv.slice(2)
const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? '' : argv.splice(i, 2)[1] }
const dist = opt('--dist') || 'dist'
const lanes = +(opt('--lanes') || 8)
const only = argv.find((x) => x === 'hyeong' || x === 'dong'), words = argv.filter((x) => x !== only)
/* 일부러 그런 것 [어디, 무엇, 까닭] */
const OKS = [
  [/playground/, /2728/, '새 놀이 표시 반짝이는 같고 카드 그림이 다름 (28번)'],
  [/끼리끼리 상자/, /1f4e6/, '상자 그림은 같고 색을 칠해 구분함'],
  [/로봇 공놀이/, /1f6a8/, '출동 표시(사이렌)는 같고 탈것 그림이 다름 (26번)'],
  [/박물관|\/mydino/, /닮은 공룡/, '모두 모아 보는 곳'],
]
const dex = /id="dexTxt"[^>]*>([\s\S]*?)<\/script>/.exec(fs.readFileSync('public/legacy/dino/index.html', 'utf8'))[1]
const NO = {}
for (const l of dex.split(/\r?\n/)) { const m = /^\[(\d{3})\]\s*(.+?)\s*\|/.exec(l); if (m) NO[m[2].replace(/\s*\(.*?\)\s*/g, '').trim()] = +m[1] }
const NAMES = Object.keys(NO).sort((a, b) => b.length - a.length)
if (NAMES.length < 50) { console.log('도감 표를 못 읽음', NAMES.length); process.exit(1) }
const PROBE = fs.readFileSync('scripts/lib/layout-probe.js', 'utf8')
const bad = new Set(); let seen = 0, dinoCards = 0
const look = async (b, room, where) => {
  const v = await b.ev('({p:__layout.pics(),d:__layout.dinos()})'); seen++
  const put = (x) => { if (!OKS.some(([a, c]) => a.test(where) && c.test(x))) bad.add((room === 'dong' ? '동생' : '형') + ' · ' + where + ' · ' + x) }
  if (!v?.p) { put('못 잼 ' + String(v).slice(0, 80)); return }
  v.p.forEach(put)
  for (const [t, no] of v.d) { dinoCards++; const nm = NAMES.find((n) => n.length > 2 && t.includes(n)); if (nm && !no.includes(NO[nm])) put(`이름과 그림이 다름 ↔ ${nm}(${NO[nm]}) 에 ${no}번 그림`) }
}
const secs = await walkAll({ rooms: only ? [only] : undefined, words, dist, lanes, onOpen: (b) => b.ev(PROBE), onFail: (j, where, why) => bad.add(j.room + ' · ' + where + ' · ' + why),
  visit: (b, j, where) => look(b, j.room, where) })
console.log(`[check:pics] 화면 ${seen}번 · 공룡 카드 ${dinoCards}장 · ${secs}초`)
for (const x of [...bad].sort()) console.log('  ✗ ' + x)
if (!seen) { console.log('✗ 본 화면이 없음 — 주소에 든 글자를 확인'); process.exit(1) }
console.log(bad.size ? `실패 ${bad.size}가지` : '모두 통과')
process.exit(bad.size ? 1 : 0)
