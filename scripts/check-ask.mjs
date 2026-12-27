/* 19차 1-1: npm run check:ask — 고르기 놀이마다 문제를 열고 10초 동안 누르지 않음 → 나온 말이 「다음 문제」의 말이면 실패
   먼저 npm run build (dist/ 를 씀). 두 방 모두 (`-- dong` 이면 동생 방만)
   - Quiz 가 window.__ddAsk = { cur, next } (지금·다음 문제가 말할 문장)를 적어 둠 (window.__ddPre 가 있을 때만)
   - 목소리는 window.__ddSaid 에 [문장, 시각] 으로 남음
   - 놀이 입구(묶음 화면)의 큰 버튼을 하나씩 눌러 들어가 봄 */
import { spawnSync } from 'node:child_process'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const only = process.argv.find((x) => x === 'hyeong' || x === 'dong')
if (!only) {
  let bad = 0
  for (const r of ['hyeong', 'dong']) bad += spawnSync(process.execPath, ['scripts/check-ask.mjs', r], { stdio: 'inherit' }).status ? 1 : 0
  process.exit(bad ? 1 : 0)
}
const ROOM = only
const HUBS = ROOM === 'dong'
  ? ['/play/baby-words', '/play/baby-nums', '/play/baby-imagine', '/play/play-path', '/play/sound-quiz']
  : (process.env.HUBS ? process.env.HUBS.split(',') : ['/play/today-learn', '/play/hangul-town', '/play/num-think', '/play/english-town', '/play/sound-quiz'])
const srv = await serveDist()
const base = srv.url + ROOM + '/'
/* 누를 수 있는 큰 것 (집·듣기·뒤로 빼고) */
const BTNS = `(()=>[...document.querySelectorAll('button,[role=button]')].map(e=>{const r=e.getBoundingClientRect();return {l:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,24),x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})
  .filter(b=>b.w>=90&&b.h>=80&&b.y>0&&b.y<innerHeight&&!/집|듣기|뒤로|그만|설정|지도|부모|돌아/.test(b.l)))()`
const rows = []
let bad = 0
const lane = async (hubs) => {
  const b = await openBrowser()
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddPre=[];window.__ddSaid=[]' })
  await b.go(base + '#/main', 2500)
  await b.ev(SETUP)
  for (const hub of hubs) {
    await b.go(base + '#' + hub, 2600)
    const list = JSON.parse(await b.ev(`JSON.stringify(${BTNS})`) || '[]').slice(0, 14)
    const seen = new Set()
    for (let k = 0; k < list.length; k++) {
      await b.go(base + '#' + hub, 2400)
      const now = JSON.parse(await b.ev(`JSON.stringify(${BTNS})`) || '[]')
      const t = now.find((x) => x.l === list[k].l) ?? now[k]
      if (!t || seen.has(t.l)) continue
      seen.add(t.l)
      await b.ev('window.__ddAsk=null;1')
      await b.tap(t.x, t.y)
      /* 고르기(단계) 화면이면 한 번 더 들어감 */
      await sleep(1800)
      if (!(await b.ev('!!window.__ddAsk'))) {
        const inner = JSON.parse(await b.ev(`JSON.stringify(${BTNS})`) || '[]')[0]
        if (inner) { await b.tap(inner.x, inner.y); await sleep(1800) }
      }
      if (!(await b.ev('!!window.__ddAsk'))) continue
      const t0 = await b.ev('performance.now()')
      const ask0 = JSON.parse(await b.ev('JSON.stringify(window.__ddAsk)'))
      await sleep(10000)
      const ask = JSON.parse(await b.ev('JSON.stringify(window.__ddAsk)'))
      if (JSON.stringify(ask) !== JSON.stringify(ask0)) { rows.push([hub, t.l, '건너뜀', '저절로 다음 문제로 감']); continue }
      const said = JSON.parse(await b.ev('JSON.stringify(window.__ddSaid)')).filter(([, at]) => at >= t0 - 2500).map(([s]) => s)
      const cur = new Set(ask.cur), leak = said.filter((s) => ask.next.includes(s) && !cur.has(s))
      if (leak.length) bad++
      rows.push([hub, t.l, leak.length ? '실패' : '통과', leak.length ? '다음 문제 말: ' + leak.join(' / ') : `말 ${said.length}개`])
    }
  }
  b.close()
}
try {
  const half = Math.ceil(HUBS.length / 2)
  await Promise.all([lane(HUBS.slice(0, half)), lane(HUBS.slice(half))])
} finally { srv.close() }
console.log(`\n[check:ask] ${ROOM === 'dong' ? '동생 방' : '형 방'} — 문제를 열고 10초 가만히`)
for (const r of rows) console.log('  ' + r.join(' · '))
console.log(rows.length ? (bad ? `실패 ${bad}곳` : `모두 통과 (${rows.filter((r) => r[2] === '통과').length}곳)`) : '고르기 놀이를 하나도 못 열었어요')
process.exit(bad || !rows.length ? 1 : 0)
