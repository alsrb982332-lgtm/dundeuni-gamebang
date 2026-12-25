/* 14차 E-3: 앱에 나오는 이모지를 Fluent Emoji 3D(마이크로소프트, MIT, npm @lobehub/fluent-emoji-3d@1.1.0)로
   - src/ · public/legacy/ 에서 쓰는 이모지를 모두 찾아, 있는 것만 public/art/fluent/<코드>.webp 로 복사 (쓰는 것만, 약 3MB)
   - public/art/fluent/index.json = { "1f95b": "1f95b.webp", … } (이름표 = 코드포인트, FE0F 뺀 것)
   - 앱은 형 방에서 글자 이모지를 이 그림으로 바꿔 보여 줌 (src/shared/art/pics.ts)
   실행: node scripts/copy-fluent.mjs  (이모지를 새로 쓰면 다시 실행) */
import fs from 'node:fs'
import path from 'node:path'

const SRC = 'node_modules/@lobehub/fluent-emoji-3d/assets'
const OUT = 'public/art/fluent'
const EMOJI = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*|[0-9#*]\uFE0F?\u20E3/gu
export const keyOf = (s) => [...s].map((c) => c.codePointAt(0).toString(16)).filter((h) => h !== 'fe0f').join('-')

function walk(d, out = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) { if (!/node_modules|images|fonts|tts|audio|mediapipe|models/.test(f.name) && p.replace(/\\/g, '/') !== 'public/art') walk(p, out) }
    else if (/\.(tsx?|json|html|mjs)$/.test(f.name)) out.push(p)
  }
  return out
}
const avail = new Map()
for (const f of fs.readdirSync(SRC)) avail.set(f.replace('.webp', '').split('-').filter((h) => h !== 'fe0f').join('-'), f)
const used = new Map()
for (const f of [...walk('src'), ...walk('public/legacy')]) {
  const s = fs.readFileSync(f, 'utf8')
  for (const m of s.matchAll(EMOJI)) used.set(keyOf(m[0]), m[0])
}
fs.mkdirSync(OUT, { recursive: true })
const index = {}
const missing = []
let bytes = 0
for (const [k, e] of used) {
  let f = avail.get(k)
  if (!f && k.includes('-')) f = avail.get(k.split('-')[0]) /* 피부색·성별 조합이 없으면 기본 */
  if (!f) { missing.push(e); continue }
  index[k] = f
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, f))
  bytes += fs.statSync(path.join(OUT, f)).size
}
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp') && !Object.values(index).includes(f)) fs.unlinkSync(path.join(OUT, f))
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index))
fs.writeFileSync(path.join(OUT, 'LICENSE.txt'), `Fluent Emoji 3D — Microsoft (https://github.com/microsoft/fluentui-emoji), npm @lobehub/fluent-emoji-3d@1.1.0

MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`)
console.log(`이모지 ${used.size}종 · 그림 있음 ${Object.keys(index).length} · 없음 ${missing.length} (${missing.join(' ')}) · ${(bytes / 1048576).toFixed(1)}MB`)
