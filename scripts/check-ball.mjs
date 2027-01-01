/* 26번 6장: 간식 로봇단 놀이 점검 — npm run check:ball  (앞에 check:bots 의 빌드를 다시 만듦)
   node scripts/check-ball.mjs [놀이·로봇 글자…] [--shots <폴더>]
   놀이 4개 + 임무 10개 × 단계 4개(동생 방 0단계)를 실제로 끝까지 눌러 봄 (규칙만 여러 판 보는 것은 rounds.test.ts)
   — 멈춤 0 · 목소리 겹침 0 · 정답 없는 문제 0 · 소리 없는 말 0 · 화면 밖·작은 버튼 0. 한 판씩은 마구 누르기 10초로 시작 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const args = process.argv.slice(2), shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : ''
if (shots) fs.mkdirSync(shots, { recursive: true })
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const IDS = ['mango', 'kiwi', 'berry', 'waffle', 'cherry', 'cookie', 'melon', 'grape', 'mint', 'pudding']
const jobs = []
for (const st of [1, 2, 3, 4]) { for (const [p, id] of [['catch', 'kiwi'], ['goal', 'melon'], ['basket', 'waffle'], ['bowling', 'mango']]) jobs.push(['hyeong', p, id, st]); for (const id of IDS) jobs.push(['hyeong', 'rescue', id, st]) }
for (const [p, id] of [['catch', 'grape'], ['basket', 'pudding'], ...IDS.map((i) => ['rescue', i])]) jobs.push(['dong', p, id, 0])
jobs.unshift(['hyeong', 'session', '0', 1], ['hyeong', 'session', '1', 1], ['hyeong', 'session', 'ride', 1], ['dong', 'session', '0', 0], ['dong', 'session', '1', 0], ['dong', 'session', '2', 0]) /* 고르기부터 안녕까지 */
const list = args.length ? jobs.filter((j) => args.some((a) => j.join('-').includes(a))) : jobs
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), rows = []
/* 지금 눌러야 할 것 + 화면 살펴보기 */
const LOOK = `(()=>{const R=document.querySelector('[data-play][data-q]')||document.querySelector('[data-play]');if(document.querySelector('[data-end]')||(!R&&!document.querySelector('[data-snack]')&&/공놀이 끝/.test(document.body.innerText)))return {end:1};if(!R)return {};const baby=R.hasAttribute('data-baby'),min=baby?139:95,bad=[];
const el=[...R.querySelectorAll('button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled);const moving=document.documentElement.dataset.pace==='on'||R.hasAttribute('data-busy');
if(!moving)for(const e of el){const r=e.getBoundingClientRect();const t=e.getAttribute('aria-label');if(Math.min(e.offsetWidth,e.offsetHeight)<(e.hasAttribute('data-pin')?76:min))bad.push('작음 '+t+' '+e.offsetWidth+'x'+e.offsetHeight);if(!e.hasAttribute('data-catch')&&(r.left<-2||r.right>innerWidth+2||r.bottom>innerHeight+2||r.top<-2))bad.push('화면 밖 '+t)}
const box=(s)=>{const e=R.querySelector(s);return e&&e.getBoundingClientRect()};const a=box('[class*=_low]'),m=box('[class*=_mid]'),h=box('[class*=_head]');if(!moving&&a&&m){for(const c of R.querySelectorAll('[class*=_mid] > *')){const r=c.getBoundingClientRect();if(r.bottom>a.top+8)bad.push('가운데가 아래를 덮음 '+Math.round(r.bottom-a.top));if(r.top<h.bottom-8)bad.push('가운데가 위를 덮음 '+Math.round(h.bottom-r.top));if(r.right>innerWidth+2||r.left<-2)bad.push('가운데가 옆으로 넘침')}}
const ask=box('[class*=_ask]');if(ask&&(ask.left<0||ask.right>innerWidth))bad.push('문제 글자 넘침');
for(const c of R.querySelectorAll('.dd-listen')){const l=c.getBoundingClientRect();if(ask&&ask.right>l.left+4&&ask.top<l.bottom-4)bad.push('듣기 버튼이 문제를 가림')}
const ok=el.filter(e=>e.hasAttribute('data-ok')||(e.hasAttribute('data-catch')&&R.hasAttribute('data-wait')));const P=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};const it=el.filter(e=>e.hasAttribute('data-v')||e.hasAttribute('data-catch'));
const mb=box('[class*=_bot]'),kind=R.querySelector('[data-drag]')?.dataset.drag,src=R.querySelector('[data-src]');const T=e=>{const p=P(e),k=e.dataset.drag;return !k?null:k==='aim'?[P(src),p]:k==='to'?[p,[m.left+m.width/2,m.top+m.height/2]]:k==='up'?[p,[p[0],Math.max(20,p[1]-230)]]:[p,[p[0]+150,p[1]-110]]};
return {play:R.dataset.play,q:R.dataset.q,at:R.dataset.at,kind,okD:ok.map(T),noD:it.filter(e=>!e.hasAttribute('data-ok')&&!e.hasAttribute('data-catch')).map(T),fly:R.dataset.play==='catch',moving,ok:ok.map(P),all:it.map(P),no:it.filter(e=>!e.hasAttribute('data-ok')&&!e.hasAttribute('data-catch')).map(P),opts:it.length,bad,pace:document.documentElement.dataset.pace==='on',title:R.querySelector('[class*=_title]')?.textContent}})()`
/* 겹침: 게임방 소리 기록(window.__ddAudio — check:audio 와 같은 것)의 시작·끝을 시간순으로 */
const overlap = (log) => { let n = 0, max = 0; for (const [, d] of log.filter(([k]) => k !== 'vx').map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])) { n = Math.max(0, n + d); max = Math.max(max, n) } return max }
async function run(b, [room, play, id, st], n) {
  const url = `${srv.url}${room}/#/dev/snackbots-run-${play}-${id}-${st}`, name = `${room === 'dong' ? '동생' : '형'} ${play} ${id} ${st}`, why = new Set()
  b.errs.length = 0
  if (b.land !== n % 2) { b.land = n % 2; await b.send('Emulation.setDeviceMetricsOverride', { width: b.land ? 1280 : 800, height: b.land ? 800 : 1280, deviceScaleFactor: 1, mobile: true }) }
  if (play !== 'session') await b.go(url, 600)
  if (play === 'session') {
    const pt = async (sel) => { for (let k = 0; k < 60; k++) { const p = await b.ev(`(()=>{const e=${sel};if(!e||!e.getClientRects().length)return 0;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); if (Array.isArray(p)) { await b.tap(...p); await sleep(900); return true } await sleep(100) } why.add('버튼 없음 ' + sel.slice(0, 60)) }
    await b.go(`${srv.url}${room}/#/play/${room === 'dong' ? 'baby-nums' : 'num-think'}`, 1200)
    if (room === 'hyeong') await pt(`document.querySelector('[data-g=num]')`)
    await pt(`[...document.querySelectorAll('button')].find(e=>/로봇 공놀이/.test(e.textContent))`); await sleep(1600)
    if (shots) { const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${shots}/${name.replace(/ /g, '-')}-고르기.jpg`, Buffer.from(p.result.data, 'base64')) }
    await pt(id === 'ride' ? `document.querySelector('[data-ride]')` : `document.querySelectorAll('button[data-bot]')[${id}]`)
  }
  const t0 = Date.now(); const tried = new Set(); let drags = 0, last = Date.now(), prev = '', taps = 0, wrongs = 0, shotN = 0, seenP = false, end = false
  const mash = play !== 'session' && n % 4 === 0 ? 10000 : 0, W = b.land ? 1280 : 800, H = b.land ? 800 : 1280
  for (;;) {
    const v = await b.ev(LOOK)
    if (v?.end) { end = true; break }
    if (Date.now() - last > 20000) { why.add('멈춤 ' + JSON.stringify(v).slice(0, 160)); break }
    if (Date.now() - t0 > 300000) { why.add('너무 김'); break }
    const sig = v?.q + '|' + v?.at + '|' + v?.ok?.length + '|' + v?.title; if (sig !== prev) { prev = sig; last = Date.now() }
    for (const x of v?.bad ?? []) why.add((b.land ? '가로 ' : '세로 ') + x)
    if (shots && v?.q && shotN < 2 && !v.moving && v.all.length && Date.now() - t0 > (shotN ? 9000 : 1500)) { const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }); fs.writeFileSync(`${shots}/${name.replace(/ /g, '-')}-${++shotN}.jpg`, Buffer.from(p.result.data, 'base64')) }
    if (shots && v?.play === 'power' && +v.q >= 6 && !seenP) { seenP = true; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }); fs.writeFileSync(`${shots}/${name.replace(/ /g, '-')}-변신.jpg`, Buffer.from(p.result.data, 'base64')) }
    if (Date.now() - t0 < mash) { const p = Math.random() < 0.4 || !v?.all?.length ? [Math.random() * W, H * 0.25 + Math.random() * H * 0.7] : v.all[Math.floor(Math.random() * v.all.length)]; await b.tap(...p); taps++; await sleep(60); continue }
    if (!v?.q || v.pace || v.moving) { await sleep(60); continue }
    if (!v.ok.length) { if (!v.fly) { await sleep(300); const w = await b.ev(LOOK); if (w && !w.end && !w.moving && !w.pace && w.q === v.q && w.opts && !w.ok.length) why.add('정답 없음 ' + w.title) } else await sleep(60); continue }
    const bad = wrongs < 3 && v.no.length && Math.random() < 0.3; if (bad) wrongs++
    const p = bad ? v.no[0] : v.ok[0], d = bad ? v.noD[0] : v.okD[0]
    /* 끌기 차례: 처음 한 번은 눌러만 봐서 넘어가지 않는지 봄 → 그다음 진짜로 끔 */
    if (d && !tried.has(v.q) && tried.size < 2) { tried.add(v.q); await b.tap(...p); await sleep(700); const w = await b.ev(LOOK); if (w && !w.end && w.q === v.q && w.ok.length < v.ok.length && !w.moving) why.add('누르기만 했는데 넘어감'); else if (w?.q !== v.q) why.add('누르기만 했는데 다음 문제로'); continue }
    if (d) { await b.drag(...d); drags++ } else await b.tap(...p)
    taps++; await sleep(d ? 650 : 120)
  }
  const spy = overlap(JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')), heard = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem('dundeuni:heard')||'{}'))`)
  if (spy > 1) why.add('목소리 겹침 ' + spy)
  if (b.errs.length) why.add(b.errs[0])
  if (heard && heard.length > 4) { why.add('소리 없는 말 ' + heard.slice(0, 200)); await b.ev(`localStorage.removeItem('dundeuni:heard')`) }
  rows.push({ 놀이: name, 화면: b.land ? '가로' : '세로', 끝: end ? ((Date.now() - t0) / 1000).toFixed(0) + '초' : '✗', 누름: taps, 끌기: drags, 겹침: spy, 결과: why.size ? '✗ ' + [...why].slice(0, 3).join(' / ') : '통과' })
}
let at = 0
const lane = async () => {
  const b = await openBrowser(); b.errs = []; b.land = -1
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[]' })
  await b.go(srv.url + 'hyeong/#/main', 1200); await b.ev(SETUP)
  while (at < list.length) { const n = at++; await run(b, list[n], n) }
  b.close()
}
await Promise.all(Array.from({ length: Math.min(6, list.length) }, lane))
srv.close(); rows.sort((a, c) => a.놀이.localeCompare(c.놀이)); console.table(rows)
const bad = rows.filter((r) => r.결과 !== '통과').length
console.log(bad ? `\n✗ check:ball — ${bad}곳` : `\n✓ check:ball 통과 (${rows.length}판)`); process.exit(bad ? 1 : 0)
