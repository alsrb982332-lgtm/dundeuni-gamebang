/* 22차 5장: npm run check:fail — 쓰기를 「못했을 때」 (두 방, 보통 속도와 6배 느린 기기)
   획마다 30·60·90·97% 에서 떼기 · 옆으로 비껴 긋기 · 시작점이 아닌 곳에서 시작하기 = 연달아 5번 넘게 실패시킨 뒤 매번
   ① 초록 시작점이 정말 보이고(그림판의 색으로 확인) ② 그림이 멈추지 않고 ③ 처음부터 다시 그으면 완료되는지 봄
   먼저 npm run build (dist/ 를 씀). 진짜 손가락 누르기로 그음 (복사본의 window.__ddTraceTest.geo 가 길을 알려 줌) */
import os from 'node:os'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const CASES = {
  hyeong: { board: [['lower', 'a'], ['lower', 'b'], ['lower', 'd'], ['lower', 'g'], ['num', '3'], ['num', '8']], names: [...'아빠형공'] },
  dong: { board: [], names: [...'아빠형공'] },
}
const FR = 'document.querySelector("iframe").contentWindow'
const bad = []
let tried = 0

async function run(srv, room, slow, C) {
  const t0 = Date.now()
  const b = await openBrowser()
  const tag = `${room === 'dong' ? '동생 방' : '형 방'}${slow > 1 ? ` ${slow}배 느림` : ''}`
  await b.go(srv.url + '__blank.html', 200)
  await b.ev(SETUP)
  await b.ev(`localStorage.setItem('dundeuni:${room}:playLimit17','1');localStorage.setItem('dundeuni:settings',JSON.stringify({...JSON.parse(localStorage.getItem('dundeuni:settings')||'{}'),restReminder:false}))`)
  await b.go(srv.url + room + '/#/play/trace', 300)
  const has = async (js, ms) => { for (let t = 0; t < ms; t += 150) { if ((await b.ev(`(()=>{try{return !!(${js})}catch{return false}})()`)) === true) return true; await sleep(150) } return false }
  if (room === 'dong') await has(`[...document.querySelectorAll('button')].some(x=>/이름/.test((x.getAttribute('aria-label')||'')+x.textContent))`, 9000)
  else await has(FR + '.__ddTraceTest', 9000)
  if (!(await b.ev('!!document.querySelector("iframe")'))) { /* 동생 방: 선 긋기 안 「이름 쓰기」 를 눌러야 복사본이 열림 */
    const p = await b.ev(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>/이름/.test((x.getAttribute('aria-label')||'')+x.textContent));if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
    if (Array.isArray(p)) { await b.tap(...p); await has(FR + '.__ddTraceTest', 9000); await sleep(900) }
  }
  if (!(await b.ev(`!!${FR}.__ddTraceTest`))) { bad.push(`${tag}: 따라 쓰기를 못 엶`); b.close(); return }
  await b.ev(`(()=>{const w=${FR};w.__err=[];w.addEventListener('error',e=>w.__err.push(e.message));const p=w.CanvasRenderingContext2D.prototype,c=p.clearRect;w.__n=0;p.clearRect=function(...a){w.__n++;return c.apply(this,a)};return 1})()`)
  await b.ev(`(()=>{const s=${FR}.document.querySelector('.go-start');if(s&&${C.board.length})s.click();return 1})()`); await sleep(C.board.length ? 900 : 0) /* 시작 화면을 지나야 큰 글자판이 그려짐 */
  if (slow > 1) await b.send('Emulation.setCPUThrottlingRate', { rate: slow })
  const off = await b.ev(`(()=>{const r=document.querySelector('iframe').getBoundingClientRect();return [r.left,r.top]})()`)
  const touch = (type, p) => b.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0] + off[0], y: p[1] + off[1] }] : [] })
  const drag = async (pts) => { await touch('touchStart', pts[0]); for (const p of pts.slice(1)) await touch('touchMove', p); await touch('touchEnd'); await sleep(slow > 1 ? 160 : 70) }
  const cut = (path, f, dx = 0, dy = 0) => { const n = Math.max(1, Math.floor(f * (path.length - 1))), o = []; for (let i = 0; i < n; i += 2) o.push(path[i]); o.push(path[n]); return o.map(([x, y], i) => { const k = Math.min(1, i / Math.max(1, o.length * 0.3)); return [x + dx * k, y + dy * k] }) }
  const letter = async (what, name) => {
    const geo = () => b.ev(`${FR}.__ddTraceTest.geo(${name})`)
    const ready = async () => { let g; for (let i = 0; i < 60; i++) { g = await geo(); if (g?.path && !(name && g.demo)) return g; if (g?.done) return g; await sleep(100) } return g }
    const see = async (when, si) => { /* 시작점이 보이나 (반짝이는 동안·느린 기기는 조금 기다려 봄) */
      let g
      for (let i = 0; i < 15; i++) { g = await ready(); if (g?.done || g?.si !== si) return g; if (g.green > 0.12) return g; await sleep(120) }
      bad.push(`${tag} ${what} ${si + 1}획 — ${when}: 초록 시작점이 안 보임 (${(g?.green ?? 0).toFixed(2)})`); return g
    }
    const start = await ready()
    if (!start?.path) { bad.push(`${tag} ${what}: 획이 없음`); return }
    const round = start.mini, i0 = start.i
    for (let si = 0; si < start.n; si++) {
      let g = await ready()
      if (g.i !== i0 || g.done || g.mini !== round) break
      if (g.si > si) continue
      const L = g.path.length, a = g.path[Math.max(0, L - 6)], e = g.path[L - 1], len = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nx = -(e[1] - a[1]) / len, ny = (e[0] - a[0]) / len, w = g.unit * 8
      const tries = [['30% 에서 뗌', (p) => cut(p, 0.3)], ['60% 에서 뗌', (p) => cut(p, 0.6)], ['90% 에서 뗌', (p) => cut(p, 0.9)], ['97% 에서 뗌', (p) => cut(p, 0.97)], ['옆으로 비껴 그음', (p) => cut(p, 1, nx * w, ny * w)],
        ['다른 곳에서 시작', (p) => [[p[0][0] + g.unit * 45, p[0][1] + g.unit * 40], [p[0][0] + g.unit * 50, p[0][1] + g.unit * 44]]]]
      let next = false
      for (const [n, f] of tries) {
        g = await ready(); if (g.si !== si || g.done || g.i !== i0) { next = true; break }
        await drag(f(g.path)); tried++
        g = await see(n, si); if (!g?.path || g.si !== si) { next = true; break }
      }
      if (next) continue /* 살짝 모자라도 완료로 쳐 준 것 */
      /* 그림이 멈추지 않았나 (큰 글자판은 늘 다시 그림) */
      if (!name) { const n0 = await b.ev(FR + '.__n'); await sleep(slow > 1 ? 700 : 300); if ((await b.ev(FR + '.__n')) === n0) { bad.push(`${tag} ${what} ${si + 1}획: 화면이 멈춤`); return } }
      g = await ready(); await drag(cut(g.path, 1)); g = await geo()
      if (g && g.si === si && !g.done && g.i === i0 && g.mini === round) bad.push(`${tag} ${what} ${si + 1}획: 처음부터 다시 그어도 완료 안 됨`)
    }
  }
  for (const [m, g] of C.board) {
    await b.ev(`(()=>{const t=${FR}.__ddTraceTest;t.set('${m}',t.find('${m}','${g}'));return 1})()`); await sleep(300)
    await letter(g, 0)
    if (m !== 'num') { await sleep(500); if ((await b.ev(`${FR}.__ddTraceTest.geo(0).mini`)) === 0) await letter(g + ' 작은 칸', 0) }
  }
  for (const s of C.names) { await b.ev(`(()=>{${FR}.__ddTraceTest.open('${s}');return 1})()`); await sleep(900); await letter(s, 1) }
  const err = await b.ev(FR + '.__err')
  if (err?.length) bad.push(`${tag}: 오류 ${err.length}번 — ${[...new Set(err)].slice(0, 3).join(' / ')}`)
  b.close()
  console.log(`  ${tag} ${[...C.board.map((x) => x[1]), ...C.names].join('')} ${Math.round((Date.now() - t0) / 1000)}초`)
}

const srv = await serveDist()
/* 글자마다 나눠 브라우저 여러 개로 동시에 (느린 기기 흉내는 브라우저마다 따로라 서로 영향이 적음) */
const jobs = []
for (const slow of [6, 1]) for (const room of ['hyeong', 'dong']) {
  for (const x of CASES[room].board) jobs.push([room, slow, { board: [x], names: [] }])
  for (const n of CASES[room].names) jobs.push([room, slow, { board: [], names: [n] }])
}
try { await Promise.all(Array.from({ length: Math.max(4, Math.min(10, os.cpus().length - 2)) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await run(srv, ...j).catch((e) => bad.push(j[0] + ' ' + JSON.stringify(j[2]) + ' 오류 ' + e)) })) } finally { srv.close() }
console.log(`\n[check:fail] 두 방 · 일부러 실패 ${tried}번 (보통 + 6배 느림)`)
if (bad.length) { console.log(` ❌ ${bad.length}건`); bad.slice(0, 60).forEach((x) => console.log('   ' + x)); process.exit(1) }
console.log(' ✅ 실패할 때마다 시작점이 보이고, 처음부터 다시 그으면 완료됨 · 멈춤 0')
process.exit(0)
