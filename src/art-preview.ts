/* 19차 B-4: /art-preview.html — 든든이 그림체 시안 3종 (표정 6개 + 포즈 3개), 움직임(숨쉬기·깜빡임·손 흔들기) 포함 */
import { DUN_FACES, DUN_STYLES, dundeuniSVG, ensureDunCSS } from './shared/art/characters/dundeuni'
import { dundunSVG, friendSVG, setArtStyle, type Kind } from './shared/art/svg'

ensureDunCSS()
const css = document.createElement('style')
css.textContent = `
body{margin:0;background:#FFF8EC;color:#3d2f22;font-family:'Jua',system-ui,sans-serif}
h1{margin:18px 16px 4px;font-weight:400;font-size:30px} p.lead{margin:0 16px 12px;font-size:18px;color:#6b5b4a}
section{margin:14px 12px;padding:14px 16px;border-radius:24px;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.07)}
section h2{margin:0 0 4px;font-weight:400;font-size:26px} section h2 small{font-size:16px;color:#8a7a68;margin-left:8px}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
figure{margin:0;text-align:center} figure svg{width:100%;height:auto;display:block} figcaption{font-size:16px;color:#6b5b4a}
.old{display:flex;align-items:center;gap:12px;font-size:16px;color:#8a7a68} .old svg{width:120px}
.pick{display:inline-block;margin-left:8px;padding:6px 14px;border-radius:999px;background:#FFE27A;font-size:16px}`
document.head.appendChild(css)

const app = document.getElementById('app')!
let h = `<h1>🎨 든든이 그림체 시안</h1><p class="lead">세 가지 느낌을 비교해 보세요. 고르는 곳: 부모 설정 › 👨‍👩‍👦 아이 · 가족 › 🎨 든든이 그림체 (지금 기본은 「말랑 젤리」).</p>`
setArtStyle('old')
const oldDun = dundunSVG('happy', false), oldBear = friendSVG('bear', 'happy')
setArtStyle('jelly')
h += `<section><div class="old"><svg viewBox="0 0 200 160">${oldDun}</svg><svg viewBox="-6 -20 132 166">${oldBear}</svg> ← 예전 그림 (도형 이어 붙이기)</div></section>`
for (const s of DUN_STYLES) {
  h += `<section><h2>${s.name}${s.id === 'jelly' ? '<span class="pick">추천</span>' : ''}<small>${s.note}</small></h2><div class="row">`
  for (const f of DUN_FACES) h += `<figure>${dundeuniSVG({ style: s.id, face: f.id, id: `${s.id}-${f.id}` })}<figcaption>${f.name}</figcaption></figure>`
  for (const [p, n] of [['stand', '서기'], ['wave', '손 흔들기'], ['hooray', '만세']] as const) h += `<figure>${dundeuniSVG({ style: s.id, pose: p, id: `${s.id}-p-${p}` })}<figcaption>${n}</figcaption></figure>`
  h += '</div></section>'
}
/* 2단계: 친구들 · 어른 · 아기 든든이 · 표정 (말랑 젤리) */
const KINDS: Kind[] = ['bear', 'bunny', 'chick', 'cat', 'puppy', 'mom', 'dad', 'teacher', 'grandpa', 'grandma']
const NAMES = ['곰', '토끼', '병아리', '고양이', '강아지', '엄마', '아빠', '선생님', '할아버지', '할머니']
h += '<section><h2>친구들 · 가족<small>2단계 — 말랑 젤리</small></h2><div class="row">'
KINDS.forEach((k, i) => { h += `<figure><svg viewBox="-6 -20 132 166">${friendSVG(k, 'happy', undefined, i === 0)}</svg><figcaption>${NAMES[i]}</figcaption></figure>` })
h += `<figure><svg viewBox="0 0 200 160">${dundunSVG('joy', false, true)}</svg><figcaption>아기 든든이</figcaption></figure></div></section>`
const MOODS = [['neutral', '보통'], ['happy', '좋아'], ['joy', '신나'], ['sad', '슬퍼'], ['angry', '화나'], ['scared', '무서워'], ['surprised', '놀라'], ['upset', '속상해'], ['sleepy', '졸려']] as const
h += '<section><h2>마음 표정<small>마음 날씨·마음일기에서 쓰는 9가지</small></h2><div class="row">'
for (const [m, n] of MOODS) h += `<figure><svg viewBox="-6 -20 132 166">${friendSVG('bunny', m)}</svg><figcaption>${n}</figcaption></figure>`
h += '</div></section>'
app.innerHTML = h
