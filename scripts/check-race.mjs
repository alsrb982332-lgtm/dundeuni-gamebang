/* 27번 8장: 동물 달리기 점검 — npm run check:race [-- 글자…] [--shots <폴더>]
   30마리 × 두 방 + 이어달리기를 시상대까지 자동으로 (달리는 시간만 6배 빠르게, 말은 진짜 빠르기)
   — 멈춤 0 · 문 건너뛰기 0 · 목소리 겹침 0 · 소리 없는 말 0 · 화면 밖·작은 카드 0 · 오류 0. 세 판에 한 번은 0.1초마다 마구 누름 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const args = process.argv.slice(2), shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : ''
if (shots) fs.mkdirSync(shots, { recursive: true })
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const A = JSON.parse(fs.readFileSync('src/games/animal-race/data.json', 'utf8')).animals, by = (t) => A.filter((a) => a.track === t).map((a) => a.id)
const jobs = []
for (const room of ['dong'] /* 31번: 형 방은 점수로 이기는 이어달리기(Relay.tsx)로 바뀌어 여기서 안 봄 */) { jobs.push([room, 'menu', 'land'], [room, 'menu', 'relay']); for (const a of A) jobs.push([room, 'one', a.id]); for (const k of room === 'dong' ? [3] : [2, 6]) jobs.push([room, 'relay', [by('land')[k], by('sea')[k], by('sky')[k]].join('-')]) }
const list = args.length ? jobs.filter((j) => args.some((a) => j.join('-').includes(a))) : jobs
const SIZES = [[800, 1280], [1280, 800], [800, 1180], [1280, 700]]
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), rows = []
const LOOK = `(()=>{const R=document.querySelector('[data-race]'),S=document.querySelector('[data-step]');if(!R&&!S)return {};const bad=[],min=(R||S).hasAttribute('data-baby')?139:95;
const TALK=()=>{const l=(window.__ddAudio||[]).filter(a=>a[0]!=='vx').at(-1);return !!l&&l[0]==='vs'||!!window.__raceTalk?.()}; /* 두 마디 사이의 틈도 말하는 중 */
const P=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},V=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
const moving=document.querySelector('[data-swap]');
const B=[...(R||S).querySelectorAll('button')].filter(V);if(!moving)for(const e of B){const r=e.getBoundingClientRect(),h=e.hasAttribute('data-v')?139:min,t=e.getAttribute('aria-label');if(Math.min(e.offsetWidth,e.offsetHeight)<h)bad.push('작음 '+t+' '+e.offsetWidth+'x'+e.offsetHeight);if(r.left<-3||r.right>innerWidth+3||r.top<-3||r.bottom>innerHeight+3)bad.push('화면 밖 '+t)}
const L=document.querySelector('.dd-listen'),lr=L&&L.getBoundingClientRect(),hit=(a,b)=>a&&b&&a.left<b.right-4&&b.left<a.right-4&&a.top<b.bottom-4&&b.top<a.bottom-4;
if(!moving)for(const s of ['[class*=_ask]','[class*=_bar]','button[data-pal]','[data-course]','[data-v]'])for(const e of (R||S).querySelectorAll(s))if(hit(lr,e.getBoundingClientRect()))bad.push('듣기 버튼이 가림 '+s);
for(const e of document.querySelectorAll('.dd-bigword span'))if(hit(lr,e.getBoundingClientRect()))bad.push('듣기 버튼이 큰 글자를 가림');
for(const e of (R||S).querySelectorAll('[class*=_ask] , [data-v], button[data-pal], [data-course]')){if(e.scrollWidth>e.clientWidth+6&&!e.querySelector('[data-palhost]'))bad.push('넘침 '+(e.dataset.v||e.textContent.slice(0,12))+' '+e.scrollWidth+'>'+e.clientWidth)}
if(R){const r=window.__race,ok=R.querySelector('[data-ok]'),tap=R.querySelector('[data-tap]');return {race:1,swap:!!moving,gate:+R.dataset.gate,mode:r&&r.mode,help:!!R.querySelector('[data-count]'),talk:TALK(),kind:R.querySelector('[data-kind]')?.dataset.kind,ok:ok&&P(ok),no:[...R.querySelectorAll('[data-v]:not([data-ok]):not([data-off])')].map(P),n:R.querySelectorAll('[data-v]').length,oks:R.querySelectorAll('[data-ok]').length,tap:tap&&P(tap),x:r&&r.me.x,pace:document.documentElement.dataset.pace==='on',bad}}
const q=s=>{const e=S.querySelector(s);return e&&V(e)&&!e.disabled?P(e):null};
return {step:S.dataset.step,sel:(S.dataset.t||'')+(S.querySelector('[data-sel]')?.dataset.pal||''),talk:TALK(),order:S.dataset.order,bad,pace:document.documentElement.dataset.pace==='on',ok:q('[data-ok]'),go:q('[data-go]'),again:q('[data-again]'),pals:[...S.querySelectorAll('button[data-pal]')].map(P),land:q('[data-course=land]'),relay:q('[data-course=relay]'),fresh:[...S.querySelectorAll('button[data-pal]:not([data-got])')].map(P),got:S.querySelectorAll('[data-got]').length}})()`
const overlap = (log) => { let n = 0, max = 0; for (const [, d] of log.filter(([k]) => k !== 'vx').map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])) { n = Math.max(0, n + d); max = Math.max(max, n) } return max }
async function run(b, [room, kind, id], n) {
  const why = new Set(), size = SIZES[n % 4], name = `${room === 'dong' ? '동생' : '형'} ${id}`, mash = n % 3 === 2
  b.errs.length = 0
  await b.send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: true })
  /* 영어·수 단계를 1~4 로 돌려 봄 */
  await b.ev(`localStorage.setItem('dundeuni:test:race','${(n % 4) + 1}')`)
  await b.go(`${srv.url}${room}/#/dev/race${kind === 'menu' ? '' : '-' + id}`, 500)
  const snap = async (t) => { if (!shots || seen.has(t)) return; seen.add(t); const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${shots}/${name.replace(/ /g, '-')}-${size[0] > size[1] ? '가로' : '세로'}-${t}.jpg`, Buffer.from(p.result.data, 'base64')) }
  const seen = new Set(), t0 = Date.now(), gates = []; let last = Date.now(), prev = '', wrong = 0, end = false, taps = 0, order = ''
  for (;;) {
    const v = await b.ev(LOOK)
    if (typeof v === 'string') { why.add(v.slice(0, 120)); break }
    const sig = [v?.step, v?.gate, v?.mode, v?.n, v?.tap && 1, v?.got, v?.sel, v?.no?.length, v?.x?.toFixed(0)].join('|'); if (sig !== prev) { prev = sig; last = Date.now() }
    if (Date.now() - last > 15000) { why.add('멈춤 ' + sig); await snap('멈춤'); break }
    for (const x of v?.bad ?? []) { why.add(size.join('x') + ' ' + x); await snap('넘침') }
    if (v?.race) {
      if (v.swap) await snap('바통')
      if (gates.at(-1) !== v.gate) { if (v.gate !== (gates.at(-1) ?? -1) + 1) why.add(`문 건너뜀 ${gates.at(-1)}→${v.gate}`); gates.push(v.gate) }
      if (v.n && v.n !== 4) why.add('보기 ' + v.n + '개')
      if (v.mode === 'ask' && v.n === 4 && !v.pace) await snap('문제-' + v.kind + v.gate)
      if (v.mode === 'ask' && v.help && !v.pace) await snap('도움')
      if (v.mode === 'run' && v.gate === 3) await snap('달리기'); if (v.mode === 'sprint') await snap('힘껏')
      if (mash) { await b.tap(Math.random() * size[0], size[1] * (0.3 + Math.random() * 0.65)); taps++; await sleep(40); continue }
      if (v.tap) { await b.tap(...v.tap); taps++; await sleep(120); continue }
      if (v.mode === 'run') { if (Math.random() < 0.2) await b.tap(size[0] / 2, size[1] * 0.3); await sleep(120); continue }
      if (v.ok && !v.pace && !v.talk) { const bad = wrong < 2 && v.no.length && Math.random() < 0.3; if (bad) wrong++; await b.tap(...(bad ? v.no[0] : v.ok)); taps++; await sleep(150); continue }
      await sleep(60); continue
    }
    if (v?.step === 'home') { if (v.talk) { await sleep(60); continue } await sleep(250); await snap('첫화면'); await b.tap(...v[id]); await sleep(700); continue }
    if (v?.step === 'pick') { if (v.go) { await snap('고르기'); await b.tap(...v.go); await sleep(700) } else if (!v.pace && !v.talk && v.pals.length) { await b.tap(...v.pals[1]); await sleep(250) } else await sleep(60); continue }
    if (v?.step === 'podium') {
      if (v.got && !order) order = v.order
      if (v.again && v.got >= v.pals.length) { await sleep(400); await snap('시상대'); end = true; break }
      if (v.pace || v.talk) { await sleep(60); continue }
      await b.tap(...(v.ok ?? v.fresh[0] ?? v.pals[0])); taps++; await sleep(200); continue
    }
    await sleep(60)
  }
  const spy = overlap(JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')), heard = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem('dundeuni:heard')||'{}'))`)
  /* 듣고 나서 누르는 판에서는 한 마디도 중간에 잘리지 않아야 함 (고르기 → 바로 출발 · 숫자를 빨리 누르기 포함) */
  const cut = await b.ev(`window.__ddAudio.filter(a=>a[0]==='vx').length`); if (!mash && cut) why.add('말이 잘림 ' + cut + '번')
  if (spy > 1) why.add('목소리 겹침 ' + spy)
  if (b.errs.length) why.add(b.errs[0])
  if (heard && heard.length > 4) { why.add('소리 없는 말 ' + heard.slice(0, 200)); await b.ev(`localStorage.removeItem('dundeuni:heard')`) }
  if (end && gates.at(-1) !== (room === 'dong' ? 3 : id.includes('-') || id === 'relay' ? 6 : 5)) why.add('문 수 ' + gates.join())
  rows.push({ 선수: name, 화면: size.join('x'), 끝: end ? ((Date.now() - t0) / 1000).toFixed(0) + '초' : '✗', 누름: taps + (mash ? ' 마구' : ''), 문: gates.at(-1), 겹침: spy, 잘림: mash ? '-' : cut, 결과: why.size ? '✗ ' + [...why].slice(0, 3).join(' / ') : '통과' })
}
let at = 0
const lane = async () => {
  const b = await openBrowser(); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[];window.__raceSpeed=6' })
  await b.go(srv.url + 'hyeong/#/main', 1200); await b.ev(SETUP)
  while (at < list.length) { const n = at++; await run(b, list[n], n) }
  b.close()
}
await Promise.all(Array.from({ length: Math.min(6, list.length) }, lane))
srv.close(); rows.sort((a, c) => a.선수.localeCompare(c.선수)); console.table(rows)
const bad = rows.filter((r) => r.결과 !== '통과').length
console.log(bad ? `\n✗ check:race — ${bad}곳` : `\n✓ check:race 통과 (${rows.length}판)`); process.exit(bad ? 1 : 0)
