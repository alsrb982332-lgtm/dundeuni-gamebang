/* 14차 B-3: npm run check:audio — 형 방 놀이마다 화면을 마구 누르며 목소리의 시작·끝을 기록
   통과 기준: ① 두 목소리가 겹친 적 0번 ② 듣기 버튼 → 소리 0.15초 이하 ③ 빈 곳을 10번 눌러도 안내가 끝까지
   먼저 npm run build (dist/ 를 씀). PC 의 Edge/Chrome 으로 (헤드리스, 소리는 끈 채 시간만 잼) */
import { HYEONG_SCREENS, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const srv = await serveDist()
const b = await openBrowser()
const room = srv.url + 'hyeong/'
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddAudio=[]' })
await b.go(room + '#/main', 3000)
await b.ev(SETUP)
const INSTR = '1'
/* 겹침: 시작·끝을 시간순으로 → 동시에 2개 이상 */
const analyse = (log) => {
  const ev = log.filter(([k]) => k !== 'vx').map(([k, t]) => [t, k === 'vs' ? 1 : -1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let n = 0, max = 0
  for (const [, d] of ev) { n = Math.max(0, n + d); max = Math.max(max, n) }
  return max
}
const rows = []
let bad = 0
for (const scr of HYEONG_SCREENS.filter((s) => s !== '/mydino')) {
  await b.go(room + '#' + scr, 2800)
  await b.ev(INSTR)
  /* ① 빈 곳(화면 가운데 위 배경)을 10번 — 안내가 끝까지 나오는지 */
  await sleep(300)
  const n0 = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').length
  for (let i = 0; i < 10; i++) { await b.tap(20 + (i % 3) * 4, 640); await sleep(60) } /* 왼쪽 가장자리 빈 곳 */
  await sleep(600)
  const cut = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').slice(n0).filter(([k]) => k === 'vx').length
  /* ② 듣기 버튼이 있으면 안내 중에 누르기 → 소리까지 걸린 시간 */
  const listen = await b.ev(`(()=>{const el=document.querySelector('[data-listen],[aria-label*="다시 듣기"],[aria-label="듣기"]');if(!el)return null;const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`)
  let lat = null
  if (listen) {
    const before = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]').length
    const t0 = await b.ev('performance.now()')
    await b.tap(listen[0], listen[1])
    for (let i = 0; i < 40; i++) {
      await sleep(25)
      const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')
      const s = log.slice(before).find(([k, t]) => k === 'vs' && t >= t0)
      if (s) { lat = Math.round(s[1] - t0); break }
    }
  }
  /* ③ 60번 마구 누르기 (집 버튼 자리는 빼고) */
  for (let i = 0; i < 60; i++) {
    const x = 160 + ((i * 137) % 560), y = 220 + ((i * 263) % 980)
    await b.tap(x, y)
    await sleep(70)
    if (i % 15 === 14) { const h = await b.ev('location.hash'); if (!String(h).includes(scr.split('/').pop())) { await b.go(room + '#' + scr, 2000); await b.ev(INSTR) } }
  }
  await sleep(1500)
  const log = JSON.parse(await b.ev('JSON.stringify(window.__ddAudio)') || '[]')
  const overlap = analyse(log) > 1
  const ok = !overlap && (lat == null || lat <= 150) && !cut
  if (!ok) bad++
  rows.push({ 화면: scr, 목소리수: log.filter(([k]) => k === 'vs').length, 겹침: overlap ? '있음' : '0', '듣기→소리(ms)': lat ?? '-', '빈곳 끊김': cut ? `${cut}번` : '0', 결과: ok ? '통과' : '확인' })
  process.stdout.write('.')
}
console.log()
console.table(rows)
b.close(); srv.close()
console.log(bad ? `❌ check:audio — ${bad}개 화면 확인 필요` : '✅ check:audio 통과 (겹침 0 · 듣기→소리 0.15초 이하)')
process.exit(bad ? 1 : 0)
