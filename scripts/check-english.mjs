/* 25번 6장: npm run check:english (먼저 npm run build · 약 1분, 두 방. 여러 화면으로 나눠 동시에)
   낱말 기록이 하나도 없는 첫날에 모든 스티커를 하나씩 누름 → 하나도 빠짐없이 그 스티커의 영어 말이 나오나 */
import { createServer } from 'vite'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const named = (l) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&(x.getAttribute('aria-label')||x.innerText).trim().includes(${JSON.stringify(l)}));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, js, ms = 6000) => { const t = Date.now(); for (;;) { const p = await b.ev(js); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) return false; await sleep(80) } }
/* 화면 안에서 누르고 말을 기다림 (카드 하나 = 낱말 길이) */
const PRESS = `window.__one=async(el)=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<120&&document.documentElement.dataset.pace==='on';i++)await w(50);window.__ddSaid=[];el.scrollIntoView({block:'nearest',inline:'nearest'});const r=el.getBoundingClientRect(),o={bubbles:true,pointerId:7,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerType:'touch'};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o));for(let i=0;i<60&&!window.__ddSaid.length;i++)await w(50);await w(120);return window.__ddSaid.map(x=>x[0])}`
const enter = async (room, where) => {
  const b = await openBrowser(); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.go(srv.url + room + '/#/main', 1200); await b.ev(SETUP)
  await b.ev(`(()=>{const k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.paceMs=1000;localStorage.setItem(k,JSON.stringify(v))})()`)
  await b.go(srv.url + room + '/#/play/sangsang-dohwaji', 1500)
  if (room === 'hyeong') { await press(b, named('마음대로 그리기')); await sleep(600); await press(b, named('다 골랐어')); await sleep(900); await press(b, named('그냥 그리기')) } else { await press(b, named('그림 꾸미기')); await sleep(600); await press(b, named(where)) }
  await sleep(1500); await b.ev(PRESS)
  return b
}
const srv2 = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
const WD = await srv2.ssrLoadModule('/src/games/sangsang-dohwaji/words.ts'), LG = await srv2.ssrLoadModule('/src/games/sangsang-dohwaji/logic.ts')
const want = {}
for (const s of LG.STICKERS) (want[s.name.replace(/[{}]/g, '')] ??= new Set()).add(WD.wordLine(s.id))
const DR = LG.STICKER_DATA.drawers.filter((d) => !['monster', 'myfish'].includes(d.id)).map((d) => d.name)
await srv2.close()

const drawers = async (list) => {
  const b = await enter('hyeong'); let n = 0; const miss = []
  for (const d of list) {
    const on = `/drawerOn/.test([...document.querySelectorAll('[class*=drawers] button')].find(x=>x.getAttribute('aria-label')===${JSON.stringify(d)}).className)`
    for (let k = 0; k < 3 && !(await b.ev(on)); k++) { await press(b, named(d)); await sleep(450) }
    const m = await b.ev(`document.querySelectorAll('[class*=cardStrip] button').length`)
    for (let i = 0; i < m; i++) {
      const r = await b.ev(`(async()=>{const e=document.querySelectorAll('[class*=cardStrip] button')[${i}];return [e.getAttribute('aria-label'),await window.__one(e)]})()`)
      n++
      if (!Array.isArray(r) || ![...(want[r[0]] ?? [])].some((w) => r[1]?.[0] === w)) miss.push(d + ':' + JSON.stringify(r))
    }
  }
  line(!miss.length && n > 0, `형 방 ${list.join('·')} 스티커 ${n}개 모두 영어 ${miss.join(' ')}`)
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
const baby = async (where) => {
  const b = await enter('dong', where); let n = 0; const miss = []
  const seen = new Set()
  for (let p = 0; p < 12; p++) {
    const ids = await b.ev(`[...document.querySelectorAll('[data-sticker]')].map(e=>e.dataset.sticker)`)
    if (ids.every((x) => seen.has(x))) break
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] === 'monster' || seen.has(ids[i])) continue
      seen.add(ids[i]); n++
      const r = await b.ev(`window.__one(document.querySelectorAll('[data-sticker]')[${i}])`)
      if (!r?.includes(WD.wordLine(ids[i])) || r.length < 1) miss.push(ids[i] + ':' + JSON.stringify(r))
    }
    await press(b, named('다른 스티커')); await sleep(400)
  }
  line(!miss.length && n > 0, `동생 방 ${where} 스티커 ${n}개 모두 영어 ${miss.join(' ')}`)
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
/* 한 서랍에 하나씩 — 화면 셋에 고르게 나눔 */
const part = (k) => DR.filter((_, i) => i % 3 === k)
await Promise.all([drawers(part(0)), drawers(part(1)), drawers(part(2)), baby('들판'), baby('바다'), baby('숲')])
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:english 통과')
process.exit(bad ? 1 : 0)
