/* 25번 1-3: npm run check:pace (먼저 npm run build · 약 40초, 두 방)
   0.1초마다 다른 카드를 10초 동안 마구 누름 → 붙은 것 7개 이하 · 잘린 영어 말 0번 · 겹친 말 0번
   소리가 끝내 안 와도 3초(동생 방 4초) 안에 풀림 · 간격 동안에도 선 긋기·되돌리기는 됨 */
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const at = (sel, i = 0) => `(()=>{const l=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1});const e=l[${i}%Math.max(1,l.length)];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, js, ms = 6000) => { const t = Date.now(); for (;;) { const p = await b.ev(js); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) return false; await sleep(80) } }
const named = (l) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&(x.getAttribute('aria-label')||x.innerText).trim().includes(${JSON.stringify(l)}));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const count = (b) => b.ev(`document.querySelectorAll('svg g[data-u]').length`)
const busy = (b) => b.ev(`document.documentElement.dataset.pace==='on'`)
const enter = async (room) => {
  const b = await openBrowser(); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.go(srv.url + room + '/#/main', 1200); await b.ev(SETUP)
  await b.go(srv.url + room + '/#/play/sangsang-dohwaji', 1500)
  if (room === 'hyeong') { await press(b, named('마음대로 그리기')); await sleep(600); await press(b, named('다 골랐어')); await sleep(900); await press(b, named('그냥 그리기')) } else { await press(b, named('그림 꾸미기')); await sleep(600); await press(b, named('field')) }
  await sleep(3500)
  return b
}
const CARD = { hyeong: '[class*=cardStrip] button', dong: '[data-sticker]' }
const mash = async (room) => {
  const b = await enter(room), name = room === 'dong' ? '동생' : '형'
  await b.ev(`window.__ddAudio=[];window.__ddSaid=[]`)
  const t0 = Date.now(); let i = 0
  const ps = []; for (let k = 0; k < 6; k++) ps.push(await b.ev(at(CARD[room], k)))
  while (Date.now() - t0 < 10000) { await b.tap(...ps[i++ % ps.length]); await sleep(Math.max(0, t0 + i * 100 - Date.now())) }
  const n = await count(b)
  await sleep(4500)
  const r = await b.ev(`({a:window.__ddAudio,s:window.__ddSaid.map(x=>x[0])})`)
  let on = 0, over = 0
  for (const [k] of [...r.a].sort((x, y) => x[1] - y[1])) { if (k === 'vs') { on++; if (on > 1) over++ } else if (k === 've') on = Math.max(0, on - 1) }
  const cut = r.a.filter(([k]) => k === 'vx').length, en = r.s.filter((t) => /^[A-Z]/.test(t)).length
  line(n > 2 && n <= 7, `${name} 방 10초 동안 ${i}번 눌러 붙은 것 ${n}개 (7개 이하)`)
  line(cut === 0 && over === 0, `${name} 방 잘린 말 ${cut}번 · 겹친 말 ${over}번`)
  line(en === n, `${name} 방 붙은 ${n}개 모두 영어로 ${en}번: ${r.s.join(' ')}`)
  /* 소리 파일이 끝내 안 옴 */
  await b.ev(`(()=>{const f=window.fetch;window.fetch=(u,...a)=>String(u).includes('/audio/')||String(u).startsWith('blob:')?new Promise(()=>{}):f(u,...a)})()`)
  if (room === 'hyeong') await press(b, named('탈것')); await sleep(400)
  const k = room === 'hyeong' ? 2 : 5
  await press(b, at(CARD[room], k)); await sleep(150)
  const t1 = Date.now(); const was = await busy(b); while (await busy(b) && Date.now() - t1 < 7000) await sleep(50)
  const ms = Date.now() - t1 + 150, max = room === 'dong' ? 4000 : 3000
  line(was && ms <= max + 350, `${name} 방 소리가 안 와도 ${(ms / 1000).toFixed(1)}초에 풀림 (${max / 1000}초까지)`)
  line(!b.errs.length, `${name} 방 오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
const free = async () => {
  const b = await enter('hyeong')
  await press(b, at(CARD.hyeong, 0)); await sleep(150)
  const n = await count(b), on = await busy(b)
  await press(b, named('크레용')); await sleep(120)
  const [x, y] = await b.ev(`(()=>{const r=document.querySelector('svg[class*=board]').getBoundingClientRect();return [r.left+r.width*.2,r.top+r.height*.3]})()`)
  const T = (type, px, py) => b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] })
  await T('touchStart', x, y); for (let i = 1; i <= 6; i++) await T('touchMove', x + i * 12, y + i * 6); await T('touchEnd'); await sleep(200)
  const drawn = await b.ev(`document.querySelectorAll('svg[class*=board] path[stroke-width="28"], svg[class*=board] > g > image, svg[class*=board] g > image[width="1600"]').length`)
  const still = await busy(b)
  await press(b, named('되돌리기')); await sleep(100)
  await press(b, named('되돌리기')); await sleep(450)
  await press(b, named('되돌리기')); await sleep(200)
  line(on && still && drawn > 0, `간격 동안에도 크레용 선이 그어짐 (선 ${drawn} · 간격 ${on}/${still} · 붙은 것 ${n})`)
  line(n === 1 && (await count(b)) === 0, '간격과 상관없이 되돌리기가 됨')
  line(!b.errs.length, `그리기 오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
await Promise.all([mash('hyeong'), mash('dong'), free()])
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:pace 통과')
process.exit(bad ? 1 : 0)
