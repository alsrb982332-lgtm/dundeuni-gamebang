#!/usr/bin/env node
/* 19차 E: 매직미러 얼굴 인식 엔진(MediaPipe wasm)을 node_modules 에서 public/mediapipe/ 로 복사 (npm run dev·build 전에 저절로)
   저장소에는 넣지 않음(.gitignore) — 용량이 커서. 앱에서는 매직미러를 처음 열 때만 내려받고 그 뒤로는 기기에 저장(오프라인) */
import fs from 'node:fs'
import path from 'node:path'
const src = 'node_modules/@mediapipe/tasks-vision/wasm'
const dst = 'public/mediapipe'
fs.mkdirSync(dst, { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  const a = path.join(src, f), b = path.join(dst, f)
  if (!fs.existsSync(a)) { console.warn('⚠️ MediaPipe 파일이 없어요:', a); continue }
  if (!fs.existsSync(b) || fs.statSync(b).size !== fs.statSync(a).size) fs.copyFileSync(a, b)
}
console.log('✅ 매직미러 얼굴 인식 엔진 준비 (public/mediapipe)')
