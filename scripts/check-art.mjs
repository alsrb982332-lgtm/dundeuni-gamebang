/* 14차 G-3: npm run check:art — 형 방 화면마다 그림체 검사 (npm run build 뒤)
   ① 글자 이모지가 그대로 남은 곳  ② 코드로 그린 그림(<svg> 안에 그림 파일 없이 도형만, 40px 넘는 것)
   ③ 책에서 오린 공룡 그림(legacy/dino/images)  ④ 140px 보다 작은 듣기 버튼
   ③④ 는 0 이어야 통과. ①② 는 남은 개수를 보여 줌 (경고) */
import { ROOM_ARG, ROOM_NAME, SCREENS, openBrowser, serveDist, SETUP } from './lib/browse.mjs'

const PROBE = `(()=>{
  const EP=/\\p{Extended_Pictographic}/u, out={emoji:0, svg:0, book:0, small:0, ex:[]};
  const docs=[document,...[...document.querySelectorAll('iframe')].map(f=>{try{return f.contentDocument}catch(e){return null}}).filter(Boolean)];
  for(const d of docs){
    const vis=(el)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight};
    const w=d.createTreeWalker(d.body,NodeFilter.SHOW_TEXT);
    for(let n=w.nextNode();n;n=w.nextNode()){const p=n.parentElement;if(!p||p.closest('svg,script,style,[data-raw-emoji]'))continue;if(EP.test(n.data)&&vis(p)){out.emoji++;if(out.ex.length<8)out.ex.push(n.data.trim().slice(0,12))}}
    for(const s of d.querySelectorAll('svg')){if(!vis(s))continue;const r=s.getBoundingClientRect();if(r.width<40||r.height<40)continue;if(s.querySelector('image'))continue;if(s.parentElement&&s.parentElement.closest('svg'))continue;if(s.querySelectorAll('path,circle,ellipse,rect,polygon').length>=3)out.svg++}
    for(const im of d.querySelectorAll('img,image')){const h=im.getAttribute('src')||im.getAttribute('href')||'';if(/legacy\\/dino\\/images\\/|^images\\//.test(h)&&vis(im))out.book++}
    for(const b of d.querySelectorAll('[data-listen],[aria-label="다시 듣기"]')){if(!vis(b))continue;const r=b.getBoundingClientRect();if(Math.min(r.width,r.height)<139)out.small++}
  }
  return out})()`

const srv = await serveDist()
const b = await openBrowser()
await b.go(srv.url + ROOM_ARG + '/#/main', 2500)
await b.ev(SETUP)
const rows = []
let bad = 0
for (const s of SCREENS) {
  await b.go(srv.url + ROOM_ARG + '/#' + s, 3200)
  const r = await b.ev(PROBE)
  if (!r || typeof r !== 'object') { rows.push({ 화면: s, 결과: '못 잼' }); continue }
  const ok = r.book === 0 && r.small === 0
  if (!ok) bad++
  rows.push({ 화면: s, 글자이모지: r.emoji, 코드그림: r.svg, 책공룡: r.book, 작은듣기: r.small, 예: r.ex.join(' '), 결과: ok ? '통과' : '확인' })
  process.stdout.write('.')
}
console.log()
console.table(rows)
b.close(); srv.close()
console.log(bad ? `❌ check:art — ${bad}개 화면 확인 필요 (책 공룡·작은 듣기 버튼)` : ROOM_NAME + ' ✅ check:art 통과 (책 공룡 0 · 작은 듣기 버튼 0) — 글자 이모지·코드 그림은 위 표의 개수만큼 남음')
process.exit(bad ? 1 : 0)
