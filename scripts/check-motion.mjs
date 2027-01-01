/* 15차 G: 움직이는 캐릭터 검사 (형 방) — npm run build 뒤 npm run check:motion   (-- --shots <폴더>: 화면마다 0.3초 간격 5장도 저장)
   1. 35종 파일·크기·칸 수가 motion-map.json 과 같은지
   2. 35종 × 모든 동작이 끝나면 0번 칸으로 돌아오는지
   3. 형 방 화면마다 움직이는 캐릭터가 있는지 (6초 안에 칸이 바뀜)
   4. 캐릭터를 10번 눌러도 반응은 정확히 2번, 화면에 다시 들어오면 또 2번 */
import fs from 'node:fs'
import path from 'node:path'
import { DONG_SCREENS, ROOM_ARG, ROOM_NAME, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const shotDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : ''
if (shotDir) fs.mkdirSync(shotDir, { recursive: true })
const bad = []
const fail = (m) => { bad.push(m); console.log('  ✗ ' + m) }

/* ---------- 1. 파일 ---------- */
const MAP = JSON.parse(fs.readFileSync('src/shared/actor/motion-map.json', 'utf8'))
function webpSize(f) {
  const b = fs.readFileSync(f), t = b.toString('latin1', 12, 16)
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)] }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
const fileOf = (k) => path.join('dist/art/clay/motion', k + '.webp')
const keys = Object.keys(MAP)
if (keys.length !== 35) fail('캐릭터가 35종이 아님: ' + keys.length)
let bytes = 0
for (const k of keys) {
  const f = fileOf(k)
  if (!fs.existsSync(f)) { fail('파일 없음: ' + f); continue }
  bytes += fs.statSync(f).size
  const [w, h] = webpSize(f), m = MAP[k]
  if (w !== m.w * m.n || h !== m.h) fail(`${k}: 그림 ${w}×${h} ≠ ${m.w}×${m.n}칸 ×${m.h}`)
}
console.log(`1. 동작 그림 ${keys.length}종 · ${(bytes / 1024 / 1024).toFixed(2)}MB`)
const WHO = keys.map((k) => (k.startsWith('dino/') ? 'dino:' + Number(k.slice(5)) : k.replace('friends/', '')))

const srv = await serveDist()
const open = async () => { const b = await openBrowser(); await b.go(srv.url + ROOM_ARG + '/#/main', 2200); await b.ev(SETUP); await b.go(srv.url + ROOM_ARG + '/#/main', 2200); return b }

/* ---------- 2. 모든 동작 → 0번 칸 ---------- */
async function acts() {
  const b = await open()
  const r = await b.ev(`(async()=>{
    const names=['blink','talk','roar','surprise','laugh','cry','eat','no','tilt','nod','walk','wave','flap','swim','point','clap','smile','call','cheer']
    const out=[]
    await Promise.all(${JSON.stringify(WHO)}.map(async(who)=>{
      const f=document.createElement('iframe');f.style.cssText='position:fixed;left:0;top:0;width:200px;height:200px;opacity:.01;pointer-events:none';document.body.append(f)
      const d=f.contentDocument.createElement('div');d.style.cssText='width:150px;height:150px';f.contentDocument.body.append(d)
      const a=window.ddActor(d,who,{still:true,mouth:false}),done=[],miss=[]
      if(!a){out.push({who,none:1});return}
      for(const n of names){
        const p=a.play(n);if(!d.hasAttribute('data-act')&&n!=='blink')continue
        const me=()=>window.__ddCores().find(x=>x.inFrame&&x.who===who)
        let moved=me().cell!==0||d.getAnimations({subtree:true}).length>0 /* 갸웃·끄덕은 몸만 기울임 */
        const t=setInterval(()=>{if(me()?.cell)moved=true},40)
        const ok=await p;clearInterval(t)
        const c=window.__ddCores().find(x=>x.inFrame&&x.who===who)
        if(!ok)continue
        done.push(n);if(c.cell!==0||c.act)miss.push(n+'→'+c.cell);if(!moved)miss.push(n+' 안 움직임')
      }
      a.destroy();f.remove();out.push({who,done,miss})
    }));return out})()`)
  b.close()
  if (!Array.isArray(r)) return fail('동작 검사 실패: ' + r)
  let n = 0
  for (const x of r) {
    if (x.none) { fail(x.who + ': 배우를 못 만듦'); continue }
    n += x.done.length
    if (x.miss.length) fail(`${x.who}: ${x.miss.join(', ')}`)
    const must = ['blink', 'talk', 'laugh', 'cry']
    const lack = must.filter((m) => !x.done.includes(m))
    if (lack.length || !x.done.some((a) => ['walk', 'flap', 'swim'].includes(a))) fail(`${x.who}: 없는 동작 ${lack.join(',') || '움직이기'}`)
  }
  console.log(`2. ${r.length}종 × 동작 모두 ${n}개 → 끝나면 0번 칸`)
}

/* ---------- 3. 화면마다 ---------- */
const inFrame = (js) => `document.querySelector('iframe').contentWindow.document.${js}`
const SCREENS = ROOM_ARG === 'dong' ? DONG_SCREENS.map((u) => [u, u]) : [
  ['메인', '/main'], ['오늘의 학습', '/play/today-learn'], ['한글 마을', '/play/hangul-town'], ['수·생각', '/play/num-think'], ['영어 마을', '/play/english-town'],
  ['마음·습관', '/play/heart-hub'], ['동화책', '/play/storybook'], ['마음일기', '/play/maeum-ilgi'], ['상상 놀이', '/play/hyeonga-rang'], ['내 공룡', '/mydino'], ['다 자란 내 공룡', '/mydino'],
  ['공룡나라 지도', '/play/dino'],
  ['공룡나라 먹이', '/play/dino', inFrame(`querySelectorAll('.tile')[0].click()`)], ['공룡나라 도와주기', '/play/dino', inFrame(`querySelectorAll('.tile')[4].click()`)],
  ['따라 쓰기', '/play/trace', inFrame(`querySelector('.go-start').click()`)], ['블록 놀이', '/play/blocks', inFrame(`querySelector('#games button').click()`)],
  ['누구 소리일까', '/play/sound-quiz'], ['도화지', '/play/sangsang-dohwaji'], ['괴물 연구소', '/play/monster-maker'], ['퍼즐', '/play/puzzle'],
  ['마음 날씨', '/play/maeum-nalssi'], ['습관 놀이', '/play/banjjak-habits'], ['댄스파티', '/play/dance-party'],
]
let okScr = 0
async function screens(list) {
  const b = await open()
  for (const [name, url, js] of list) {
    if (name === '다 자란 내 공룡') await b.ev(`localStorage.setItem('dundeuni:${ROOM_ARG}:myDino',JSON.stringify({version:1,xp:40,no:71,day:'',learnDay:'',dinoToday:0,seen:40}))`)
    await b.go(srv.url + ROOM_ARG + '/#' + url, 2300)
    if (js) { const r = await b.ev(`(()=>{try{${js};return ''}catch(e){return e.message}})()`); if (r) fail(name + ': 들어가지 못함 ' + r); await sleep(1500) }
    const s = await b.ev(`(async()=>{const cells=new Map();const t0=performance.now();while(performance.now()-t0<6500){for(const c of window.__ddCores()){if(!c.shown)continue;if(!cells.has(c.id))cells.set(c.id,{who:c.who,s:new Set()});cells.get(c.id).s.add(c.cell)}
      if([...cells.values()].some(x=>x.s.size>1)&&performance.now()-t0>${shotDir ? 0 : 500})break;await new Promise(r=>setTimeout(r,40))}
      return {n:cells.size,act:window.__ddCores().filter(c=>c.active).length,move:[...cells.values()].filter(x=>x.s.size>1).map(x=>x.who)}})()`)
    if (!s?.move?.length) fail(`${name}: 움직이는 캐릭터가 없음 ${JSON.stringify(s)}`); else okScr++
    /* 누를 수 있다고 한 캐릭터가 정말 눌리는지 (다른 것에 가려지지 않았는지) */
    const cov = await b.ev(`(()=>{const out=[];const chk=(d)=>{for(const e of d.querySelectorAll('[data-actor-tap]')){if(e.closest('button,[hidden]'))continue;const r=e.getBoundingClientRect();if(r.width<30||r.bottom>d.defaultView.innerHeight)continue;const t=d.elementFromPoint(r.left+r.width/2,r.top+r.height*.6);if(!t||!(e===t||e.contains(t)))out.push(e.getAttribute('data-actor')+'←'+(t&&(t.className||t.tagName)))}};chk(document);for(const f of document.querySelectorAll('iframe'))chk(f.contentDocument);return out})()`)
    if (cov?.length) fail(`${name}: 가려져서 안 눌림 ${cov.join(', ')}`)
    if (s?.act > 5) fail(`${name}: 움직이는 캐릭터 ${s.act}명 (> 5)`)
    if (shotDir) for (let i = 0; i < 5; i++) {
      const t = Date.now()
      const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 })
      fs.writeFileSync(path.join(shotDir, `${name}-${i + 1}.jpg`), Buffer.from(p.result.data, 'base64'))
      await sleep(Math.max(0, 300 - (Date.now() - t)))
    }
  }
  b.close()
}

/* ---------- 4. 10번 눌러도 2번 ---------- */
let tapped = 0
async function taps(list, ilgi = false) {
  const b = await open()
  /* 23번 의뢰서: 마음일기는 숨어 있음 → 부모가 켠 것처럼 하고 봄 */
  if (ilgi) { await b.ev(`(()=>{localStorage.setItem('dundeuni:test:ilgi','1');const k='dundeuni:${ROOM_ARG}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.ilgiShow=true;localStorage.setItem(k,JSON.stringify(v));location.reload()})()`); await sleep(3000) }
  /* 28번 의뢰서: 형 방 공룡나라도 숨어 있음 → 부모가 켠 것처럼 (상상 놀이 안) */
  if (ROOM_ARG === 'hyeong' && list.some((x) => x[1].includes('공룡나라'))) { await b.ev(`(()=>{localStorage.setItem('dundeuni:test:dino','1');const k='dundeuni:hyeong:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.dinoShow=true;localStorage.setItem(k,JSON.stringify(v));location.reload()})()`); await sleep(3000) }
  /* 실제 아이처럼 눌러서 들어가고 집 버튼으로 나옴 (새로 고침 없이) */
  const press = async (q) => {
    for (let i = 0; i < 25; i++) {
      const p = await b.ev(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>${q.startsWith('.') || q.startsWith('[') ? `x.matches(${JSON.stringify(q)})` : `(x.innerText+(x.getAttribute('aria-label')||'')).includes(${JSON.stringify(q)})`}&&x.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
      if (p) { await b.tap(p[0], p[1]); return true }
      await sleep(120)
    }
    return false
  }
  const home = async () => { for (let i = 0; i < 4 && !(await b.ev('location.hash')).includes('/main'); i++) { await press('[aria-label="게임방으로"]'); await sleep(900) } }
  for (const [name, nav, sel, frame, js] of list) {
    const doc = frame ? `document.querySelector('iframe').contentDocument` : 'document'
    for (const round of [1, 2]) {
      await home()
      for (const n of nav) { if (!(await press(n))) fail(`${name}: 「${n}」 버튼이 없음`); await sleep(1100) }
      await sleep(frame ? 1800 : 900)
      if (js) { await b.ev(`(()=>{try{${js}}catch(e){}})()`); await sleep(1500) }
      const at = await b.ev(`(async()=>{const d=${doc},e=d.querySelector(${JSON.stringify(sel)});if(!e)return null;
        for(let i=0;i<60&&e.hasAttribute('data-act');i++)await new Promise(r=>setTimeout(r,60));
        window.__n=[];window.__mo?.disconnect();window.__mo=new MutationObserver(()=>{const a=e.getAttribute('data-act');if(a)window.__n.push(a)});window.__mo.observe(e,{attributes:true,attributeFilter:['data-act']});window.__el=e;
        const r=e.getBoundingClientRect();let x=r.left+r.width/2,y=r.top+r.height*.6;if(d!==document){const f=document.querySelector('iframe').getBoundingClientRect();x+=f.left;y+=f.top}return [x,y]})()`)
      if (!Array.isArray(at)) { fail(`${name}: 캐릭터를 못 찾음 (${sel}) ${at ?? ''} ${await b.ev('location.hash+" "+document.body.innerText.slice(0,80)')}`); break }
      for (let i = 0; i < 10; i++) {
        await b.tap(at[0], at[1]); await sleep(90)
        await b.ev(`(async()=>{for(let i=0;i<60&&window.__el.hasAttribute('data-act');i++)await new Promise(r=>setTimeout(r,50))})()`)
      }
      const got = await b.ev('window.__n')
      if (got.length !== 2 || got[0] === got[1]) fail(`${name} ${round}번째: 10번 눌러 반응 ${got.length}번 (${got.join(',')})`); else tapped++
    }
  }
  b.close()
}
const A = (w) => `[data-actor="${w}"]`
const half = Math.ceil(SCREENS.length / 2)
await Promise.all([
  acts(),
  screens(SCREENS.slice(0, half)), screens(SCREENS.slice(half)),
  taps([['괴물 연구소 괴물', ['상상 놀이', '괴물 연구소'], A('monster')], ['습관 놀이 든든이', ['습관 놀이', '반짝반짝'], A('dundun')]]),
  taps([['마음일기 마음이', ['마음일기'], A('maeumi')]], true),
  taps([...(ROOM_ARG === 'dong' ? [] : [['공룡나라 든든이', ['상상 놀이', '공룡나라'], '#buddy', true], ['도와주기 뒤 도감 공룡', ['상상 놀이', '공룡나라'], '.dx-in', true, `const d=document.querySelector('iframe').contentDocument;d.querySelectorAll('.tile')[0].click();setTimeout(()=>{d.querySelector('#dexBtn').click();d.querySelector('.dex.got').click()},300)`]])]),
])
console.log(`3. 움직이는 캐릭터가 있는 화면 ${okScr}/${SCREENS.length}`)
console.log(`4. 10번 눌러 반응 2번 (다시 들어와도 2번): ${tapped}번 확인`)
srv.close()
console.log(bad.length ? `\n✗ 고칠 곳 ${bad.length}곳` : `\n✓ ${ROOM_NAME} check:motion 통과`)
process.exit(bad.length ? 1 : 0)
