/* 25번 6장: npm run check:train (먼저 npm run build · 약 1~2분, 형 방)
   두 기차를 칸마다 놀아 봄 (화면 여럿을 나눠서): 켜진 줄은 늘 하나 · 꺼진 카드는 눌러도 그대로 · 연타 · 칸 비우고 다시 고르기
   · 마지막 낱말이 끝나고 0.5초 안에 출발 + 문장 · 완성부터 다음 문제까지 7초 안 · 도중에 나가기 · 네 화면 크기에서 넘치지 않음(잠긴 네 칸 틀 svoo 포함)
   -- <판 수> 를 주면 칸마다 그만큼 (예 npm run check:train -- 10), 폴더를 주면 사진도 */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const args = process.argv.slice(2), ROUNDS = Number(args.find((a) => /^\d+$/.test(a)) ?? 0), DIR = args.find((a) => /[\\/]/.test(a))
if (DIR) fs.mkdirSync(DIR, { recursive: true })
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const SIZES = [[800, 1280], [1280, 800], [1024, 768], [768, 1024]]
const mid = (js) => `(()=>{const e=${js};if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, js, ms = 5000) => { const t = Date.now(); for (;;) { const p = await b.ev(mid(js)); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) return false; await sleep(60) } }
const shot = async (b, name) => { if (!DIR) return; const r = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${DIR}/${name}.jpg`, Buffer.from(r.result.data, 'base64')) }

/* 화면 안에서 20ms 마다 보고 적음 */
const WATCH = `(()=>{if(window.__tr)return;window.__ddAudio=[];const T=window.__tr={rows:0,badRows:[],full:0,go:[],next:[],cut:[],line:[]};let prev=null,cars=0,gone=0;
setInterval(()=>{const b=document.querySelector('[data-train]');if(!b)return;const go=b.dataset.go||'',on=[...b.querySelectorAll('[data-row][data-on]')],now=performance.now();
if(!go&&!b.querySelector('[data-spell]')){T.rows++;if(on.length!==1||(b.dataset.turn!==on[0].dataset.row))T.badRows.push(on.map(e=>e.dataset.row).join()+'/'+b.dataset.turn)}
if(go&&!prev){T.go.push(now)}if(go){const l=b.querySelector('[data-line]');T.line[T.go.length-1]=l?l.innerText:T.line[T.go.length-1]}if(prev&&!go)T.next.push(now);prev=go},20)})()`
const st = (b) => b.ev(`(()=>{const b=document.querySelector('[data-train]');if(!b)return null;const on=b.querySelector('[data-row][data-on]');return {go:b.dataset.go||'',turn:b.dataset.turn,row:on?.dataset.row,cars:[...b.querySelectorAll('button[data-car]')].map(e=>e.dataset.car+':'+e.innerText.replace(/\\s+/g,' ').trim()),pace:document.documentElement.dataset.pace==='on',n:on?on.querySelectorAll('[data-card]').length:0,spell:!!b.querySelector('[data-spell]')}})()`)
const OVER = `(()=>{const out=[],W=innerWidth,H=innerHeight,b=document.querySelector('[data-train]');if(!b)return ['없음'];for(const e of b.querySelectorAll('[data-card],[data-car],[class*=line4],[data-listen]')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1)out.push('밖 '+(e.dataset.card||e.dataset.car||e.className)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));if(e.dataset.card===undefined&&e.dataset.car===undefined)continue;if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2)out.push('넘침 '+e.innerText.replace(/\\s+/g,' ')+' '+e.scrollWidth+'>'+e.clientWidth+' '+e.scrollHeight+'>'+e.clientHeight)}
const c=[...b.querySelectorAll('[data-row][data-on] [data-card] b')].map(e=>parseFloat(getComputedStyle(e).fontSize));if(c.some(x=>x<28))out.push('카드 글자 '+c);return out})()`

const open = async (which, lv, w = 800, h = 1280, force = '') => {
  const b = await openBrowser({ w, h }); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.go(srv.url + 'hyeong/#/main', 1000); await b.ev(SETUP)
  await b.ev(`(()=>{const P='dundeuni:hyeong:',g=(k)=>JSON.parse(localStorage.getItem(P+k)||'{}'),s=(k,v)=>localStorage.setItem(P+k,JSON.stringify(v));s('roomSettings',{...g('roomSettings'),paceMs:1000});const z={ko:4,num:0,en:${lv >= 5 ? 4 : 3},think:0};s('learn',{version:1,parent:z,auto:{ko:0,num:0,en:0,think:0},skills:{},items:{},review:{day:'',shown:[]},log:{},fix19:true});s('enTrain',{version:1,fix:${which === 'en' ? lv : 0},made:[],fresh:{day:'',w:[]},miss:{},met:{}});s('hangulTown',{version:1,factory:0,bridge:0,trainLv:${which === 'ko' ? lv : 1},trainOk:0,today:{day:'',done:[]}});${force ? `localStorage.setItem('dundeuni:test:train','${force}')` : ''}})()`)
  await b.go(srv.url + 'hyeong/#/play/hangul-town', 1400)
  await press(b, `[...document.querySelectorAll('main button')].find(e=>/문장 기차/.test(e.innerText))`)
  await press(b, `document.querySelector('[data-which=${which}]')`)
  for (let i = 0; i < 80 && !(await b.ev(`!!document.querySelector('[data-train]')`)); i++) await sleep(50)
  await b.ev(WATCH)
  return b
}
/** 지금 줄을 채움 (모르면 차례로 눌러 봄) */
const fill = async (b, first) => {
  const s0 = await st(b); if (!s0 || s0.go) return s0
  for (let i = 0; i < 12; i++) {
    let s = await st(b)
    for (let k = 0; k < 120 && s && s.pace; k++) { await sleep(40); s = await st(b) }
    if (!s || s.go || s.turn !== s0.turn) return s
    if (s.spell) { await press(b, `document.querySelectorAll('[data-spell] button')[${i % 3}]`); await sleep(120); continue }
    if (s.cars.some((c) => c.startsWith(s0.turn + ':'))) { await sleep(60); i--; continue }
    await press(b, `document.querySelector('[data-row][data-on]').querySelectorAll('[data-card]')[${(first + i) % s.n}]`)
    await sleep(140)
  }
  return st(b)
}
const ride = async (which, lv, n) => {
  const name = `${which === 'en' ? 'English' : '우리말'} ${lv}칸`, b = await open(which, lv)
  await sleep(500)
  /* 꺼진 카드·연타 */
  const s0 = await st(b)
  await b.ev(`window.__ddSaid=[]`); await sleep(1500); const said0 = await b.ev(`window.__ddSaid.length`)
  const off = await b.ev(`[...document.querySelectorAll('[data-row]:not([data-on]) [data-card]')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})`)
  for (const p of off.slice(0, 6)) await b.tap(...p)
  await sleep(250)
  const s1 = await st(b), said1 = await b.ev(`window.__ddSaid.length`)
  line(off.length > 0 && s1.cars.length === 0 && s1.turn === s0.turn && said1 === said0, `${name}: 꺼진 카드 ${Math.min(6, off.length)}장을 눌러도 그대로 (소리도 없음)`)
  const on = await b.ev(`[...document.querySelectorAll('[data-row][data-on] [data-card]')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})`)
  for (let i = 0; i < 10; i++) await b.tap(...on[i % on.length])
  await sleep(200)
  line((await st(b)).cars.length === 1, `${name}: 마구 눌러도 한 장만 들어감`)
  await shot(b, `${which}-${lv}-a`)
  /* 칸 비우고 다시 */
  let s = await st(b); for (let i = 0; i < 80 && s.pace; i++) { await sleep(40); s = await st(b) }
  await sleep(80); const role = s0.turn
  await press(b, `document.querySelector('button[data-car=${role}]')`); await sleep(120)
  s = await st(b)
  line(s.cars.length === 0 && s.turn === role, `${name}: 칸을 누르면 비고 그 줄이 다시 켜짐`)
  const lines = []
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < 8; i++) { const x = await fill(b, k + i); if (!x || x.go) break }
    if (k === 0) { await sleep(700); await shot(b, `${which}-${lv}-go`) }
    const t = Date.now(); while (Date.now() - t < 11000) { const x = await st(b); if (!x || !x.go) break; await sleep(60) }
    if (!(await st(b))) break
  }
  const r = await b.ev(`({t:window.__tr,a:window.__ddAudio||[],s:(window.__ddSaid||[]).map(x=>x[0])})`)
  line(r.t.badRows.length === 0 && r.t.rows > 50, `${name}: 켜진 줄은 늘 하나 (${r.t.rows}번 봄) ${r.t.badRows.slice(0, 3)}`)
  const ends = r.a.filter((x) => x[0] === 've').map((x) => x[1]), starts = r.a.filter((x) => x[0] === 'vs').map((x) => x[1])
  const dep = r.t.go.map((g) => { const e = ends.filter((x) => x <= g + 20).at(-1), v = starts.find((x) => x > (e ?? g) + 5); return [g - (e ?? g), v ? v - (e ?? g) : 9999, g - (e ?? 0)] })
  line(dep.length >= n && dep.every((d) => d[0] <= 500 && d[1] - d[0] <= 300), `${name}: 마지막 낱말 끝 → 출발 ${dep.map((d) => Math.round(d[0])).join('·')}ms · 문장 ${dep.map((d) => Math.round(d[1])).join('·')}ms`)
  const nx = r.t.go.slice(0, r.t.next.length).map((g, i) => r.t.next[i] - (g - dep[i][0]))
  line(nx.every((x) => x <= 7000), `${name}: 완성 → 다음 문제 ${nx.map((x) => (x / 1000).toFixed(1)).join('·')}초 (7초 안)`)
  lines.push(...r.t.line.filter(Boolean))
  line(lines.length >= n, `${name}: 만든 문장 ${lines.map((x) => x.replace(/\s+/g, ' ').trim()).join(' / ')}`)
  /* 도중에 나가기 */
  await press(b, `[...document.querySelectorAll('button')].find(e=>/지도로/.test(e.getAttribute('aria-label')||''))`, 1500); await sleep(400)
  line(!b.errs.length && (await b.ev(`document.documentElement.dataset.pace??''`)) === '', `${name}: 나가기 · 오류 ${b.errs.length} ${b.errs.join(' ')}`)
  b.close()
}
/** 네 화면 크기에서 다 채운 모습까지 */
const sizes = async (which, lv, force) => {
  const b = await open(which, lv, 800, 1280, force), out = []
  const see = async (tag) => { for (const [w, h] of SIZES) { await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sleep(260); for (const o of await b.ev(OVER)) out.push(`${w}×${h} ${tag} ${o}`); await shot(b, `${force || which + lv}-${w}x${h}-${tag}`) } await b.send('Emulation.setDeviceMetricsOverride', { width: 800, height: 1280, deviceScaleFactor: 1, mobile: true }); await sleep(200) }
  await see('처음')
  const m = await b.ev(`document.querySelectorAll('[data-row]').length`)
  for (let i = 0; i < m - 1; i++) await fill(b, 1)
  for (let k = 0; k < 60 && (await st(b)).pace; k++) await sleep(40)
  await see('끝줄')
  line(!out.length && !b.errs.length, `${force || which + ' ' + lv + '칸'}: 네 화면 크기에서 안 넘침 (${m}칸) ${out.slice(0, 6).join(' | ')} ${b.errs.join(' ')}`)
  b.close()
}
const n = ROUNDS ? ROUNDS * 3 : 2
/* 한 번에 넷씩 (컴퓨터가 바쁘면 시간이 틀리게 재짐) */
const jobs = [...[1, 2, 3, 4, 5].map((l) => () => ride('en', l, n)), ...[1, 2, 3, 4].map((l) => () => ride('ko', l, n)), () => sizes('en', 5), () => sizes('en', 5, 'svoo'), () => sizes('ko', 4)]
const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { try { await j() } catch (e) { line(false, '검사 오류 ' + (e?.stack ?? e)) } } }
await Promise.all([work(), work(), work(), work()])
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:train 통과')
process.exit(bad ? 1 : 0)
