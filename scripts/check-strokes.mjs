/* 18차 2번: npm run check:strokes — 따라 쓰기 획은 끝점에 닿아야 완료 (형 방)
   모든 글자(한글 자음·모음·영어 대·소문자·숫자 1~100)와 이름·미션 판정(낱자 여러 개)에서
   ① 획의 80%만 긋고 떼면 완료 안 됨 ② 15%(ㅇ처럼 시작=끝인 획을 막 시작한 때)도 완료 안 됨 ③ 끝까지 그으면 완료
   먼저 npm run build (dist/ 를 씀). 복사본의 window.__ddTraceTest 로 획을 따라 그음 */
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const srv = await serveDist()
const b = await openBrowser()
await b.go(srv.url + 'hyeong/#/main', 2000)
await b.ev(SETUP)
await b.go(srv.url + 'hyeong/#/play/trace', 4000)
const T = `document.querySelector('iframe').contentWindow.__ddTraceTest`
const bad = []
let n = 0
try {
  for (const m of ['kor', 'vow', 'alpha', 'lower', 'num']) {
    const len = await b.ev(`${T}.set('${m}',0)`)
    for (let i = 0; i < len; i++) {
      await b.ev(`${T}.set('${m}',${i})`)
      const r80 = await b.ev(`${T}.main(0.8)`)
      const r15 = await b.ev(`${T}.main(0.15)`)
      const r100 = await b.ev(`${T}.main(1)`)
      n++
      if (!r80 || r80.done || r15.done || !r100.done) bad.push(`${m} ${r100?.g ?? i}: 80%→${r80?.done} 15%→${r15?.done} 100%→${r100?.done}`)
    }
  }
  /* 이름·미션 판정 (형 방 심화) — 받침·쌍자음·ㅇ 이 든 낱자 */
  const SYL = [...'산소시사바나형아엄빠동생영오앙공룡우유고양이꽃밖닭값읽씨자주찌책초치빛맞']
  let strict = true
  for (const s of SYL) {
    const r80 = await b.ev(`${T}.name('${s}',0.8)`)
    const r15 = await b.ev(`${T}.name('${s}',0.15)`)
    const r100 = await b.ev(`${T}.name('${s}',1)`)
    strict = strict && !!r100?.strict
    n++
    if (!r80 || r80.done || r15.done || !r100.done) bad.push(`이름 ${s}: 80%→${r80?.done} 15%→${r15?.done} 100%→${r100?.done}`)
  }
  if (!strict) bad.push('이름 판정이 심화(strict)가 아님')
} finally { b.close(); srv.close() }
console.log(`\n[check:strokes] 형 방 글자 ${n}개`)
if (bad.length) { console.log(` ❌ ${bad.length}개 실패`); bad.slice(0, 30).forEach((x) => console.log('   ' + x)); process.exit(1) }
console.log(' ✅ 80%·15%만 긋고 떼면 완료 안 됨 · 끝까지 그으면 완료')
await sleep(10)
