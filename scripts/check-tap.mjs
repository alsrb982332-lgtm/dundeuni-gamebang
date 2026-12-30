/* 22차 5장: npm run check:tap — 놀이가 열린 뒤 0.5·1.5·3초에 카드를 누르면 0.2초 안에 움직임이나 소리가 나나 (두 방의 모든 놀이)
   움직임 = 화면의 무엇이든 바뀜(class·모양·새 그림) 또는 누른 카드가 눌리는 모양. 저절로 바뀌는 것과 헷갈리지 않게 누른 카드와 그 둘레만 봄
   쓰는 법: node scripts/check-tap.mjs [hyeong|dong] [주소에 든 글자…] */
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
import { open, walkAll } from './lib/walk.mjs'

const argv = process.argv.slice(2)
const only = argv.find((x) => x === 'hyeong' || x === 'dong'), words = argv.filter((x) => x !== only)
const LIMIT = 200, TIMES = [500, 1500, 3000]
/* 누를 카드 하나: 답 카드 → 없으면 큰 단추 (집·듣기·뒤로는 빼고) */
const CARD = `(()=>{const SKIP=/게임방|듣기|뒤로|그만|설정|부모|돌아|어른|지도로|놀이터로|닫기|놀이 고르기/;
const all=[];const add=(d,dx,dy)=>{for(const e of d.querySelectorAll('[data-opt],.choice,button,[role=button]')){const r=e.getBoundingClientRect();if(r.width<70||r.height<60||!e.getClientRects().length)continue;const cs=d.defaultView.getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity<.1)continue;
const l=(e.getAttribute('aria-label')||e.textContent||'').trim();const opt=e.matches('[data-opt],.choice');if(!opt&&(SKIP.test(l)||e.disabled))continue;const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>d.defaultView.innerWidth||y>d.defaultView.innerHeight)continue;const hit=d.elementFromPoint(x,y);if(!hit||!(e.contains(hit)||hit.contains(e)))continue;all.push({e,l:l.slice(0,14),x:x+dx,y:y+dy,opt})}};
add(document,0,0);document.querySelectorAll('iframe').forEach(f=>{try{const r=f.getBoundingClientRect();add(f.contentDocument,r.left,r.top)}catch{}});
const c=all.find(a=>a.opt)||all[0];if(!c)return null;window.__card=c.e;return {l:c.l,x:c.x,y:c.y,opt:c.opt}})()`
/* 누르는 순간부터 화면에서 직접 잼 */
const ARM = `(()=>{const e=window.__card,d=e.ownerDocument,w=d.defaultView;const R=window.__r={t:0,ms:null,how:''};
const look=()=>{const c=w.getComputedStyle(e),b=e.getBoundingClientRect();return c.transform+c.translate+c.scale+c.filter+c.boxShadow+c.backgroundColor+[b.x,b.y,b.width].map(v=>v.toFixed(1))};let was='';
const done=(how)=>{if(R.t&&R.ms==null){R.ms=Math.round(performance.now()-R.t);R.how=how}};
const mo=new w.MutationObserver(()=>done('화면'));
d.addEventListener('pointerdown',()=>{if(R.t)return;was=look();R.t=performance.now();const a0=(window.__ddAudio||[]).length;const box=e.parentElement&&e.parentElement.parentElement||e;mo.observe(box,{subtree:true,childList:true,attributes:true});
const f=()=>{if(R.ms!=null||performance.now()-R.t>700)return mo.disconnect();if((window.__ddAudio||[]).slice(a0).some(x=>x[0]==='vs'))done('소리');else if(!e.isConnected)done('화면');else if(look()!==was)done('눌림');requestAnimationFrame(f)};requestAnimationFrame(f)},{capture:true,once:true});return 1})()`
const bad = [], none = [], again = []
let n = 0, press = 0, worst = 0
const say = (r) => `「${r.l ?? '?'}」 ${r.ms == null ? r.why ?? '반응 없음' : r.ms + 'ms (' + r.how + ')'}`
async function once(b, base, j, T, opened) {
  if (!opened && !(await open(b, base, j.url, j.pre, undefined, 0))) return { why: '다시 못 들어감' }
  /* 놀이가 열린 때 = 메뉴가 사라지고 누를 카드가 보인 때 */
  await sleep(250)
  let c = null
  for (let i = 0; i < 60 && !c; i++) { c = await b.ev(CARD); if (!c?.x) { c = null; await sleep(80) } }
  if (!c) return 'none'
  await sleep(T)
  const c2 = await b.ev(CARD); if (c2?.x) c = c2
  if ((await b.ev(ARM)) !== 1) return { l: c.l, why: '못 잼' }
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y }] }); await sleep(60)
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(450)
  const r = await b.ev('window.__r')
  return r?.t ? { l: c.l, ms: r.ms, how: r.how } : { l: c.l, why: '누름이 닿지 않음' }
}
const secs = await walkAll({ rooms: only ? [only] : undefined, words, lanes: 16, lastWait: 0, skipHub: true, onStart: (b) => b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'if(window===top)window.__ddAudio=[]' }), onFail: (j, where, why) => bad.push(`${j.room} · ${where} · ${why}`),
  visit: async (b, j, where, base) => {
    if (j.hub) return
    const who = `${j.room === 'dong' ? '동생' : '형'} · ${where}`
    for (const T of TIMES) {
      const r = await once(b, base, j, T, T === TIMES[0])
      if (r === 'none') { none.push(who); return }
      n++
      if (r.how === '눌림') press++
      if (r.ms != null && r.ms <= LIMIT) worst = Math.max(worst, r.ms)
      else again.push([who, j, T, r]) /* 여럿이 같이 도는 중이라 늦었을 수 있음 → 끝나고 혼자 다시 */
    }
  } })
/* 늦었던 것만 브라우저 하나로 다시 재서 판정 */
if (again.length) {
  const srv = await serveDist('dist', '/dundeuni-gamebang/', 'public'), b = await openBrowser()
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'if(window===top)window.__ddAudio=[]' })
  let room = ''
  for (const [who, j, T, first] of again) {
    const base = srv.url + j.room + '/'
    if (room !== j.room) { await b.go(base + '#/main', 1200); await b.go(srv.url + '__blank.html', 300); await b.ev(SETUP); await b.ev("localStorage.setItem('dundeuni:" + j.room + ":playLimit17','1')"); room = j.room }
    const r = await once(b, base, j, T, false)
    if (r !== 'none' && r.ms != null && r.ms <= LIMIT) { worst = Math.max(worst, r.ms); continue }
    bad.push(`${who} · ${T / 1000}초 · ${r === 'none' ? '카드 없음' : say(r)} (처음엔 ${say(first)})`)
  }
  b.close(); srv.close()
}
console.log(`\n[check:tap] ${n}번 누름 · 가장 늦은 반응 ${worst}ms · 눌리는 모양이 먼저 ${press}번 · ${secs}초`)
if (none.length) console.log('  (누를 카드가 없는 놀이 — 그리기·쓰기: ' + none.join(' / ') + ')')
for (const x of bad.sort()) console.log('  ✗ ' + x)
console.log(bad.length || !n ? `실패 ${bad.length}가지` : '✅ 모두 0.2초 안')
process.exit(bad.length || !n ? 1 : 0)
