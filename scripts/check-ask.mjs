/* 19차 1-1: npm run check:ask — 고르기 놀이마다 문제를 열고 10초 동안 누르지 않음 → 나온 말이 「다음 문제」의 말이면 실패 (npm run build 뒤, 약 1분 반)
   두 방 모두 (`-- dong` 이면 동생 방만). 21차: 놀이마다 나눠 동시에 (예전 8분)
   - Quiz 가 window.__ddAsk = { cur, next } (지금·다음 문제가 말할 문장)를 적어 둠 (window.__ddPre 가 있을 때만)
   - 목소리는 window.__ddSaid 에 [문장, 시각] 으로 남음 */
import { sleep } from './lib/browse.mjs'
import { FIND, LIST, walkAll } from './lib/walk.mjs'

const only = process.argv.find((x) => x === 'hyeong' || x === 'dong')
const rows = []
const secs = await walkAll({
  rooms: only ? [only] : undefined, lanes: 10, max: 14, skipHub: true,
  words: ['today-learn', 'hangul-town', 'num-think', 'english-town', 'sound-quiz', 'baby-words', 'baby-nums', 'baby-imagine', 'play-path'],
  onStart: (b) => b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ddPre=[];window.__ddSaid=[]' }),
  visit: async (b, j, where) => {
    /* 고르기(단계) 화면이면 한 번 더 들어감 */
    if (!(await b.ev('!!window.__ddAsk'))) { const l = await b.ev(LIST); if (l?.[0]) { const p = await b.ev(FIND(l[0])); if (Array.isArray(p)) { await b.tap(...p); await sleep(1800) } } }
    if (!(await b.ev('!!window.__ddAsk'))) return
    const t0 = await b.ev('performance.now()'), ask0 = await b.ev('JSON.stringify(window.__ddAsk)')
    await sleep(10000)
    const now = await b.ev('JSON.stringify(window.__ddAsk)')
    if (now !== ask0) return rows.push([j.room, where, '건너뜀', '저절로 다음 문제로 감'])
    const ask = JSON.parse(now)
    const said = JSON.parse(await b.ev('JSON.stringify(window.__ddSaid)')).filter(([, at]) => at >= t0 - 2500).map(([s]) => s)
    const cur = new Set(ask.cur), leak = said.filter((s) => ask.next.includes(s) && !cur.has(s))
    rows.push([j.room, where, leak.length ? '실패' : '통과', leak.length ? '다음 문제 말: ' + leak.join(' / ') : `말 ${said.length}개`])
  },
})
let bad = 0
for (const room of only ? [only] : ['hyeong', 'dong']) {
  const l = rows.filter((r) => r[0] === room), f = l.filter((r) => r[2] === '실패').length, ok = l.filter((r) => r[2] === '통과').length
  console.log(`\n[check:ask] ${room === 'dong' ? '동생 방' : '형 방'} — 문제를 열고 10초 가만히`)
  for (const r of l.sort()) console.log('  ' + r.slice(1).join(' · '))
  console.log(!ok ? '고르기 놀이를 하나도 못 열었어요' : f ? `실패 ${f}곳` : `모두 통과 (${ok}곳)`)
  if (f || !ok) bad++
}
console.log(secs + '초')
process.exit(bad ? 1 : 0)
