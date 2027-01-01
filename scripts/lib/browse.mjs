/* 14차: 검사용 헤드리스 브라우저 (PC 의 Edge 또는 Chrome — 설치된 것을 씀, 새로 받지 않음)
   check-perf.mjs · check-audio.mjs 가 같이 씀. dist/ 를 작은 서버로 띄우고 CDP 로 조종 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import http from 'node:http'
import { spawn } from 'node:child_process'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean)

/** dist/ 를 /dundeuni-gamebang/ 아래로 서비스 (vite base 와 같게) */
export function serveDist(root = 'dist', base = '/dundeuni-gamebang/', extra = '') {
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' }
  const reqs = []
  const srv = http.createServer((q, s) => {
    let u = decodeURIComponent(q.url.split('?')[0])
    reqs.push({ at: Date.now(), url: u })
    if (!u.startsWith(base)) { s.writeHead(404); return s.end() }
    u = u.slice(base.length)
    if (u.endsWith('__blank.html')) { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><title>-</title>') }
    let f = path.join(root, u)
    if (!u || u.endsWith('/')) f = path.join(f, 'index.html')
    if (extra && !fs.existsSync(f)) f = path.join(extra, u)
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end() }
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(s)
  })
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${srv.address().port}${base}`, reqs, close: () => srv.close() })))
}

export async function openBrowser({ w = 800, h = 1280, args = [] } = {}) {
  const exe = BROWSERS.find((p) => fs.existsSync(p))
  if (!exe) throw new Error('Edge/Chrome 을 찾지 못했어요 (CHROME 환경변수로 경로를 줄 수 있어요)')
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ddchk-'))
  const p = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', '--host-resolver-rules=MAP localhost:8790 127.0.0.1:9' /* 부모가 켜 둔 진짜 버디를 검사가 누르지 않게 */, '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${prof}`, '--remote-debugging-port=0', ...args, 'about:blank'], { stdio: 'ignore' })
  /* 21차: 통로 번호는 브라우저가 빈 것을 고르고 프로필 폴더에 적어 줌 (무작위로 고르면 동시에 여럿 띄울 때 부딪쳐 멈췄음) */
  let port = 0
  for (let i = 0; i < 150 && !port; i++) { try { port = +fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0] } catch { /* 기다림 */ } if (!port) await sleep(100) }
  if (!port) { p.kill(); throw new Error('브라우저가 켜지지 않았어요') }
  let list
  for (let i = 0; i < 200; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.some((t) => t.type === 'page')) break } catch { /* 기다림 */ } await sleep(200) }
  const target = list?.find((t) => t.type === 'page')
  if (!target) { p.kill(); throw new Error('브라우저 화면이 열리지 않았어요 (컴퓨터가 바쁨)') }
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let id = 0
  const pend = new Map()
  const listeners = []
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } else if (m.method) for (const f of listeners) f(m)
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  /* 28번 의뢰서: 밤에 검사하면 조용한 시간·잘 시간에 걸려 「말이 없음」으로 나옴 → 저녁 7시~아침 8시에는 앱의 시계를 같은 날 오후 3시로 */
  const hour = new Date().getHours()
  if (hour >= 19 || hour < 8) { const off = new Date().setHours(15, 0, 0, 0) - Date.now(); await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const R=Date;class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+(${off}))}static now(){return R.now()+(${off})}}window.Date=D})()` }) }
  /* 23번 의뢰서: 마음일기는 숨어 있음 → 주소에 maeum-ilgi 가 있을 때만 켜고 엶 (다른 화면은 숨긴 그대로).
     ILGI=on 이면 늘 켠 채 · 저장소에 dundeuni:test:ilgi 가 있으면 건드리지 않음 (check-bed 가 직접 바꿈) */
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{try{if(localStorage.getItem('dundeuni:test:ilgi'))return;const m=/\\/(hyeong|dong)\\//.exec(location.pathname);if(!m||window!==top)return;const k='dundeuni:'+m[1]+':roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');const on=${process.env.ILGI === 'on'}||location.hash.includes('maeum-ilgi');if(on===!!v.ilgiShow)return;if(on)v.ilgiShow=true;else delete v.ilgiShow;localStorage.setItem(k,JSON.stringify(v))}catch{}})()` })
  /* 28번 의뢰서: 형 방 공룡나라도 숨어 있음 → 주소에 /play/dino 가 있을 때만 켜고 엶 (저장소에 dundeuni:test:dino 가 있으면 건드리지 않음) */
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{try{if(localStorage.getItem('dundeuni:test:dino')||window!==top||!/\\/hyeong\\//.test(location.pathname))return;const k='dundeuni:hyeong:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}'),on=location.hash.includes('/play/dino');if(on===!!v.dinoShow)return;if(on)v.dinoShow=true;else delete v.dinoShow;localStorage.setItem(k,JSON.stringify(v))}catch{}})()` })
  const ev = async (js) => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description }
  const go = async (url, wait = 2500) => { await send('Page.navigate', { url: 'about:blank' }); await sleep(80); await send('Page.navigate', { url }); await sleep(wait) }
  const tap = async (x, y) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  /** 끌기: a 에서 b 로 (손가락을 조금씩 옮김) */
  const drag = async (a, b, steps = 6) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1] }] })
    for (let i = 1; i <= steps; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a[0] + (b[0] - a[0]) * i / steps, y: a[1] + (b[1] - a[1]) * i / steps }] }); await sleep(16) }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const close = () => { try { ws.close() } catch { /* 무시 */ } p.once('exit', () => { try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* 잠김 */ } }); p.kill() }
  return { send, ev, go, tap, drag, close, on: (f) => listeners.push(f) }
}

/** 형 방에서 검사할 화면 (게임마다 주소) */
export const HYEONG_SCREENS = ['/main', '/play/today-learn', '/play/hangul-town', '/play/num-think', '/play/english-town', '/play/playground', '/play/hyeonga-rang', '/play/heart-hub', '/play/storybook', '/play/maeum-ilgi', '/play/dino', '/play/trace', '/play/sound-quiz', '/play/sangsang-dohwaji', '/play/monster-maker', '/play/puzzle', '/play/maeum-nalssi', '/play/banjjak-habits', '/play/buddy-talk', '/mydino']

/** 동생 방에서 검사할 화면 (17차) */
export const DONG_SCREENS = ['/main', '/play/play-path', '/play/dino', '/play/baby-words', '/play/baby-nums', '/play/baby-imagine', '/play/sound-quiz', '/play/heart-hub', '/play/storybook', '/play/maeum-ilgi', '/play/monster-maker', '/play/sangsang-dohwaji', '/play/puzzle', '/play/trace', '/play/dance-party', '/play/maeum-nalssi', '/play/banjjak-habits', '/mydino']
/** 검사할 방: 명령 끝에 dong 을 주면 동생 방, 없으면 형 방 (두 방 모두 = scripts/check-rooms.mjs) */
export const ROOM_ARG = process.argv.includes('dong') ? 'dong' : 'hyeong'
export const ROOM_NAME = ROOM_ARG === 'dong' ? '동생 방' : '형 방'
export const SCREENS = ROOM_ARG === 'dong' ? DONG_SCREENS : HYEONG_SCREENS

/** 처음 열 때: 쓰기 미션·첫 안내·10분 쉬는 화면(22차)·늦게 나오는 집 버튼(homeSec)이 놀이를 막지 않게 */
export const SETUP = `(()=>{for(const r of ['hyeong','dong']){const k='dundeuni:'+r+':roomSettings';const v=JSON.parse(localStorage.getItem(k)||'{}');v.writeFirst=false;v.restReminder=false;v.homeSec=0;localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('dundeuni:'+r+':writeFirstOn2','1');localStorage.setItem('dundeuni:'+r+':mission13','1')};return 1})()`
