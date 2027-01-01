/* 23번 의뢰서 5장: npm run check:bed — 잘 시간 화면 + 마음일기 숨기기·다시 켜기 (두 방, npm run build 뒤, 약 1분)
   ① 숨김: 어두워짐 → 「잘 자」 → 30초 뒤 메인, 마음일기 주소로 안 감, 다시 열어도 그날은 안 어두워짐
   ② 켬: 예전처럼 5초 뒤 마음일기로  ③ 메인 8장 · 숨긴 주소로 열면 메인 · 영상·달력 그대로   (사진: node scripts/check-bed.mjs <폴더>) */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const shots = process.argv[2]
if (shots) fs.mkdirSync(shots, { recursive: true })
const srv = await serveDist()
let bad = 0
const ok = (room, name, pass, note = '') => { if (!pass) bad++; console.log(`${pass ? '  ✓' : '  ✗'} ${room === 'dong' ? '동생 방' : '형 방'} ${name}${note ? ' — ' + note : ''}`) }
const CLOCK = `(()=>{const R=Date,off=new R('2026-12-30T20:31:00')-R.now();class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}}window.Date=D})()`
const HASH = `location.hash.replace(/\\?.*/,'')`
const prep = (room, ilgi, bed) => `(()=>{localStorage.setItem('dundeuni:test:ilgi','1');localStorage.setItem('dundeuni:${room}:playLimit17','1');
  let k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.dailyLimitMin=0;v.ilgiShow=${ilgi};localStorage.setItem(k,JSON.stringify(v));
  k='dundeuni:${room}:maeumIlgi';v=JSON.parse(localStorage.getItem(k)||'{}');v.version=1;v.cfg={bedOn:${bed},weekday:'20:30',weekend:'20:30',place:'',video:true};localStorage.setItem(k,JSON.stringify(v));
  localStorage.setItem('dundeuni:quietTest','1');return 1})()`
const shot = async (b, name) => { if (!shots) return; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${shots}/${name}.jpg`, Buffer.from(p.result.data, 'base64')) }
/* 설정은 앱이 없는 빈 화면에서 바꿈 (앱이 닫히며 다시 저장하지 않게) */
const start = async (room, ilgi, bed) => {
  const b = await openBrowser()
  await b.go(srv.url + room + '/#/main', 2000); await b.go(srv.url + '__blank.html', 400)
  await b.ev(SETUP); await b.ev(prep(room, ilgi, bed))
  return b
}
const DARK = `!!document.querySelector('[role=dialog][aria-label="잘 시간"]')`
async function bedOff(room) {
  const b = await start(room, false, true)
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK + ';window.__ddQuiet=[];window.__ddAudio=[];window.__hash=[];setInterval(()=>{const h=location.hash;if(window.__hash.at(-1)!==h)window.__hash.push(h)},50)' })
  await b.go(srv.url + room + '/#/play/' + (room === 'dong' ? 'heart-hub' : 'dino-village'), 1500); await b.tap(400, 1270)
  let t = 0; for (; t < 60 && !(await b.ev(DARK)); t++) await sleep(200)
  const t0 = Date.now(); ok(room, '숨김: 잘 시간에 어두워짐', t < 60)
  await sleep(6500); await shot(b, `잘시간_${room}`)
  const text = await b.ev(`document.querySelector('[role=dialog][aria-label="잘 시간"]')?.innerText`)
  ok(room, '숨김: 「잘 자」 말', /잘 자, 내일 또 놀자!/.test(text ?? ''), String(text))
  while (Date.now() - t0 < 45000 && await b.ev(DARK)) await sleep(150)
  const sec = (Date.now() - t0) / 1000
  ok(room, '숨김: 30초 뒤 메인', Math.abs(sec - 30) < 2.5 && (await b.ev(HASH)) === '#/main', `${sec.toFixed(1)}초 · ${await b.ev(HASH)}`)
  const q = await b.ev('JSON.stringify(window.__ddQuiet)')
  const said = JSON.parse(q ?? '[]').filter((x) => x.played).map((x) => x.text)
  ok(room, '숨김: 저절로 나온 말은 「잘 자」 하나', said.filter((x) => /잘 자/.test(x)).length === 1 && !said.some((x) => /놀까|놀이를/.test(x)), said.join(' | '))
  ok(room, '숨김: 마음일기로 안 감', !(await b.ev('window.__hash.join()')).includes('maeum-ilgi'))
  await b.go(srv.url + room + '/#/play/' + (room === 'dong' ? 'heart-hub' : 'dino-village'), 1500); await b.tap(400, 1270); await sleep(5000)
  ok(room, '숨김: 다시 열어도 그날은 안 어두워짐', !(await b.ev(DARK)))
  b.close()
}
async function bedOn(room) {
  const b = await start(room, true, true)
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
  await b.go(srv.url + room + '/#/play/' + (room === 'dong' ? 'heart-hub' : 'dino-village'), 1500); await b.tap(400, 1270)
  let h = ''; for (let i = 0; i < 100 && !/maeum-ilgi/.test(h); i++) { await sleep(200); h = await b.ev(HASH) }
  ok(room, '켬: 잘 시간에 마음일기로 감', /maeum-ilgi/.test(h), h)
  b.close()
}
const CARDS = `[...document.querySelectorAll('main button')].map(e=>(e.getAttribute('aria-label')||e.innerText).trim().split('\\n')[0]).filter(Boolean)`
const COUNT = (room) => `new Promise(res=>{const r=indexedDB.open('dundeuni-diary',1);r.onsuccess=()=>{const q=r.result.transaction('clips').objectStore('clips').getAll();q.onsuccess=()=>res(q.result.filter(c=>c.room==='${room}').map(c=>c.id+':'+c.blob.size).sort().join())};r.onerror=()=>res('오류')})`
const DAYS = (room) => `JSON.stringify(JSON.parse(localStorage.getItem('dundeuni:${room}:maeumIlgi')).days)`
async function hide(room) {
  const b = await start(room, true, false)
  await b.ev(`(async()=>{const k='dundeuni:${room}:maeumIlgi',v=JSON.parse(localStorage.getItem(k));v.days={'2026-12-28':{mood:'happy',clips:['t1','t2'],qs:[{id:'q',t:'시험',clip:'t1'}],sticker:true,at:1},'2026-12-29':{mood:'sad',clips:['t3'],qs:[],sticker:true,at:2}};localStorage.setItem(k,JSON.stringify(v));
    await new Promise((res,rej)=>{const r=indexedDB.open('dundeuni-diary',1);r.onupgradeneeded=()=>{const d=r.result,s=d.createObjectStore('clips',{keyPath:'id'});s.createIndex('day',['room','day']);d.createObjectStore('thumbs',{keyPath:'key'})};r.onsuccess=()=>{const t=r.result.transaction('clips','readwrite');for(const [i,d] of [['t1','2026-12-28'],['t2','2026-12-28'],['t3','2026-12-29']])t.objectStore('clips').put({id:i,room:'${room}',day:d,q:'시험',blob:new Blob(['x'.repeat(50)],{type:'video/webm'}),ms:1000,at:1,mime:'video/webm'});t.oncomplete=()=>{r.result.close();res()};t.onerror=rej};r.onerror=rej});return 1})()`)
  const set = async (on) => { await b.go(srv.url + '__blank.html', 400); await b.ev(`(()=>{const k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k));v.ilgiShow=${on};localStorage.setItem(k,JSON.stringify(v));return 1})()`) }
  const state = async () => { await b.go(srv.url + room + '/#/main', 2200); return { cards: await b.ev(CARDS), clips: await b.ev(COUNT(room)), days: await b.ev(DAYS(room)) } }
  const a = await state(); await set(false)
  const c = await state(); await shot(b, `메인_${room}_세로`)
  await b.go(srv.url + room + '/#/play/maeum-ilgi', 2500); const h = await b.ev(HASH)
  await set(true); const d = await state()
  const stand = room === 'dong' ? /댄스파티/ : /내 친구 버디/
  ok(room, '켬 메인 8장, 맨 끝 마음일기', a.cards.length === 8 && /마음일기/.test(a.cards[7]), a.cards.join(', '))
  ok(room, '숨김 메인 8장, 맨 끝 새 카드, 나머지 자리 그대로', c.cards.length === 8 && stand.test(c.cards[7]) && c.cards.slice(0, 7).join() === a.cards.slice(0, 7).join(), c.cards.join(', '))
  ok(room, '숨긴 주소로 열면 메인', h === '#/main', h)
  ok(room, '숨기고 다시 켜도 영상 3개·달력 그대로', a.clips.split(',').length === 3 && a.clips === c.clips && a.clips === d.clips && a.days === c.days && a.days === d.days && d.cards.join() === a.cards.join(), d.clips)
  b.close()
}
try { await Promise.all(['hyeong', 'dong'].flatMap((r) => [bedOff(r), bedOn(r), hide(r)])) } finally { srv.close() }
console.log(bad ? `✗ check:bed 확인할 것 ${bad}` : '✓ check:bed 통과')
process.exit(bad ? 1 : 0)
