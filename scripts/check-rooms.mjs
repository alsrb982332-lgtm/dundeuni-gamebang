/* 17차 G: 검사 하나를 방마다 차례로 — node scripts/check-rooms.mjs perf|audio|art|motion|monster [hyeong|dong] [그 검사에 줄 말…]
   (npm run check:perf = 두 방 모두 · npm run check:perf -- dong = 동생 방만) */
import { spawnSync } from 'node:child_process'
const [what, ...rest] = process.argv.slice(2)
const only = rest.find((x) => x === 'hyeong' || x === 'dong')
const extra = rest.filter((x) => x !== only)
const STEPS = { perf: [['check-perf'], ['check-actors', 'perf']], audio: [['check-audio'], ['check-actors', 'audio']], art: [['check-art']], motion: [['check-motion']], monster: [['check-monster']] }[what]
let bad = 0
for (const room of only ? [only] : ['hyeong', 'dong']) for (const [f, ...a] of STEPS) {
  const r = spawnSync(process.execPath, ['scripts/' + f + '.mjs', ...a, ...(f === 'check-actors' ? [] : extra), room], { stdio: 'inherit' })
  if (r.status) bad++
}
/* 22차: 저절로 나온 말이 앞말을 끊나 · 파일 없는 문장 (두 방 한 번에) */
if (what === 'audio' && spawnSync(process.execPath, ['scripts/check-cut.mjs', ...(only ? [only] : [])], { stdio: 'inherit' }).status) bad++
process.exit(bad ? 1 : 0)
