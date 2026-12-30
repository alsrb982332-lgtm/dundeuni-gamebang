/* 22차 2-2: 받침 다리·받침 바꾸기 — 글꼴 글자에서 받침만 가리는 자리 → src/games/hangul-town/data/glyphs.json
   쓰기와 같은 길(public/legacy/trace/syl-strokes.js)에서 셈. {글자: [받침 길(SVG path), 첫소리·모음 길, 왼쪽, 위, 오른쪽, 아래]} (100칸, 글꼴 크기 100·밑줄 83.5)
   낱말(play.json 의 bridge)을 바꾸면: node scripts/make-glyph-data.mjs (--check 는 같은지만 봄) */
import fs from 'node:fs'
const F = 'src/games/hangul-town/data/glyphs.json'
const words = [...new Set([...JSON.parse(fs.readFileSync('src/games/hangul-town/data/play.json', 'utf8')).bridge.words.map(([w]) => w), ...'불붓북곰공문물'])]
const window = {}
for (const f of ['syl-strokes', 'jamo-strokes']) new Function('window', fs.readFileSync(`public/legacy/trace/${f}.js`, 'utf8'))(window)
const DB = window.DD_SYL
const path = (t) => { const n = t.slice(1).split(' ').map(Number); return t[0] === t[0].toLowerCase() ? 'M' + n.map((v, i) => (i && i % 2 === 0 ? 'L' : i ? ' ' : '') + v).join('') : `M${n[0] - n[2]} ${n[1]}a${n[2]} ${n[3]} 0 1 0 ${2 * n[2]} 0a${n[2]} ${n[3]} 0 1 0 ${-2 * n[2]} 0` }
const box = (l) => { const x = [], y = []; for (const t of l) { const n = t.slice(1).split(' ').map(Number); if (t[0] === t[0].toLowerCase()) n.forEach((v, i) => (i % 2 ? y : x).push(v)); else { x.push(n[0] - n[2], n[0] + n[2]); y.push(n[1] - n[3], n[1] + n[3]) } } return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }
const out = {}
for (const w of words) { const p = DB[w].split('|'), j = p.filter((t) => t[0].toLowerCase() === 'j'), up = p.filter((t) => t[0].toLowerCase() !== 'j'); out[w] = [j.map(path).join(''), up.map(path).join(''), ...box(j).map((v) => +v.toFixed(1))] }
const text = '{\n' + words.map((w) => ` ${JSON.stringify(w)}: ${JSON.stringify(out[w])}`).join(',\n') + '\n}\n'
if (process.argv.includes('--check')) { const same = fs.readFileSync(F, 'utf8').replaceAll('\r\n', '\n') === text; console.log(same ? '✅ 같음' : '✗ 다름 — node scripts/make-glyph-data.mjs'); process.exit(same ? 0 : 1) }
fs.writeFileSync(F, text); console.log(words.length + '글자 → ' + F)
