/* 19차 1-3 · 21차 5장: npm run check:cover — 두 방의 모든 메뉴·놀이를 네 크기(800×1280 · 1280×800 · 800×1180 · 1280×700)로 재어 봄 (npm run build 뒤, 약 2분)
   ⓪ 집·듣기·지도 버튼과 칭찬 친구가 무엇을 가리나 · 글자가 화면 밖으로 잘리나
   ① 자기 카드 밖으로 나간 그림·글자 ② 카드끼리, 카드와 단추 겹침 ③ 카드 안의 그림과 글자 겹침 ④ 화면 밖으로 나간 카드 ⑤ 크기가 0인 그림 (scripts/lib/layout-probe.js)
   ⑥ 그림도 글자도 없는 답 카드 (22차)
   언제: 열었을 때 · 답을 틀린 뒤 · 맞힌 뒤 · 칭찬이 떴을 때 · 한 판의 모든 문제 (22차)
   방법: 화면마다 한 번 열어 두고 크기만 바꿔 가며 잼(태블릿을 돌리는 것과 같음)
   쓰는 법: node scripts/check-cover.mjs [hyeong|dong] [주소에 든 글자…] [--shots 폴더] [--small](작은 단추·글자도) [--dist 폴더] */
import fs from 'node:fs'
import { sleep } from './lib/browse.mjs'
import { OPTS, walkAll } from './lib/walk.mjs'

const argv = process.argv.slice(2)
const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? '' : argv.splice(i, 2)[1] }
const flag = (k) => { const i = argv.indexOf(k); if (i < 0) return false; argv.splice(i, 1); return true }
const shots = opt('--shots'), dist = opt('--dist') || 'dist', SMALL = flag('--small'), STRICT = flag('--strict') /* 밀어 보는 화면도 봐주지 않고 — 놀이 안에서 잘린 카드 찾기 */, PICK = opt('--sizes'), LANES = +(opt('--lanes') || 16)
const only = argv.find((x) => x === 'hyeong' || x === 'dong'), words = argv.filter((x) => x !== only)
if (shots) fs.mkdirSync(shots, { recursive: true })
/* 고친 화면만 볼 때: --sizes 800x1280,1280x800 */
export const SIZES = PICK ? PICK.split(',').map((x) => x.split('x').map(Number)) : [[800, 1280], [800, 1180], [1280, 700], [1280, 800]]
/* 일부러 그런 것 [어디, 무엇, 까닭] */
const OKS = [
  [/글자 로봇/, /카드 안 겹침/, '로봇이 든 낱말판 (다리 앞에 겹쳐 들고 있음)'],
  [/꼭꼭 숨어라/, /카드 밖 (\d|1\d|2\d)px ↔ 상자 안/, '틀렸을 때 상자에서 고개를 내밈 (칸은 안 보이고 다른 칸에 닿지 않음)'],
  [/문장 기차/, /화면 밖/, '기차가 화면 밖으로 달려 나감'],
  [/playground/, /카드 안 겹침.*(꼭꼭 숨어라|글자 로봇)/, '글자 로봇이 든 「가」 판 · 상자 속에 숨은 토끼의 안 보이는 몸 (잘려서 안 보임)'],
]
const OLD = fs.readFileSync('scripts/lib/cover-probe.js', 'utf8'), NEW = fs.readFileSync('scripts/lib/layout-probe.js', 'utf8')
const rows = [], smallRows = []
let screens = 0, questions = 0
async function measure(b, room, where, state, fast) {
  for (const [w, h] of fast ? [SIZES[0], SIZES[PICK ? SIZES.length - 1 : 2]] : SIZES) {
    await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
    if (state === '칭찬') { await sleep(150); await b.ev("window.dispatchEvent(new CustomEvent('dd:praise',{detail:{big:true}}));1"); await sleep(600) }
    await b.ev(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,${fast ? 60 : 260}))))`)
    const v = await b.ev(`(()=>{const a=JSON.parse(JSON.stringify(${OLD}));return {f:[...a,...__layout.probe()],s:${SMALL}?__layout.small():[]}})()`)
    screens++
    if (!v?.f) { rows.push([room, where, state, `${w}×${h}`, '못 잼: ' + String(v).slice(0, 120)]); continue }
    if (state === '칭찬' && v.f.length) { /* 칭찬 친구는 카드가 나오면 0.35초 안에 내려감 → 조금 뒤에도 남아 있는 것만 */
      await sleep(500); const again = await b.ev(`JSON.parse(JSON.stringify([...${OLD},...__layout.probe()]))`)
      const key = (x) => x.replace(/\d+px/, ''), left = new Set((again ?? []).map(key)); v.f = v.f.filter((x) => left.has(key(x)))
    }
    for (const x of v.f) if (!OKS.some(([a, c]) => a.test(where) && c.test(x))) rows.push([room, where, state, `${w}×${h}`, x])
    for (const x of v.s) smallRows.push([room, where, x])
    if (shots && (state === '처음' || state === '맞힘')) { const s = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); fs.writeFileSync(`${shots}/${room}_${where.replace(/\/play\//, '').replace(/[^\w가-힣-]+/g, '_')}_${state}_${w}x${h}.jpg`, Buffer.from(s.result.data, 'base64')) }
  }
}
const secs = await walkAll({ rooms: only ? [only] : undefined, words, dist, lanes: LANES, onOpen: (b) => b.ev((STRICT ? 'window.__strict=1;' : '') + NEW), onFail: (j, where, why) => rows.push([j.room, where, '-', '-', why]),
  visit: async (b, j, where) => {
    await measure(b, j.room, where, '처음')
    if (!j.hub) {
      /* 답 고르기: 처음 누름(틀렸으면 틀린 화면) → 맞힐 때까지. 22차: 한 판의 문제를 끝까지(여섯까지) */
      let wrong = false
      for (let q = 0; q < 6; q++) {
      let v = await b.ev(OPTS), right = false
      for (let k = 0; v?.o?.length > 1 && k < v.o.length && k < 5; k++) {
        await b.send('Emulation.setDeviceMetricsOverride', { width: 800, height: 1280, deviceScaleFactor: 1, mobile: true }); await sleep(80)
        v = (await b.ev(OPTS)) ?? v
        if (!v.o?.[k]) break
        await b.tap(...v.o[k]); await sleep(420)
        const after = await b.ev(OPTS)
        if (after?.right) { right = true; if (!q) await measure(b, j.room, where, '맞힘', true); break }
        if (!wrong) { wrong = true; await measure(b, j.room, where, '틀림', true) }
        v = after
        await sleep(500)
      }
      if (!right) break
      /* 다음 문제가 나올 때까지 */
      let next = false
      for (let i = 0; i < 40; i++) { await sleep(200); const n = await b.ev(OPTS); if (n && !n.right && n.o?.length > 1) { next = true; break } }
      if (!next) break
      questions++
      await sleep(450); await measure(b, j.room, where, `${q + 2}번째 문제`, true)
      }
    }
    if (!j.hub) await measure(b, j.room, where, '칭찬', true) /* 고르기 화면에서는 칭찬이 안 나옴 */
  } })
/* 놀이가 20개로 늘어도 메뉴가 겹치지 않나 */
if (only !== 'dong' && (!words.length || words.includes('num-think'))) await walkAll({ rooms: ['hyeong'], words: ['num-think'], dist, lanes: 4, max: 0, onStart: (b) => b.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ntMore=20' }), onOpen: (b) => b.ev(NEW),
  onFail: (j, where, why) => rows.push([j.room, where + ' (놀이 20개)', '-', '-', why]), visit: (b, j, where) => measure(b, j.room, where + ' (놀이 20개)', '처음') })
/* 같은 잘못은 한 줄로 (어느 때·어느 크기) */
const group = new Map()
for (const [room, where, state, size, x] of rows) { const k = [room === 'dong' ? '동생' : '형', where, x.replace(/\d+px/, 'px')].join(' · '); const g = group.get(k) ?? { max: 0, at: new Set() }; g.max = Math.max(g.max, +(/(\d+)px/.exec(x)?.[1] ?? 0)); g.at.add(state + ' ' + size); group.set(k, g) }
console.log(`\n[check:cover] ${only === 'dong' ? '동생 방' : only ? '형 방' : '두 방'} · 네 크기 · ${screens}번 잼 (둘째 뒤 문제 ${questions}개) · ${secs}초`)
for (const [k, g] of [...group].sort()) console.log(`  ✗ ${k.replace('px', g.max + 'px')}  [${[...g.at].slice(0, 5).join(', ')}${g.at.size > 5 ? ' …' : ''}]`)
const uniq = (l) => [...new Set(l.map((r) => (r[0] === 'dong' ? '동생' : '형') + ' · ' + r.slice(1).join(' · ')))].sort()
if (SMALL) { console.log('\n[작은 단추·글자] (알림)'); for (const p of uniq(smallRows)) console.log('  · ' + p) }
if (!screens) { console.log('✗ 본 화면이 없음 — 주소에 든 글자를 확인'); process.exit(1) }
console.log(group.size ? `실패 ${group.size}가지` : '모두 통과')
process.exit(group.size ? 1 : 0)
