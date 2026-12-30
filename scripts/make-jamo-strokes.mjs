/* 22차 2-1 (6번): 자모 하나(ㄱ, ㅏ …)를 쓰는 길을 글꼴(Jua) 글자 안에 맞춤 → public/legacy/trace/jamo-strokes.js
   글자 획(syl-strokes.js)의 첫소리·모음 모양을 본으로 삼아, 글꼴 낱자 그림의 한가운데를 지나가게 꼭짓점을 조금씩 옮김 (순서·방향은 그대로)
   node scripts/make-jamo-strokes.mjs [비교 사진.png] — PC 에서 한 번만. 먼저 npm run build (글꼴을 dist 에서 읽음) */
import fs from 'node:fs'
import { openBrowser, serveDist } from './lib/browse.mjs'

const src = fs.readFileSync('public/legacy/trace/syl-strokes.js', 'utf8')
const DB = JSON.parse(src.slice(src.indexOf('window.DD_SYL=') + 14).trim().replace(/;$/, ''))
const part = (ch, k) => DB[ch].split('|').filter((t) => t[0].toLowerCase() === k).map((t) => ({ o: t[0] !== t[0].toLowerCase(), n: t.slice(1).split(' ').map(Number) }))
const T = {}
for (const [c, s] of Object.entries({ ㄱ: '그', ㄴ: '노', ㄷ: '도', ㄹ: '로', ㅁ: '모', ㅂ: '보', ㅅ: '소', ㅇ: '오', ㅈ: '조', ㅊ: '초', ㅋ: '코', ㅌ: '토', ㅍ: '포', ㅎ: '호', ㄲ: '꼬', ㄸ: '또', ㅃ: '뽀', ㅆ: '쏘', ㅉ: '쪼' })) if (DB[s]) T[c] = part(s, 'c')
for (const [i, c] of [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'].entries()) { const s = String.fromCharCode(0xac00 + 11 * 588 + i * 28); if (DB[s]) T[c] = part(s, 'v') }

/* 화면 안에서: 글꼴 낱자를 크게 그려 가장자리까지의 거리표를 만들고 맞춤 */
/* keep = 글자(syl-strokes.js) 다듬기: 지금 길에서 시작해, 글꼴 밖으로 5% 넘게 나간 글자만 조금 옮김 */
const FIT = async (T, keep) => {
  { const k = Object.keys(T); for (let i = 0; i < k.length; i += 100) await document.fonts.load('100px Jua', k.slice(i, i + 100).join('')) }
  const Q = 4, N = 150 * Q, out = {}
  const c = document.createElement('canvas'); c.width = c.height = N
  const x = c.getContext('2d', { willReadFrequently: true })
  const samples = (st) => { const p = []; if (st.o) { const [a, b, r, s] = st.n; for (let i = 0; i < 60; i++) p.push([a + r * Math.cos(i / 60 * 6.2832), b + s * Math.sin(i / 60 * 6.2832)]); return p } for (let i = 2; i < st.n.length; i += 2) { const L = Math.hypot(st.n[i] - st.n[i - 2], st.n[i + 1] - st.n[i - 1]), m = Math.max(2, Math.ceil(L)); for (let k = 0; k <= m; k++) p.push([st.n[i - 2] + (st.n[i] - st.n[i - 2]) * k / m, st.n[i - 1] + (st.n[i + 1] - st.n[i - 1]) * k / m]) } return p }
  for (let [ch, tpl] of Object.entries(T)) {
    if (keep) tpl = tpl.map((s) => ({ o: s.o, k: s.k, n: s.n.map((v, i) => s.o && i > 1 ? v : v + (i % 2 ? 26.5 : 25)) }))
    x.clearRect(0, 0, N, N); x.fillStyle = '#000'; x.font = 100 * Q + 'px Jua'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'
    const m = x.measureText(ch), pen = 75 * Q - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, base = 110 * Q
    x.fillText(ch, pen, base)
    const d = x.getImageData(0, 0, N, N).data, D = new Float32Array(N * N)
    let a = N, b = N, e = 0, g = 0
    for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 127) { D[i] = 1e6; const X = i % N, Y = (i / N) | 0; a = Math.min(a, X); e = Math.max(e, X); b = Math.min(b, Y); g = Math.max(g, Y) }
    for (let i = N + 1; i < N * N - 1; i++) if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - N] + 1, D[i - N - 1] + 1.414, D[i - N + 1] + 1.414)
    for (let i = N * N - N - 2; i > 0; i--) if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + N] + 1, D[i + N + 1] + 1.414, D[i + N - 1] + 1.414)
    const box = [a / Q, b / Q, e / Q, g / Q]
    /* 굵기 = 거리표 봉우리의 두 배쯤 */
    const top = []; for (let i = N + 1; i < N * N - N; i++) if (D[i] > 8 && D[i] >= D[i - 1] && D[i] >= D[i + 1] && D[i] >= D[i - N] && D[i] >= D[i + N]) top.push(D[i]); top.sort((p, q) => p - q)
    const hw = (top[(top.length * 0.5) | 0] || 24) / Q
    /* 본을 글꼴 상자(반 굵기 안쪽)에 맞춤 */
    const all = tpl.flatMap(samples), X0 = Math.min(...all.map((p) => p[0])), X1 = Math.max(...all.map((p) => p[0])), Y0 = Math.min(...all.map((p) => p[1])), Y1 = Math.max(...all.map((p) => p[1]))
    const fx = (v) => keep ? v : X1 - X0 < 1 ? (box[0] + box[2]) / 2 : box[0] + hw + (v - X0) / (X1 - X0) * (box[2] - box[0] - 2 * hw), fy = (v) => keep ? v : Y1 - Y0 < 1 ? (box[1] + box[3]) / 2 : box[1] + hw + (v - Y0) / (Y1 - Y0) * (box[3] - box[1] - 2 * hw)
    /* 같은 x(또는 y)를 쓰는 꼭짓점은 같이 움직임 → 곧은 획은 곧게 */
    const V = { x: [], y: [] }, id = (k, v) => { let i = V[k].findIndex((q) => Math.abs(q.t - v) < 0.9); if (i < 0) { V[k].push({ t: v, v: (k === 'x' ? fx : fy)(v) }); i = V[k].length - 1 } return i }
    const shape = tpl.map((s) => s.o ? { o: true, p: [fx(s.n[0]), fy(s.n[1]), keep || X1 - X0 < 1 ? s.n[2] : s.n[2] * (box[2] - box[0] - 2 * hw) / (X1 - X0), keep ? s.n[3] : s.n[3] * (box[3] - box[1] - 2 * hw) / (Y1 - Y0)] } : { o: false, r: s.n.map((v, i) => id(i % 2 ? 'y' : 'x', v)) })
    const now = () => shape.map((s) => s.o ? { o: true, n: s.p } : { o: false, n: s.r.map((r, i) => V[i % 2 ? 'y' : 'x'][r].v) })
    const pix = []; for (let Y = 0; Y < N; Y += 6) for (let X = 0; X < N; X += 6) if (D[Y * N + X]) pix.push([X / Q, Y / Q])
    const score = () => { const S = now().flatMap(samples); let s = 0, ins = 0; for (const [X, Y] of S) { const v = (D[Math.round(Y * Q) * N + Math.round(X * Q)] || 0) / Q; s += Math.min(v / hw, 1); if (v > 0) ins++ } s /= S.length
      const R = (hw * 1.25) ** 2; let cov = 0; for (const [X, Y] of pix) { for (const [u, w] of S) if ((u - X) ** 2 + (w - Y) ** 2 < R) { cov++; break } } return { s: s + (keep ? 3 * ins / S.length : 0) + 1.6 * cov / pix.length, ins: ins / S.length, cov: cov / pix.length } }
    let best = score()
    if (keep) { if (best.ins >= 0.985) continue; out[ch] = { was: best.ins } }
    const knobs = [...V.x, ...V.y].map((o) => [o, 'v']).concat(shape.filter((s) => s.o).flatMap((s) => [0, 1, 2, 3].map((i) => [s.p, i])))
    for (const step of keep ? [1.5, 0.7, 0.3] : [3, 1.5, 0.7, 0.3]) for (let r = 0; r < 8; r++) { let any = false; for (const [o, k] of knobs) for (const dir of [step, -step]) { const w = o[k]; o[k] = w + dir; const t = score(); if (t.s > best.s + 1e-5) { best = t; any = true } else o[k] = w } if (!any) break }
    out[ch] = { ...out[ch], hw, box, ins: best.ins, cov: best.cov, s: now(), pen: pen / Q, base: 110 }
  }
  return JSON.stringify(out)
}
const srv = await serveDist(), b = await openBrowser()
await b.go(srv.url + 'legacy/trace/index.html', 1500)
const R = JSON.parse(await b.ev(`(${FIT})(${JSON.stringify(T)})`))
/* 쓰는 칸(0~100)에 크게: 긴 쪽 76, 가로로 누운 것·세로로 선 것도 그만큼만. f = 글꼴 크기, b = 밑줄 자리 */
const out = {}, bad = []
for (const [ch, r] of Object.entries(R)) {
  const w = r.box[2] - r.box[0], h = r.box[3] - r.box[1], k = Math.min(78 / Math.max(w, h), 1.35), cx = (r.box[0] + r.box[2]) / 2, cy = (r.box[1] + r.box[3]) / 2
  const X = (v) => +(50 + (v - cx) * k).toFixed(1), Y = (v) => +(50 + (v - cy) * k).toFixed(1)
  const kk = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.includes(ch) ? 'c' : 'v'
  out[ch] = [+(100 * k).toFixed(1), Y(r.base), r.s.map((s) => (s.o ? kk.toUpperCase() + [X(s.n[0]), Y(s.n[1]), +(s.n[2] * k).toFixed(1), +(s.n[3] * k).toFixed(1)].join(' ') : kk + s.n.map((v, i) => (i % 2 ? Y(v) : X(v))).join(' '))).join('|')]
  if (r.ins < 0.95 || r.cov < 0.9) bad.push(`${ch} 안쪽 ${Math.round(r.ins * 100)}% 덮음 ${Math.round(r.cov * 100)}%`)
}
const S = Object.fromEntries(Object.keys(DB).map((ch) => [ch, DB[ch].split('|').map((t) => ({ k: t[0], o: t[0] !== t[0].toLowerCase(), n: t.slice(1).split(' ').map(Number) }))]))
const R2 = JSON.parse(await b.ev(`(${FIT})(${JSON.stringify(S)},true)`)), fix = {}, left = []
for (const [ch, r] of Object.entries(R2)) { fix[ch] = r.s.map((s, i) => S[ch][i].k + s.n.map((v, q) => +(s.o && q > 1 ? v : v - (q % 2 ? 26.5 : 25)).toFixed(1)).join(' ')).join('|'); if (r.ins < 0.95) left.push(ch + Math.round(r.ins * 100)) }
console.log('글자 다듬음 ' + Object.keys(fix).length + '자: ' + Object.keys(fix).join('') + (left.length ? ' · 아직 95% 아래: ' + left.join(' ') : ''))
fs.writeFileSync('public/legacy/trace/jamo-strokes.js', '/* 22차: 자모 하나의 획 — 글꼴 Jua 안을 지나가는 길. {자모:[글꼴 크기, 밑줄 자리, 획(syl-strokes.js 와 같은 꼴)]} · scripts/make-jamo-strokes.mjs 가 만듦 */\nwindow.DD_JAMO=' + JSON.stringify(out) + ';\n/* 글꼴 밖으로 조금 나가던 글자의 길을 안쪽으로 다듬음 (syl-strokes.js 는 받은 그대로 둠) */\nObject.assign(window.DD_SYL||{},' + JSON.stringify(fix) + ');\n')
console.log(Object.keys(out).length + '자 · 확인할 것: ' + (bad.join(' / ') || '없음'))
if (process.argv[2]) {
  const svg = Object.entries(out).map(([ch, [f, y, s]]) => `<div><svg viewBox="0 0 100 100"><text data-c="${ch}" x="50" y="${y}" font-size="${f}" font-family="Jua" fill="#ef9a90">${ch}</text>${s.split('|').map((t) => { const n = t.slice(1).split(' '); return t[0] === t[0].toLowerCase() ? `<polyline points="${n.join(' ')}" fill="none" stroke="#222" stroke-width="1.6"/><circle cx="${n[0]}" cy="${n[1]}" r="3" fill="#2a9d4a"/>` : `<ellipse cx="${n[0]}" cy="${n[1]}" rx="${n[2]}" ry="${n[3]}" fill="none" stroke="#222" stroke-width="1.6"/>` }).join('')}</svg></div>`).join('')
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 660, deviceScaleFactor: 1, mobile: false })
  await b.ev(`document.body.innerHTML=${JSON.stringify('<style>body{background:#fff!important;display:block!important}.gg{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}.gg div{border:1px solid #ddd}</style><div class="gg">' + svg + '</div>')};document.querySelectorAll('[data-c]').forEach(t=>{const x=document.createElement('canvas').getContext('2d');x.font=t.getAttribute('font-size')+'px Jua';const m=x.measureText(t.dataset.c);t.setAttribute('x',50-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2)});1`)
  const r = await b.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(process.argv[2], Buffer.from(r.result.data, 'base64'))
}
b.close(); srv.close(); process.exit(0)
