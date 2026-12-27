/* 19차 2장: npm run check:glyphs — 글자가 합쳐질 때 첫소리·모음·받침(쌍자음 반쪽도)이 서로 닿지 않는지
   대상: 쓰기 미션 낱말 + 이름 쓰기 기본 낱말 + 앱 문장에서 많이 나오는 글자 500개
   닿음 = 다른 조각의 획 중심선 사이가 선 굵기(8.4, 100칸 기준)보다 가까움. 모음 안(ㅏ 의 가로 획, ㅘ 의 ㅗ·ㅏ)은 원래 붙으므로 뺌
   먼저 npm run build (dist/ 를 씀). `-- <폴더>` 를 주면 글자 비교 사진(글꼴과 나란히)도 찍음 */
import fs from 'node:fs'
import path from 'node:path'
import { openBrowser, serveDist, SETUP } from './lib/browse.mjs'

const GAP = 8.4
const out = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : null
/* 대상 글자 */
const syl = (t) => [...t].filter((c) => c >= '가' && c <= '힣')
const mission = new Set()
const wi = JSON.parse(fs.readFileSync('src/shared/learn/write-items.json', 'utf8'))
for (const v of Object.values(wi.ko ?? {})) for (const l of Object.values(v)) for (const w of l) syl(w).forEach((c) => mission.add(c))
for (const w of Object.keys(JSON.parse(fs.readFileSync('src/shared/learn/write-pics.json', 'utf8')).ko ?? {})) syl(w).forEach((c) => mission.add(c))
for (const w of ['엄마', '아빠', '동생', '형아', '형', '할머니', '할아버지', '누나', '언니', '오빠']) syl(w).forEach((c) => mission.add(c))
const freq = new Map()
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(json|ts|tsx)$/.test(f) && !/\.test\./.test(f)) for (const c of syl(fs.readFileSync(p, 'utf8'))) freq.set(c, (freq.get(c) ?? 0) + 1) } }
walk('src')
const common = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 500).map(([c]) => c)
const ALL = [...new Set([...mission, ...common])]

const srv = await serveDist()
const b = await openBrowser()
await b.go(srv.url + 'hyeong/#/main', 2000)
await b.ev(SETUP)
await b.go(srv.url + 'hyeong/#/play/trace', 4000)
const parts = JSON.parse(await b.ev(`JSON.stringify(Object.fromEntries(${JSON.stringify(ALL)}.map(c=>[c,document.querySelector('iframe').contentWindow.ddSylParts(c)])))`))

/* 선분 사이 거리 */
const segD = (p, q, r, s) => {
  const d = (a, b0, b1) => { const vx = b1[0] - b0[0], vy = b1[1] - b0[1], L = vx * vx + vy * vy; const t = L ? Math.max(0, Math.min(1, ((a[0] - b0[0]) * vx + (a[1] - b0[1]) * vy) / L)) : 0; return Math.hypot(a[0] - b0[0] - t * vx, a[1] - b0[1] - t * vy) }
  const cross = (a, b0, c) => (b0[0] - a[0]) * (c[1] - a[1]) - (b0[1] - a[1]) * (c[0] - a[0])
  const x1 = cross(p, q, r), x2 = cross(p, q, s), x3 = cross(r, s, p), x4 = cross(r, s, q)
  if (x1 * x2 < 0 && x3 * x4 < 0) return 0
  return Math.min(d(p, r, s), d(q, r, s), d(r, p, q), d(s, p, q))
}
const partD = (A, B) => { let m = 1e9; for (const a of A) for (const c of B) for (let i = 1; i < a.length; i++) for (let j = 1; j < c.length; j++) m = Math.min(m, segD(a[i - 1], a[i], c[j - 1], c[j])); return m }
const bad = []
let none = 0
for (const c of ALL) {
  const ps = parts[c]
  if (!ps) { none++; bad.push(`${c}: 획을 못 만듦`); continue }
  let worst = 1e9, pair = ''
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    if (ps[i].k === 'jung' && ps[j].k === 'jung') continue
    const d = partD(ps[i].s, ps[j].s)
    if (d < worst) { worst = d; pair = ps[i].j + '·' + ps[j].j }
  }
  if (worst < GAP) bad.push(`${c} (${pair} ${worst.toFixed(1)})`)
}
if (out) {
  fs.mkdirSync(out, { recursive: true })
  const SHOW = [...'가감박산밤곰국눈는음소시형책별집빵꽃딸과원의']
  const svg = (c) => (parts[c] ?? []).flatMap((p) => p.s).map((s) => `<path d="${s.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="#2d8a4e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Jua',sans-serif;background:#fff}h1{font-size:22px;margin:10px}.g{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:8px}.c{border:1px solid #ddd;display:flex;align-items:center;justify-content:space-around;padding:6px}svg{width:80px;height:80px}span{font-size:76px;line-height:1;color:#c0392b}</style>
<h1>19차 글자 배치 — 초록: 앱 (따라 쓰기 획) · 빨강: 보통 글꼴</h1><div class="g">${SHOW.map((c) => `<div class="c"><svg viewBox="-6 -6 112 112">${svg(c)}</svg><span>${c}</span></div>`).join('')}</div>`
  fs.writeFileSync(path.join(out, 'glyphs.html'), html)
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 420, deviceScaleFactor: 1, mobile: false })
  await b.go('data:text/html;charset=utf-8,' + encodeURIComponent(html), 800)
  const r = await b.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(out, 'glyphs.png'), Buffer.from(r.result.data, 'base64'))
}
b.close(); srv.close()
console.log(`\n[check:glyphs] 글자 ${ALL.length}개 (쓰기 미션·이름 ${mission.size} + 자주 쓰는 글자 ${common.length})`)
if (bad.length) { console.log(` ❌ ${bad.length}개 — 다른 조각끼리 ${GAP} 보다 가까움`); console.log('   ' + bad.slice(0, 80).join('  ')); process.exit(1) }
console.log(` ✅ 첫소리·모음·받침이 서로 닿지 않음 (가장 가까운 곳도 선 굵기 ${GAP} 넘게 떨어짐)`)
