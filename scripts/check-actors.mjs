/* 15차 G-2·3: 움직이는 캐릭터가 있을 때의 렉·소리 검사 (형 방) — npm run check:perf / check:audio 가 끝에 이어서 부름
   node scripts/check-actors.mjs perf   배우 5명(댄스파티)을 CPU 6배 느리게 30초: 0.1초 넘는 멈춤 0번 · 누름 → 움직임 0.1초 이하
   node scripts/check-actors.mjs audio  캐릭터를 60번 마구 누르기: 목소리 겹침 0번 · 문제 말 안 끊김 · 말이 끝나고 입 닫힘 0.1초 이하 */
import { ROOM_ARG, ROOM_NAME, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const mode = process.argv[2] ?? 'perf'
const srv = await serveDist()
const room = srv.url + ROOM_ARG + '/'
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const open = async () => {
  const b = await openBrowser()
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[]' })
  await b.go(room + '#/main', 2200); await b.ev(SETUP)
  return b
}
/** 누를 수 있는 캐릭터 자리 (공룡나라 안까지) */
const PLACES = `(()=>{const out=[];const add=(d,ox,oy)=>{for(const e of d.querySelectorAll('[data-actor-tap]')){if(e.closest('button'))continue;const r=e.getBoundingClientRect();if(r.width>30&&r.top+oy>=0&&r.bottom+oy<=innerHeight+80)out.push([r.left+r.width/2+ox,r.top+r.height*.6+oy])}};add(document,0,0);for(const f of document.querySelectorAll('iframe')){const r=f.getBoundingClientRect();add(f.contentDocument,r.left,r.top)}return out})()`
const press = (t) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&(${t}));if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`

if (mode === 'perf') {
  const b = await open()
  await b.go(room + '#/play/dance-party', 2500)
  /* 꼬마 지휘자 = 든든이 + 악기 친구 4명 */
  const DONG = ROOM_ARG === 'dong'
  if (DONG) { const at = await b.ev(press(`x.matches('[data-menu]')`)); if (at) await b.tap(at[0], at[1]); await sleep(1500) }
  else for (const t of [`x.innerText.includes('지휘자')`, `/song/.test(x.className)`, `x.innerText.includes('확인')`]) { const at = await b.ev(press(t)); if (at) await b.tap(at[0], at[1]); await sleep(900) }
  await sleep(1200)
  for (const x of [68, 182, 296, 410]) { await b.tap(x, 1200); await sleep(250) } /* 악기를 누르면 친구가 한 명씩 나옴 */
  const shot = process.argv.slice(3).find((x) => !/^(hyeong|dong)$/.test(x))
  if (shot) { await sleep(2500); const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); (await import('node:fs')).writeFileSync(shot, Buffer.from(p.result.data, 'base64')) }
  await b.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  await sleep(1500)
  const r = await b.ev(`new Promise(res=>{let last=performance.now(),t0=last,max=0,n=0,f=0,act=0;const cells=new Set();const go=(t)=>{const g=t-last;last=t;f++;if(f>2){if(g>max)max=g;if(g>100)n++}if(f%20===0){const c=window.__ddCores();act=Math.max(act,c.filter(x=>x.active).length);c.forEach(x=>cells.add(x.id+':'+x.cell))}if(t-t0<30000)requestAnimationFrame(go);else res({n,max:Math.round(max),fps:Math.round(f/(t-t0)*1000),act,cells:cells.size})};requestAnimationFrame(go)})`)
  line(r.act >= (DONG ? 1 : 5), `배우 ${r.act}명이 움직이는 화면 (칸 바뀜 ${r.cells}가지)`)
  line(r.n === 0, `30초 동안 0.1초 넘는 멈춤 ${r.n}번 (가장 길게 ${r.max}ms, 1초에 ${r.fps}번 그림 · CPU 6배 느리게)`)
  let worst = 0, n = 0
  for (const u of ['/play/monster-maker', '/play/maeum-ilgi', '/play/banjjak-habits']) {
    await b.go(room + '#' + u, 5500)
    const v = await b.ev(`(async()=>{const e=document.querySelector('[data-actor-tap]');if(!e)return null;for(let i=0;i<80&&e.hasAttribute('data-act');i++)await new Promise(r=>setTimeout(r,50));
      const r=e.getBoundingClientRect(),o={bubbles:true,pointerId:1,clientX:r.left+r.width/2,clientY:r.top+r.height/2};e.dispatchEvent(new PointerEvent('pointerdown',o));const t=performance.now();e.dispatchEvent(new PointerEvent('pointerup',o));
      while(!e.hasAttribute('data-act')&&performance.now()-t<1000)await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(r));return Math.round(performance.now()-t)})()`)
    if (v != null) { n++; worst = Math.max(worst, v) }
  }
  line(n === 3 && worst <= 100, `누름 → 움직임: 가장 느린 곳 ${worst}ms (${n}곳)`)
  b.close()
} else {
  const one = async (name, url, prep) => {
    const b = await open()
    const enter = async () => { await b.go(room + '#' + url, 2300); if (prep) { const at = await b.ev(prep); if (at) await b.tap(at[0], at[1]); await sleep(1500) } }
    await enter()
    /* 입: 말이 끝난 때(ve·vx)부터 모든 입이 닫힐 때까지 */
    const MOUTH = `(()=>{const M=window.__mouth={late:[],n:0,gap:0};let seen=window.__ddAudio.length,wait=0,prev=performance.now();const go=()=>{const nw=performance.now();if(nw-prev>60&&wait)M.gap=Math.max(M.gap,Math.round(nw-prev));prev=nw;const L=window.__ddAudio;for(;seen<L.length;seen++){if(L[seen][0]==='vs')wait=0;else wait=L[seen][1]}
      const open=window.__ddCores().some(c=>c.mouth);if(wait&&!open){M.late.push(performance.now()-wait);wait=0;M.n++}requestAnimationFrame(go)};go();return 1})()`
    await b.ev(MOUTH)
    /* ① 문제·안내 말이 나오는 동안 캐릭터 누르기 → 끊기지 않음 */
    const listen = await b.ev(press(`x.matches('[data-listen],[aria-label*="다시 듣기"],[aria-label="듣기"]')`))
    if (listen) { await b.tap(listen[0], listen[1]); await sleep(350) }
    let ps = (await b.ev(PLACES)) ?? []
    const mark = await b.ev('window.__ddAudio.length')
    const talking = await b.ev(`window.__ddAudio.length&&window.__ddAudio[window.__ddAudio.length-1][0]==='vs'`)
    for (let i = 0; i < 6 && ps.length; i++) { const p = ps[i % ps.length]; await b.tap(p[0], p[1]); await sleep(110) }
    const cut = talking ? await b.ev(`window.__ddAudio.slice(${mark}).filter(x=>x[0]==='vx').length`) : 0
    /* ② 다시 들어와 안내가 끝난 뒤(캐릭터가 소리를 낼 수 있을 때) 60번 */
    const before = await b.ev(`({vs:window.__ddAudio.filter(x=>x[0]==='vs').length,late:Math.round(Math.max(0,...window.__mouth.late))})`)
    await enter(); await b.ev(MOUTH)
    for (let i = 0; i < 30 && !(await b.ev(`window.__ddAudio.length&&window.__ddAudio[window.__ddAudio.length-1][0]!=='vs'&&performance.now()-window.__ddAudio[window.__ddAudio.length-1][1]>700`)); i++) await sleep(250)
    for (let i = 0; i < 60; i++) { if (i % 12 === 0) ps = (await b.ev(PLACES)) ?? []; if (!ps.length) { await sleep(120); continue } const p = ps[(i * 7) % ps.length]; await b.tap(p[0], p[1]); await sleep(120) }
    await sleep(1800)
    const r = await b.ev(`(()=>{let n=0,max=0;for(const [k] of window.__ddAudio.slice().sort((a,b)=>a[1]-b[1]||(a[0]==='vs')-(b[0]==='vs'))){n=Math.max(0,n+(k==='vs'?1:-1));max=Math.max(max,n)}return {max,vs:window.__ddAudio.filter(x=>x[0]==='vs').length,late:Math.round(Math.max(0,...window.__mouth.late)),m:window.__mouth.n,gap:window.__mouth.gap,l:window.__mouth.late.map(Math.round)}})()`)
    if (r.late > 100) console.log('    입:', JSON.stringify(r.l), '그때 화면 멈춤', r.gap + 'ms')
    r.vs += before.vs; r.late = Math.max(r.late, before.late)
    line(ps.length > 0 && r.max <= 1 && !cut && r.late <= 100, `${name}: 캐릭터 ${ps.length}명 · 목소리 ${r.vs}번 · 겹침 ${r.max > 1 ? '있음' : 0} · 문제 말 끊김 ${cut}${talking ? '' : ' (안내가 안 나오던 때)'} · 말 끝 → 입 닫힘 최대 ${r.late}ms (${r.m}번)`)
    b.close()
  }
  const BIGCARD = press(`x.getBoundingClientRect().width>130&&x.getBoundingClientRect().height>110&&x.getBoundingClientRect().top>150`)
  if (ROOM_ARG === 'dong') {
    const MENU = press(`x.matches('[data-menu]')`)
    await Promise.all([one('아기 말놀이', '/play/baby-words', MENU), one('공룡나라', '/play/dino', MENU), one('마음일기', '/play/maeum-ilgi')])
    await Promise.all([one('내 공룡', '/mydino'), one('놀이 길', '/play/play-path'), one('괴물 연구소', '/play/monster-maker', press(`x.matches('[data-menu]')&&x.innerText.includes('손님')`)) /* 21차: 「마음대로 만들기」에는 누르는 캐릭터가 없음 → 손님 주문 */])
  } else {
  await Promise.all([one('수·생각 문제', '/play/num-think', BIGCARD), one('마음일기', '/play/maeum-ilgi'), one('공룡나라', '/play/dino')])
  await Promise.all([one('습관 놀이', '/play/banjjak-habits'), one('한글 마을', '/play/hangul-town', press(`x.innerText.includes('표현말')`)), one('괴물 연구소', '/play/monster-maker')])
  }
}
srv.close()
console.log(bad ? `✗ 캐릭터 ${mode} 검사 — ${bad}곳 확인` : `✓ ${ROOM_NAME} 캐릭터 ${mode} 검사 통과`)
process.exit(bad ? 1 : 0)
