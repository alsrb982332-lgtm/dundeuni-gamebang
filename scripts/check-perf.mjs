/* 14차 A-7: npm run check:perf — 형 방 화면마다 느린 태블릿 흉내(CPU 6배 느리게, 800×1280)
   ① 눌러서 다음 화면이 그려지기까지 0.1초 이하(눌린 모습이 바로 나오는지 = 첫 프레임까지)
   ② 끝없이 도는 움직임 화면당 3개 이하 ③ 가만히 60초(빠른 검사는 8초) 동안 상관없는 내려받기 없음
   먼저 npm run build. --long 이면 60초 기다림 */
import { ROOM_ARG, ROOM_NAME, SCREENS, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const LONG = process.argv.includes('--long')
const srv = await serveDist()
const b = await openBrowser()
const room = srv.url + ROOM_ARG + '/'
await b.go(room + '#/main', 3000)
await b.ev(SETUP)
const reqs = []
b.on((m) => { if (m.method === 'Network.requestWillBeSent') reqs.push(m.params.request.url) })
await b.send('Emulation.setCPUThrottlingRate', { rate: 6 })

const ANIM = `(()=>{let n=0;const docs=[document];for(const f of document.querySelectorAll('iframe')){try{f.contentDocument&&docs.push(f.contentDocument)}catch{}}
for(const d of docs)for(const a of d.getAnimations())if(a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity)n++;return n})()`
/* 메인 카드 하나를 누르고 → 다음 그림까지 */
const TAPLAT = `new Promise(res=>{const el=[...document.querySelectorAll('button,[role=button],a')].find(e=>{const r=e.getBoundingClientRect();return r.width>150&&r.height>120&&r.y>150});
if(!el)return res(null);const r=el.getBoundingClientRect();const t0=performance.now();
el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
requestAnimationFrame(()=>res(Math.round(performance.now()-t0)))})`

const rows = []
let bad = 0
for (const scr of SCREENS) {
  await b.go(room + '#' + scr, 4000)
  const anim = await b.ev(ANIM)
  const lat = await b.ev(TAPLAT)
  const ok = (anim ?? 0) <= 3 && (lat == null || lat <= 100)
  if (!ok) bad++
  rows.push([scr, anim, lat, ok ? '통과' : '확인'])
}
/* 가만히 두었을 때 — 메인에서 */
await b.go(room + '#/main', 3000)
await sleep(7000) /* 첫 인사·이 화면 말 미리 받기는 이 화면 일이라 빼고 그 뒤부터 */
const n0 = reqs.length
await sleep(LONG ? 60000 : 8000)
const idle = reqs.slice(n0).filter((u) => !u.startsWith('data:') && !/\/(sw|workbox-[^/]+)\.js|favicon/.test(u) && !/art\/clay\/(motion\/)?dino\/\d+\.webp/.test(u)) /* 메인의 깜짝 손님 공룡(1분에 한 번)은 이 화면 그림 */
b.close(); srv.close()

console.log(ROOM_NAME + '\n화면\t끝없는 움직임\t누름→다음 그림(ms, CPU 6배)\t판정')
for (const r of rows) console.log(r.join('\t'))
console.log(`가만히 ${LONG ? 60 : 8}초 동안 내려받기: ${idle.length}개${idle.length ? '\n  ' + idle.slice(0, 10).join('\n  ') : ''}`)
if (idle.length) bad++
console.log(bad ? `\n확인할 곳 ${bad}개` : '\n모두 통과')
process.exit(bad ? 1 : 0)
