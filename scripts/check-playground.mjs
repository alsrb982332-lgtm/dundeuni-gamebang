/* 28번 의뢰서 8장: 로봇·동물 놀이터 점검 — npm run check:playground [-- 글자…] [--n 판 수] [--real] [--shots <폴더>]
   새 놀이 4개 × 단계 4개를 10판씩 끝까지: 3판에 한 번은 0.1초마다 마구 누르고, 나머지는 듣고 누르기(가끔 틀리기). 달려라 멈춰라는 마구·계속 누르기·안 누르기
   — 멈춤 0 · 문제 건너뛰기 0 · 말 겹침 0 · 소리 없는 말 0 · 작은 버튼·화면 밖·가림 0 · 오류 0 · 30번 드나든 뒤 남은 시계 0 · 놀이터 첫 화면 네 크기
   시간은 8배로 빨리 돌림(시계·소리·움직임 모두 같이), --real 이면 진짜 빠르기 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args.splice(args.indexOf(k), 2)[1] : d), real = args.includes('--real') && !!args.splice(args.indexOf('--real'), 1)
const shots = opt('--shots', ''), N = +opt('--n', 10), X0 = real ? 1 : 8
if (shots) fs.mkdirSync(shots, { recursive: true })
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), SIZES = [[800, 1280], [1280, 800], [800, 1180], [1280, 700]], rows = []
/* 시계·소리·움직임을 X 배로 + 살아 있는 시계 세기 */
let X = X0
const FAST = (X) => `(()=>{const X=${X};window.__ddAudio=[];window.__taps=[];addEventListener('pointerdown',()=>window.__taps.push(performance.now()),true);const T=window.__live=new Map(),st=setTimeout.bind(window),si=setInterval.bind(window),ct=clearTimeout.bind(window),ci=clearInterval.bind(window),raf=requestAnimationFrame.bind(window),caf=cancelAnimationFrame.bind(window);const who=()=>(new Error().stack||'').split('\\n').slice(3,5).map(s=>s.trim().slice(0,90)).join(' < ');
window.setTimeout=(f,ms=0,...a)=>{const id=st(()=>{T.delete('t'+id);typeof f==='function'&&f(...a)},ms/X);T.set('t'+id,who());return id};window.setInterval=(f,ms=0,...a)=>{const id=si(f,ms/X,...a);T.set('i'+id,who());return id};const clr=(id)=>{T.delete('t'+id);T.delete('i'+id);ct(id);ci(id)};window.clearTimeout=clr;window.clearInterval=clr;
const pn=performance.now.bind(performance),t0=pn();performance.now=()=>t0+(pn()-t0)*X;let Q=new Map(),qn=0,on=0,pv=0;const K=Math.ceil(X*16.7/45)/* 한 화면 그리는 사이를 잘게 나눠 여러 번 (놀이 시계가 한 번에 0.05초까지만 가서) */,fl=t=>{on=0;const v=t0+(t-t0)*X,d=Math.min(v-pv,45*K);for(let i=1;i<=K&&Q.size;i++){const q=Q;Q=new Map();for(const [id,f] of q){T.delete('r'+id);try{f(v-d+d*i/K)}catch(e){reportError(e)}}}pv=v;if(Q.size&&!on)on=raf(fl)};window.requestAnimationFrame=f=>{const id=++qn;Q.set(id,f);T.set('r'+id,who());if(!on)on=raf(fl);return id};window.cancelAnimationFrame=id=>{T.delete('r'+id);Q.delete(id)};
const DN=Date.now.bind(Date),d0=DN();Date.now=()=>d0+(DN()-d0)*X;
const an=Element.prototype.animate;Element.prototype.animate=function(...a){const r=an.apply(this,a);r.playbackRate=X;return r};const ss=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){this.playbackRate.value*=X;return ss.apply(this,a)};const pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.playbackRate=X;return pl.call(this)}})()`
const LOOK = `(()=>{const R=document.querySelector('[data-pg]'),F=document.querySelector('[data-pg-fin]');if(F)return {fin:1};if(!R)return {};const bad=[],P=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},V=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().right>0;
const L=document.querySelector('.dd-listen'),lr=L&&L.getBoundingClientRect(),hit=(a,b)=>a&&b&&a.left<b.right-4&&b.left<a.right-4&&a.top<b.bottom-4&&b.top<a.bottom-4,home={left:0,top:0,right:236,bottom:112};
for(const e of [...R.querySelectorAll('button:not(.dd-listen)')].filter(V)){const a=e.getBoundingClientRect(),X=a.left+a.width/2,Y=a.top+a.height/2,r={left:X-e.offsetWidth/2,right:X+e.offsetWidth/2,top:Y-e.offsetHeight/2,bottom:Y+e.offsetHeight/2},t=e.getAttribute('aria-label');if(Math.min(e.offsetWidth,e.offsetHeight)<96)bad.push('작음 '+t+' '+e.offsetWidth+'x'+e.offsetHeight);if(r.left<-2||r.right>innerWidth+2||r.top<-2||r.bottom>innerHeight+2)bad.push('화면 밖 '+t);if(hit(lr,r))bad.push('듣기 버튼이 가림 '+t);if(hit(home,r))bad.push('집 버튼이 가림 '+t)}
for(const e of R.querySelectorAll('button b, [data-big], [class*=countAsk]'))if(V(e)){const r=e.getBoundingClientRect(),q=document.createRange();q.selectNodeContents(e);const w=q.getBoundingClientRect();if(w.width&&(w.left<-1||w.right>innerWidth+1))bad.push('글자 넘침 '+e.textContent);if(e.hasAttribute('data-big')&&hit(lr,w))bad.push('듣기 버튼이 글자를 가림')}
const ok=[...R.querySelectorAll('[data-ok]')].filter(V),off=new Set(),free=[...R.querySelectorAll('[data-free]')].filter(V);
return {pg:R.dataset.pg,i:+(R.dataset.i??R.dataset.stars??0),step:(R.dataset.step||'')+(R.dataset.mode||'')+(R.dataset.k||''),count:!!R.querySelector('[data-count]'),right:!!document.querySelector('[data-right]')||(R.dataset.step==='count'&&!!R.querySelector('[data-yes]')),ok:ok[0]&&P(ok[0]),oks:ok.length,n:[...R.querySelectorAll('[data-paced]')].filter(V).length,no:[...R.querySelectorAll('[data-paced]:not([data-ok]):not([data-off]):not([data-gone])')].filter(V).map(P),free:free.map(P),lanes:[...R.querySelectorAll('[data-lane]')].map(P),want:R.querySelector('[data-want]')&&P(R.querySelector('[data-want]')),talk:!!window.__raceTalk?.(),pace:document.documentElement.dataset.pace==='on',bad,sig:R.querySelectorAll('[data-in]').length+'.'+R.querySelectorAll('[data-off]').length+'.'+R.querySelectorAll('[data-hint]').length+'.'+R.querySelectorAll('[data-parade]').length}})()`
const GAMES = ['march', 'hide', 'letter', 'stop']
const overlap = (log) => { let n = 0, max = 0; for (const [, d] of log.filter(([k]) => k !== 'vx').map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])) { n = Math.max(0, n + d); max = Math.max(max, n) } return max }
async function run(b, [game, st, k], n) {
  const why = new Set(), size = SIZES[(k + st) % 4], style = game === 'stop' ? ['마구', '누르고 있기', '안 누르기', '잘하기'][k % 4] : k % 3 === 0 ? '마구' : '듣고', name = `${game}-${st} #${k}`
  b.errs.length = 0
  await b.send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: true })
  await b.go(`${srv.url}hyeong/#/dev/pg-${game}-${st}`, 300)
  const seen = new Set(), snap = async (t) => { if (!shots || seen.has(t)) return; seen.add(t); const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${shots}/${game}-${st}-${size[0] > size[1] ? '가로' : '세로'}-${t}.jpg`, Buffer.from(p.result.data, 'base64')) }
  const t0 = Date.now(), order = []; let busyAt = Date.now(); let last = Date.now(), prev = '', end = false, taps = 0, wrong = 0, first = 0, held = false
  const down = async (p) => { if (!held) { held = true; await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }) } }, up = async () => { if (held) { held = false; await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) } }
  for (;;) {
    const v = await b.ev(LOOK)
    if (typeof v === 'string') { why.add(v.slice(0, 120)); break }
    if (v?.fin) { await up(); end = true; await sleep(300 / X); await snap('끝'); break }
    const sig = [v?.pg, v?.i, v?.step, v?.sig, v?.right, v?.n].join('|'); if (sig !== prev) { prev = sig; last = Date.now() }
    if (Date.now() - last > 30000 / X + 8000) { why.add('멈춤 ' + sig); await snap('멈춤'); break }
    if (!v?.pg) { if (order.at(-1) >= (game === 'stop' ? 5 : 4)) { end = true; break } /* 끝 화면의 단추를 눌러 나감 */ await sleep(40); continue }
    for (const x of v.bad) { why.add(size.join('x') + ' ' + x); await snap('넘침') }
    if (order.at(-1) >= (game === 'stop' ? 5 : 4) && v.i < order.at(-1)) { end = true; break } /* 끝 화면의 「다시 하기」를 눌러 새 판 */
    if (order.at(-1) !== v.i) { if (v.i !== (order.at(-1) ?? (game === 'hide' ? -1 : -1)) + 1) why.add(`건너뜀 ${order.at(-1)}→${v.i}`); order.push(v.i) }
    if (!first && (v.n || v.step === 'go')) first = (Date.now() - t0) * X
    if (v.oks > 1) why.add('답이 ' + v.oks + '개')
    if (game === 'stop') {
      await snap(v.step)
      if (style === '마구') { const p = [Math.random() * size[0], size[1] * (0.3 + Math.random() * 0.68)]; await b.tap(...p); taps++ } else if (style === '누르고 있기') { if (v.lanes[0]) await down(v.want ?? v.lanes[0]) } else if (style === '잘하기') { const on = v.step === 'go' || v.step === 'jump'; if (on && Math.random() < 0.4) { await b.tap(...(v.want ?? v.lanes[0])); taps++ } }
      await sleep(real ? 100 : 40); continue
    }
    await snap((v.count ? '수-' : '') + (v.right ? '맞힘-' : '') + v.i)
    if (style === '마구') { const lost = v.ok && Date.now() - last > 12000 / X + 800 /* 마지막 답 하나를 오래 못 맞히면 바로 누름 — 그래도 그대로면 정말 멈춘 것 */; await b.tap(...(lost ? v.ok : [Math.random() * size[0], size[1] * (0.12 + Math.random() * 0.86)])); taps++; await sleep(real ? 100 : 40); continue }
    if (v.talk || v.pace || v.right) busyAt = Date.now() /* 조용해진 지 0.6초 뒤에 누름 (질문이 막 나오려는 틈을 피함) */
    if (Date.now() - busyAt < 600 / X) { await sleep(40); continue }
    if (v.free.length) { await b.tap(...v.free[Math.floor(Math.random() * v.free.length)]); taps++; await sleep(300 / X); continue }
    if (v.ok) { const miss = wrong < 3 && v.no.length && Math.random() < 0.25; if (miss) wrong++; await b.tap(...(miss ? v.no[0] : v.ok)); taps++; await sleep(200 / X) }
    await sleep(40)
  }
  await up()
  const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]'), spy = overlap(log), heard = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem('dundeuni:heard')||'{}'))`), taps0 = JSON.parse(await b.ev('JSON.stringify(window.__taps)') || '[]'), cut = log.filter((x) => x[0] === 'vx' && !taps0.some((t) => t <= x[1] && x[1] - t < Math.max(600, 150 * X))) /* 아이가 누르면 하던 말이 멈추는 것은 약속한 대로. 누르지도 않았는데 끊긴 말만 */
  if (spy > 1) why.add('목소리 겹침 ' + spy)
  if (cut.length) why.add('저절로 말이 잘림 ' + cut.length + ' ' + Math.round(cut[0][1]))
  if (b.errs.length) why.add(b.errs[0])
  if (heard && heard.length > 4) { why.add('소리 없는 말 ' + heard.slice(0, 200)); await b.ev(`localStorage.removeItem('dundeuni:heard')`) }
  if (end && game !== 'stop' && order.at(-1) !== 4) why.add('문제 수 ' + order.join())
  if (real && first > 4600) why.add('첫 문제까지 ' + first + 'ms')
  rows.push({ 놀이: name, 화면: size.join('x'), 방법: style, 초: end ? Math.round(((Date.now() - t0) * X) / 1000) : '✗', '첫 문제': +(first / 1000).toFixed(1), 누름: taps, 겹침: spy, 결과: why.size ? '✗ ' + [...why].slice(0, 3).join(' / ') : '통과' })
}
const open = async () => { const b = await openBrowser(); b.errs = []; b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) }); await b.go(srv.url + 'hyeong/__blank.html', 300); await b.ev(SETUP); for (const g of GAMES) await b.go(`${srv.url}hyeong/#/dev/pg-${g}-4`, 1200) /* 먼저 한 번씩 열어 둠 — 첫 불러오기 때 늦는 것이 섞이지 않게 */; await b.send('Page.addScriptToEvaluateOnNewDocument', { source: FAST(X) }); return b }
/* 놀이터 첫 화면: 네 크기에서 모두 보이고 크기가 같고 글자가 안 잘림 */
async function hub() {
  const b = await open()
  for (const [w, h] of SIZES) {
    await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await b.go(srv.url + 'hyeong/#/play/playground', 1500)
    const v = await b.ev(`(()=>{const c=[...document.querySelectorAll('[data-pg=hub] button[data-id]')],r=c.map(e=>e.getBoundingClientRect()),bad=[];const eq=(a,b)=>Math.abs(a-b)<1.5;if(r.some(x=>!eq(x.width,r[0].width)||!eq(x.height,r[0].height)))bad.push('크기 다름');if(r.some(x=>x.left<0||x.top<0||x.right>innerWidth||x.bottom>innerHeight))bad.push('화면 밖');for(let i=0;i<r.length;i++)for(let k=0;k<i;k++){const gx=Math.max(r[i].left-r[k].right,r[k].left-r[i].right),gy=Math.max(r[i].top-r[k].bottom,r[k].top-r[i].bottom);if(Math.max(gx,gy)<20)bad.push('사이 좁음')}for(const e of c){const t=e.querySelector('b'),q=document.createRange();q.selectNodeContents(t);const a=q.getBoundingClientRect(),z=e.getBoundingClientRect();if(a.left<z.left+4||a.right>z.right-4||a.bottom>z.bottom)bad.push('글자 잘림 '+t.textContent);if(parseFloat(getComputedStyle(t).fontSize)<28)bad.push('글자 작음')}return {n:c.length,bad}})()`)
    if (shots) { const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(`${shots}/놀이터-${w}x${h}.jpg`, Buffer.from(p.result.data, 'base64')) }
    rows.push({ 놀이: '첫 화면 카드 ' + v.n, 화면: w + 'x' + h, 결과: v.bad?.length || v.n % 2 || !v.n ? '✗ ' + v.bad?.join() : '통과' })
  }
  b.close()
}
/* 30번 드나들기: 나온 뒤 남은 시계 (들어가기 전보다 늘지 않아야 함) */
async function inOut(game) {
  const b = await open(), st = game === 'march' || game === 'hide' ? 3 : 4
  await b.go(`${srv.url}hyeong/#/dev/pg-${game}-${st}`, 900); await b.ev('window.__pg(false)'); await sleep(5000 / X + 700)
  const base = await b.ev('window.__live.size')
  for (let i = 0; i < 30; i++) { await b.ev('window.__pg(true)'); await sleep(60 + (i % 5) * 120); const v = await b.ev(LOOK); if (v?.ok) await b.tap(...v.ok); if (v?.lanes?.[0]) await b.tap(...v.lanes[0]); await sleep(60); await b.ev('window.__pg(false)'); await sleep(40) }
  await sleep(10000 / X + 1500)
  const n = await b.ev('window.__live.size'), who = n > base ? await b.ev('[...window.__live.values()].slice(-3).join(" | ")') : ''
  rows.push({ 놀이: game + ' 30번 드나들기', '첫 문제': '', 누름: '', 결과: n > base + 1 || b.errs.length ? `✗ 시계 ${base}→${n} ${who} ${b.errs[0] ?? ''}` : `통과 (시계 ${base}→${n})` }); b.close()
}
const jobs = [], tasks = []
for (let k = 0; k < N; k++) for (const g of GAMES) for (let s = 1; s <= 4; s++) jobs.push([g, s, k])
const list = jobs.filter((j) => !args.length || args.some((a) => `${j[0]}-${j[1]}`.startsWith(a)))
if (!args.length || args.includes('hub')) tasks.push(hub); for (const g of GAMES) if (!args.length || args.includes('in-' + g)) tasks.push(() => inOut(g))
let at = 0
const lane = async () => { for (let t = tasks.shift(); t; t = tasks.shift()) await t(); if (at >= list.length) return; const b = await open(); while (at < list.length) { const n = at++; await run(b, list[n], n) } b.close() }
await Promise.all(Array.from({ length: 7 }, lane))
/* 말이 저절로 잘린 것만 걸린 판은 진짜에 가까운 빠르기(2배)로 다시 — 8배로 돌리면 소리 파일이 늦게 온 것처럼 되어 잘리기도 함. 다시 해도 잘리면 실패 */
const again = rows.filter((r) => /^✗ 저절로 말이 잘림[^/]*$/.test(r.결과)); if (again.length && !real) { X = 2; console.log('말 잘림 다시 보기 ' + again.length + '판'); for (const r of again) rows.splice(rows.indexOf(r), 1); const l = again.map((r) => { const m = r.놀이.match(/(\w+)-(\d) #(\d+)/); return [m[1], +m[2], +m[3]] }); await Promise.all(Array.from({ length: 4 }, async () => { if (!l.length) return; const b = await open(); for (let j = l.shift(); j; j = l.shift()) await run(b, j); b.close() })) }
srv.close()
const bad = rows.filter((r) => !r.결과.startsWith('통과')); rows.sort((a, c) => a.놀이.localeCompare(c.놀이)); console.table(rows.length > 60 ? [...rows.filter((r) => !/#/.test(r.놀이)), ...bad.filter((r) => /#/.test(r.놀이))] : rows)
console.log(bad.length ? `\n✗ check:playground — ${bad.length}곳` : `\n✓ check:playground 통과 (${rows.length}가지, ${list.length}판)`); process.exit(bad.length ? 1 : 0)
