/* 19차 B — 든든이 새 그림체 (캐릭터 시트 첫 장)
   기준: docs/ART_STYLE.md (저장소에는 design/ART_STYLE.md) — 2~2.5등신, 큰 눈 + 하이라이트 2개, 흐린 볼터치,
   몸 윤곽은 곡선 path 하나, 테두리는 몸 색의 진한 톤, 색은 기본·그림자·빛 3톤, 움직임은 transform 만.
   느낌 3가지: jelly(말랑 젤리 — 추천·기본) / book(동화책 수채) / toy(통통 3D 장난감)
   조각(몸·머리 장식·팔·다리·눈)을 <g class="dd-..."> 로 나눠 두어 CSS transform 으로 숨쉬기·깜빡임·손 흔들기 */

export type DunStyle = 'jelly' | 'book' | 'toy'
export type DunFace = 'happy' | 'joy' | 'surprise' | 'cheer' | 'think' | 'sleepy' | 'shy' | 'sad'
export type DunPose = 'stand' | 'wave' | 'hooray' | 'point' | 'jump' | 'sit'

export const DUN_STYLES: { id: DunStyle; name: string; note: string }[] = [
  { id: 'jelly', name: '말랑 젤리', note: '맑은 파스텔 + 반짝 광택, 테두리 또렷 — 작게 보여도 잘 보임 (추천)' },
  { id: 'book', name: '동화책 수채', note: '종이에 물감 번진 느낌, 연필 선 — 포근하고 차분함' },
  { id: 'toy', name: '통통 3D 장난감', note: '말랑 고무 장난감처럼 입체 음영, 테두리 없음' },
]
export const DUN_FACES: { id: DunFace; name: string }[] = [
  { id: 'joy', name: '기쁨' }, { id: 'surprise', name: '놀람' }, { id: 'cheer', name: '응원' },
  { id: 'think', name: '생각 중' }, { id: 'sleepy', name: '졸림' }, { id: 'shy', name: '수줍음' },
]
export const DUN_POSES: { id: DunPose; name: string }[] = [
  { id: 'stand', name: '서기' }, { id: 'wave', name: '손 흔들기' }, { id: 'hooray', name: '만세' },
  { id: 'point', name: '가리키기' }, { id: 'jump', name: '점프' }, { id: 'sit', name: '앉기' },
]

type Pal = { base: string; shade: string; light: string; line: string; belly: string; bellyShade: string; spike: string; spikeLine: string }
const PAL: Record<DunStyle, Pal> = {
  jelly: { base: '#8EDB9C', shade: '#5FBF78', light: '#D2F6D8', line: '#3E9457', belly: '#FFF4D6', bellyShade: '#F5DFA6', spike: '#FFC88A', spikeLine: '#D9894A' },
  book: { base: '#A9D79C', shade: '#82BC78', light: '#DDF0CF', line: '#5E7F52', belly: '#FBF1D9', bellyShade: '#EBD9AE', spike: '#F4B98C', spikeLine: '#B98361' },
  toy: { base: '#7FD38E', shade: '#4FAE67', light: '#C6F3CE', line: 'none', belly: '#FFF1CC', bellyShade: '#F0D38E', spike: '#FFB877', spikeLine: 'none' },
}

/* 몸 전체 실루엣 — 머리와 몸이 이어진 곡선 하나 (머리 22~130, 몸 130~224 → 발까지 약 2.1등신) */
const BODY = 'M100 22C140 22 166 48 166 86C166 108 155 122 140 131C158 142 168 160 168 184C168 212 140 226 100 226C60 226 32 212 32 184C32 160 42 142 60 131C45 122 34 108 34 86C34 48 60 22 100 22Z'
const BELLY = 'M100 146C124 146 142 162 142 186C142 206 124 216 100 216C76 216 58 206 58 186C58 162 76 146 100 146Z'
const SPIKES = 'M78 30C78 18 84 10 90 12C92 18 92 24 92 26M96 22C96 8 104 2 110 4C112 12 112 20 110 24M114 28C116 18 124 14 128 18C128 24 126 30 124 34'
const SPIKE_FILL = 'M76 34C74 20 82 10 90 12C94 20 94 26 92 28ZM94 26C92 10 102 2 110 4C114 14 114 22 112 26ZM112 30C114 18 124 12 130 18C130 26 128 32 124 36Z'
const TAIL = 'M156 196C176 196 192 184 198 166C200 176 198 196 186 208C176 218 162 218 152 214Z'
/* 팔: 어깨 (0,0) 에서 아래로 뻗은 통통한 조각, 끝에 손 */
const ARM = 'M-9 -4C-9 -12 9 -12 9 -4L12 24C13 38 -13 38 -12 24Z'
const LEG = 'M-17 0C-17 -8 17 -8 17 0L17 6C17 16 -17 16 -17 6Z'

const ARMS: Record<DunPose, [number, number]> = { stand: [22, -22], wave: [22, -148], hooray: [150, -150], point: [22, -95], jump: [140, -140], sit: [40, -40] }

function defs(st: DunStyle, p: Pal, id: string) {
  const g = (n: string) => `${id}-${n}`
  const cheek = `<radialGradient id="${g('ck')}"><stop offset="0" stop-color="#FF8FA3" stop-opacity=".75"/><stop offset=".6" stop-color="#FF9FB0" stop-opacity=".35"/><stop offset="1" stop-color="#FFB0BE" stop-opacity="0"/></radialGradient>`
  if (st === 'toy') {
    return `<defs>${cheek}
<radialGradient id="${g('b')}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${p.light}"/><stop offset=".45" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient>
<radialGradient id="${g('bl')}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#FFFDF5"/><stop offset=".6" stop-color="${p.belly}"/><stop offset="1" stop-color="${p.bellyShade}"/></radialGradient>
<radialGradient id="${g('sp')}" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#FFE2BF"/><stop offset="1" stop-color="${p.spike}"/></radialGradient>
<radialGradient id="${g('sh')}"><stop offset="0" stop-color="#2F4A55" stop-opacity=".28"/><stop offset="1" stop-color="#2F4A55" stop-opacity="0"/></radialGradient></defs>`
  }
  if (st === 'book') {
    /* 수채 느낌: 미리 그린 번짐(정지 필터 — 움직이지 않음) */
    return `<defs>${cheek}
<linearGradient id="${g('b')}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset=".55" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient>
<linearGradient id="${g('bl')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFBEF"/><stop offset="1" stop-color="${p.belly}"/></linearGradient>
<linearGradient id="${g('sp')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAD9BA"/><stop offset="1" stop-color="${p.spike}"/></linearGradient>
<filter id="${g('wc')}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
<filter id="${g('pen')}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>`
  }
  return `<defs>${cheek}
<linearGradient id="${g('b')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset=".4" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient>
<linearGradient id="${g('bl')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCF0"/><stop offset="1" stop-color="${p.belly}"/></linearGradient>
<linearGradient id="${g('sp')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3C2"/><stop offset="1" stop-color="${p.spike}"/></linearGradient></defs>`
}

/* 눈: 크고 둥근 눈 + 하이라이트 2개 + 위 속눈썹 선. dx·dy 는 눈동자가 보는 쪽 */
function eye(x: number, y: number, o: { r?: number; dx?: number; dy?: number; line: string }) {
  const r = o.r ?? 1, dx = o.dx ?? 0, dy = o.dy ?? 0
  return `<g class="dd-eye"><ellipse cx="${x}" cy="${y}" rx="${11 * r}" ry="${13.5 * r}" fill="#2A2740"/>
<ellipse cx="${x + dx}" cy="${y + dy + 3 * r}" rx="${7 * r}" ry="${6 * r}" fill="#4B4470" opacity=".7"/>
<circle cx="${x - 3.6 * r + dx}" cy="${y - 4.6 * r + dy}" r="${4.4 * r}" fill="#fff"/><circle cx="${x + 3.8 * r + dx}" cy="${y + 4.4 * r + dy}" r="${2 * r}" fill="#fff"/>
<path d="M${x - 12 * r} ${y - 9 * r}Q${x} ${y - 18 * r} ${x + 12 * r} ${y - 9 * r}" fill="none" stroke="#2A2740" stroke-width="2.6" stroke-linecap="round"/></g>`
}
const shut = (x: number, y: number, up: boolean) => `<path d="M${x - 11} ${y}Q${x} ${y + (up ? -9 : 8)} ${x + 11} ${y}" fill="none" stroke="#2A2740" stroke-width="3.4" stroke-linecap="round"/>`

function face(f: DunFace, p: Pal, id: string) {
  const L = 76, R = 124, Y = 94, line = p.line === 'none' ? '#3E7F52' : p.line
  const brow = (a: number, b: number) => `<path d="M${L - 10} ${Y - 22 + a}Q${L} ${Y - 26 + a} ${L + 9} ${Y - 22 + b}" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/><path d="M${R - 9} ${Y - 22 + b}Q${R} ${Y - 26 + a} ${R + 10} ${Y - 22 + a}" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>`
  const cheeks = (k = 1) => `<ellipse cx="58" cy="112" rx="${14 * k}" ry="${9 * k}" fill="url(#${id}-ck)"/><ellipse cx="142" cy="112" rx="${14 * k}" ry="${9 * k}" fill="url(#${id}-ck)"/>`
  const openMouth = `<path d="M88 112Q100 110 112 112Q110 128 100 128Q90 128 88 112Z" fill="#7A2E3B"/><path d="M93 123Q100 118 107 123Q104 128 100 128Q96 128 93 123Z" fill="#FF8C9E"/>`
  switch (f) {
    case 'joy': return cheeks(1.1) + eye(L, Y, { line }) + eye(R, Y, { line }) + openMouth
    case 'surprise': return cheeks(.9) + brow(-6, -6) + eye(L, Y, { r: 1.15, line }) + eye(R, Y, { r: 1.15, line }) + `<ellipse cx="100" cy="120" rx="7" ry="8.5" fill="#7A2E3B"/><ellipse cx="100" cy="123" rx="4" ry="3.6" fill="#FF8C9E"/>`
    case 'cheer': return cheeks(1.1) + brow(2, -3) + eye(L, Y, { line }) + eye(R, Y, { line }) + openMouth
    case 'think': return cheeks(.9) + brow(-3, 1) + eye(L, Y, { dx: 3, dy: -4, line }) + eye(R, Y, { dx: 3, dy: -4, line }) + `<path d="M92 118Q100 115 108 119" fill="none" stroke="#7A2E3B" stroke-width="3.2" stroke-linecap="round"/>`
    case 'sleepy': return cheeks(1) + shut(L, Y + 2, false) + shut(R, Y + 2, false) + `<ellipse cx="100" cy="118" rx="4.5" ry="3.8" fill="#7A2E3B"/>`
    case 'sad': return brow(-2, 3) + eye(L, Y, { dy: 2, line }) + eye(R, Y, { dy: 2, line }) + `<path d="M90 122Q100 114 110 122" fill="none" stroke="#7A2E3B" stroke-width="3.2" stroke-linecap="round"/><path d="M70 110q-4 7 0 10q4 -3 0 -10Z" fill="#9BD3FF" stroke="#5FA6DE" stroke-width="1.4"/>`
    case 'shy': return cheeks(1.35) + shut(L, Y + 2, true) + shut(R, Y + 2, true) + `<path d="M93 117Q96 120 100 117Q104 120 107 117" fill="none" stroke="#7A2E3B" stroke-width="3" stroke-linecap="round"/>`
    default: return cheeks() + eye(L, Y, { line }) + eye(R, Y, { line }) + `<path d="M90 113Q100 123 110 113" fill="none" stroke="#7A2E3B" stroke-width="3.4" stroke-linecap="round"/>`
  }
}

/* 아기 든든이: 머리 위 깨진 알껍질 모자 (동생 방) */
const EGG = '<g transform="rotate(-8 100 30)"><path d="M58 40C58 6 80 -8 100 -8C120 -8 142 6 142 40L131 30L121 43L110 30L100 44L90 30L79 43L69 30Z" fill="#FFFDF4" stroke="#C9B98E" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="84" cy="12" rx="8" ry="5.5" fill="#F6E3B4"/><ellipse cx="116" cy="18" rx="5.5" ry="4" fill="#F6E3B4"/><path d="M72 8C76 2 82 -2 88 -3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>'

let seq = 0
/** 든든이 SVG 속(내용)만 — viewBox="0 0 220 250". id 는 그라디언트 이름이 겹치지 않게 */
export function dundeuniInner(o: { style?: DunStyle; face?: DunFace; pose?: DunPose; id?: string; baby?: boolean; still?: boolean } = {}): string {
  const st = o.style ?? 'jelly', f = o.face ?? 'happy'
  let pose = o.pose ?? 'stand'
  if (f === 'cheer' && pose === 'stand') pose = 'point' /* 응원 = 주먹 불끈 (한 팔 위로) */
  const id = o.id ?? `dd${++seq}`
  const p = PAL[st]
  const fill = (n: string) => `url(#${id}-${n})`
  const stroke = p.line === 'none' ? '' : ` stroke="${p.line}" stroke-width="4.5" stroke-linejoin="round"`
  const thin = p.line === 'none' ? '' : ` stroke="${p.line}" stroke-width="2.4" stroke-linejoin="round"`
  const wc = st === 'book' ? ` filter="url(#${id}-wc)"` : ''
  const pen = st === 'book' ? ` filter="url(#${id}-pen)"` : ''
  const [al, ar] = ARMS[pose]
  const cheerArm = f === 'cheer' ? -165 : ar
  const armR = pose === 'point' && f === 'cheer' ? cheerArm : ar
  const fist = f === 'cheer' || pose === 'hooray' || pose === 'jump'
  const arm = (side: 'l' | 'r', x: number, a: number) =>
    `<g class="dd-arm dd-arm-${side}" transform="translate(${x} 150) rotate(${a})"><g class="dd-arm-in"><path d="${ARM}" fill="${p.base}"${thin}${wc}/><path d="M-5 4L-4 22" stroke="${p.light}" stroke-width="4" stroke-linecap="round" opacity=".7"/>${fist ? `<circle cx="0" cy="32" r="11" fill="${p.base}"${thin}/><path d="M-6 30h12" stroke="${p.shade}" stroke-width="2" stroke-linecap="round"/>` : `<ellipse cx="0" cy="31" rx="9" ry="7" fill="${p.light}" opacity=".5"/>`}</g></g>`
  const sit = pose === 'sit'
  const lift = pose === 'jump' ? -14 : sit ? 8 : 0
  const legs = sit
    ? `<g class="dd-legs"><g transform="translate(70 214) rotate(-70)"><path d="${LEG}" fill="${fill('b')}"${thin}/></g><g transform="translate(130 214) rotate(70)"><path d="${LEG}" fill="${fill('b')}"${thin}/></g></g>`
    : `<g class="dd-legs"><g transform="translate(76 ${222 + (pose === 'jump' ? -4 : 0)}) rotate(${pose === 'jump' ? 14 : 0})"><path d="${LEG}" fill="${fill('b')}"${thin}${wc}/><path d="M-9 8h.1M0 9h.1M9 8h.1" stroke="${p.light}" stroke-width="4" stroke-linecap="round"/></g><g transform="translate(124 ${222 + (pose === 'jump' ? -4 : 0)}) rotate(${pose === 'jump' ? -14 : 0})"><path d="${LEG}" fill="${fill('b')}"${thin}${wc}/><path d="M-9 8h.1M0 9h.1M9 8h.1" stroke="${p.light}" stroke-width="4" stroke-linecap="round"/></g></g>`
  const gloss = st === 'jelly'
    ? `<path d="M62 50C70 36 86 30 100 30C88 36 76 46 70 60C67 66 58 62 62 50Z" fill="#fff" opacity=".7"/><circle cx="76" cy="38" r="3.4" fill="#fff" opacity=".85"/><path d="M48 168C46 180 50 196 60 204" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>`
    : st === 'toy'
      ? `<ellipse cx="76" cy="50" rx="22" ry="12" transform="rotate(-25 76 50)" fill="#fff" opacity=".55"/><ellipse cx="70" cy="46" rx="6" ry="3.5" transform="rotate(-25 70 46)" fill="#fff" opacity=".9"/><path d="M156 100C162 112 158 124 148 130" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>`
      : `<path d="M58 60C64 44 80 34 96 34" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M146 150C156 162 158 182 150 200" fill="none" stroke="${p.shade}" stroke-width="10" stroke-linecap="round" opacity=".35"/>`
  const ground = st === 'toy' ? `<ellipse cx="110" cy="243" rx="${pose === 'jump' ? 46 : 62}" ry="7" fill="${fill('sh')}"/>` : `<ellipse cx="110" cy="243" rx="${pose === 'jump' ? 40 : 56}" ry="5" fill="#2F4A55" opacity=".1"/>`
  const extra = f === 'sleepy' ? `<text x="168" y="40" font-size="24" fill="#6F7FB0" font-family="sans-serif">z</text><text x="184" y="22" font-size="16" fill="#6F7FB0" font-family="sans-serif">z</text>`
    : f === 'think' ? `<circle cx="168" cy="44" r="5" fill="#fff" stroke="#B8C6D6" stroke-width="2"/><circle cx="182" cy="28" r="8" fill="#fff" stroke="#B8C6D6" stroke-width="2"/><text x="177" y="33" font-size="12" fill="#6F7FB0" font-family="sans-serif" font-weight="bold">?</text>`
    : f === 'surprise' ? `<path d="M40 36l-8-8M48 26l-2-10M30 50l-10-2" stroke="#FFB84D" stroke-width="3.4" stroke-linecap="round"/>` : ''
  const out = `${defs(st, p, id)}${ground}<g class="dd-pose-${pose}" transform="translate(10 ${lift})"><g class="dd-breath">
<path d="${TAIL}" fill="${fill('b')}"${stroke}${wc}/>
${legs}
<g class="dd-spikes"><path d="${SPIKE_FILL}" fill="${fill('sp')}"${p.spikeLine === 'none' ? '' : ` stroke="${p.spikeLine}" stroke-width="2.6" stroke-linejoin="round"`}/>${st === 'toy' ? '' : `<path d="${SPIKES}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`}</g>
${arm('l', 46, al)}
<path class="dd-body" d="${BODY}" fill="${fill('b')}"${stroke}${wc}/>
<path d="${BELLY}" fill="${fill('bl')}"${p.line === 'none' ? '' : ` stroke="${p.bellyShade}" stroke-width="2.4"`}${pen}/>
${gloss}
<g class="dd-face">${face(f, p, id)}</g>${o.baby ? EGG : ''}
${arm('r', 154, armR)}
</g></g>${extra}`
  return o.still ? out.replace(/ class="dd-[a-z-]+"/g, '') : out
}

/** 완성된 <svg> 문자열 (art-preview·이미지 만들기용) */
export function dundeuniSVG(o: { style?: DunStyle; face?: DunFace; pose?: DunPose; id?: string; baby?: boolean; still?: boolean } = {}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 250">${dundeuniInner(o)}</svg>`
}

/** 살아 있는 느낌 (transform 만): 숨쉬기·눈 깜빡임·손 흔들기 — 전역 CSS 한 번만 넣음 */
export const DUN_CSS = `
.dd-breath{transform-box:view-box;transform-origin:110px 236px;animation:dd-breath 3.2s ease-in-out infinite}
.dd-eye{transform-box:fill-box;transform-origin:center;animation:dd-blink 4.6s infinite}
.dd-pose-wave .dd-arm-r .dd-arm-in{animation:dd-wave 1.4s ease-in-out infinite alternate}
@keyframes dd-breath{50%{transform:scale(1.015,.985)}}
@keyframes dd-blink{0%,93%,100%{transform:none}95%{transform:scaleY(.12)}}
@keyframes dd-wave{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
@media (prefers-reduced-motion:reduce){.dd-breath,.dd-eye,.dd-arm-in{animation:none}}`
let cssIn = false
export function ensureDunCSS() {
  if (cssIn || typeof document === 'undefined') return
  cssIn = true
  const st = document.createElement('style'); st.textContent = DUN_CSS; document.head.appendChild(st)
}
