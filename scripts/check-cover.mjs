/* 19차 1-3: npm run check:cover — 집·듣기·지도 버튼과 칭찬 친구가 글자·그림·버튼을 가리거나, 글자가 화면 밖으로 잘리는지
   먼저 npm run build (dist/ 를 씀). 두 방 · 세로 800×1280 · 가로 1280×800 (`-- dong`·`-- 가로` 로 하나만)
   - 놀이 입구(묶음 화면)의 큰 버튼을 하나씩 눌러 들어가서도 봄 (1단계 복사본 iframe 안도)
   - 칭찬 친구는 화면마다 한 번 불러 내서 (dd:praise) 나온 순간을 봄
   - 겹침 = 6px 넘게 (가로·세로 모두) */
import { spawnSync } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const room = process.argv.find((x) => x === 'hyeong' || x === 'dong')
const orient = process.argv.find((x) => x === '세로' || x === '가로')
if (!room || !orient) {
  let bad = 0
  for (const r of room ? [room] : ['hyeong', 'dong']) for (const o of orient ? [orient] : ['세로', '가로']) bad += spawnSync(process.execPath, ['scripts/check-cover.mjs', r, o, ...process.argv.slice(2).filter((x) => x.startsWith('/'))], { stdio: 'inherit' }).status ? 1 : 0
  process.exit(bad ? 1 : 0)
}
const ONLY = process.argv.slice(2).filter((x) => x.startsWith('/'))
const HUBS = ONLY.length ? ONLY : room === 'dong'
  ? ['/main', '/play/play-path', '/play/baby-words', '/play/baby-nums', '/play/baby-imagine', '/play/sound-quiz', '/play/dino', '/play/trace', '/play/puzzle', '/play/heart-hub']
  : ['/main', '/play/today-learn', '/play/hangul-town', '/play/num-think', '/play/english-town', '/play/hyeonga-rang', '/play/dino', '/play/trace', '/play/sound-quiz', '/play/heart-hub', '/play/blocks', '/play/alpha-monster', '/play/puzzle']
const [W, H] = orient === '세로' ? [800, 1280] : [1280, 800]
const srv = await serveDist()
const base = srv.url + room + '/'

/* 페이지 안에서: 가림·잘림 찾기 */
const PROBE = `(()=>{
const W=innerWidth,H=innerHeight,out=[];
const vis=(e,cs)=>cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05;
const hidden=(e)=>{for(let n=e;n;n=n.parentElement){const cs=getComputedStyle(n);if(n.getAttribute&&n.getAttribute('aria-hidden')==='true')return true;if(!vis(n,cs))return true}return false};
const name=(e)=>((e.getAttribute&&e.getAttribute('aria-label'))||e.textContent||e.tagName).trim().replace(/\\s+/g,' ').slice(0,18);
const ctrls=[];
const add=(sel,label)=>document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(r.width>4&&!hidden(e))ctrls.push({e,label,r})});
add('[aria-label="게임방으로"]','집 버튼');add('[data-listen]','듣기 버튼');add('[aria-label*="지도로"],[aria-label="놀이터로"]','지도 버튼');
document.querySelectorAll('[aria-live="polite"]').forEach(e=>{if(/comp/.test(e.className)&&/on/.test(e.className)){const r=e.getBoundingClientRect();if(r.width>4)ctrls.push({e,label:'칭찬 친구',r})}});
const content=[];
const collect=(doc,dx,dy)=>{
  doc.querySelectorAll('button,[role=button],img,svg,canvas,[data-opt],h1,h2,h3,p,span,b,label,div').forEach(e=>{
    if(e.tagName==='DIV'||e.tagName==='SPAN'){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return}
    if(e.closest&&e.closest('svg')&&e.tagName!=='svg'&&e.tagName!=='SVG')return;
    let r0=e.getBoundingClientRect();
    const tn=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());
    if(tn.length&&!/^(BUTTON|IMG|SVG|CANVAS)$/i.test(e.tagName)&&!e.matches('[role=button],[data-opt]')){const rg=doc.createRange();rg.setStartBefore(tn[0]);rg.setEndAfter(tn[tn.length-1]);r0=rg.getBoundingClientRect()}
    if(r0.width<10||r0.height<10)return;
    if(r0.width*r0.height>W*H*0.35)return;
    if(hidden(e))return;
    content.push({e,r:{left:r0.left+dx,top:r0.top+dy,right:r0.right+dx,bottom:r0.bottom+dy},txt:[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())});
  });
  doc.querySelectorAll('iframe').forEach(f=>{try{const r=f.getBoundingClientRect();if(f.contentDocument)collect(f.contentDocument,dx+r.left,dy+r.top)}catch{}});
};
collect(document,0,0);
const ov=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>6;
for(const c of ctrls)for(const x of content){if(c.e.contains(x.e)||x.e.contains(c.e))continue;if(ov(c.r,x.r))out.push(c.label+' ↔ '+name(x.e))}
/* 글자가 화면 밖으로 (옆으로 넘기는 줄 안은 빼고) */
for(const x of content){if(!x.txt)continue;const r=x.r;if(r.left<-6||r.right>W+6){let sc=false;for(let n=x.e.parentElement;n;n=n.parentElement){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){sc=true;break}}if(!sc)out.push('화면 밖 ↔ '+name(x.e))}}
return [...new Set(out)].slice(0,8)})()`
const BTNS = `(()=>[...document.querySelectorAll('button,[role=button]')].map(e=>{const r=e.getBoundingClientRect();return {l:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,24),x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})
  .filter(b=>b.w>=90&&b.h>=80&&b.y>0&&b.y<innerHeight&&b.x<innerWidth&&!/게임방|듣기|뒤로|그만|설정|부모|돌아|어른/.test(b.l)))()`
const rows = []
let bad = 0
const look = async (b, where) => {
  let f = JSON.parse((await b.ev(`JSON.stringify(${PROBE})`)) || '[]')
  await b.ev(`window.dispatchEvent(new CustomEvent('dd:praise',{detail:{big:true}}));1`)
  await sleep(700)
  f = [...new Set([...f, ...JSON.parse((await b.ev(`JSON.stringify(${PROBE})`)) || '[]')])]
  if (f.length) bad++
  rows.push([where, f.length ? '실패' : '통과', f.join(' / ')])
}
const lane = async (hubs) => {
  const b = await openBrowser({ w: W, h: H })
  await b.go(base + '#/main', 2500)
  await b.ev(SETUP)
  for (const hub of hubs) {
    await b.go(base + '#' + hub, 2800)
    await look(b, hub)
    if (hub === '/main') continue
    const list = JSON.parse((await b.ev(`JSON.stringify(${BTNS})`)) || '[]').slice(0, 12)
    const seen = new Set()
    for (const it of list) {
      if (seen.has(it.l)) continue
      seen.add(it.l)
      await b.go(base + '#' + hub, 2400)
      const now = JSON.parse((await b.ev(`JSON.stringify(${BTNS})`)) || '[]')
      const t = now.find((x) => x.l === it.l)
      if (!t) continue
      await b.tap(t.x, t.y)
      await sleep(2600)
      await look(b, hub + ' › ' + it.l)
    }
  }
  b.close()
}
try {
  const n = 3, parts = Array.from({ length: n }, (_, i) => HUBS.filter((_, k) => k % n === i))
  await Promise.all(parts.map(lane))
} finally { srv.close() }
console.log(`\n[check:cover] ${room === 'dong' ? '동생 방' : '형 방'} · ${orient} ${W}×${H}`)
for (const r of rows.filter((r) => r[1] !== '통과')) console.log('  ' + r.join(' · '))
console.log(bad ? `실패 ${bad}곳 / ${rows.length}화면` : `모두 통과 (${rows.length}화면)`)
process.exit(bad ? 1 : 0)
