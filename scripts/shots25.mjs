/* 25번 의뢰서 사진: node scripts/shots25.mjs <폴더> [이름…] (먼저 npm run build). 두 방 도화지 서랍 네 칸 · 색 · 60개 · 괴물 부품 */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const out = process.argv[2], only = process.argv.slice(3); fs.mkdirSync(out, { recursive: true })
const srv = await serveDist()
const named = (l) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&(x.getAttribute('aria-label')||x.innerText).trim().includes(${JSON.stringify(l)}));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, l, ms = 4000) => { const t = Date.now(); for (;;) { const p = await b.ev(named(l)); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) { console.log('없음', l); return false } await sleep(80) } }
const SIZES = [['p', 800, 1280], ['l', 1280, 800]]
const free = (b) => b.ev(`(async()=>{for(let i=0;i<100&&document.documentElement.dataset.pace==='on';i++)await new Promise(r=>setTimeout(r,60))})()`)
const run = async (name, w, h, f) => { if (only.length && !only.some((x) => name.includes(x))) return; const b = await openBrowser({ w, h }); b.on((m) => { if (m.method === 'Runtime.exceptionThrown') console.log(name, m.params.exceptionDetails.exception?.description?.slice(0, 300)) }); const s = async (n) => { const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 78 }); fs.writeFileSync(`${out}/${name}-${n}.jpg`, Buffer.from(p.result.data, 'base64')) }; try { await f(b, s) } catch (e) { console.log(name, e) } b.close() }
const deco = async (b) => { await b.go(srv.url + 'hyeong/#/main', 1200); await b.ev(SETUP); await b.go(srv.url + 'hyeong/#/play/sangsang-dohwaji', 1500); await press(b, '마음대로 그리기'); await sleep(900) }
const jobs = []
for (const [k, w, h] of SIZES) {
  jobs.push(() => run('deco-' + k, w, h, async (b, s) => {
    await deco(b); await press(b, '여름'); await sleep(500); await s('world'); await free(b); await press(b, '다 골랐어'); await sleep(900); await press(b, '그냥 그리기'); await sleep(400)
    for (const z of ['Farm', 'Sea', 'Sky', 'Zoo']) { await free(b); await press(b, z); await sleep(400); await s(z) }
    await free(b); await press(b, '호랑이'); await sleep(450); await s('tiger'); await free(b); await press(b, '사자'); await sleep(500); await free(b); await press(b, '놀이·공원'); await sleep(500); await s('play'); await free(b)
    await press(b, '크레용'); await sleep(500); await press(b, '빨강'); await sleep(400); await s('crayon'); await free(b); await press(b, '도장'); await sleep(400); await s('stamp'); await free(b); await press(b, '날씨'); await sleep(400); await s('weather')
  }))
  jobs.push(() => run('baby-' + k, w, h, async (b, s) => {
    await b.go(srv.url + 'dong/#/main', 1200); await b.ev(SETUP); await b.go(srv.url + 'dong/#/play/sangsang-dohwaji', 1500); await press(b, '그림 꾸미기'); await sleep(900); await s('world'); await press(b, 'zoo'); await sleep(2600); await press(b, '호랑이'); await sleep(500); await s('zoo'); await free(b); await press(b, '다른 스티커'); await sleep(500); await s('zoo2')
  }))
  jobs.push(() => run('lab-' + k, w, h, async (b, s) => {
    await b.go(srv.url + 'hyeong/#/main', 1200); await b.ev(SETUP)
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__mlLevel=3` })
    await b.go(srv.url + 'hyeong/#/play/monster-maker', 1500); await press(b, '마음대로'); await sleep(3500)
    for (const p of ['몸', '머리', '등', '무늬']) { await press(b, p); await sleep(500); const c = await b.ev(`(()=>{const e=document.querySelectorAll('[data-part]')[1];const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); await b.tap(...c); await sleep(450); await s('part-' + p); await free(b) }
    await press(b, '합체'); await sleep(3300); await s('intro'); await sleep(1500); await s('intro2')
    await b.go(srv.url + 'hyeong/#/main', 700); await b.go(srv.url + 'hyeong/#/play/monster-maker', 1500); await press(b, '손님 주문'); await sleep(6000); await s('order')
  }))
}
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await jobs.shift()() }))
srv.close(); process.exit()
