/* 21차 1-4·1-5: npm run check:canvas (먼저 npm run build · 약 40초, 두 방 동시에. 사진: -- <폴더>)
   ① 형 방: 괴물을 만들고 아무것도 안 눌러도 도화지 서랍에 있음 — 블록 놀이를 꺼도, 앱을 껐다 켜도
   ② 스티커 6개를 붙이고 「움직여라!」 → 5초 뒤에도(말하는 동안에도) 6개가 모두 움직임
   ③ 「도화지에 데려가기」 → 도화지가 바로 열리고 괴물이 서 있음  ④ 동생 방: 스티커 첫 쪽에 괴물 */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const out = process.argv[2]
if (out) fs.mkdirSync(out, { recursive: true })
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const R = (body, color, eye) => ({ v: 2, body, color, eye, mouth: 'smile', head: 'horn2', arm: 'stub', foot: 'two', back: 'dinotail', deco: 'belly' })
const album = (room) => `localStorage.setItem('dundeuni:${room}:monsterlab',JSON.stringify({version:1,got:{},all:false,moved:true,rounds:0,orders:0,act:{day:'',n:0},album:${JSON.stringify([R('star', 'blue', 'two'), R('ball', 'red', 'four'), R('heart', 'yellow', 'smile')].map((r, i) => ({ id: 'm' + i, r, name: '괴물 ' + i, at: 1000 + i, day: '2026-12-20' })))}}))`
const find = (l, part) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&!x.disabled&&((x.getAttribute('aria-label')||x.innerText).trim()${part ? `.includes(${JSON.stringify(l)})` : `===${JSON.stringify(l)}`}));if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, l, ms = 6000, part = false) => { const t = Date.now(); for (;;) { const p = await b.ev(find(l, part)); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) return false; await sleep(80) } }
const shot = async (b, n) => { if (!out) return; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }); fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(p.result.data, 'base64')) }
const cards = `document.querySelectorAll('image[data-monster]').length`
const open = async (size) => { const b = await openBrowser(size); b.errs = []; b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) }); return b }
const toDeco = async (b) => { await b.go(srv.url + 'hyeong/#/play/sangsang-dohwaji', 1500); await press(b, '마음대로 그리기', 6000, true); await sleep(700); await press(b, '다 골랐어', 4000, true); await sleep(900) }

const hyeong = async () => {
  const b = await open()
  await b.go(srv.url + 'hyeong/#/main', 1500); await b.ev(SETUP); await b.ev(album('hyeong'))
  await b.ev(`(()=>{const k='dundeuni:hyeong:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.gamesOff=['blocks'];localStorage.setItem(k,JSON.stringify(v))})()`)
  for (const again of [false, true]) {
    await b.go(srv.url + 'hyeong/#/main', 1200)
    await toDeco(b); if (!again) await shot(b, 'deco')
    const has = await press(b, '내 괴물', 5000); await sleep(1500)
    const n = await b.ev(cards)
    line(has && n === 3, `형 방 ${again ? '껐다 켠 뒤' : '블록 놀이를 꺼도'} 「내 괴물」 서랍: 괴물 ${n}마리`)
    if (!again) await shot(b, 'drawer')
  }
  /* 괴물 1 + 탈것 5 */
  await b.ev(`document.querySelector('image[data-monster]').closest('button').click()`); await sleep(500)
  await press(b, '탈것', 3000); await sleep(500)
  const add = await b.ev(`(async()=>{const l=[...document.querySelectorAll('button svg')].map(s=>s.closest('button')).filter(x=>/sCard/.test(x.className)).slice(0,5);for(const x of l){x.click();await new Promise(r=>setTimeout(r,250))}return document.querySelectorAll('svg g[data-u]').length})()`)
  await shot(b, 'six'); await press(b, '움직여라'); await sleep(5000)
  const MOVE = `(()=>{const us=[...document.querySelectorAll('svg g[data-u]')];const pos=()=>us.map(u=>{const r=u.querySelector('g[class*="mv_"]')?.getBoundingClientRect();return r?r.x+','+r.y:''});const a=pos();return new Promise(res=>setTimeout(()=>{const c=pos();res({n:us.length,move:a.filter((x,i)=>x&&x!==c[i]).length})},700))})()`
  const v = await b.ev(MOVE)
  line(v?.n >= 6 && v.move === v.n, `「움직여라!」 5초 뒤 스티커 ${v?.n}개 가운데 ${v?.move}개가 움직임 (붙인 것 ${add})`)
  await shot(b, 'moving')
  line(!b.errs.length, '형 방 도화지 오류 ' + b.errs.length + ' ' + b.errs.join(' ')); b.close()
}
const take = async (room) => {
  const b = await open()
  await b.go(srv.url + room + '/#/main', 1500); await b.ev(SETUP); await b.ev(album(room))
  if (room === 'dong') {
    await b.go(srv.url + 'dong/#/play/sangsang-dohwaji', 1500); await press(b, '그림 꾸미기', 5000, true); await sleep(700); await press(b, '들판', 4000, true); await sleep(1200)
    const n = await b.ev(`document.querySelectorAll('[data-sticker="monster"]').length`); await shot(b, 'dong-page1')
    line(n === 1, `동생 방 스티커 첫 쪽에 괴물 ${n}마리`)
    await b.go(srv.url + 'dong/#/main', 800)
  }
  await b.go(srv.url + room + '/#/play/monster-maker', 1800)
  if (room === 'dong') { const p = await b.ev(`(()=>{const e=document.querySelectorAll('[data-menu]')[2];const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); await b.tap(...p) } else await press(b, '내 괴물들', 5000, true)
  await sleep(2500); await press(b, '괴물 0', 4000, true); await sleep(900); await shot(b, room + '-show')
  const ok = await press(b, '도화지에 데려가기', 5000, true); await sleep(2600)
  const at = await b.ev(`(()=>{const i=document.querySelector('g[data-u] image[data-monster]'),s=i?.closest('svg').getBoundingClientRect(),r=i?.getBoundingClientRect();return r?{url:location.hash,mid:Math.round((r.x+r.width/2-s.x)/s.width*100),h:Math.round(r.height/s.height*100)}:null})()`)
  await shot(b, room + '-taken')
  line(ok && at?.mid > 40 && at?.mid < 60 && /sangsang/.test(at.url), `${room === 'dong' ? '동생' : '형'} 방 「도화지에 데려가기」 → 바로 도화지 가운데 ${JSON.stringify(at)}`)
  line(!b.errs.length, `${room} 오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
await Promise.all([hyeong(), take('hyeong'), take('dong')])
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:canvas 통과')
process.exit(bad ? 1 : 0)
