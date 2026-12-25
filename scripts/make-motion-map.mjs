/* 15차 A: 동작 그림(public/art/clay/motion) 의 칸 크기 + 첫 칸(기본 자세)에서 캐릭터가 차지하는 자리를 재서
   src/shared/actor/motion-map.json 으로 — 가만히 있는 그림과 동작 그림의 크기·발끝을 똑같이 맞추는 데 씀
   (그림을 바꿨을 때만 이 PC 에서: node scripts/make-motion-map.mjs) */
import fs from 'node:fs'
import { openBrowser, serveDist } from './lib/browse.mjs'

const DIR = 'public/art/clay/motion/'
const map = JSON.parse(fs.readFileSync(DIR + 'motion-map.json', 'utf8'))
const srv = await serveDist('public', '/')
const b = await openBrowser()
const out = {}
await b.go(srv.url + '__blank.html', 300)
for (const [k, v] of Object.entries(map)) {
  if (k === 'note') continue
  const box = await b.ev(`(async()=>{const i=new Image();i.src='/art/clay/motion/${k}.webp';await i.decode();
    if(i.naturalWidth!==${v.w * v.n}||i.naturalHeight!==${v.h})return 'size '+i.naturalWidth+'x'+i.naturalHeight;
    const c=document.createElement('canvas');c.width=${v.w};c.height=${v.h};const g=c.getContext('2d');g.drawImage(i,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;let a=1e9,t=1e9,r=0,m=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){if(x<a)a=x;if(x>r)r=x;if(y<t)t=y;if(y>m)m=y}
    return [a/c.width,t/c.height,(r+1)/c.width,(m+1)/c.height].map(n=>+n.toFixed(3))})()`)
  if (!Array.isArray(box)) throw new Error(k + ' ' + box)
  out[k] = { w: v.w, h: v.h, n: v.n, b: box }
}
b.close(); srv.close()
fs.writeFileSync('src/shared/actor/motion-map.json', '{\n' + Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
console.log(Object.keys(out).length, '종')
