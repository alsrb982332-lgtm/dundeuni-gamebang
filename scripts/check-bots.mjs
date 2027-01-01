/* 26번 1장: 간식 로봇 부품 점검 — npm run check:bots  (사진: -- <폴더>)
   ① 10대 × 모습 2 × 표정 5 가 그려짐 · 색이 섞이지 않음(id 겹침 0)  ② 변신 중 15번 눌러도 반쪽으로 남지 않음
   ③ 동작 9가지가 끝남  ④ 30번 드나들어도 남은 타이머 0 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true })
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), base = srv.url + 'hyeong/#'
const IDS = ['mango', 'kiwi', 'berry', 'waffle', 'cherry', 'cookie', 'melon', 'grape', 'mint', 'pudding']
let bad = 0; const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const open = async () => { const b = await openBrowser(); b.errs = []; b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) }); await b.go(base + '/main', 1200); await b.ev(SETUP); return b }
const shot = async (b, n) => { if (!out) return; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 }); fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(p.result.data, 'base64')) }
const first = async () => {
  const b = await open(); await b.go(base + '/dev/snackbots', 2500)
  const v = await b.ev(`(()=>{const s=[...document.querySelectorAll('[data-snackpic] svg')],ids=[...document.querySelectorAll('[data-snackpic] [id]')].map(e=>e.id);const miss=[...document.querySelectorAll('[data-snackpic] svg *')].flatMap(e=>[...e.attributes]).map(a=>/url\\(#([^)]+)\\)/.exec(a.value)?.[1]).filter(Boolean).filter(i=>!document.getElementById(i)).length;return {n:s.length,uniq:new Set(s.map(e=>e.innerHTML)).size,dup:ids.length-new Set(ids).size,miss,empty:s.filter(e=>e.querySelectorAll('path,circle,rect,ellipse').length<10).length}})()`)
  line(v.n === 100 && !v.empty, `그림 ${v.n}장 (10대 × 모습 2 × 표정 5) · 빈 그림 ${v.empty}`); line(v.dup === 0 && v.miss === 0, `색 이름표 겹침 ${v.dup} · 없는 색 ${v.miss}`)
  await shot(b, '로봇-10대')
  await b.go(base + '/dev/snackbots-one-mango', 1200)
  for (let k = 0; k < 30; k++) { await b.ev(`location.hash='#/dev/snackbots-one-${IDS[k % 10]}'`); await sleep(70); await b.ev(`void window.__bot?.current?.act('cheer')`); await sleep(60) }
  const t = await b.ev(`(async()=>{location.hash='#/main';await new Promise(r=>setTimeout(r,1500));return (window.__snacks?.length>=30)?window.__snacks.reduce((a,x)=>a+x.timers,0):-1})()`)
  line(t === 0, `30번 드나든 뒤 남은 타이머 ${t}`); line(!b.errs.length, '화면 오류 ' + b.errs.length + ' ' + (b.errs[0] ?? '')); b.close()
}
const lane = async (ids) => {
  const b = await open()
  for (const id of ids) {
    await b.go(base + '/dev/snackbots-one-' + id, 500); for (let k = 0; k < 60 && (await b.ev('!!window.__bot?.current')) !== true; k++) await sleep(100)
    const half = await b.ev(`(async()=>{const B=window.__bot.current,w=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;for(let r=0;r<2;r++){let f;for(let i=0;i<15;i++){f=i%2?'bot':'ride';void B.to(f);if(i%4===0)void B.act('special');await w(45)}await w(3300);if(B.form()!==f)bad++;const s=document.querySelector('[data-snackbot] svg');if(s.getAttribute('data-form')!==f)bad++}return bad})()`)
    const acts = await b.ev(`(async()=>{const B=window.__bot.current,bad=[];await B.to('bot');for(const a of ['hello','throw','catch','kick','cheer','nod','think','drive','special']){const t=performance.now();const r=await Promise.race([B.act(a).then(()=>1),new Promise(r=>setTimeout(r,4000))]);if(!r)bad.push(a)}return bad.join()})()`)
    line(half === 0 && !acts, `${id}: 변신 연타 30번 뒤 반쪽 ${half} · 안 끝난 동작 ${acts || 0}`)
  }
  line(!b.errs.length, `화면 오류 ${b.errs.length} ${b.errs[0] ?? ''}`); b.close()
}
await Promise.all([first(), ...[0, 1, 2, 3, 4].map((k) => lane(IDS.slice(k * 2, k * 2 + 2)))])
srv.close(); console.log(bad ? `\n✗ check:bots — ${bad}곳` : '\n✓ check:bots 통과'); process.exit(bad ? 1 : 0)
