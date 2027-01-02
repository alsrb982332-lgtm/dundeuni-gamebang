/* 25번 6장: npm run check:english (먼저 npm run build · 약 1분, 두 방. 여러 화면으로 나눠 동시에)
   낱말 기록이 하나도 없는 첫날에 모든 스티커·나라·날씨·색·도장·괴물 부품 카드를 하나씩 누름
   → 카드에 영어 글자가 있고, 같은 영어 말이 나오고, 같은 낱말이 크게 뜨나
   + 네 화면 크기에서 카드 글자 24px · 큰 글자 56px 이상, 카드 밖으로 나간 글자 0개 */
import { createServer } from 'vite'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const srv = await serveDist()
const named = (l) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getClientRects().length&&(x.getAttribute('aria-label')||x.innerText).trim().includes(${JSON.stringify(l)}));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, js, ms = 6000) => { const t = Date.now(); for (;;) { const p = await b.ev(js); if (Array.isArray(p)) { await b.tap(...p); return true } if (Date.now() - t > ms) return false; await sleep(80) } }
/* 화면 안에서 누르고 말을 기다림 (카드 하나 = 낱말 길이) */
const PRESS = `window.__one=async(el)=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<120&&document.documentElement.dataset.pace==='on';i++)await w(50);window.__ddSaid=[];window.__ddPieces=[];el.scrollIntoView({block:'nearest',inline:'nearest'});const r=el.getBoundingClientRect(),o={bubbles:true,pointerId:7,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerType:'touch'};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o));for(let i=0;i<60&&!window.__ddSaid.length&&!window.__ddPieces.length;i++)await w(50);await w(120);return {s:window.__ddSaid.map(x=>x[0]).concat(window.__ddPieces),t:el.querySelector('b[lang=en]')?.innerText??'',g:document.querySelector('[data-bigword]')?.innerText??''}}
;window.__fit=(sel)=>[...document.querySelectorAll(sel+' b[lang=en]')].filter(e=>e.getClientRects().length).flatMap(e=>{const c=e.closest('button').getBoundingClientRect(),g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect(),f=parseFloat(getComputedStyle(e).fontSize);return f<24||r.left<c.left-1||r.right>c.right+1||r.bottom>c.bottom+1||r.top<c.top-1?[e.innerText+' '+f+'px '+[c.left-r.left,r.right-c.right,r.bottom-c.bottom].map(Math.round)]:[]})`
const norm = (t) => String(t).toLowerCase().replace(/[^a-z ]/g, '').trim()
const enter = async (room, where) => {
  const b = await openBrowser(); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.go(srv.url + room + '/#/main', 1200); await b.ev(SETUP)
  await b.ev(`(()=>{const k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.paceMs=1000;localStorage.setItem(k,JSON.stringify(v))})()`)
  await b.go(srv.url + room + '/#/play/sangsang-dohwaji', 1500)
  if (where === 'pick') { await press(b, named('마음대로 그리기')); await sleep(1200); await b.ev(PRESS); return b }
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

const drawers = async (list, zones = ['']) => {
  const b = await enter('hyeong'); let n = 0; const miss = []
  for (const d of list) {
    const on = `/drawerOn/.test([...document.querySelectorAll('[class*=drawers] button')].find(x=>x.getAttribute('aria-label')===${JSON.stringify(d)}).className)`
    for (let k = 0; k < 3 && !(await b.ev(on)); k++) { await press(b, named(d)); await sleep(450) }
    for (const z of d === '동물' ? zones : ['']) {
    if (z) { await b.ev(`(async()=>{for(let i=0;i<100&&document.documentElement.dataset.pace==='on';i++)await new Promise(r=>setTimeout(r,50))})()`); await press(b, named(z)); await sleep(500) }
    const m = await b.ev(`document.querySelectorAll('[class*=cardStrip] button').length`)
    for (let i = 0; i < m; i++) {
      const r = await b.ev(`(async()=>{const e=document.querySelectorAll('[class*=cardStrip] button')[${i}];return [e.getAttribute('aria-label'),await window.__one(e)]})()`)
      n++
      /* 이름이 같은 다른 그림(연못 둘·굽은 길)은 두 번째라 「Two ponds!」 */
      const two = r?.[1]?.t && norm(r[1].s?.[0]).startsWith('two ' + norm(r[1].t)) && norm(r[1].g) === norm(r[1].s[0])
      if (!Array.isArray(r) || (!two && (!(want[r[0]] ?? new Set()).has(r[1]?.s?.[0]) || norm(r[1].t) !== norm(r[1].s[0]) || norm(r[1].g) !== norm(r[1].t)))) miss.push(d + z + ':' + JSON.stringify(r))
    }
    }
  }
  line(!miss.length && n > 0, `형 방 ${list.join('·')}${zones[0] ? '(' + zones.join('·') + ')' : ''} 스티커 ${n}개 모두 영어 ${miss.join(' ')}`)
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
      if (r?.s?.[0] !== WD.wordLine(ids[i]) || norm(r.t) !== norm(r.s[0]) || norm(r.g) !== norm(r.t)) miss.push(ids[i] + ':' + JSON.stringify(r))
    }
    await press(b, named('다른 스티커')); await sleep(400)
  }
  line(!miss.length && n > 0, `동생 방 ${where} 스티커 ${n}개 모두 영어 ${miss.join(' ')}`)
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
/* 한 화면에 60개까지만 붙으므로 여러 화면으로 나눔 */
const REST = DR.filter((d) => d !== '동물')
/* 카드 한 묶음을 차례로 눌러 봄 */
const group = async (b, name, sel, again) => {
  const m = await b.ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`); const miss = []
  for (let i = 0; i < m; i++) { if (again && i) { await free(b); await press(b, named(again)); await sleep(400) }; const r = await b.ev(`window.__one(document.querySelectorAll(${JSON.stringify(sel)})[${i}])`); if (!r?.t || norm(r.s[0]) !== norm(r.t) || !norm(r.g).endsWith(norm(r.t))) miss.push(JSON.stringify(r)) }
  line(m > 0 && !miss.length, `${name} ${m}개 글자 = 말 = 큰 글자 ${miss.join(' ')}`)
}
const free = (b) => b.ev(`(async()=>{for(let i=0;i<120&&document.documentElement.dataset.pace==='on';i++)await new Promise(r=>setTimeout(r,50))})()`)
const words = async () => {
  const b = await enter('hyeong', 'pick')
  await group(b, '나라 카드', '[class*=pickCard]'); await free(b)
  await press(b, named('다 골랐어')); await sleep(900); await press(b, named('그냥 그리기')); await sleep(900)
  await press(b, named('크레용')); await sleep(500); await group(b, '크레용 색', '[class*=colorBox]'); await free(b)
  await press(b, named('도장')); await sleep(500); await group(b, '도장', '[class*=palette] [class*=wordChip]'); await free(b)
  await press(b, named('날씨')); await sleep(500); await group(b, '날씨', '[class*=popRow] [class*=wordChip]', '날씨')
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
const SIZES = [[800, 1280], [1280, 800], [768, 1024], [1024, 768]]
const size = async (b, [w, h]) => { await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sleep(260) }
/* 네 화면 크기에서 카드 글자가 24px 이상이고 카드 안에 있나 */
const fit = async (b, name, sel, out) => { for (const s of SIZES) { await size(b, s); const v = await b.ev(`window.__fit(${JSON.stringify(sel)})`); if (!Array.isArray(v) || v.length) out.push(name + ' ' + s.join('×') + ' ' + JSON.stringify(v)) } await size(b, SIZES[0]) }
const bigFit = async (b, name, out) => { for (const s of SIZES) { await size(b, s); const v = await b.ev(`(()=>{const e=document.querySelector('[data-bigword] span')??document.querySelector('[data-bigword]');if(!e)return 0;const r=e.getBoundingClientRect();return [parseFloat(getComputedStyle(e).fontSize),r.left>=0&&r.right<=innerWidth]})()`); if (v && (v[0] < 56 || !v[1])) out.push(name + ' 큰 글자 ' + s.join('×') + JSON.stringify(v)) } await size(b, SIZES[0]) }
const sizes = async () => {
  const b = await enter('hyeong'), out = []
  for (const d of DR) {
    await press(b, named(d)); await sleep(450)
    for (const z of d === '동물' ? ['Farm', 'Sea', 'Sky', 'Zoo'] : ['']) { if (z) { await free(b); await press(b, named(z)); await sleep(400) } await fit(b, d + z, '[class*=stripBox]', out) }
  }
  for (const t of ['크레용', '도장']) { await press(b, named(t)); await sleep(400); await fit(b, t, '[class*=palette]', out) }
  await free(b); await press(b, named('날씨')); await sleep(400); await fit(b, '날씨', '[class*=popRow]', out)
  line(!out.length, `도화지 카드 글자 네 화면 크기 ${out.join(' / ')}`)
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
const lab = async (room) => {
  const b = await openBrowser(); b.errs = []; const out = [], miss = []; let n = 0
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  await b.go(srv.url + room + '/#/main', 1200); await b.ev(SETUP)
  await b.ev(`(()=>{const k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.paceMs=1000;localStorage.setItem(k,JSON.stringify(v))})()`)
  await b.go(srv.url + room + '/#/play/monster-maker', 1500)
  await press(b, named('만들'))
  await sleep(3500); await b.ev(PRESS)
  if (process.env.SHOT) { const p = await b.send('Page.captureScreenshot', { format: 'jpeg' }); (await import('node:fs')).writeFileSync(process.env.SHOT, Buffer.from(p.result.data, 'base64')) }
  const slots = await b.ev(`document.querySelectorAll('[class*=slots] button').length`), seen = new Set()
  for (let s = 0; s < slots; s++) {
    await free(b); await b.tap(...await b.ev(`(()=>{const r=document.querySelectorAll('[class*=slots] button')[${s}].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)); await sleep(350)
    for (let p = 0; p < 6; p++) {
      const ids = await b.ev(`[...document.querySelectorAll('[data-part]')].map(e=>e.dataset.part)`)
      if (ids.every((x) => seen.has(x))) break
      await fit(b, ids[0], '[class*=cards]', out)
      for (let i = 0; i < ids.length; i++) {
        if (seen.has(ids[i])) continue
        seen.add(ids[i]); n++
        const r = await b.ev(`window.__one(document.querySelectorAll('[data-part]')[${i}])`)
        if (!r?.t || norm(r.s[0]) !== norm(r.t) || norm(r.g) !== norm(r.t)) miss.push(ids[i] + JSON.stringify(r))
        if (/butterfly/.test(r?.t)) await bigFit(b, r.t, out)
      }
      const nx = await b.ev(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='다음 부품');if(!e||e.disabled)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
      if (!nx) break
      await b.tap(...nx); await sleep(350)
    }
  }
  const nm = room === 'dong' ? '동생' : '형'
  line(n > 10 && !miss.length, `${nm} 방 괴물 부품 ${n}개 글자 = 말 = 큰 글자 ${miss.join(' ')}`)
  line(!out.length, `${nm} 방 부품 글자 네 화면 크기 ${out.join(' / ')}`)
  line(!b.errs.length, `오류 ${b.errs.length} ${b.errs.join(' ')}`); b.close()
}
const rest = (k) => REST.filter((_, i) => i % 3 === k)
/* 하나만 볼 때: npm run check:english -- 괴물 */
const only = process.argv.slice(2)
const all = [['괴물형', () => lab('hyeong')], ['동물1', () => drawers(['동물'], ['Zoo'])], ['동물2', () => drawers(['동물'], ['Farm', 'Sea', 'Sky'])], ['동물3', () => drawers(['동물'], ['Bugs'])], ['서랍0', () => drawers(rest(0))], ['서랍1', () => drawers(rest(1))], ['서랍2', () => drawers(rest(2))], ['괴물동생', () => lab('dong')], ['들판', () => baby('field')], ['동물원', () => baby('zoo')], ['바다', () => baby('sea')], ['숲', () => baby('forest')], ['색', words], ['크기', sizes]].filter(([n]) => !only.length || only.some((x) => n.includes(x))).map((x) => x[1])
await Promise.all(Array.from({ length: 7 }, async () => { while (all.length) { const f = all.shift(); try { await f() } catch (e) { line(false, String(e?.stack ?? e).slice(0, 300)) } } }))
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : '\n✓ check:english 통과')
process.exit(bad ? 1 : 0)
