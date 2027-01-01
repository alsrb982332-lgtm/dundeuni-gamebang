/* 2027-01-01 부모 요청 「미션을 깨면 하던 놀이로」 — npm run check:return (앞에 check 빌드)
   형 방 놀이 몇 곳에서 한참 놀던 중에 쓰기 미션을 실제로 띄워 → 봉투 → 쓰기 → 「미션 성공!」 → 하던 그 화면(같은 화면 조각)으로 저절로 돌아오는지 */
import { spawn } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
const dist = 'node_modules/.cache/check-dist'
if (!process.env.NOBUILD) await new Promise((res, rej) => { const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'check', '--outDir', dist, '--emptyOutDir'], { stdio: 'ignore' }); p.on('close', (c) => (c ? rej(new Error('빌드 실패')) : res())) })
const srv = await serveDist(dist, '/dundeuni-gamebang/', 'public'), bad = [], ok = []
const P = (sel) => `(()=>{const e=${sel};if(!e||!e.getClientRects().length)return 0;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
const txt = (re) => `[...document.querySelectorAll('button')].find(e=>${re}.test(e.getAttribute('aria-label')||e.textContent))`
/* [이름, 주소, 눌러서 들어갈 것, 지금 화면을 알아보는 것] */
const JOBS = [
  ['동물 달리기', 'num-think', [`document.querySelector('[data-g=num]')`, txt('/동물 달리기/'), `document.querySelector('[data-course=sea]')`, `document.querySelector('button[data-pal]')`], `document.querySelector('[data-step=pick]')`],
  ['동물 달리기 경주 중', 'num-think', [`document.querySelector('[data-g=num]')`, txt('/동물 달리기/'), `document.querySelector('[data-course=land]')`, `document.querySelector('button[data-pal]')`, `document.querySelector('[data-go]:not([disabled])')`], `document.querySelector('[data-race]')`],
  ['상상도화지', 'sangsang-dohwaji', [`document.querySelectorAll('button')[1]`], `document.querySelector('[class*=stage] > div > *')`],
  ['공룡나라(복사본)', 'dino', [], `document.querySelector('iframe')`],
]
await Promise.all(JOBS.map(async ([name, game, path, mark]) => {
  const b = await openBrowser(), errs = []
  const fail = (t) => bad.push(name + ': ' + t)
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 160)) })
  const click = async (sel, ms = 15000) => { for (let t = 0; t < ms; t += 150) { const p = await b.ev(P(sel)); if (Array.isArray(p)) { await sleep(250); await b.tap(...(await b.ev(P(sel)))); return true } await sleep(150) } fail('버튼 없음 ' + sel.slice(0, 70)) }
  const until = async (js, ms) => { for (let t = 0; t < ms; t += 150) { if (await b.ev(js)) return true; await sleep(150) } return false }
  try {
    await b.go(srv.url + 'hyeong/#/main', 1500); await b.ev(SETUP)
    const day = `(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()`
    /* 늦은 저장(한가할 때 쓰기)이 시험 값을 덮을 수 있어, 들어간 뒤에도 그대로인지 보고 다시 넣음 */
    for (let k = 0; k < 4; k++) {
      await b.ev(`(()=>{const k='dundeuni:hyeong:roomSettings',v=JSON.parse(localStorage.getItem(k)||'{}');v.writeFirst=true;v.restReminder=false;localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('dundeuni:hyeong:mission',JSON.stringify({version:1,day:${day},nameDone:3,otherSec:575,dueAt:0,count:0,cur:null}));const q='dundeuni:hyeong:ilgi',w=JSON.parse(localStorage.getItem(q)||'null');if(w?.cfg){w.cfg.bedOn=false;localStorage.setItem(q,JSON.stringify(w))}})()`)
      await b.go(srv.url + 'hyeong/#/play/' + game, 1500)
      if (await b.ev(`JSON.parse(localStorage.getItem('dundeuni:hyeong:roomSettings')||'{}').writeFirst===true&&JSON.parse(localStorage.getItem('dundeuni:hyeong:mission')||'{}').nameDone===3`)) break
      await b.go(srv.url + 'hyeong/#/main', 800)
    }
    for (const s of path) { await click(s); await sleep(900) }
    await sleep(1500)
    if (!(await b.ev(`(()=>{const e=${mark};if(!e)return 0;e.__here=1;return 1})()`))) fail('놀던 화면을 못 찾음')
    /* 25초쯤 뒤 차례가 됨 → 한 판 끝(큰 축하) 신호 */
    if (!(await until(`JSON.parse(localStorage.getItem('dundeuni:hyeong:mission')).dueAt>0`, 45000))) fail('미션 차례가 안 됨 ' + (await b.ev(`localStorage.getItem('dundeuni:hyeong:mission')`)))
    await b.ev(`(()=>{const e=${mark};if(e)e.__here=1;window.dispatchEvent(new CustomEvent('dd:praise',{detail:{big:true}}))})()`)
    if (!(await until(`!!document.querySelector('[aria-label="봉투 열기"]')`, 14000))) fail('봉투가 안 옴')
    const was = await b.ev(`window.__race?window.__race.t:0`); await sleep(1200)
    if ((await b.ev(`window.__race?window.__race.t:0`)) !== was) fail('미션 중에 경주가 멈추지 않음')
    await click(`document.querySelector('[aria-label="봉투 열기"]')`)
    if (!(await until(`[...document.querySelectorAll('iframe')].some(f=>/trace/.test(f.src)&&f.contentDocument?.body?.classList.contains('mission'))`, 15000))) fail('쓰기가 안 열림')
    await sleep(600)
    for (let i = 0; i < 12 && !(await b.ev(`window.ddMissionDone().finished`)); i++) await sleep(150)
    if (!(await until(`!!document.querySelector('[aria-label="미션 성공"]')`, 3000))) fail('「미션 성공」이 안 나옴')
    const t0 = Date.now()
    if (!(await until(`!document.querySelector('[aria-label="미션 성공"]')&&![...document.querySelectorAll('iframe')].some(f=>/trace/.test(f.src))`, 9000))) fail('저절로 안 돌아옴')
    const sec = ((Date.now() - t0) / 1000).toFixed(1)
    const back = await b.ev(`(()=>{const e=${mark};return [location.hash,!!e&&e.__here===1,!!e&&getComputedStyle(e).visibility]})()`)
    if (back[0] !== '#/play/' + game || !back[1] || back[2] !== 'visible') fail('하던 화면이 아님 ' + back)
    if (was) { const t = await b.ev('window.__race.t'); await sleep(700); if ((await b.ev('window.__race.t')) === t) fail('경주가 다시 안 움직임') }
    if (errs.length) fail(errs[0])
    ok.push(`${name} ${sec}초`)
  } catch (e) { fail(String(e).slice(0, 200)) }
  b.close()
}))
srv.close()
console.log(bad.length ? `✗ check:return — ${bad.length}곳\n` + bad.join('\n') : `✓ check:return 통과 — 하던 자리로 돌아옴: ${ok.join(' · ')}`)
process.exit(bad.length ? 1 : 0)
