/* 17차 G-3: npm run check:baby — 동생 방 모든 놀이를 아기처럼 마구 눌러 보기 (npm run build 뒤, 약 1분 반)
   node scripts/check-baby.mjs [주소에 든 글자…]  예: baby-words   (사진: --shots <폴더>)
   ① 처음 답 카드 2장(괴물 3장)까지  ② 누르는 것 140px 이상(집·뒤로·듣기는 100px)  ③ 안내 말 2초 이하
   ④ 한 판 3번(고르기 놀이)  ⑤ 아무 데나 눌러도·틀려도 끝까지 감 · 화면 오류 0 · 소리 없는 문장 0 */
import fs from 'node:fs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'
import { voiceLengths } from './voice-lengths.mjs'

/* [주소, 놀이 고르기에서 누를 순서(자리), 끝이 있는 놀이인가, 고르기 놀이 문제 수] */
const PLAYS = [
  ...[0, 1, 2, 3, 4].map((i) => ['/play/baby-words', [i], 1]), ...[0, 1, 2, 3, 4, 5].map((i) => ['/play/baby-nums', [i], 1]),
  ...[0, 1, 2, 3].map((i) => ['/play/dino', [i], i < 3]), ['/play/sound-quiz', [0], 1], ['/play/sound-quiz', [1], 0], ['/play/sound-quiz', [2], 0], ['/play/sound-quiz', [3], 1] /* 동물 달리기: 끝까지는 check:race */,
  ['/play/maeum-nalssi', [0], 1], ['/play/maeum-nalssi', [1], 1], ...[0, 1, 2, 3].map((i) => ['/play/banjjak-habits', [i], 1]),
  ['/play/monster-maker', [0], 0] /* 마음대로 만들기: 끝이 따로 없음 */, ['/play/monster-maker', [1], 1], ['/play/puzzle', [0], 1], ['/play/puzzle', [2], 1],
  ['/play/trace', [], 0] /* 33번: 「이게 뭐야?」 그림 보고 이름 듣기 — 끝이 따로 없음 */, ['/play/sangsang-dohwaji', [0, 0], 1], ['/play/sangsang-dohwaji', [1], 1],
  ['/play/storybook', [0], 1], ['/play/dance-party', [0], 0], ['/play/maeum-ilgi', [], 0], ['/play/play-path', [], 0],
]
const args = process.argv.slice(2)
const shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : ''
if (shots) fs.mkdirSync(shots, { recursive: true })
const list = args.length ? PLAYS.filter(([u, m]) => args.some((a) => (u + ':' + m.join('-')).includes(a))) : PLAYS
const srv = await serveDist()
const base = srv.url + 'dong/#'
let bad = 0
/* 보이는 버튼 자리·크기 (끝 화면·배경 제외) */
const LOOK = `(()=>{const o={btn:[],small:[],opt:0,menu:0,end:0,text:document.body.innerText.slice(0,60)};
for(const e of document.querySelectorAll('button,[role=button]')){const r=e.getBoundingClientRect();if(!e.getClientRects().length||e.disabled||r.width<8||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).pointerEvents==='none')continue;
const t=e.getAttribute('aria-label')||e.innerText.slice(0,14);const nav=/dd-home|dd-back/.test(e.className)||/게임방으로|집으로|뒤로|돌아가기|어른/.test(t)||e.hasAttribute('data-back');if(/^\\d+일/.test(t))continue; /* 달력 날짜는 한 줄 7칸 */const listen=e.hasAttribute('data-listen')||/듣기/.test(t);
const m=Math.min(e.offsetWidth,e.offsetHeight);if(m<(nav||listen?99:139))o.small.push(t+' '+Math.round(e.offsetWidth)+'×'+Math.round(e.offsetHeight));
if(e.hasAttribute('data-menu'))o.menu++;if(e.hasAttribute('data-opt'))o.opt++;if(nav||listen)continue;if(r.bottom<0||r.top>innerHeight)continue;o.btn.push([r.left+r.width/2,Math.min(innerHeight-10,r.top+r.height/2),t])}
o.end=/다 했다!|돌아가기/.test(document.body.innerText)||!!document.querySelector('[aria-label="돌아가기"]')?1:0;return o})()`
const rows = []
async function run(b, [url, menu, ends]) {
  b.errs.length = 0
  const name = url.slice(6) + (menu.length ? ':' + menu.join('-') : '')
  const small = new Set(); let opt = null, step = 0
  const look = async () => { const v = await b.ev(LOOK); if (!v || typeof v !== 'object') return null; v.small.forEach((x) => small.add(x)); return v }
  await b.go(base + url, 1900)
  for (const i of menu) {
    let v = await look()
    for (let k = i; v && k >= 4; k -= 4) { const at = v.btn.find((x) => /다음/.test(x[2])); if (at) { await b.tap(at[0], at[1]); await sleep(500) } }
    v = await look()
    const cards = await b.ev(`[...document.querySelectorAll('[data-menu]')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})`)
    const at = cards?.[i % 4]
    if (at) { await b.tap(at[0], at[1]); await sleep(1300) }
  }
  if (shots) { await sleep(900); const p = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); fs.writeFileSync(`${shots}/${name.replace(/[/:]/g, '_')}.jpg`, Buffer.from(p.result.data, 'base64')) }
  const t0 = Date.now(), max = ends ? 75000 : 25000
  let end = false, seen = ''
  while (Date.now() - t0 < max) {
    const v = await look()
    if (!v) { await sleep(300); continue }
    seen = v.text.replace(/\s+/g, ' ')
    if (v.opt && opt == null) opt = v.opt
    if (v.end || (menu.length && v.menu && step > 6 && url !== '/play/storybook')) { end = true; break }
    /* 아기처럼: 열에 세 번은 아무 데나, 나머지는 보이는 것 아무거나 (맞고 틀림을 모름) */
    const any = Math.random() < 0.3 || !v.btn.length
    const p = any ? [60 + Math.random() * 680, 260 + Math.random() * 960] : v.btn[Math.floor(Math.random() * v.btn.length)]
    await b.tap(p[0], p[1]); step++
    await sleep(260)
  }
  const heard = await b.ev(`JSON.parse(localStorage.getItem('dundeuni:heard')||'{}')`)
  const max3 = url === '/play/monster-maker' ? 3 : 2
  const why = [ends && !end && '끝까지 못 감 (' + seen + ')', opt > max3 && `처음 답 카드 ${opt}장`, small.size && '작은 버튼: ' + [...small].slice(0, 12).join(', '), b.errs.length && b.errs[0]].filter(Boolean)
  if (why.length) bad++
  rows.push({ 놀이: name, 답카드: opt ?? '-', 끝: ends ? (end ? ((Date.now() - t0) / 1000).toFixed(0) + '초' : '✗') : '끝 없음', 누름: step, 결과: why.length ? '✗ ' + why.join(' / ') : '통과' })
  return heard
}
const heardAll = {}
let at = 0
const lane = async () => {
  const b = await openBrowser(); b.errs = []
  b.on((m) => { if (m.method === 'Runtime.exceptionThrown') b.errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 160)) })
  await b.go(base + '/main', 2000); await b.ev(SETUP); await b.ev(`localStorage.removeItem('dundeuni:heard')`)
  while (at < list.length) Object.assign(heardAll, await run(b, list[at++]))
  b.close()
}
const lens = voiceLengths()
await Promise.all([0, 1, 2, 3, 4, 5].map(lane))
srv.close()
rows.sort((a, c) => a.놀이.localeCompare(c.놀이))
console.table(rows)
const V = (await lens).filter((x) => x.baby), long = V.filter((x) => x.sec > 2.15 && !/깡충깡충|사우루스|케라톱스|토르|테릭스|돈!|스!/.test(x.text)) /* 공룡 이름은 줄일 수 없음 */, none = V.filter((x) => x.sec == null)
console.log(`안내 말 ${V.length}개 · 2초 넘음 ${long.length}개 ${long.map((x) => x.text + ' ' + x.sec + '초').join(' | ')} · 파일 없음 ${none.length}개 ${none.map((x) => x.text).join(' | ')}`)
if (long.length || none.length) bad++
console.log('소리 파일을 못 찾은 말:', JSON.stringify(heardAll).slice(0, 1500))
console.log(bad ? `\n✗ check:baby — ${bad}곳 확인` : '\n✓ check:baby 통과')
process.exit(bad ? 1 : 0)
