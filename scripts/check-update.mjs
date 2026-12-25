/* 17차: 새 버전을 올렸을 때 정말 바뀌는지 — npm run check:update [-- <예전 배포본 폴더>]
   시험용 버전 A·B 를 따로 만들어 작은 서버에서 「A 가 저장된 상태 → B 를 올림」을 두 방 모두 흉내 냄
   ① 주소로 열면 처음부터 B  ② 놀이 중엔 그대로, 메인에 오면 B  ③ 메인에서 화면으로 돌아오면 B  ④ 새로고침은 한 번까지
   ⑤ 기록·녹음·소리 캐시 그대로  ⑥ 비행기 모드로 열림  ⑦ 파일 하나를 못 받거나 인터넷이 아주 느려도 열리고 되풀이하지 않음 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { openBrowser, SETUP, sleep } from './lib/browse.mjs'

const old = process.argv[2]
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const ROOT = 'node_modules/.cache/'
const make = (id) => new Promise((res, rej) => {
  const out = ROOT + 'upd-' + id
  fs.rmSync(out, { recursive: true, force: true })
  fs.cpSync('public', out, { recursive: true, filter: (f) => !/[\\/](mediapipe|models|motion|monster-parts)$/.test(f) && !/audio[\\/]tts[\\/].*\.mp3$/.test(f) })
  let s = ''
  const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'update'], { env: { ...process.env, BUILD_ID: id, OUT_DIR: out } })
  p.stdout.on('data', () => {}); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => (c ? rej(new Error(s)) : res(out)))
})
const [A, B] = await Promise.all([make('verA'), make('verB')])
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }
/** 배포본 흉내: 폴더 바꾸기 · 특정 파일 실패 · 느리게 · 끊기 (GitHub Pages 처럼 10분 저장 허락) */
async function site(first) {
  const st = { root: first, fail: null, wait: null, off: false }
  const srv = http.createServer(async (q, s) => {
    if (st.off) return q.socket.destroy()
    let u = decodeURIComponent(q.url.split('?')[0]).replace('/dundeuni-gamebang/', '')
    if (!u || u.endsWith('/')) u += 'index.html'
    if (st.wait?.(u)) await sleep(6000)
    if (st.fail?.(u)) { s.writeHead(503); return s.end() }
    const f = [path.join(st.root, u), path.join('public', u)].find((x) => fs.existsSync(x) && fs.statSync(x).isFile())
    if (!f || (u.endsWith('version.json') && !fs.existsSync(path.join(st.root, u)))) { s.writeHead(404); return s.end() }
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' })
    s.end(fs.readFileSync(f))
  })
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  return { st, url: `http://127.0.0.1:${srv.address().port}/dundeuni-gamebang/`, close: () => { srv.closeAllConnections?.(); srv.close() } }
}
const KEEP = `(async()=>{localStorage.setItem('dundeuni:ROOM:testkeep','스티커');await new Promise((r,j)=>{const q=indexedDB.open('dd-test',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onsuccess=()=>{const t=q.result.transaction('a','readwrite');t.objectStore('a').put('녹음','k');t.oncomplete=()=>{q.result.close();r()}};q.onerror=j});const c=await caches.open('dd-tts');await c.put('/x-test.mp3',new Response('소리'));return 1})()`
const KEPT = `(async()=>{const v=await new Promise(r=>{const q=indexedDB.open('dd-test',1);q.onsuccess=()=>{const g=q.result.transaction('a').objectStore('a').get('k');g.onsuccess=()=>{q.result.close();r(g.result)}};q.onerror=()=>r(null)});return localStorage.getItem('dundeuni:ROOM:testkeep')==='스티커'&&v==='녹음'&&!!(await caches.match('/x-test.mp3'))})()`
const VER = `window.__ddVer||(document.getElementById('root')?.children.length?'예전':'')`
async function start(room, first) {
  const s = await site(first), b = await openBrowser()
  let loads = 0
  b.on((m) => { if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId && m.params.frame.url.startsWith('http')) loads++ })
  const url = s.url + room + '/#'
  await b.go(url + '/main', 1200)
  await b.ev(SETUP.replace("['hyeong']", `['${room}']`))
  await b.ev(`navigator.serviceWorker.ready.then(()=>new Promise(r=>{const f=()=>navigator.serviceWorker.controller?r(1):setTimeout(f,100);f()}))`)
  await b.ev(KEEP.replaceAll('ROOM', room)); await b.go(url + '/main', 900)
  const ver = async (want, ms) => { const t = Date.now(); let v = '', f = null; for (;;) { v = await b.ev(VER); if (v && !f && typeof v === 'string') f = v; if (v === want) return { ms: Date.now() - t, first: f }; if (Date.now() - t > ms) return { ms: null, first: f, v }; await sleep(60) } }
  return { s, b, url, ver, kept: () => b.ev(KEPT.replaceAll('ROOM', room)), loads: () => loads, zero: () => { loads = 0 }, end: () => { b.close(); s.close() } }
}
const back = `(()=>{Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));return 1})()`
const N = { hyeong: '형 방', dong: '동생 방' }
async function openNew(room) {
  const t = await start(room, A)
  await t.b.go('about:blank', 200); t.s.st.root = B; t.zero()
  void t.b.send('Page.navigate', { url: t.url + '/main' })
  const v = await t.ver('verB', 15000)
  /* 뒤에서 새 파일을 다 받아 자리 잡을 때까지 */
  for (let i = 0; i < 60 && !/verB/.test(String(await t.b.ev(`sessionStorage.getItem('dd-updated')`))); i++) await sleep(500)
  await sleep(3000)
  line(v.first === 'verB', `${N[room]} 주소로 열기: 처음 보인 것 ${v.first} (${v.ms}ms)`)
  line(t.loads() === 2 && (await t.kept()) === true, `${N[room]} 저절로 새로고침 ${t.loads() - 1}번 · 기록·녹음·소리 캐시 그대로`)
  t.s.st.off = true
  await t.b.go(t.url + '/main', 3500)
  line((await t.b.ev(VER)) === 'verB', `${N[room]} 인터넷을 끊고 열기: ${await t.b.ev(VER)}`)
  t.end()
}
async function inGame(room) {
  const t = await start(room, A)
  await t.b.go(t.url + '/play/puzzle', 1500); t.s.st.root = B; t.zero()
  await t.b.ev(back); await sleep(12000)
  line((await t.b.ev(VER)) === 'verA' && t.loads() === 0, `${N[room]} 놀이 중: 새로고침 ${t.loads()}번, 그대로 ${await t.b.ev(VER)}`)
  await t.b.ev(`location.hash='#/main'`)
  const v = await t.ver('verB', 8000); await sleep(4000)
  line(v.ms != null && t.loads() === 1 && (await t.kept()) === true, `${N[room]} 메인으로 돌아옴: ${v.ms}ms 뒤 새 버전 · 새로고침 ${t.loads()}번 · 기록 그대로`)
  t.end()
}
async function resume(room) {
  const t = await start(room, A)
  t.s.st.root = B; t.zero(); await t.b.ev(back)
  const v = await t.ver('verB', 25000); await sleep(4000)
  line(v.ms != null && t.loads() === 1, `${N[room]} 메인에서 화면으로 돌아옴: ${v.ms}ms 뒤 새 버전 · 새로고침 ${t.loads()}번`)
  t.end()
}
async function broken(room) {
  const t = await start(room, A)
  await t.b.go('about:blank', 200); t.s.st.root = B; t.s.st.fail = (u) => /art\/clay\/friends\/.*webp$/.test(u) || /assets\/puzzle/.test(u); t.zero()
  await t.b.go(t.url + '/main', 200); const v = await t.ver('verB', 8000); await sleep(8000)
  line(v.ms != null && t.loads() <= 2, `${N[room]} 파일 몇 개를 못 받아도 새 버전으로 열림 · 되풀이 없음 (새로고침 ${t.loads() - 1}번)`)
  t.end()
  const w = await start(room, A)
  await w.b.go('about:blank', 200); w.s.st.root = B; w.s.st.wait = (u) => u.endsWith('index.html')
  void w.b.send('Page.navigate', { url: w.url + '/main' })
  const x = await w.ver('verA', 6000)
  line(x.ms != null && x.ms < 4500, `${N[room]} 인터넷이 아주 느림: 저장해 둔 화면이 ${x.ms}ms 에 열림`)
  w.end()
}
async function fromOld(room) {
  const t = await start(room, old)
  await t.b.go('about:blank', 200); t.s.st.root = B; t.zero()
  void t.b.send('Page.navigate', { url: t.url + '/main' })
  const v = await t.ver('verB', 40000); await sleep(3000)
  line(v.ms != null && (await t.kept()) === true, `${N[room]} 고치기 전 배포본 → 새 버전: 처음 ${v.first}, ${v.ms}ms 뒤 바뀜 · 새로고침 ${t.loads() - 1}번 · 기록 그대로`)
  t.end()
}
const lane = async (room) => { await openNew(room); await inGame(room) }
const lane2 = async (room) => { await resume(room); await broken(room); if (old) await fromOld(room) }
await Promise.all(['hyeong', 'dong'].flatMap((r) => [lane(r), lane2(r)]))
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:update 통과')
process.exit(bad ? 1 : 0)
