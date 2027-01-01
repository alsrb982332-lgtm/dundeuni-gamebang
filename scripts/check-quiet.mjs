/* 18차 12번: npm run check:quiet — 아무도 없을 때·밤에 저절로 소리가 나지 않는지 (두 방 모두, `-- dong` 이면 동생 방만)
   먼저 npm run build (dist/ 를 씀). 시간은 localStorage dundeuni:test:fast 배수로 빠르게 (60 = 1초가 1분, 600 = 1초가 10분)
   기록: window.__ddAudio (목소리 시작 'vs') · window.__ddQuiet (문지기 기록: 저절로 나온 말이 났나/막혔나) */
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const only = process.argv.find((x) => x === 'hyeong' || x === 'dong')
/* 21차: 장면마다 창을 따로 띄워 동시에 (시간의 대부분이 기다림) — 1 켜 둔 채 · 2 놀이 도중 · 3 화면 끔 · 4 새벽·두 군데 · 5 쉬는 시간 · 창 하나만 100번은 d0~d4 가 20번씩 */
const part = process.argv.find((x) => /^part=/.test(x))?.slice(5)
if (!part) {
  const run = (r, p) => new Promise((res) => { let s = ''; const c = spawn(process.execPath, ['scripts/check-quiet.mjs', r, 'part=' + p]); c.stdout.on('data', (d) => (s += d)); c.stderr.on('data', (d) => (s += d)); c.on('close', (code) => { console.log(s.trim()); res(code ? 1 : 0) }) })
  const rooms = only ? [only] : ['hyeong', 'dong']
  let bad = (await Promise.all(rooms.flatMap((r) => ['1', '2', '3', '4', '5'].map((p) => run(r, p))))).reduce((a, x) => a + x, 0)
  if (rooms.includes('hyeong')) bad += (await Promise.all([0, 1, 2, 3, 4].map((k) => run('hyeong', 'd' + k)))).reduce((a, x) => a + x, 0)
  console.log(bad ? '\n✗ check:quiet 확인할 것 ' + bad : '\n✓ check:quiet 통과')
  process.exit(bad ? 1 : 0)
}
const ROOM = only
const NAME = ROOM === 'dong' ? '동생 방' : '형 방'
const GAME = ROOM === 'dong' ? '/play/baby-words' : '/play/num-think'
const srv = await serveDist()
const base = srv.url + ROOM + '/'
const b = await openBrowser()
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__ddAudio=[];window.__ddQuiet=[];
  (()=>{let v='visible';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});Object.defineProperty(document,'hidden',{configurable:true,get:()=>v!=='visible'});
  window.__setVis=(x)=>{v=x;document.dispatchEvent(new Event('visibilitychange'))}})()` })

const rows = []
let bad = 0
const ok = (name, pass, note) => { rows.push([name, pass ? '통과' : '실패', note]); if (!pass) bad++ }
const voices = async () => JSON.parse((await b.ev('JSON.stringify(window.__ddAudio)')) || '[]').filter(([k]) => k === 'vs')
const qlog = async () => JSON.parse((await b.ev('JSON.stringify(window.__ddQuiet)')) || '[]')
const now = () => b.ev('performance.now()')
/* 누를 것이 없는 빈 곳 (화면 맨 위 가운데 띠) — 누르면 「자리에 있음」만 되고 소리는 안 남 */
const blank = async () => { await b.tap(400, 8) }
async function open(path, { fast = 1, clock = '', wait = 2600 } = {}) {
  await b.go(base + '#/main', 1500)
  await b.ev(SETUP)
  await b.ev(`(()=>{localStorage.setItem('dundeuni:test:fast','${fast}');${clock ? `localStorage.setItem('dundeuni:test:clock','${clock}')` : `localStorage.removeItem('dundeuni:test:clock')`};
    const k='dundeuni:${ROOM}:roomSettings';const v=JSON.parse(localStorage.getItem(k)||'{}');v.restReminder=true;v.dailyLimitMin=0;localStorage.setItem(k,JSON.stringify(v));
    localStorage.removeItem('dundeuni:${ROOM}:playtime');return 1})()`)
  await b.go(base + '#' + path, wait)
  await blank()
  await sleep(300)
}

try {
  /* 1·2. 켜 둔 채(메인·놀이 도중) 8시간 안 누름 — 600배: 5분 = 0.5초, 8시간 = 48초 */
  for (const [label, path] of [['앱을 켜 둔 채 8시간 안 누름', '/main'], ['놀이 도중 두고 감 (8시간)', GAME]].filter((_, i) => part === String(i + 1))) {
    await open(path, { fast: 600, clock: '2026-12-27T14:00:00' })
    const t0 = await now()
    await sleep(48000)
    const late = (await voices()).filter(([, t]) => t > t0 + 1500)
    const pt = JSON.parse((await b.ev(`localStorage.getItem('dundeuni:${ROOM}:playtime')`)) || '{}')
    ok(label, late.length === 0 && (pt.streakSec ?? 0) < 600, `5분 뒤 목소리 ${late.length}번 · 연속 시간 ${Math.round((pt.streakSec ?? 0) / 60)}분`)
  }
  /* 3. 화면을 끄고 8시간 뒤 다시 켬 → 누르기 전까지 0번 (메인으로 저절로 돌아가 인사가 나올 자리에서) */
  let t0, n
  if (part === '3') {
  await open(GAME, { fast: 600, clock: '2026-12-27T14:00:00' })
  await b.ev(`window.__setVis('hidden')`)
  await sleep(48000)
  await b.ev(`window.__setVis('visible')`)
  t0 = await now()
  await b.ev(`location.hash='#/main'`)
  await sleep(4000)
  n = (await voices()).filter(([, t]) => t > t0).length
  ok('화면을 끄고 8시간 뒤 다시 켬', n === 0, `누르기 전 목소리 ${n}번`)
  }
  if (part === '4') {
  /* 4. 새벽 3시에 화면만 켜짐 */
  await open('/main', { fast: 1, clock: '2026-12-27T03:00:00' })
  await b.ev(`window.__setVis('hidden')`)
  await sleep(500)
  await b.ev(`window.__setVis('visible')`)
  t0 = await now()
  await b.ev(`location.hash='#/play/heart-hub'`)
  await sleep(1500)
  await b.ev(`location.hash='#/main'`)
  await sleep(4000)
  n = (await voices()).filter(([, t]) => t > t0).length
  ok('새벽 3시에 화면만 켜짐', n === 0, `목소리 ${n}번`)
  }
  /* 5·6. 놀고 있는데 쉬지 않고 10분 — 60배: 1초 = 1분. 빈 곳을 1초마다 눌러 「노는 중」 */
  for (const [label, clock, night] of [['낮에 쉬지 않고 10분 놈', '2026-12-27T14:00:00', false], ['밤 10시 30분에 놀고 있음', '2026-12-27T22:30:00', true]].filter(() => part === '5')) {
    await open(GAME, { fast: 60, clock })
    for (let i = 0; i < 14; i++) { await blank(); await sleep(1000) }
    const rest = (await qlog()).filter((e) => e.why === 'rest' && !/다시 놀|잘 쉬었/.test(e.text))
    const shown = await b.ev(`!!document.querySelector('[aria-label="쉬는 시간"]')`)
    if (!night) ok(label, rest.filter((e) => e.played).length === 1 && shown, `쉬는 시간 화면 ${shown ? '나옴' : '안 나옴'} · 쉬는 시간 말 ${rest.filter((e) => e.played).length}번`)
    else {
      /* 누른 소리는 남: 쉬는 시간을 끄고 메인에서 카드를 눌러 봄 (쉬는 창이 떠 있으면 놀이 말은 창이 걷힐 때까지 기다리는 것이 맞음) */
      await b.ev(`(()=>{const k='dundeuni:${ROOM}:roomSettings',v=JSON.parse(localStorage.getItem(k));v.restReminder=false;localStorage.setItem(k,JSON.stringify(v));location.hash='#/main'})()`); await sleep(1500)
      await b.ev(`(()=>{const k='dundeuni:${ROOM}:roomSettings',v=JSON.parse(localStorage.getItem(k));v.restReminder=false;localStorage.setItem(k,JSON.stringify(v));location.reload()})()`); await sleep(3000); await blank(); await sleep(400)
      const card = await b.ev(`(()=>{const e=[...document.querySelectorAll('button,[role=button]')].map(x=>x.getBoundingClientRect()).find(r=>r.width>200&&r.height>150&&r.y>300);return e?[e.x+e.width/2,e.y+e.height/2]:null})()`)
      const t1 = await now()
      if (card) await b.tap(card[0], card[1])
      await sleep(2500)
      const pressed = (await voices()).filter(([, t]) => t > t1).length
      ok(label, shown && rest.filter((e) => e.played).length === 0 && pressed > 0, `쉬는 시간 화면 ${shown ? '나옴' : '안 나옴'}(그림만) · 쉬는 시간 말 ${rest.filter((e) => e.played).length}번 · 누른 소리 ${pressed}번`)
    }
  }
  /* 7. 두 군데 열어 둠 — 다른 창에서 누름(공유 저장소 신호) → 이 창은 말하지 않음 */
  if (part === '4') {
  await open(GAME, { fast: 60, clock: '2026-12-27T14:00:00' })
  for (let i = 0; i < 3; i++) { await blank(); await sleep(1000) }
  await b.ev(`(()=>{const v='other|'+Date.now();localStorage.setItem('dundeuni:presence',v);window.dispatchEvent(new StorageEvent('storage',{key:'dundeuni:presence',newValue:v}));return 1})()`)
  t0 = await now()
  await sleep(14000)
  n = (await voices()).filter(([, t]) => t > t0).length
  ok('두 군데 열어 둠 (다른 곳에서 누름)', n === 0, `이 창 목소리 ${n}번`)
  }
  /* 5번: 창은 하나만 · 저절로 반복 0 (형 방 배움 질문) — 놀이 드나들기 + 큰 축하 두 번 연달아(빠르게 두 번) 100번 */
  if (ROOM === 'hyeong' && part[0] === 'd') {
    await open('/main', { fast: 1, clock: '2026-12-27T14:00:00' })
    await b.ev('window.__ddPopMount=0')
    let maxDlg = 0, pops = 0, mounts = 0, laterMs = 0
    for (let i = 0; i < 20; i++) {
      await b.go(base + '#/play/' + (i % 2 ? 'maeum-nalssi' : 'banjjak-habits'), 1300) /* 놀이 드나들기 (주소만 바꾸면 뒤로 가기 지킴이가 메인으로 보냄) */
      await blank()
      await b.ev('window.__ddPopMount=0')
      await b.ev(`(()=>{for(let k=0;k<4;k++)window.dispatchEvent(new CustomEvent('dd:praise',{detail:{big:true}}));return 1})()`)
      await sleep(3100)
      const d = await b.ev(`document.querySelectorAll('[role=dialog]').length`)
      maxDlg = Math.max(maxDlg, d)
      if (d) {
        pops++; const m0 = await b.ev('window.__ddPopMount'); await sleep(2200); mounts += (await b.ev('window.__ddPopMount')) - m0
        /* 「나중에」 → 창이 0.15초 안에 닫힘 (그날은 그 놀이에서 다시 안 물으므로 마지막 몇 번만) */
        const lat = await b.ev(`(async()=>{const el=[...document.querySelectorAll('[role=dialog] button')].find(x=>x.textContent.includes('나중에'));if(!el)return -1;const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`)
        if (Array.isArray(lat) && i >= 19) { const t1 = Date.now(); await b.tap(lat[0], lat[1]); let gone = false; for (let k = 0; k < 10 && !gone; k++) { gone = !(await b.ev(`document.querySelectorAll('[role=dialog]').length`)); if (!gone) await sleep(20) } laterMs = Math.max(laterMs, Date.now() - t1) }
      }
    }
    ok('창 하나만 · 저절로 반복 0 (20번 × 다섯 창)', maxDlg <= 1 && mounts === 0 && pops > 0 && laterMs < 400, `한꺼번에 뜬 창 최대 ${maxDlg}개 · 배움 질문 ${pops}번 · 뜬 뒤 다시 뜬 것 ${mounts}번 · 「나중에」 → 닫힘 ${laterMs}ms(검사 도구 왕복 포함)`)
  }
} finally {
  await b.close?.()
  srv.close?.()
}
console.log(`\n[check:quiet] ${NAME}`)
for (const [a, r, c] of rows) console.log(` ${r === '통과' ? '✅' : '❌'} ${a} — ${c}`)
process.exit(bad ? 1 : 0)
