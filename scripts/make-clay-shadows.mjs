/* 14차 E-2.8: 공룡 그림자 그림 미리 만들기 — public/art/clay/dino/NNN.webp → NNN-shadow.webp
   (놀이 중에 filter: brightness(0) 를 걸지 않게). PC 의 Edge/Chrome 캔버스로 만듦. 실행: node scripts/make-clay-shadows.mjs */
import fs from 'node:fs'
import { openBrowser, serveDist } from './lib/browse.mjs'

const srv = await serveDist('public', '/p/')
const b = await openBrowser()
await b.go(srv.url + 'art/clay/__blank.html', 800) /* 빈 페이지 (JSON 보기 화면은 그림을 막음) */
const nos = fs.readdirSync('public/art/clay/dino').filter((f) => /^\d{3}\.webp$/.test(f)).map((f) => f.slice(0, 3))
let n = 0
for (const no of nos) {
  const data = await b.ev(`new Promise((res)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='rgba(51,64,90,0.55)';g.fillRect(0,0,c.width,c.height);res(c.toDataURL('image/webp',0.85))};im.onerror=()=>res('');im.src='dino/${no}.webp'})`)
  if (!String(data).startsWith('data:image/webp')) { console.error('실패', no); continue }
  fs.writeFileSync(`public/art/clay/dino/${no}-shadow.webp`, Buffer.from(String(data).split(',')[1], 'base64'))
  n++
}
b.close(); srv.close()
console.log('그림자', n, '장')
