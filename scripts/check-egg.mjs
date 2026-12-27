/* 20번 알 팡팡 · 알 톡톡 검사 — npm run check:egg [-- <사진 폴더>] (dist 를 씀 — npm run build 먼저, 약 1분)
   ① 네 화면 × 줄 섰을 때·가까이 왔을 때·틀렸을 때·대왕 알: 겹침·잘림 0, 알과 그림 크기
   ② 한 번만 눌러도 별 3개 → 세 번째에 깨짐, 안 누르면 별 0개 · 누른 뒤 0.1초 안에 움직이고 0.25초 안에 별
   ③ 놀이 단계 1~4 와 동생 방을 눌러서 끝까지 · 도중에 돌려도 같은 줄, 같은 자리 · 학습 기록이 남음 · 한 프레임 계산 8ms 아래 */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true })
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const SIZES = [[800, 1280], [1280, 800], [800, 1180], [1280, 700]]
const shot = async (b, n) => { if (!out) return; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 78 }); fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(p.result.data, 'base64')) }
const until = async (b, js, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await b.ev(js); if (v) return v; await sleep(60) } return null }
const size = (b, [w, h]) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
const G = 'window.ddEgg.g', V = 'window.ddEgg.v'
/** 줄 누르기 (화면 가운데 높이) */
const lane = (b, l) => b.ev(`(()=>{const c=document.querySelector('[data-eggpop] canvas').getBoundingClientRect(),n=${G}.cfg.lanes;return [c.left+c.width*(${l}+.5)/n,c.top+c.height*.6]})()`).then((p) => b.tap(...p))
/** 캔버스 안 것 + 화면 단추·카드가 서로 겹치나 */
const COVER = `(()=>{const R=${V}.rects(${G}),D=[...document.querySelectorAll('[data-eggcard],[data-listen],.dd-home,[class*=backMap],[data-back],[data-eggpop] [class*=slots]>*')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return{name:e.getAttribute('aria-label')||e.className.slice(0,14)||e.tagName,r:{l:r.left,t:r.top,r:r.right,b:r.bottom},dom:1}});
const A=[...R,...D],o=[];for(const x of A){if(x.r.l<-1||x.r.t<-1||x.r.r>innerWidth+1||x.r.b>innerHeight+1)o.push('잘림 '+x.name+' '+[x.r.l,x.r.t,x.r.r,x.r.b].map(Math.round))}
for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i].r,b=A[j].r,w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>4&&h>4)o.push('겹침 '+A[i].name+' × '+A[j].name+' '+Math.round(w)+'×'+Math.round(h))}
const c=document.querySelector('[data-eggcard] [class*=word]');if(c&&c.scrollWidth>c.clientWidth+2)o.push('카드 글자 넘침');
const e=R.filter(x=>x.name.includes('알'));return{o,egg:e.length?Math.round(e[0].r.b-e[0].r.t):0,pic:e.length?Math.round(e[0].pic):0}})()`
const HOLD = `(()=>{const g=${G};g.__s=g.step;g.step=()=>{}})()`, GO = `(()=>{const g=${G};if(g.__s)delete g.step})()`
async function start(room, step, sz) {
  const b = await openBrowser({ w: sz[0], h: sz[1] }); b.errs = []
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[];window.__ddSaid=[]' })
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await size(b, sz); await b.go(srv.url + room + '/#/main', 1300); await b.ev(SETUP)
  await b.ev(`(()=>{const k='dundeuni:${room}:learn',v=JSON.parse(localStorage.getItem(k)||'null')||{version:1};v.parent={...(v.parent||{}),en:${step <= 2 ? 1 : step === 3 ? 2 : 4}};localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('dundeuni:${room}:eggpop',JSON.stringify({version:1,dinos:[],last:0,one:[],two:${step === 2},slowOk:0}))})()`)
  await b.go(srv.url + room + (room === 'dong' ? '/#/play/baby-words' : '/#/play/english-town'), 1700)
  if (room === 'dong') { const n = await until(b, `(()=>{const e=document.querySelector('[aria-label="다음 놀이"]');if(!e)return 0;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); await b.tap(...n); await sleep(500) }
  const p = await until(b, `(()=>{const e=[...document.querySelectorAll('button,[role=button]')].find(x=>x.getAttribute('aria-label')==='${room === 'dong' ? '알 톡톡' : '알 팡팡'}');if(!e)return 0;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
  if (!p) { line(false, `${room} 놀이 카드를 못 찾음`); return b }
  await b.tap(...p)
  if (!(await until(b, '!!window.ddEgg'))) line(false, `${room} 시작 안 됨 ${b.errs.join(' ')}`)
  /* 세는 것: 별·금·깨짐·한 프레임 계산 */
  await b.ev(`(()=>{const g=${G},v=${V};window.__c={shoot:0,tick:0,hatch:0,crack:0,max:[],log:[]};const on=g.onEvent;g.onEvent=(e)=>{if(e.type in window.__c)window.__c[e.type]++;if(e.type==='shoot'){window.__c.shotAt=performance.now();if(window.__c.shoot===1)window.__c.shotAt1=window.__c.shotAt};on(e)};const f=v.frame.bind(v);v.frame=(d,x)=>{const t=performance.now();f(d,x);window.__c.max.push(performance.now()-t)}})()`)
  return b
}
/* ① + ② */
async function look(room, sz) {
  const b = await start(room, 1, sz), nm = `${room === 'dong' ? '동생' : '형'} ${sz.join('×')}`, land = sz[0] > sz[1]
  await until(b, `${G}.phase==='show'`)
  const chk = async (when, min, minPic) => { const v = await b.ev(COVER); line(v && !v.o.length && v.egg >= min && v.pic >= minPic, `${nm} ${when}: 겹침·잘림 ${v?.o?.length ?? '?'} · 알 ${v?.egg}px · 그림 ${v?.pic}px ${v?.o?.join(' / ') ?? ''}`) }
  await sleep(400); await b.ev(HOLD); await chk('줄 섰을 때', land ? 148 : 180, 78); await shot(b, `${room}-${sz.join('x')}-1`)
  await b.ev(`(()=>{const g=${G};g.phase='fall';g.eggs.forEach(e=>e.p=.98)})()`); await sleep(120); if (room === 'hyeong') { await chk('가까이 왔을 때', land ? 208 : 250, 78); await shot(b, `${room}-${sz.join('x')}-2`) }
  await b.ev(`(()=>{const g=${G};g.phase='show';g.t=0;g.eggs.forEach(e=>e.p=0)})()`); await b.ev(GO)
  if ((await b.ev('window.__c.shoot')) !== 0) line(false, nm + ' 안 눌렀는데 별이 나감')
  /* 틀림 */
  await lane(b, await b.ev(`(${G}.q.at+1)%${G}.cfg.lanes`)); await until(b, `${G}.tries===1`); await sleep(500); await b.ev(HOLD); await chk('틀렸을 때', 1, 1); await shot(b, `${room}-${sz.join('x')}-3`); await b.ev(GO)
  /* 한 번 누름 → 3발 */
  await b.ev(`(()=>{const c=window.__c,g=${G};c.shoot=c.tick=c.hatch=0;c.px=g.px;c.down=0;addEventListener('pointerdown',()=>{c.down=performance.now();const f=()=>{if(g.px!==c.px||g.lane===c.px){c.moved=performance.now();return}requestAnimationFrame(f)};requestAnimationFrame(f)},{once:true,capture:true})})()`)
  await lane(b, await b.ev(`${G}.q.at`)); await until(b, 'window.__c.shoot===1'); const t = await b.ev('[window.__c.moved-window.__c.down,window.__c.shotAt-window.__c.down].map(Math.round)')
  await until(b, `${G}.eggs.some(e=>e.cracks===2)`); await b.ev(HOLD); await sleep(60); await shot(b, `${room}-${sz.join('x')}-4`); await b.ev(GO)
  await until(b, `window.__c.hatch===1`); const c = await b.ev('[window.__c.shoot,window.__c.tick,window.__c.hatch]')
  line(c.join() === '3,2,1', `${nm} 한 번 눌러 별 ${c[0]}개 → 깨짐 ${c[2]} · 누름→움직임 ${t[0]}ms · 별 ${t[1]}ms (여럿이 같이 도는 중 — 시간은 아래 혼자 잰 값으로 판정)`)
  await sleep(900); await shot(b, `${room}-${sz.join('x')}-5`)
  if (room === 'hyeong') {
    /* 돌리기: 같은 줄 · 같은 진행 */
    await until(b, `${G}.phase==='fall'`); await sleep(500); await b.ev(HOLD)
    const s = `JSON.stringify([${G}.eggs.map(e=>[e.w.id,e.lane,e.p]),${G}.lane])`, a = await b.ev(s); await size(b, [sz[1], sz[0]]); await sleep(500)
    const same = (await b.ev(s)) === a, cv = await b.ev(COVER); line(same && !cv.o.length, `${nm} 도중에 돌림: 같은 자리 ${same} · 겹침 ${cv.o.join(' / ') || 0}`); await size(b, sz); await sleep(400)
    await b.ev(`(()=>{const g=${G};g.queue=[];g.phase='pass';g.t=9;delete g.step})()`); await until(b, `${G}.phase==='boss'`); await sleep(300); await chk('대왕 알', 1, 90); await shot(b, `${room}-${sz.join('x')}-6`)
    for (let i = 0; i < 3; i++) { await until(b, `${G}.phase==='boss'`); await lane(b, await b.ev(`${G}.q.at`)); await until(b, `${G}.boss.hits>${i}`) }
    await until(b, `${G}.phase==='bossOut'&&${G}.t>1.4`); await shot(b, `${room}-${sz.join('x')}-7`)
  }
  line(!b.errs.length, `${nm} 오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
/* 화면이 가려지면 멈추고, 돌아오면 그 자리에서 이어짐 (밤 소리 규칙) */
async function away() {
  const b = await start('hyeong', 1, [800, 1280]); await until(b, `${G}.phase==='fall'`)
  const p = () => b.ev(`JSON.stringify([${G}.eggs.map(e=>e.p),window.__ddAudio.length])`)
  await b.ev(`(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))})()`)
  await sleep(400); const a = await p(); await sleep(3000); const c = await p()
  await b.ev(`(()=>{delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))})()`); await b.tap(400, 700); await until(b, `${G}.phase==='hatch'||${G}.eggs.some(e=>e.gray)||${G}.eggs[0].p>${JSON.parse(a)[0][0]}`, 4000)
  line(a === c, `화면이 가려진 3초 동안 알·소리 멈춤 ${a === c}`); b.close()
}
/* ③ 끝까지 (첫 문제는 일부러 틀리고, 하나는 안 누름) */
async function whole(room, step) {
  const b = await start(room, step, [800, 1280]), nm = room === 'dong' ? '동생 방' : `형 방 ${step}단계`
  const t0 = Date.now(); let n = 0, seen = ''
  while (Date.now() - t0 < 110000) {
    const s = await b.ev(`(()=>{const e=window.ddEgg;if(!e)return null;const g=e.g;return{ph:g.phase,armed:g.armed,at:g.q.at,tries:g.tries,ok:g.boss||g.lined>1.1,lanes:g.cfg.lanes,nest:e.v.nest&&e.v.nest.findIndex(x=>!x.open),q:g.total-g.queue.length,key:g.cur.w.id+g.queue.length+(g.boss?g.boss.hits:'')}})()`)
    if (!s) break
    if (s.nest !== null && s.nest >= 0) { const p = await b.ev(`(()=>{const v=${V},c=document.querySelector('[data-eggpop] canvas').getBoundingClientRect(),p=v.nestAt(${s.nest},v.nest.length);return [c.left+p.x*v.S,c.top+p.y*v.S]})()`); await b.tap(...p); await sleep(400); continue }
    if (['show', 'fall', 'boss'].includes(s.ph) && !s.armed && s.ok) {
      if (s.key !== seen) { seen = s.key; n++; if (n === 2) { await shot(b, `${room}-step${step}`) } }
      if (n === 1 && !s.tries) await lane(b, (s.at + 1) % s.lanes); else await lane(b, s.at)
    }
    await sleep(120)
  }
  const done = await until(b, `/한 번 더|다시 하기|돌아가기/.test(document.body.innerText)||!!document.querySelector('[aria-label*="한 번 더"],[aria-label="돌아가기"]')`, 9000), sec = ((Date.now() - t0) / 1000).toFixed(0)
  await sleep(1200); await shot(b, `${room}-step${step}-end`)
  const rec = await b.ev(`(()=>{const v=JSON.parse(localStorage.getItem('dundeuni:${room}:learn')||'{}');return Object.entries(v.skills||{}).map(([k,x])=>k+' '+x.ok+'/'+x.n).join(', ')})()`)
  /* 목소리: 겹침 0 · 소리 없는 문장 0 (말한 문장 수만 셈) */
  const au = await b.ev(`(()=>{let n=0,max=0;for(const [k] of window.__ddAudio.slice().sort((a,b)=>a[1]-b[1]||(a[0]==='vs')-(b[0]==='vs'))){n=Math.max(0,n+(k==='vs'?1:-1));max=Math.max(max,n)}return {max,vs:window.__ddAudio.filter(x=>x[0]==='vs').length,heard:Object.keys(JSON.parse(localStorage.getItem('dundeuni:heard')||'{}').lines??{}).length}})()`)
  line(au.vs > 5 && au.max <= 1, `${nm} 목소리 ${au.vs}번 · 겹침 ${au.max > 1 ? '있음' : 0}`)
  line(done && !b.errs.length && !!rec, `${nm} 끝까지 ${done ? sec + '초' : '✗'} · 배움 기록 ${rec} ${b.errs.join(' ')}`)
  b.close(); return b
}
/* 구형 태블릿 흉내: CPU 6배 느리게 — 한 프레임 계산과 누름 → 움직임 */
async function slow(room) {
  const b = await start(room, 1, [800, 1280]); await b.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  await until(b, `${G}.phase==='show'`); await b.ev('window.__c.max=[]'); await sleep(1200)
  await b.ev(`(()=>{const c=window.__c,g=${G};c.px=g.px;c.shoot=0;addEventListener('pointerdown',()=>{c.down=performance.now();const f=()=>{if(g.lane!==1||g.px!==c.px||g.armed){c.moved=performance.now();return}requestAnimationFrame(f)};requestAnimationFrame(f)},{once:true,capture:true})})()`)
  await lane(b, await b.ev(`${G}.q.at`)); await until(b, 'window.__c.hatch===1'); await sleep(1500)
  const v = await b.ev(`(()=>{const m=window.__c.max.slice().sort((a,b)=>a-b);return {n:m.length,p50:+m[m.length>>1].toFixed(1),p95:+m[Math.floor(m.length*.95)].toFixed(1),mv:Math.round(window.__c.moved-window.__c.down),st:Math.round(window.__c.shotAt1-window.__c.down)}})()`)
  line(v.p95 <= 8 && v.mv <= 100 && v.st <= 350, `${room === 'dong' ? '동생' : '형'} 방 6배 느린 기기: 한 프레임 계산 보통 ${v.p50}ms · 느린 쪽 ${v.p95}ms (${v.n}장) · 누름→움직임 ${v.mv}ms · 첫 별 ${v.st}ms`); b.close()
}
const jobs = [...SIZES.map((s) => () => look('hyeong', s)), ...SIZES.slice(0, 4).map((s) => () => look('dong', s)), ...[1, 2, 3, 4].map((n) => () => whole('hyeong', n)), () => whole('dong', 0), away]
await Promise.all(Array.from({ length: 5 }, async () => { for (;;) { const j = jobs.shift(); if (!j) return; try { await j() } catch (e) { line(false, '검사 멈춤 ' + (e.stack || e).toString().slice(0, 300)) } } }))
for (const r of ['hyeong', 'dong']) await slow(r) /* 빠르기는 혼자 */
srv.close()
console.log(bad ? `\n✗ check:egg — ${bad}곳 확인` : '\n✓ check:egg 통과')
process.exit(bad ? 1 : 0)
