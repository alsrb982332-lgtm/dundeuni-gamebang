/* 22차 2-1: npm run check:glyphs — 쓰기 글자가 글꼴(Jua)과 같은지 (두 방, 약 20초)
   ① 획의 길이 글꼴 글자 밖으로 나가지 않음 (95% 이상 안쪽) — 쓰기 미션·이름 낱말 + 앱 문장에서 많이 나오는 글자 500개 + 자모 40개
   ② 다 쓴 화면(이름·미션 칸)에 그려진 글자가 글꼴과 같음 (겹치는 넓이 98% 이상)
   ③ 쓰기 미션 글자는 모두 표(syl-strokes.js)에 있음
   먼저 npm run build. `-- <폴더>` 를 주면 사진도: glyphs.png (고치기 전은 `--old <옛 dist>`) · missions.png (미션 낱말 전체, 획 순서 숫자) · letters.png (숫자·영어를 글꼴과 견줌) */
import fs from 'node:fs'
import path from 'node:path'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
import { FIND } from './lib/walk.mjs'

const out = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : null
/* 대상 글자 */
const syl = (t) => [...t].filter((c) => c >= '가' && c <= '힣')
const mission = new Set(), missionWords = new Set()
const wi = JSON.parse(fs.readFileSync('src/shared/learn/write-items.json', 'utf8'))
for (const v of Object.values(wi.ko ?? {})) for (const l of Object.values(v)) for (const w of l) { if (syl(w).length === [...w].length) missionWords.add(w); syl(w).forEach((c) => mission.add(c)) }
for (const w of Object.keys(JSON.parse(fs.readFileSync('src/shared/learn/write-pics.json', 'utf8')).ko ?? {})) syl(w).forEach((c) => mission.add(c))
for (const w of ['엄마', '아빠', '동생', '형아', '형', '할머니', '할아버지', '누나', '언니', '오빠']) { missionWords.add(w); syl(w).forEach((c) => mission.add(c)) }
const freq = new Map()
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(json|ts|tsx)$/.test(f) && !/\.test\./.test(f)) for (const c of syl(fs.readFileSync(p, 'utf8'))) freq.set(c, (freq.get(c) ?? 0) + 1) } }
walk('src')
const common = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 500).map(([c]) => c)
const SHOW = [...'빠끼딸빵기치파하아이버너형공장상양집스소초책포가곰과와왜외워위의원권닭값읽밖꽃해냄']
const ALL = [...new Set([...mission, ...common, ...SHOW])], JAMO = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ']
const srv = await serveDist()
const bad = []
const FR = `document.querySelector('iframe').contentWindow`
/* 획이 글꼴 안인가 (화면 안에서) */
const INSIDE = async (W, chars) => {
  const G = W.ddGlyph, res = {}, N = 336, u = 3
  for (let i = 0; i < chars.length; i += 60) await W.document.fonts.load('80px Jua', chars.slice(i, i + 60).join(''))
  const c = W.document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true })
  for (const ch of chars) {
    const p = G.sylFont(ch); if (!p) { res[ch] = null; continue }
    x.clearRect(0, 0, N, N); G.glyphFill(x, ch, 18, 18, u, '#000'); const d = x.getImageData(0, 0, N, N).data
    let n = 0, ok = 0
    for (const { s } of p) for (let i = 1; i < s.length; i++) { const m = Math.max(1, Math.ceil(Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]))); for (let k = 0; k <= m; k++) { const X = Math.round(18 + u * (s[i - 1][0] + (s[i][0] - s[i - 1][0]) * k / m)), Y = Math.round(18 + u * (s[i - 1][1] + (s[i][1] - s[i - 1][1]) * k / m)); n++; if (d[(Y * N + X) * 4 + 3] > 60) ok++ } }
    res[ch] = ok / n
  }
  return res
}
/* 다 쓴 칸 ↔ 글꼴 (그려진 상자를 맞춘 뒤 겹치는 넓이) */
const SAME = async (W, chars) => {
  const res = {}
  const bin = (cv) => { const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; return { w, h, d } }
  for (const ch of chars) {
    const cv = await W.__ddTraceTest.look(ch), A = bin(cv)
    /* 글자색 = 색이 진한 것 (칸 점선은 연한 회색) */
    const col = (i) => A.d[i + 3] > 128 && Math.max(A.d[i], A.d[i + 1], A.d[i + 2]) - Math.min(A.d[i], A.d[i + 1], A.d[i + 2]) > 45
    let a = 1e9, b = 1e9, e = 0, g = 0
    for (let Y = 0; Y < A.h; Y++) for (let X = 0; X < A.w; X++) if (col((Y * A.w + X) * 4)) { a = Math.min(a, X); e = Math.max(e, X); b = Math.min(b, Y); g = Math.max(g, Y) }
    /* 글꼴을 따로 그려 크기·자리를 그려진 점으로 맞춤 (measureText 값은 조금 헐렁함) */
    const c = W.document.createElement('canvas'); c.width = A.w; c.height = A.h; const x = c.getContext('2d', { willReadFrequently: true })
    const put = (f, px, py) => { x.clearRect(0, 0, A.w, A.h); x.font = f + 'px Jua'; x.fillText(ch, px, py); const d = bin(c).d; let l = 1e9, t = 1e9, r = 0, o = 0; for (let Y = 0; Y < A.h; Y++) for (let X = 0; X < A.w; X++) if (d[(Y * A.w + X) * 4 + 3] > 128) { l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); o = Math.max(o, Y) } return [l, t, r, o] }
    const q = put(400, 60, 460), f = 400 * (g - b + e - a + 2) / (q[3] - q[1] + q[2] - q[0] + 2), q2 = put(f, 60, 60 + f * 0.9)
    put(f, 60 + (a + e - q2[0] - q2[2]) / 2, 60 + f * 0.9 + (b + g - q2[1] - q2[3]) / 2)
    const F = bin(c); let both = 0, any = 0
    for (let i = 0; i < A.w * A.h; i++) { const p = col(i * 4), q = F.d[i * 4 + 3] > 128; if (p && q) both++; if (p || q) any++ }
    res[ch] = [both / any, ((a + e) / 2 - A.w / 2) / Math.min(A.w, A.h)]
  }
  return res
}
let worstIn = 1, worstSame = 1, b0
const room = async (r) => {
  const b = await openBrowser()
  await b.go(srv.url + '__blank.html', 200); await b.ev(SETUP); await b.go(srv.url + r + '/#/play/trace', 3000)
  if (r === 'dong') { let p; for (let i = 0; i < 25; i++) { p = await b.ev(FIND('이름')); if (Array.isArray(p)) break; await sleep(200) } if (Array.isArray(p)) await b.tap(...p); await sleep(1500) } /* 동생 방은 「쭉쭉 선 긋기」 안 이름 쓰기 */
  for (let i = 0; i < 40 && (await b.ev(`!!(${FR}&&${FR}.ddGlyph)`)) !== true; i++) await sleep(150)
  if (r === 'hyeong') {
    const v = JSON.parse(await b.ev(`(${INSIDE})(${FR},${JSON.stringify([...ALL, ...JAMO])}).then(JSON.stringify)`))
    for (const [c, k] of Object.entries(v)) { if (k == null) { if (mission.has(c) || JAMO.includes(c)) bad.push(c + ': 획 표에 없음'); continue } worstIn = Math.min(worstIn, k); if (k < 0.95) bad.push(`${c}: 획이 글꼴 안 ${Math.round(k * 100)}%`) }
  }
  const v = JSON.parse(await b.ev(`(${SAME})(${FR},${JSON.stringify([...new Set([...SHOW, ...[...mission].slice(0, 60)])])}).then(JSON.stringify)`))
  for (const [c, [k, off]] of Object.entries(v)) { worstSame = Math.min(worstSame, k); if (!(k >= 0.98)) bad.push(`${r} ${c}: 다 쓴 글자가 글꼴과 ${Math.round(k * 1000) / 10}%`); if (Math.abs(off) > 0.02) bad.push(`${r} ${c}: 칸 가운데가 아님`) }
  if (r === 'hyeong') b0 = b; else b.close()
}
await Promise.all(['hyeong', 'dong'].map(room))
if (out) {
  fs.mkdirSync(out, { recursive: true })
  const b = b0, db = JSON.parse(await b.ev(`JSON.stringify(Object.fromEntries(${JSON.stringify(ALL)}.map(c=>[c,${FR}.ddGlyph.sylFont(c)])))`))
  const letters = JSON.parse(await b.ev(`JSON.stringify([...${FR}.__ddTest.sets().num.slice(0,10),...${FR}.__ddTest.sets().alpha,...${FR}.__ddTest.sets().lower].map(c=>[c.g,c.strokes]))`))
  let before = {}
  const oi = process.argv.indexOf('--old')
  if (oi > 0) { const s2 = await serveDist(process.argv[oi + 1]), o = await openBrowser(); await o.go(s2.url + '__blank.html', 200); await o.ev(SETUP); await o.go(s2.url + 'hyeong/#/play/trace', 4000); before = JSON.parse(await o.ev(`JSON.stringify(Object.fromEntries(${JSON.stringify(SHOW)}.map(c=>[c,${FR}.ddSylStrokes(c)])))`)); o.close(); s2.close() }
  const line = (l, col, w = 8) => l.map((s) => `<path d="${s.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const num = (l) => l.map((s, i) => { const same = l.slice(0, i).filter((t) => Math.hypot(t[0][0] - s[0][0], t[0][1] - s[0][1]) < 7).length; return `<circle cx="${s[0][0] + same * 9}" cy="${s[0][1]}" r="5.4" fill="#1f8a45"/><text x="${s[0][0] + same * 9}" y="${s[0][1] + 3.2}" font-size="9" fill="#fff" text-anchor="middle" font-family="sans-serif">${i + 1}</text>` }).join('')
  const glyph = (c, col) => `<text class="g" x="50" y="83.5" font-size="100" fill="${col}">${c}</text>`
  const shot = async (name, title, cells, cols, w, extra = '') => {
    const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="fonts/jua.css"><style>body{margin:0;font-family:'Jua',sans-serif;background:#fff}h1{font-size:22px;margin:10px}.gg{display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:8px}.c{border:1px solid #ddd;display:flex;align-items:center;justify-content:space-around;padding:4px}svg{width:${w}px;height:${w}px}.g{font-family:Jua}${extra}</style><h1>${title}</h1><div class="gg">${cells.join('')}</div>`
    fs.writeFileSync('dist/__glyphs.html', html)
    await b.send('Emulation.setDeviceMetricsOverride', { width: 1250, height: 800, deviceScaleFactor: 1, mobile: false })
    await b.go(srv.url + '__glyphs.html', 700); fs.unlinkSync('dist/__glyphs.html')
    /* 글꼴 글자를 가운데로 */
    const h = await b.ev(`document.fonts.ready.then(()=>{const x=document.createElement('canvas').getContext('2d');document.querySelectorAll('text.g').forEach(t=>{x.font=t.getAttribute('font-size')+'px Jua';const m=x.measureText(t.textContent);t.setAttribute('x',50-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2);if(t.dataset.fit)t.setAttribute('y',50+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)});return document.documentElement.scrollHeight})`)
    await b.send('Emulation.setDeviceMetricsOverride', { width: 1250, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(250)
    const r = await b.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, name), Buffer.from(r.result.data, 'base64'))
  }
  const VB = '<svg viewBox="-6 -6 112 112">'
  await shot('glyphs.png', '왼쪽 파랑: 고치기 전 · 오른쪽 빨강: 고친 뒤 (글꼴 그대로, 흰 줄은 따라 쓰는 길)', SHOW.map((c) => `<div class="c">${before[c] ? VB + line(before[c], '#3b82f6') + '</svg>' : ''}${VB}${glyph(c, '#e85a4a')}${line(db[c].map((p) => p.s), '#fff', 1.6)}</svg></div>`), 6, 90)
  const words = [...new Set([...missionWords])]
  await shot('missions.png', '쓰기 미션·이름 낱말 전체 — 숫자 = 획 순서(시작점)', words.map((w) => `<div class="c" style="justify-content:center">${[...w].map((c) => VB + glyph(c, '#f3c6bf') + line(db[c].map((p) => p.s), '#333', 2) + num(db[c].map((p) => p.s)) + '</svg>').join('')}</div>`), 6, 62, '.gg{grid-template-columns:repeat(6,minmax(0,1fr))!important}svg{min-width:0;flex:0 1 62px}')
  await shot('letters.png', '숫자·영어 — 연한 빨강: 글꼴 · 검정: 지금 쓰는 길', letters.map(([g, st]) => `<div class="c"><svg viewBox="0 0 100 100"><text class="g" data-fit="1" x="50" y="80" font-size="${/[a-z]/.test(g) ? 88 : 98}" fill="#f1a79d">${g}</text>${line(st, '#222', 2)}</svg></div>`), 13, 80)
}
b0.close(); srv.close()
console.log(`\n[check:glyphs] 글자 ${ALL.length}개 + 자모 ${JAMO.length}개 · 획이 글꼴 안 가장 낮은 값 ${Math.round(worstIn * 100)}% · 다 쓴 화면 ↔ 글꼴 가장 낮은 값 ${(worstSame * 100).toFixed(1)}%`)
if (bad.length) { console.log(` ❌ ${bad.length}개`); console.log('   ' + bad.slice(0, 60).join('\n   ')); process.exit(1) }
console.log(' ✅ 두 방의 쓰기 글자가 글꼴과 같고, 획이 글꼴 밖으로 나가지 않음')
process.exit(0)
