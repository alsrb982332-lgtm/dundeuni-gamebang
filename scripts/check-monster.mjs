/* 16차 G: 형 방 괴물 연구소 점검 — npm run check:monster  (사진: npm run check:monster -- <폴더>)
   ① 부품 68·색 8 그림 파일이 다 있나  ② 몸 10 × 모든 부품 + 무작위 100마리가 오류 없이 그려지나
   ③ 주문 1,000개 이상이 가진 부품으로 풀리나 · 예전 괴물 48마리가 다 옮겨지나 (vitest)
   ④ 손님 주문 1~4단계 한 판씩을 끝까지 눌러 보기 · 부품 누름 → 바뀜 0.1초 이하(CPU 6배 느리게)  ⑤ 만든 뒤 놀이 7가지를 끝까지 */
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { ROOM_ARG, ROOM_NAME, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const out = process.argv.slice(2).find((x) => !/^(hyeong|dong)$/.test(x))
if (out) fs.mkdirSync(out, { recursive: true })
let bad = 0
const line = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + t) }
const tests = new Promise((res) => { let s = ''; const p = spawn('npx vitest run src/games/monster-lab', { shell: true }); p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => res({ c, s })) })
/* 점검 화면(#/dev/…)이 든 빌드를 따로 만들어 띄움 (배포본에는 점검 화면이 없음) */
const out0 = 'node_modules/.cache/check-dist'
await new Promise((res, rej) => { let s = ''; const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check']); p.stdout.on('data', () => {}); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => (c ? rej(new Error(s)) : res())) })
const srv = await serveDist(out0, '/dundeuni-gamebang/', 'public')
const base = srv.url + ROOM_ARG + '/#'
/* recipe.ts 를 한 파일로 묶어 여기서도 같은 규칙을 씀 */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ddmon-')) + '/recipe.mjs'
await build({ entryPoints: ['src/games/monster-lab/recipe.ts'], bundle: true, format: 'esm', platform: 'neutral', outfile: tmp, define: { 'import.meta.env': '{"BASE_URL":"/"}' }, external: ['react', 'react/jsx-runtime'], logLevel: 'error' })
fs.writeFileSync(tmp, fs.readFileSync(tmp, 'utf8').replace(/^import .*"react.*$/gm, (l) => { const m = l.match(/import (.*) from/)[1]; return /^\{/.test(m) ? 'const ' + m.replace(/ as /g, ': ') + ' = {};' : 'const ' + m.replace('* as ', '') + ' = {};' }))
const R = await import(pathToFileURL(tmp).href)

/* ① */
const DIR = 'public/art/clay/monster-parts/'
const need = R.allFiles(), miss = need.filter((f) => !fs.existsSync(DIR + f) || fs.statSync(DIR + f).size < 100)
const nParts = R.SLOTS.filter((s) => s !== 'color').reduce((a, s) => a + R.PARTS[s].length, 0)
line(!miss.length && nParts === 68 && R.PARTS.color.length === 8, `그림 파일 ${need.length}개 · 부품 ${nParts}개 · 색 ${R.PARTS.color.length}개 · 없는 것 ${miss.length}개 ${miss.slice(0, 5)}`)

const shot = async (b, name) => { if (!out) return; const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(p.result.data, 'base64')) }
const open = async (o) => {
  const b = await openBrowser(o); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)) })
  return b
}
const until = async (b, js, ms = 12000) => { const t = Date.now(); for (;;) { const v = await b.ev(js); if (v && typeof v !== 'string') return v; if (typeof v === 'string' && v && !/Error/.test(v)) return v; if (Date.now() - t > ms) return null; await sleep(60) } }
const hit = (label, exact) => `(()=>{const e=[...document.querySelectorAll('button')].find(x=>{if(x.disabled||!x.getClientRects().length)return 0;const l=x.getAttribute('aria-label')||x.innerText;return ${exact ? `l===${JSON.stringify(label)}` : `l.includes(${JSON.stringify(label)})`}});if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const press = async (b, label, ms = 8000, exact = true) => { const at = await until(b, hit(label, exact), ms); if (!Array.isArray(at)) return false; await b.tap(at[0], at[1]); return true }

/* ② 몸 열 가지를 두 창에 나눠서 */
const draw = async (pages) => {
  const b = await open({ w: 1500, h: 1700 }); let n = 0, wrong = 0
  for (const p of pages) {
    await b.go(base + '/dev/' + p, 600)
    const v = await until(b, `window.__lab&&window.__lab.n>=window.__lab.total?window.__lab:null`, 30000)
    if (!v) { wrong++; continue }
    n += v.n; wrong += v.bad; await shot(b, p)
  }
  wrong += b.errs.length; b.close(); return { n, wrong }
}

/* ④ 답대로 눌러서 만들기 */
async function make(b, perf, seen) {
  const o = await until(b, `window.__mlOrder&&window.__mlOrder.text!==${JSON.stringify(seen)}?window.__mlOrder:null`)
  if (!o?.solve) return null
  for (const s of R.SLOTS) {
    const id = o.solve[s]; if (!id) continue
    const ko = R.partOf(s, id).ko
    const at = await until(b, hit(R.SLOT_NAME[s], true), 4000); if (!at) return null
    if (!perf.all && !(await b.ev(`(()=>{const o=window.__mlOrder;return o.start[${JSON.stringify(s)}]!==o.solve[${JSON.stringify(s)}]})()`))) continue
    await b.tap(at[0], at[1]); await sleep(120)
    for (let k = 0; k < 6; k++) { if (await b.ev(hit(ko, true))) break; if (await b.ev(hit('앞 부품', true))) { await press(b, '앞 부품', 300) } else break; await sleep(80) }
    for (let k = 0; k < 6; k++) { if (await b.ev(hit(ko, true))) break; await press(b, '다음 부품', 300); await sleep(80) }
    const c = await b.ev(hit(ko, true)); if (!c) return null
    await until(b, `document.documentElement.dataset.pace!=='on'`, 5000) /* 25번: 앞 낱말이 끝나야 눌림 */
    await b.tap(c[0], c[1]); await sleep(120)
  }
  return o
}
const play = async (lv) => {
  const b = await open(); let seen = '', n = 0, why = ''
  await b.go(base + '/main', 900); await b.ev(SETUP)
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__mlLevel=${lv}` })
  await b.go(base + '/play/monster-maker', 1200)
  await press(b, '손님 주문', 9000, false)
  for (let i = 0; i < 4; i++) {
    if (i === 1) { await sleep(500); await shot(b, `order-${lv}`) }
    const o = await make(b, {}, seen); if (!o) { why = '만들지 못함: ' + (await b.ev('JSON.stringify(window.__mlOrder||null)+" "+document.body.innerText.slice(0,80)')); break }
    seen = o.text
    if (i === 1) { await sleep(300); await shot(b, `order-${lv}-ok`) }
    if (!(await press(b, '합체', 3000, false))) break
    if (lv === 4 && i === 1) for (let k = 0; k < 40; k++) { if (await b.ev(`/=/.test(document.body.innerText)`)) { await shot(b, 'sum'); break } await sleep(250) }
    await press(b, '선물 상자', 6000); await sleep(350); if (i === 0) await shot(b, `gift-${lv}`)
    if (!(await press(b, i === 3 ? '다음' : '다음 손님', 5000))) break
    n++
  }
  const act = await until(b, `document.querySelector('[data-act-id]')?.dataset.actId`, 4000)
  await press(b, '넘기기', 3000); const end = await until(b, `/다 했다/.test(document.body.innerText)`, 3000)
  if (lv === 1) await shot(b, 'end')
  const saved = await b.ev(`JSON.parse(localStorage.getItem('dundeuni:hyeong:monsterlab')||'{}').album?.length`)
  const learned = await b.ev(`Object.values(JSON.parse(localStorage.getItem('dundeuni:hyeong:learn')||'{}').items||{}).filter(x=>x.games.includes('monster-lab')).length`)
  const errs = b.errs; b.close()
  return { lv, learned, why, ok: n === 4 && learned > 0 && !!act && !!end && !errs.length, n, act, end: !!end, saved, errs }
}
const speed = async () => {
  const b = await open(); await b.go(base + '/main', 900); await b.ev(SETUP); await b.go(base + '/play/monster-maker', 1200)
  await press(b, '마음대로', 9000, false); await sleep(5000)
  /* 괴물의 눈·머리·발·입을 직접 눌러 그 부위가 골라지는지 */
  const spots = { 눈: [0.5, 0.42], 머리: [0.5, 0.12], 발: [0.45, 0.86], 입: [0.5, 0.56] }, hitOk = []
  for (const [k, [x, y]] of Object.entries(spots)) {
    const at = await b.ev(`(()=>{const r=[...document.querySelectorAll('canvas[data-monster]')][0].getBoundingClientRect();return [r.left+r.width*${x},r.top+r.height*${y}]})()`)
    await b.tap(at[0], at[1]); await sleep(500)
    if (await b.ev(`/slotOn/.test([...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===${JSON.stringify(k)}).className)`)) hitOk.push(k)
  }
  line(hitOk.length >= 3 && hitOk.includes('눈') && hitOk.includes('발') && hitOk.includes('머리'), `괴물 몸을 직접 눌러 부위 고르기: ${hitOk.join('·')}`)
  await b.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  const v = await b.ev(`(async()=>{const q=(l)=>[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===l);const big=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth-a.clientWidth)[0];const t=document.createElement('canvas');t.width=t.height=24;const g=t.getContext('2d',{willReadFrequently:true});
    const out=[];for(const s of ['눈','입','머리','발']){q(s).click();await new Promise(r=>setTimeout(r,900));const row=[...q('앞 부품').parentElement.querySelectorAll('button')].filter(x=>x.querySelector('canvas'));
      for(const c of row.slice(0,3)){await new Promise(r=>setTimeout(r,700));const key=()=>{const l=c.className;return l};const was=key();const r=c.getBoundingClientRect(),o={bubbles:true,pointerId:1,clientX:r.left+20,clientY:r.top+20};const t0=performance.now();c.dispatchEvent(new PointerEvent('pointerdown',o));c.dispatchEvent(new PointerEvent('pointerup',o));c.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(key()!==was)out.push(Math.round(performance.now()-t0));else{let k=0;while(key()===was&&k++<60)await new Promise(r=>requestAnimationFrame(r));if(key()!==was)out.push(Math.round(performance.now()-t0))}}}
    return out})()`)
  b.close(); return v
}
/* ⑤ */
const acts = async (list) => {
  const b = await open(); const res = []
  await b.go(base + '/main', 600); await b.ev(SETUP)
  for (const a of list) {
    b.errs.length = 0
    await b.go(base + '/dev/lab-act-' + a, 1500); await until(b, `document.querySelector('[data-act-id]')&&1`); await sleep(600); await shot(b, 'act-' + a)
    if (a === 'en') { await make(b, {}, ''); await press(b, '합체', 3000, false); await sleep(2000); await shot(b, 'act-en2'); await press(b, '다음', 15000) } else {
      for (let i = 0; i < 90 && (await b.ev('window.__act')) !== 'done'; i++) {
        const ps = await b.ev(`[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length&&!x.disabled&&!x.matches('[data-listen]')&&!/넘기기|듣기/.test(x.getAttribute('aria-label')||'')).map(x=>{const r=x.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})`)
        if (Array.isArray(ps) && ps.length) { const p = ps[i % ps.length]; await b.tap(p[0], p[1]) }
        await sleep(280); if (i === 6) await shot(b, 'act-' + a + '-b')
      }
    }
    const done = await until(b, `window.__act==='done'`, 9000)
    res.push({ a, ok: !!done && !b.errs.length, errs: [...b.errs] })
  }
  b.close(); return res
}
/* 17차: 동생 방 — 아기 손님·내 괴물 만들기를 끝까지, 카드 3장까지, 만든 괴물이 앨범에 남는지 */
const baby = async (i) => {
  const b = await open(); await b.go(base + '/main', 900); await b.ev(SETUP); await b.go(base + '/play/monster-maker', 1600)
  const at = await b.ev(`(()=>{const e=document.querySelectorAll('[data-menu]')[${i}];const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
  await b.tap(at[0], at[1]); await sleep(1500); await shot(b, 'baby-' + i)
  let most = 0, end = false
  const had = await b.ev(`JSON.parse(localStorage.getItem('dundeuni:dong:monsterlab')||'{}').album?.length??0`)
  for (let k = 0; k < 160 && !end; k++) {
    const v = await b.ev(`({n:document.querySelectorAll('[data-opt]').length,end:JSON.parse(localStorage.getItem('dundeuni:dong:monsterlab')||'{}').album?.length>${had},ps:[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length&&!x.disabled&&!/게임방으로|뒤로|듣기/.test(x.getAttribute('aria-label')||'')).map(x=>{const r=x.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})})`)
    most = Math.max(most, v.n); end = v.end
    if (!end && v.ps.length) { const p = v.ps[Math.floor(Math.random() * v.ps.length)]; await b.tap(p[0], p[1]) }
    await sleep(280)
  }
  await sleep(500)
  const album = await b.ev(`JSON.parse(localStorage.getItem('dundeuni:dong:monsterlab')||'{}').album?.length??0`)
  const errs = b.errs; b.close(); return { i, ok: end && most <= 3 && !errs.length, most, end, album, errs }
}
/* 창은 한꺼번에 4개까지만 (더 열면 PC 가 바빠서 엉뚱한 실패가 나옴) */
const DONG = ROOM_ARG === 'dong'
const [[d1, a1], [d2, a2], p1, p2] = DONG ? await Promise.all([
  (async () => [await draw(['lab', 'lab-ball', 'lab-square', 'lab-star', 'lab-tri', 'lab-cloud']), []])(),
  (async () => [await draw(['lab-drop', 'lab-heart', 'lab-egg', 'lab-peanut', 'lab-fluff']), []])(), baby(0), baby(1),
]) : await Promise.all([
  (async () => [await draw(['lab', 'lab-ball', 'lab-square', 'lab-star', 'lab-tri', 'lab-cloud']), await acts(['think', 'sent', 'count', 'name'])])(),
  (async () => [await draw(['lab-drop', 'lab-heart', 'lab-egg', 'lab-peanut', 'lab-fluff']), await acts(['en', 'clue', 'turn'])])(),
  (async () => [await play(1), await play(3)])(), (async () => [await play(2), await play(4)])(),
])
const sp = DONG ? null : await speed()
line(!d1.wrong && !d2.wrong && d1.n + d2.n > 700, `그려 본 괴물 ${d1.n + d2.n}마리 · 오류 ${d1.wrong + d2.wrong}`)
const t = await tests
line(t.c === 0, `주문 풀이·예전 괴물 옮기기 시험 ${t.s.match(/Tests\s+(.*)/)?.[1] ?? t.s.slice(-300)}`)
if (DONG) for (const p of [p1, p2]) line(p.ok, `아기 놀이 ${p.i + 1}: 끝까지 ${p.end} · 카드 최대 ${p.most}장 · 앨범 ${p.album}마리 ${p.errs.join(' ')}`)
else for (const p of [...p1, ...p2].sort((x, y) => x.lv - y.lv)) line(p.ok, `손님 주문 ${p.lv}단계 한 판: 손님 ${p.n}/4 · 만든 뒤 놀이 ${p.act} · 끝 화면 ${p.end} · 앨범 ${p.saved}마리 · 학습 기록 ${p.learned}개 ${p.errs.join(' ')} ${p.why}`)
for (const a of [...a1, ...a2]) line(a.ok, `만든 뒤 놀이 ${a.a} 끝까지 ${a.errs.join(' ')}`)
if (!DONG) line(Array.isArray(sp) && sp.length > 5 && Math.max(...sp) <= 100, `부품 누름 → 바뀜 (CPU 6배 느리게) ${JSON.stringify(sp)}ms`)
srv.close()
console.log(bad ? `\n✗ 고칠 곳 ${bad}곳` : `\n✓ ${ROOM_NAME} check:monster 통과`)
process.exit(bad ? 1 : 0)
