/* 22차 5장 (npm run check:audio 끝에 이어짐): 두 방의 모든 메뉴·놀이에서 저절로 나온 말
   ① 누르지 않았는데 앞말이 시작한 지 0.6초 안에 끊기면 실패 (놀이 이름 → 첫 안내, 칭찬 → 다음 문제)
   ② 목소리 파일이 없는 문장이 있으면 실패 (앱이 「놀이 중에 들은 문장」에 남긴 것)
   쓰는 법: node scripts/check-cut.mjs [hyeong|dong] [주소에 든 글자…] */
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
import { open, OPTS, walkAll } from './lib/walk.mjs'

const argv = process.argv.slice(2)
const only = argv.find((x) => x === 'hyeong' || x === 'dong'), words = argv.filter((x) => x !== only)
const HOOK = `if(window===top){window.__ddAudio=[];window.__ddSaid=[];window.__press=[];addEventListener('pointerdown',()=>window.__press.push(performance.now()),true)}else{try{addEventListener('pointerdown',()=>top.__press.push(top.performance.now()),true)}catch{}}`
const READ = `({a:window.__ddAudio||[],s:window.__ddSaid||[],p:window.__press||[],h:Object.values((JSON.parse(localStorage.getItem('dundeuni:heard')||'{}')).list||{}).map(x=>x.t)})`
const cuts = [], again = [], missing = new Map()
let voices = 0, n = 0
/** 한 화면을 보고 끊긴 것들을 돌려줌 */
async function look(b, j, where) {
  await b.ev("localStorage.removeItem('dundeuni:heard');1")
  await sleep(j.hub ? 2500 : 6000)
  if (!j.hub) { /* 답을 하나 누른 뒤의 칭찬·다음 말도 */
    const v = await b.ev(OPTS); if (v?.o?.length) { await b.tap(...v.o[0]); await sleep(4500) }
  }
  const r = await b.ev(READ), out = []
  if (!r?.a) return [`${j.room} · ${where} · 못 잼 ${String(r).slice(0, 80)}`]
  const st = r.a.filter((x) => x[0] === 'vs').map((x) => x[1]); voices += st.length
  for (const [k, t] of r.a) {
    if (k !== 'vx') continue
    const s = st.filter((x) => x <= t).at(-1)
    if (s == null || t - s > 600 || r.p.some((p) => p >= s - 20 && p <= t + 5)) continue
    const said = r.s.filter((x) => x[1] <= t + 60).slice(-2).map((x) => x[0]).join(' → ')
    out.push(`${j.room === 'dong' ? '동생' : '형'} · ${where} · ${Math.round(t - s)}ms 만에 끊김 (${said})`)
  }
  for (const t of r.h) missing.set(t, (missing.get(t) ?? new Set()).add(`${j.room === 'dong' ? '동생' : '형'} ${where}`))
  return out
}
const secs = await walkAll({ rooms: only ? [only] : undefined, words, lanes: 16, lastWait: 0, onStart: (b) => b.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK }), onFail: (j, where, why) => cuts.push(`${j.room} · ${where} · ${why}`),
  visit: async (b, j, where) => {
    const c = await look(b, j, where); n++
    if (c.length) again.push([j, where, c])
  } })
/* 끊겼던 것만 브라우저 하나로 다시 (여럿이 같이 돌면 파일을 푸는 게 늦어 누르기 전 말이 누른 뒤에 시작되기도 함) */
if (again.length) {
  const srv = await serveDist('dist', '/dundeuni-gamebang/', 'public'), b = await openBrowser()
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK })
  let room = ''
  for (const [j, where, first] of again) {
    const base = srv.url + j.room + '/'
    if (room !== j.room) { await b.go(base + '#/main', 1200); await b.go(srv.url + '__blank.html', 300); await b.ev(SETUP); await b.ev("localStorage.setItem('dundeuni:" + j.room + ":playLimit17','1')"); room = j.room }
    if (!(await open(b, base, j.url, j.pre, undefined, j.hub ? undefined : 0))) { cuts.push(...first, where + ' · 다시 못 들어감'); continue }
    cuts.push(...(await look(b, j, where)))
  }
  b.close(); srv.close()
}
console.log(`\n[check:audio 저절로 나온 말] 화면 ${n}개 · 목소리 ${voices}번 · ${secs}초`)
for (const c of [...new Set(cuts)].sort()) console.log('  ✗ ' + c)
for (const [t, w] of missing) console.log(`  ✗ 목소리 파일 없음: 「${t}」 — ${[...w].slice(0, 3).join(', ')}`)
const ok = n > 0 && voices > 0 && !cuts.length && !missing.size
console.log(ok ? '✅ 앞말을 끊은 적 0 · 파일 없는 문장 0' : `실패 ${cuts.length + missing.size}가지`)
process.exit(ok ? 0 : 1)
