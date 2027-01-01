/* 21차 5장: 두 방의 메뉴와 놀이를 여러 브라우저로 나눠 하나씩 들어가 보기 (check-cover · check-pics · check-ask 가 같이 씀)
   walkAll({ rooms, words, visit(b, job, where) }) — 화면마다 visit 을 부름. job.hub = 놀이 고르기 화면 */
import { openBrowser, serveDist, SETUP, sleep } from './browse.mjs'

/* [주소, 먼저 누를 것] — 적힌 화면의 큰 버튼을 하나씩 들어가 봄 */
export const HUBS = {
  hyeong: [['/main'], ['/mydino'], ['/play/today-learn'], ['/play/hangul-town'], ['/play/num-think', ['수 놀이']], ['/play/num-think', ['수 놀이', '다음 쪽']], ['/play/num-think', ['생각 놀이']], ['/play/num-think', ['생각 놀이', '다음 쪽']], ['/play/num-think', ['더 놀기']], ['/play/english-town'], ['/play/playground'], ['/play/hyeonga-rang'], ['/play/dino'], ['/play/trace'], ['/play/sound-quiz'],
    ['/play/heart-hub'], ['/play/blocks'], ['/play/alpha-monster'], ['/play/puzzle'], ['/play/storybook'], ['/play/maeum-ilgi'], ['/play/maeum-nalssi'], ['/play/banjjak-habits'], ['/play/banjjak-habits', ['시작']], ['/play/monster-maker'], ['/play/sangsang-dohwaji'], ['/play/dance-party'], ['/play/buddy-talk']],
  dong: [['/main'], ['/mydino'], ['/play/play-path'], ['/play/baby-words'], ['/play/baby-nums'], ['/play/baby-imagine'], ['/play/sound-quiz'], ['/play/dino'], ['/play/trace'], ['/play/puzzle'], ['/play/heart-hub'], ['/play/storybook'], ['/play/maeum-ilgi'], ['/play/maeum-nalssi'], ['/play/banjjak-habits'], ['/play/monster-maker'], ['/play/sangsang-dohwaji'], ['/play/dance-party']],
}
const NOENTER = /^\/(main|mydino)|today-learn|play-path/
export const LIST = `(()=>{const out=[];const add=(doc,dx,dy)=>{for(const e of doc.querySelectorAll('button,[role=button]')){const r=e.getBoundingClientRect();const cs=doc.defaultView.getComputedStyle(e);if(!e.getClientRects().length||cs.visibility==='hidden'||e.disabled||r.width<90||r.height<60)continue;
const l=(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,24);if(/^🔈|게임방으로|듣기|뒤로|그만|설정|부모|돌아|어른|수 놀이|생각 놀이|더 놀기|쪽$|지도로|닫기/.test(l))continue;out.push(l)}};
add(document,0,0);document.querySelectorAll('iframe').forEach(f=>{try{add(f.contentDocument,0,0)}catch{}});return [...new Set(out)]})()`
export const FIND = (l) => `(()=>{const L=${JSON.stringify(l)};const N=s=>s.replace(/[^가-힣a-zA-Z0-9]/g,'')/* 이모지는 그림으로 바뀌며 사라짐 (22차) */,LN=N(L);const look=(doc,dx,dy)=>{for(const e of doc.querySelectorAll('button,[role=button]')){const t=(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,24);if(t===L||(LN&&N(t)===LN)||(L.length<6&&t.includes(L))){if(!e.getClientRects().length)continue;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+dx+r.width/2,r.top+dy+r.height/2]}}return null};
let p=look(document,0,0);if(p)return p;for(const f of document.querySelectorAll('iframe')){const r=f.getBoundingClientRect();try{p=look(f.contentDocument,r.left,r.top)}catch{}if(p)return p}return null})()`
/** 답 카드 자리 (놀이 틀 [data-opt] · 복사본 .choice) */
export const OPTS = `(()=>{const o=[];const add=(doc,dx,dy)=>doc.querySelectorAll('[data-opt],.choice').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>20)o.push([r.left+dx+r.width/2,r.top+dy+r.height/2])});add(document,0,0);document.querySelectorAll('iframe').forEach(f=>{const r=f.getBoundingClientRect();try{add(f.contentDocument,r.left,r.top)}catch{}});return {o,right:!!document.querySelector('[data-right]')||[...document.querySelectorAll('iframe')].some(f=>{try{return !!f.contentDocument.querySelector('.choice.right')}catch{return false}})}})()`


/* lastWait = 마지막으로 누른 뒤 기다리는 시간 (check-tap·check-cut 은 0 — 열리는 순간부터 봄) */
export async function open(b, base, url, pre, onOpen, lastWait = 1700) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 800, height: 1280, deviceScaleFactor: 1, mobile: true })
  const quick = lastWait === 0 /* 열리는 순간부터 보는 검사 — 버튼이 보이면 바로 들어감 */
  await b.go(base + '#' + url, quick ? 100 : 500)
  for (let i = 0; i < 40; i++) { if ((await b.ev(LIST))?.length) break; await sleep(150) } /* 컴퓨터가 바빠도 화면이 뜰 때까지 */
  await sleep(quick ? 450 : 900)
  await onOpen?.(b)
  for (const l of pre) { let p; for (let i = 0; i < 25; i++) { p = await b.ev(FIND(l)); if (Array.isArray(p)) break; await sleep(200) } if (!Array.isArray(p) && l === '다음 쪽') continue /* 한 쪽뿐인 날도 있음 */; if (!Array.isArray(p)) return false; await b.tap(...p); await sleep(pre.at(-1) === l ? lastWait : quick ? 450 : 700) }
  return true
}
/** 방 두 곳을 lanes 개의 브라우저로. 놀이 고르기 화면을 만나면 그 안 놀이를 줄에 더함 */
export async function walkAll({ rooms = ['hyeong', 'dong'], words = [], dist = 'dist', lanes = 8, max = 12, onStart, onOpen, visit, onFail, skipHub, lastWait }) {
  const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), t0 = Date.now()
  const jobs = []
  for (const room of rooms) for (const [url, pre = []] of HUBS[room]) if (!words.length || words.some((w) => (url + ' ' + pre.join(' ')).includes(w))) jobs.push({ room, url, pre, hub: true })
  let active = 0
  const lane = async () => {
    let b, room = ''
    for (;;) {
      const j = jobs.shift()
      if (!j) { if (!active) break; await sleep(200); continue }
      active++
      const base = srv.url + j.room + '/', where = j.url + j.pre.map((x) => ' › ' + x).join('')
      try {
        if (!b) { b = await openBrowser(); await onStart?.(b) }
        if (room !== j.room) { await b.go(base + '#/main', 1800); await b.go(srv.url + '__blank.html', 300) /* 앱이 닫히며 저장한 뒤에 설정을 바꿔야 남음 */; await b.ev(SETUP); await b.ev("localStorage.setItem('dundeuni:" + j.room + ":playLimit17','1')"); room = j.room }
        const wait = j.hub ? undefined : lastWait
        if (!(await open(b, base, j.url, j.pre, onOpen, wait)) && !(await open(b, base, j.url, j.pre, onOpen, wait))) { onFail?.(j, where, '못 들어감'); continue }
        if (j.hub && !NOENTER.test(j.url)) { const l = await b.ev(LIST); if (Array.isArray(l)) for (const x of l.slice(0, max).reverse()) if (!j.pre.includes(x)) jobs.unshift({ room: j.room, url: j.url, pre: [...j.pre, x] }) }
        if (!j.hub || !skipHub || NOENTER.test(j.url)) await visit(b, j, where, base)
      } catch (e) { onFail?.(j, where, '오류 ' + String(e).slice(0, 100)) } finally { active-- }
    }
    b?.close()
  }
  try { await Promise.all(Array.from({ length: lanes }, lane)) } finally { srv.close() }
  return Math.round((Date.now() - t0) / 1000)
}
