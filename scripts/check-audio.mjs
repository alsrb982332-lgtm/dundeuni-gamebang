/* 14차 B-3: npm run check:audio — 형 방 놀이마다 화면을 마구 누르며 목소리의 시작·끝을 기록
   통과 기준: ① 두 목소리가 겹친 적 0번 ② 듣기 버튼 → 소리 0.15초 이하 ③ 빈 곳을 10번 눌러도 안내가 끝까지
   먼저 npm run build (dist/ 를 씀). PC 의 Edge/Chrome 으로 (헤드리스, 소리는 끈 채 시간만 잼) */
import { ROOM_ARG, ROOM_NAME, SCREENS, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const srv = await serveDist()
const room = srv.url + ROOM_ARG + '/'
const INSTR = '1'
const STEP = ROOM_ARG === 'dong' ? ['/play/baby-words', '/play/baby-nums', '/play/sound-quiz', '/play/monster-maker', '/play/dino', '/play/play-path'] : ['/play/num-think', '/play/english-town', '/play/monster-maker']
const BIG = `(()=>{const r=[...document.querySelectorAll('button')].map(e=>e.getBoundingClientRect()).find(r=>r.width>150&&r.height>120);return r?[r.x+r.width/2,r.y+r.height/2]:null})()`
const EMPTY = `(()=>{const HIT='button,[role=button],a,input,label,select,textarea,img,svg,canvas,video,[onclick],[tabindex],[draggable=true]';
const busy=(d,x,y)=>{const e=d.elementFromPoint(x,y);if(!e)return true;if(e.tagName==='IFRAME'){try{const r=e.getBoundingClientRect();return busy(e.contentDocument,x-r.x,y-r.y)}catch{return true}}
let n=e;for(let k=0;n&&k<12;k++,n=n.parentElement){if(n.matches&&n.matches(HIT))return true;const c=getComputedStyle(n);if(c.cursor==='pointer')return true}return false};
for(let y=innerHeight*0.12;y<innerHeight*0.95;y+=37)for(let x=44;x<innerWidth-44;x+=41)if([[0,0],[-40,0],[40,0],[0,-40],[0,40],[-28,-28],[28,28],[-28,28],[28,-28]].every(([dx,dy])=>!busy(document,x+dx,y+dy)))return [x,y];return null})()`
/* 겹침: 시작·끝을 시간순으로 → 동시에 2개 이상 */
const analyse = (log) => {
  const ev = log.filter(([k]) => k !== 'vx').map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let n = 0, max = 0
  for (const [, d] of ev) { n = Math.max(0, n + d); max = Math.max(max, n) }
  return max
}
const rows = []
let bad = 0
const LIST = SCREENS.filter((s) => s !== '/mydino')
/* 16차: 창 4개가 화면을 나눠 맡음 (한 창에 하나씩 — 재는 방법은 그대로) */
const lane = async (n) => {
const b = await openBrowser()
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[]' })
await b.go(room + '#/main', 3000)
await b.ev(SETUP)
for (const scr of LIST.filter((_, i) => i % 4 === n)) {
  await b.go(room + '#' + scr, 2800)
  await b.ev(INSTR)
  /* ① 빈 곳(화면 가운데 위 배경)을 10번 — 안내가 끝까지 나오는지 */
  await sleep(300)
  const n0 = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').length
  /* 정말 빈 곳 = 누를 것(버튼·그림·카드·글자판)이 40px 안에 없는 자리 (손가락 보정이 가까운 버튼을 눌러 주므로) */
  const spot = await b.ev(EMPTY) /* 빈 곳이 없는 화면(카드로 꽉 참)은 건너뜀 */
  const taps = []
  for (let i = 0; spot && i < 10; i++) { taps.push(await b.ev('performance.now()')); await b.tap(spot[0], spot[1]); await sleep(60) }
  await sleep(600)
  const cut = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').slice(n0).filter(([k, t]) => k === 'vx' && taps.some((p) => t >= p && t <= p + 150)).length /* 누른 직후 끊긴 것만 (화면이 스스로 다음 말로 넘어간 것은 빼고) */
  /* ② 듣기 버튼이 있으면 안내 중에 누르기 → 소리까지 걸린 시간 */
  /* 첫 화면이 고르기뿐인 놀이는 첫 놀이 하나에 들어가서 듣기 버튼을 잼 */
  if (STEP.includes(scr)) {
    const big = await b.ev(BIG)
    if (big) { await b.tap(big[0], big[1]); await sleep(2500) }
  }
  const listen = await b.ev(`(()=>{const el=document.querySelector('[data-listen],[aria-label*="다시 듣기"],[aria-label="듣기"]');if(!el)return null;const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`)
  let lat = null
  if (listen) {
    const before = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').length
    const t0 = await b.ev('performance.now()')
    await b.tap(listen[0], listen[1])
    for (let i = 0; i < 40; i++) {
      await sleep(25)
      const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')
      const s = log.slice(before).find(([k, t]) => k === 'vs' && t >= t0)
      if (s) { lat = Math.round(s[1] - t0); break }
    }
  }
  /* ③ 60번 마구 누르기 (집 버튼 자리는 빼고) */
  for (let i = 0; i < 60; i++) {
    const x = 160 + ((i * 137) % 560), y = 220 + ((i * 263) % 980)
    await b.tap(x, y)
    await sleep(70)
    if (i % 15 === 14) { const h = await b.ev('location.hash'); if (!String(h).includes(scr.split('/').pop())) { await b.go(room + '#' + scr, 2000); await b.ev(INSTR) } }
  }
  await sleep(1500)
  const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')
  const overlap = analyse(log) > 1
  const ok = !overlap && (lat == null || lat <= 150) && !cut
  if (!ok) bad++
  rows.push({ 화면: scr, 목소리수: log.filter(([k]) => k === 'vs').length, 겹침: overlap ? '있음' : '0', '듣기→소리(ms)': lat ?? '-', '빈곳 끊김': !spot ? '빈 곳 없음' : cut ? `${cut}번` : '0', 결과: ok ? '통과' : '확인' })
  process.stdout.write('.')
}
b.close()
}
await Promise.all([0, 1, 2, 3].map(lane))
rows.sort((a, c) => LIST.indexOf(a.화면) - LIST.indexOf(c.화면))
console.log()
console.table(rows)
srv.close()
console.log(bad ? `❌ check:audio — ${bad}개 화면 확인 필요` : ROOM_NAME + ' ✅ check:audio 통과 (겹침 0 · 듣기→소리 0.15초 이하)')
process.exit(bad ? 1 : 0)
