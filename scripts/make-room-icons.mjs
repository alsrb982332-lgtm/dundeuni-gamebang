/* 18차: 방별 홈 화면 아이콘 만들기 (이 PC에서만, 한 번 — 결과 PNG 를 커밋)
   - 형 방: 지금 아이콘 그대로 (초록 든든이 + 별) → public/icons/hyeong-*.png
   - 동생 방: 아기 든든이 (알껍질 모자, 연노랑 바탕, 글자 없음) → public/icons/dong-*.png
   그림은 게임방 SVG(dundunSVG) → 헤드리스 Edge 로 PNG 를 찍음
   node scripts/make-room-icons.mjs */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { dundunSVG } = await server.ssrLoadModule('/src/shared/art/svg.ts')
await server.close()


/* 19차 B: 새 그림체 — 형 방 = 손 흔드는 든든이(민트 바탕), 동생 방 = 알껍질 모자 아기 든든이(연노랑 바탕) */
const icon = (pad, baby) => {
  const bg = baby ? '#FFF0B3' : '#DDF4E4', glow = baby ? '#FFE380' : '#B5E8C4'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${pad ? `<rect width="512" height="512" fill="${bg}"/>` : `<rect width="512" height="512" rx="110" fill="${bg}"/>`}
  <circle cx="256" cy="290" r="${pad ? 150 : 190}" fill="${glow}" opacity=".55"/>
  <g transform="translate(256 ${pad ? 278 : 268}) scale(${pad ? 1.75 : 2.3}) translate(-100 -80)">${dundunSVG(baby ? 'joy' : 'happy', !baby, baby)}</g>
</svg>`
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ddicon-'))
fs.writeFileSync(path.join(tmp, 'dong.svg'), icon(false, true))
fs.writeFileSync(path.join(tmp, 'dong-mask.svg'), icon(true, true))
fs.writeFileSync(path.join(tmp, 'hyeong.svg'), icon(false, false))
fs.writeFileSync(path.join(tmp, 'hyeong-mask.svg'), icon(true, false))

/* 헤드리스 Edge 로 찍기 */
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const port = 9377
const p = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, 'prof')}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list; for (let i = 0; i < 100 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json() } catch { await sleep(200) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const wait = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait.get(d.id)?.(d) }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const shot = async (svgFile, size, out) => {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false })
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  const html = `<html><body style="margin:0;background:transparent"><img src="file:///${svgFile.split(path.sep).join('/')}" width="${size}" height="${size}" style="display:block"></body></html>`
  fs.writeFileSync(path.join(tmp, 'p.html'), html)
  await send('Page.navigate', { url: 'file:///' + path.join(tmp, 'p.html').split(path.sep).join('/') }); await sleep(700)
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size, height: size, scale: 1 } })
  fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'))
}
await shot(path.join(tmp, 'dong.svg'), 192, 'public/icons/dong-192.png')
await shot(path.join(tmp, 'dong.svg'), 512, 'public/icons/dong-512.png')
await shot(path.join(tmp, 'dong-mask.svg'), 512, 'public/icons/dong-maskable-512.png')
await shot(path.join(tmp, 'hyeong.svg'), 192, 'public/icons/hyeong-192.png')
await shot(path.join(tmp, 'hyeong.svg'), 512, 'public/icons/hyeong-512.png')
await shot(path.join(tmp, 'hyeong-mask.svg'), 512, 'public/icons/hyeong-maskable-512.png')
p.kill()
console.log('아이콘: public/icons/hyeong-*.png, dong-*.png')
process.exit(0)
