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

for (const s of ['192', '512', 'maskable-512']) fs.copyFileSync(`public/icons/icon-${s}.png`, `public/icons/hyeong-${s}.png`)

/* 아기 든든이: 둥근 연노랑 바탕 + 든든이 + 머리 위 알껍질 모자 (지그재그 깨진 선, 작은 점무늬 없이 깨끗하게) */
const shell = `
  <path d="M -62 0 C -62 -58 -30 -92 0 -92 C 30 -92 62 -58 62 0 L 48 -16 L 34 2 L 18 -18 L 2 2 L -14 -18 L -30 2 L -46 -16 Z"
        fill="#FFFDF4" stroke="#3B3651" stroke-width="7" stroke-linejoin="round"/>
  <ellipse cx="-22" cy="-58" rx="10" ry="7" fill="#F6E3B4"/>
  <ellipse cx="20" cy="-44" rx="7" ry="5" fill="#F6E3B4"/>`
const icon = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${pad ? '<rect width="512" height="512" fill="#FFF0B3"/>' : '<rect x="0" y="0" width="512" height="512" rx="110" fill="#FFF0B3"/>'}
  <circle cx="256" cy="300" r="${pad ? 150 : 190}" fill="#FFE380" opacity=".55"/>
  <g transform="translate(256 ${pad ? 300 : 300}) scale(${pad ? 1.55 : 1.95}) translate(-100 -80)">
    ${dundunSVG('joy', false)}
    <g transform="translate(118 46) rotate(-8)">${shell}</g>
  </g>
</svg>`
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ddicon-'))
fs.writeFileSync(path.join(tmp, 'dong.svg'), icon(false))
fs.writeFileSync(path.join(tmp, 'dong-mask.svg'), icon(true))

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
p.kill()
console.log('아이콘: public/icons/hyeong-*.png, dong-*.png')
process.exit(0)
