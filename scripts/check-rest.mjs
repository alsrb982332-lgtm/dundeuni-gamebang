/* 2027-01-01 부모 요청 「30초 쉴 때 원래 놀이의 질문이 겹쳐 나와 혼란스럽다」 — npm run check:rest (앞에 check 빌드)
   놀이에서 질문이 나오는 도중에 쉬는 시간을 띄움 → 창이 떠 있는 동안 나온 말은 창의 두 마디(쉬어 볼까·다 쉬었다)뿐이고 겹침 0,
   창이 걷힌 뒤에는 끊긴 질문이 다시 나오는지 */
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), bad = [], ok = []
const P = (sel) => `(()=>{const e=${sel};if(!e||!e.getClientRects().length)return 0;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const txt = (re) => `[...document.querySelectorAll('button')].find(e=>${re}.test(e.getAttribute('aria-label')||e.textContent))`
const COVER = `document.querySelector('[aria-label="쉬는 시간"]')`
const JOBS = [
  ['형 동물 달리기', 'hyeong', 'num-think', [`document.querySelector('[data-g=num]')`, txt('/동물 달리기/'), `document.querySelector('[data-course=land]')`, `document.querySelector('button[data-pal]')`, `document.querySelector('[data-go]:not([disabled])')`], `document.querySelector('[data-v]')`],
  ['형 로봇 공놀이', 'hyeong', 'num-think', [`document.querySelector('[data-g=num]')`, txt('/로봇 공놀이/')], ''],
  ['형 공룡나라(복사본)', 'hyeong', 'dino', [], ''],
  ['동생 말놀이', 'dong', 'baby-words', [`[...document.querySelectorAll('[data-menu] button,button[data-menu]')].find(e=>e.offsetWidth>150)`], ''],
  ['동생 소리 놀이', 'dong', 'sound-quiz', [`[...document.querySelectorAll('[data-menu] button,button[data-menu]')].find(e=>e.offsetWidth>150)||document.querySelectorAll('button')[1]`], ''],
]
await Promise.all(JOBS.map(async ([name, room, game, path, mark], i) => {
  await sleep(i * 700)
  const b = await openBrowser(), errs = [], fail = (t) => bad.push(name + ': ' + t)
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 160)) })
  const until = async (js, ms) => { for (let t = 0; t < ms; t += 120) { if (await b.ev(js)) return true; await sleep(120) } return false }
  try {
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[]' })
    await b.go(srv.url + room + '/#/main', 1500); await b.ev(SETUP)
    for (let k = 0; k < 4; k++) {
      await b.ev(`(()=>{const k='dundeuni:${room}:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.restReminder=true;v.writeFirst=false;v.dailyLimitMin=0;localStorage.setItem(k,JSON.stringify(v));const q='dundeuni:${room}:ilgi',w=JSON.parse(localStorage.getItem(q)||'null');if(w?.cfg){w.cfg.bedOn=false;localStorage.setItem(q,JSON.stringify(w))}})()`)
      await b.go(srv.url + room + '/#/main', 900)
      if (await b.ev(`JSON.parse(localStorage.getItem('dundeuni:${room}:roomSettings')||'{}').restReminder===true`)) break
    }
    await b.go(srv.url + room + '/#/play/' + game, 1500)
    for (const s of path) { if (!(await until(`!!(${s})&&(${s}).getClientRects().length>0`, 20000))) { fail('버튼 없음 ' + s.slice(0, 60)); break } await sleep(250); await b.tap(...(await b.ev(P(s)))); await sleep(800) }
    if (mark && !(await until(`!!${mark}`, 25000))) fail('문제가 안 나옴')
    /* 말이 나오는 도중에 쉬는 시간 (검사 빌드의 시험용 창구) */
    await until(`(window.__ddAudio.filter(a=>a[0]!=='vx').at(-1)||[])[0]==='vs'`, 12000)
    const before = await b.ev(`(window.__ddAudio.filter(a=>a[0]!=='vx').at(-1)||[])[0]==='vs'`)
    const t0 = await b.ev('(window.__ddRest(),performance.now())')
    if (!(await until(`!!${COVER}`, 6000))) return fail('쉬는 창이 안 뜸')
    if (!(await until(`!${COVER}`, 45000))) return fail('쉬는 창이 안 걷힘')
    const t1 = await b.ev('performance.now()'); await sleep(5000)
    const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)')).filter((a) => a[0] !== 'vx')
    const vs = log.filter((a) => a[0] === 'vs').map((a) => a[1]), inside = vs.filter((t) => t > t0 - 5 && t < t1 - 200).length, after = vs.filter((t) => t >= t1 - 200).length
    let n = 0, max = 0; for (const [, d] of log.map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, c) => a[0] - c[0] || a[1] - c[1])) { n = Math.max(0, n + d); max = Math.max(max, n) }
    if (inside > 3) fail(`쉬는 동안 말이 ${inside}마디 (창의 말만 나와야 함)`)
    if (!inside) fail('쉬는 창의 말이 없음')
    if (before && !after) fail('끊긴 질문이 다시 안 나옴')
    if (max > 1) fail('목소리 겹침 ' + max)
    if (errs.length) fail(errs[0])
    ok.push(`${name}(쉬는 동안 ${inside} · 뒤 ${after}${before ? '' : ' · 말이 없을 때 시작'})`)
  } catch (e) { fail(String(e).slice(0, 200)) } finally { b.close() }
}))
srv.close()
console.log(bad.length ? `✗ check:rest — ${bad.length}곳\n` + bad.join('\n') + '\n' : '✓ check:rest 통과\n', ok.join('\n '))
process.exit(bad.length ? 1 : 0)
