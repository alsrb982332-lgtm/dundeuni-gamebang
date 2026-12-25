/* 14차 G: 화면 사진 찍기 (결과보고 전·후 비교용) — npm run build 뒤
   node scripts/shots.mjs <방 hyeong|dong> <저장 폴더> [세로|가로] [화면 주소 ...]
   화면 주소를 안 주면 그 방의 주요 화면 모두. 사진은 저장소 밖 폴더에 저장할 것 */
import fs from 'node:fs'
import path from 'node:path'
import { HYEONG_SCREENS, openBrowser, serveDist, SETUP, sleep } from './lib/browse.mjs'

const [room = 'hyeong', out = 'shots', orient = '세로', ...only] = process.argv.slice(2)
const [w, h] = orient === '가로' ? [1280, 800] : [800, 1280]
const DONG = ['/main', '/play/dino', '/play/sound-quiz', '/play/sangsang-dohwaji', '/play/monster-maker', '/play/puzzle', '/play/heart-hub', '/play/storybook', '/play/maeum-ilgi']
const list = only.length ? only : room === 'dong' ? DONG : HYEONG_SCREENS
fs.mkdirSync(out, { recursive: true })
const srv = await serveDist()
const b = await openBrowser({ w, h })
await b.go(srv.url + room + '/#/main', 2500)
await b.ev(SETUP.replace("['hyeong']", `['${room}']`))
for (const s of list) {
  await b.go(srv.url + room + '/#' + s, 3200)
  const shot = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
  const name = (s.replace(/[/#?=]+/g, '_').replace(/^_/, '') || 'start') + (orient === '가로' ? '-L' : '') + '.jpg'
  fs.writeFileSync(path.join(out, name), Buffer.from(shot.result.data, 'base64'))
  process.stdout.write('.')
  await sleep(100)
}
b.close(); srv.close()
console.log(`\n사진 ${list.length}장 → ${out}`)
