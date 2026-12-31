/* 23번 의뢰서 5장: npm run check:mic — 아이가 하는 놀이에서 마이크를 부르지 않는지 (두 방 모든 놀이, npm run build 뒤)
   getUserMedia({audio}) 를 부른 횟수 = 0 이어야 함. 부모 화면·공룡나라의 부모 녹음·숨겨 둔 마음일기는 뺌
   + 전화 놀이를 정말 해 봄: 고르기 → 2초 귀 기울임 → 저절로 반응 / 화면을 누르면 바로 */
import { walkAll, OPTS } from './lib/walk.mjs'
import { openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const SPY = `(()=>{window.__mic=0;const md=navigator.mediaDevices;if(!md)return;const o=md.getUserMedia.bind(md);md.getUserMedia=(c)=>{if(c&&c.audio){try{top.__mic=(top.__mic||0)+1}catch{}}return o(c)}})()`
const words = process.argv.slice(2)
let bad = 0, n = 0
const rows = [], miss = []
const talk = async () => {
  const srv = await serveDist(), b = await openBrowser()
  try {
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: SPY })
    await b.go(srv.url + 'hyeong/#/main', 1500); await b.ev(SETUP)
    await b.go(srv.url + 'hyeong/#/play/english-town', 2000)
    const at = (js) => b.ev(`(()=>{const e=${js};if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
    const press = async (js) => { const p = await at(js); if (!Array.isArray(p)) throw new Error('못 찾음 ' + js); await b.tap(...p) }
    const names = await b.ev(`[...document.querySelectorAll('button')].map(e=>e.getAttribute('aria-label')).join('|')`)
    rows.push(['영어 마을에 앵무새 집', names.includes('앵무새') ? '있음' : '없음', !names.includes('앵무새')])
    await press(`document.querySelector('[aria-label="든든이 전화 놀이"]')`); await sleep(2500)
    await press(`document.querySelector('[aria-label="전화 받기"]')`)
    const phase = () => b.ev(`document.querySelector('[data-talk]')?.dataset.talk`)
    const until = async (want, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (want.includes(await phase())) return Date.now() - t; await sleep(40) } return -1 }
    const pickOne = async () => { /* 아니라고 되묻는 카드도 있음 → 넘어갈 때까지 차례로 */
      for (let i = 0; i < 8; i++) { const c = await b.ev(`[...document.querySelectorAll('[data-talk] button')].filter(e=>e.querySelector('[lang=en]')).map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})`); if (!c?.length) return; await b.tap(...c[i % c.length]); await sleep(900); if ((await phase()) !== 'q' && (await phase()) !== 'pick') return }
    }
    if (await until(['pick'], 15000) < 0) throw new Error('첫 질문이 안 나옴')
    await pickOne()
    let ear = false; const t0 = Date.now(); let tEar = 0
    while (Date.now() - t0 < 15000 && (await phase()) === 'say') { if (!ear && await b.ev(`!!document.querySelector('[class*="leanIn"]')`)) { ear = true; tEar = Date.now() } await sleep(40) }
    const wait = tEar ? Date.now() - tEar : 0
    rows.push(['전화: 귀 기울임 → 저절로 반응', `${ear ? '귀 기울임 ' + wait + 'ms' : '귀 기울임 안 보임'}`, ear && wait > 1500 && wait < 3000])
    if (await until(['pick'], 15000) < 0) throw new Error('둘째 질문이 안 나옴')
    await pickOne(); await sleep(300)
    const t1 = Date.now(); await b.tap(400, 1230); const ok = await until(['react', 'q', 'pick', 'bye'], 3000)
    rows.push(['전화: 화면을 누르면 바로', `${ok < 0 ? '안 넘어감' : Date.now() - t1 + 'ms'}`, ok >= 0 && ok < 600])
    const m = await b.ev('window.__mic'); rows.push(['전화 놀이에서 마이크 부른 횟수', m + '번', m === 0])
  } catch (e) { rows.push(['전화 놀이', String(e).slice(0, 120), false]) } finally { b.close(); srv.close() }
}
const walk = walkAll({
  words, lanes: 5,
  onStart: (b) => b.send('Page.addScriptToEvaluateOnNewDocument', { source: SPY }),
  onFail: (j, where, why) => miss.push([j, where, why]),
  visit: async (b, j, where) => {
    if (j.url.includes('maeum-ilgi')) return
    for (let i = 0; i < 5; i++) { const o = await b.ev(OPTS); const p = o?.o?.length ? o.o[i % o.o.length] : [120 + (i * 137) % 560, 420 + (i * 211) % 700]; await b.tap(...p); await sleep(250) }
    n++; const m = await b.ev('window.__mic')
    if (m) { bad++; console.log(`  ✗ ${j.room} ${where} — 마이크 ${m}번`) }
  },
})
const [sec] = await Promise.all([walk, talk()])
for (const [a, v, ok] of rows) { if (!ok) bad++; console.log(`${ok ? '  ✓' : '  ✗'} ${a}: ${v}`) }
for (const [j, w, y] of miss) { bad++; console.log(`  ✗ ${j.room} ${w} — ${y}`) }
console.log(`${bad ? '✗' : '✓'} check:mic — 화면 ${n}곳(${sec}초), 확인할 것 ${bad}`)
process.exit(bad ? 1 : 0)
