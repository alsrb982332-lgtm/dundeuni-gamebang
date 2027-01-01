/* 27번 8장: 동물 친구 점검 — npm run check:pals
   30마리 × 동작 3 × 표정 4 (×4때) 가 모두 그려짐(빈 그림·깨진 수 0) · 이름표가 맞음 · 30번 드나들어도 남은 시계 0 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const dist = 'node_modules/.cache/check-dist', shot = process.argv[2]
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const data = JSON.parse(fs.readFileSync('src/games/animal-race/data.json', 'utf8')).animals
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), b = await openBrowser({ w: 1280, h: 900 }), bad = [], errs = []
b.on((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
await b.go(srv.url + 'hyeong/#/main', 1000); await b.ev(SETUP)
await b.go(srv.url + 'hyeong/#/dev/pals', 2500)
const r = await b.ev(`(()=>{const P=window.__AnimalPals;const out=[];let n=0;const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:200px;height:200px';document.body.append(box);
for(const a of P.list)for(const m of P.motions)for(const f of P.faces)for(const t of [0,.25,.5,.75]){n++;const s=P.svg(a.id,{motion:m,t,face:f,shadow:false});if(/NaN|undefined|Infinity/.test(s)||s.length<400)out.push(a.id+' '+m+' '+f+' 깨진 수');if(t===.25){box.innerHTML=s;const g=box.querySelector('svg').getBBox();if(!(g.width>60&&g.height>60&&g.width<900))out.push(a.id+' '+m+' '+f+' 크기 '+Math.round(g.width)+'x'+Math.round(g.height))}}
const faces=P.list.filter(a=>new Set(P.faces.map(f=>P.svg(a.id,{motion:'idle',t:.2,face:f}))).size<4).map(a=>a.id+' 표정이 같음');box.remove();return {n,bad:[...new Set([...out,...faces])],list:P.list.map(a=>[a.id,a.en,a.ko].join()),shown:document.querySelectorAll('.plx svg').length}})()`)
if (typeof r === 'string' || !r) bad.push('점검 화면 오류 ' + r)
else {
  bad.push(...r.bad); if (r.shown !== 360) bad.push('화면의 그림 ' + r.shown + '/360')
  for (const a of data) if (!r.list.includes([a.id, a.en, a.ko].join())) bad.push('이름이 다름 ' + a.id)
  if (r.list.length !== 30) bad.push('동물 수 ' + r.list.length)
}
if (shot) { fs.mkdirSync(shot, { recursive: true }); await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 3000, deviceScaleFactor: 1, mobile: false }); await sleep(500); const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(shot + '/동물30.jpg', Buffer.from(p.result.data, 'base64')) }
/* 30번 드나들기 */
await b.go(srv.url + 'hyeong/#/dev/pals-one', 1200)
for (let k = 0; k < 30; k++) { await b.ev(`window.__pal('${data[k].id}')`); let on = 0; for (let j = 0; j < 80 && !on; j++) { await sleep(j ? 60 : 160); on = await b.ev(`document.querySelectorAll('[data-palhost] svg').length`) }; if (!on) bad.push('안 나타남 ' + data[k].id); await b.ev(`window.__pal('')`); await sleep(60) }
const left = await b.ev(`JSON.stringify([window.__pals.length,window.__pals.filter(p=>p.ticking).length])`)
const [made, tick] = JSON.parse(left); if (made < 30) bad.push('드나든 수 ' + made); if (tick) bad.push('남은 시계 ' + tick)
if (errs.length) bad.push(...errs)
b.close(); srv.close()
console.log(bad.length ? `✗ check:pals — ${bad.length}\n` + [...new Set(bad)].slice(0, 20).join('\n') : `✓ check:pals 통과 (그림 ${r.n}장 · 드나들기 ${made}번 · 남은 시계 0)`)
process.exit(bad.length ? 1 : 0)
