/* 22차 5장: npm run check:type — 아이가 읽는 글자 (두 방의 모든 메뉴·놀이, 세로 800×1280 · 가로 1280×800)
   ① 24px 보다 작은 글자 ② 한 문제 안에서 답 글자 크기가 다름 · 30px 미만 ③ 칸 안에서 위아래로 치우친 한글(글자 크기의 5% 넘게)
   쓰는 법: node scripts/check-type.mjs [hyeong|dong] [주소에 든 글자…]   (재는 자는 scripts/lib/layout-probe.js 의 type()) */
import fs from 'node:fs'
import { sleep } from './lib/browse.mjs'
import { walkAll } from './lib/walk.mjs'

const argv = process.argv.slice(2)
const only = argv.find((x) => x === 'hyeong' || x === 'dong'), words = argv.filter((x) => x !== only)
const NEW = fs.readFileSync('scripts/lib/layout-probe.js', 'utf8')
/* 일부러 작은 것 [어디, 무엇, 까닭] */
const OKS = [
  [/./, /↔ (아이·어른|어른|부모|버전|v\d)/, '어른이 읽는 글자'],
  [/./, /<note|<credit/, '어른이 읽는 글자'],
]
const rows = new Map()
let n = 0
const secs = await walkAll({ rooms: only ? [only] : undefined, words, lanes: 16, onOpen: (b) => b.ev(NEW), onFail: (j, where, why) => rows.set(`${j.room} · ${where} · ${why}`, new Set(['-'])),
  visit: async (b, j, where) => {
    for (const [w, h] of [[800, 1280], [1280, 800]]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sleep(260)
      const v = await b.ev('__layout.type()'); n++
      if (!Array.isArray(v)) { rows.set(`${j.room} · ${where} · 못 잼 ${String(v).slice(0, 100)}`, new Set([w > h ? '가로' : '세로'])); continue }
      for (const x of v) { if (OKS.some(([a, c]) => a.test(where) && c.test(x))) continue; const k = `${j.room === 'dong' ? '동생' : '형'} · ${where} · ${x}`; rows.set(k, (rows.get(k) ?? new Set()).add(w > h ? '가로' : '세로')) }
    }
  } })
console.log(`\n[check:type] ${n}번 잼 · ${secs}초`)
for (const [k, s] of [...rows].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`  ✗ ${k}  [${[...s].join('·')}]`)
console.log(rows.size ? `실패 ${rows.size}가지` : n ? '✅ 모두 통과' : '✗ 본 화면이 없음')
process.exit(rows.size || !n ? 1 : 0)
