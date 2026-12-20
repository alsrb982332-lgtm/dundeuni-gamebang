/* 19차 B 2단계 — 동물 친구(곰·토끼·병아리·고양이·강아지) + 어른(엄마·아빠·선생님·할아버지·할머니) 새 그림체
   기준: design/ART_STYLE.md — 머리와 몸이 이어진 곡선 윤곽 하나, 크고 둥근 눈 + 하이라이트 2개, 흐린 볼터치,
   테두리는 몸 색의 진한 톤, 3톤 음영(빛·기본·그림자) + 젤리 광택. 예전 friendSVG 와 같은 자리(viewBox -6 -20 132 166)에 그림 */

export type FMood = 'neutral' | 'happy' | 'joy' | 'sad' | 'angry' | 'scared' | 'surprised' | 'upset' | 'sleepy'
export type FBase = 'bear' | 'bunny' | 'chick' | 'cat' | 'puppy'
export type FAdult = 'mom' | 'dad' | 'teacher' | 'grandpa' | 'grandma'
type Col = { b: string; d: string; l: string }
export type FLook = 'jelly' | 'toy'

const INK = '#2A2740'
const MOUTH = '#7A2E3B'
function rgb(h: string) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
/** k < 0 어둡게, k > 0 밝게 */
export function tone(h: string, k: number) {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))
  return '#' + rgb(h).map((v) => f(v).toString(16).padStart(2, '0')).join('')
}
const lineC = (b: string) => tone(b, -0.45)

/* 공통 그라디언트 (색마다 id 하나 — 화면에 여러 개 있어도 같은 정의) */
export function fdefs(b: string, look: FLook = 'jelly') {
  const id = 'ddf' + look[0] + b.slice(1).toLowerCase()
  const body = look === 'toy'
    ? `<radialGradient id="${id}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${tone(b, 0.5)}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${tone(b, -0.2)}"/></radialGradient>`
    : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(b, 0.5)}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${tone(b, -0.13)}"/></linearGradient>`
  return { defs: `<defs>${body}<radialGradient id="ddck"><stop offset="0" stop-color="#FF8FA3" stop-opacity=".75"/><stop offset=".6" stop-color="#FF9FB0" stop-opacity=".32"/><stop offset="1" stop-color="#FFB0BE" stop-opacity="0"/></radialGradient></defs>`, fill: `url(#${id})` }
}

/* ---------- 얼굴 (새 그림체) — (x1,y)(x2,y) 두 눈, r 눈 크기, my 입 위치, skin 은 눈꺼풀 색 ---------- */
export function face2(x1: number, x2: number, y: number, r: number, my: number, mood: FMood, skin = '#FFE7D6', line = '#3E7F52') {
  const cx = (x1 + x2) / 2
  const L = (d: string, c = INK, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const eye = (x: number, k = 1, dy = 0) => {
    const rx = r * k, ry = r * 1.22 * k
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${x}" cy="${y + ry * 0.3}" rx="${rx * 0.62}" ry="${ry * 0.45}" fill="#4B4470" opacity=".75"/>` +
      `<circle cx="${x - rx * 0.33}" cy="${y - ry * 0.36 + dy}" r="${rx * 0.4}" fill="#fff"/><circle cx="${x + rx * 0.36}" cy="${y + ry * 0.34 + dy}" r="${rx * 0.19}" fill="#fff"/>` +
      L(`M${x - rx * 1.08} ${y - ry * 0.62}Q${x} ${y - ry * 1.38} ${x + rx * 1.08} ${y - ry * 0.62}`, INK, 2.2)
  }
  const arc = (x: number, up: boolean) => L(`M${x - r} ${y + (up ? 2 : 0)}Q${x} ${y + (up ? -r * 1.15 : r * 0.95)} ${x + r} ${y + (up ? 2 : 0)}`, INK, 3.2)
  const brow = (x: number, inner: number, lift = 0) => {
    const s = x < cx ? 1 : -1 /* 왼눈은 오른쪽 끝이 안쪽 */
    return L(`M${x - r * s} ${y - r * 1.9 - lift}Q${x} ${y - r * 2.15 - lift - inner * 0.3} ${x + r * s} ${y - r * 1.9 - lift + inner}`, line, 2.6)
  }
  const ck = (k = 1) => `<ellipse cx="${x1 - r * 0.9}" cy="${y + r * 1.6}" rx="${r * 1.25 * k}" ry="${r * 0.8 * k}" fill="url(#ddck)"/><ellipse cx="${x2 + r * 0.9}" cy="${y + r * 1.6}" rx="${r * 1.25 * k}" ry="${r * 0.8 * k}" fill="url(#ddck)"/>`
  const w = r * 1.35
  const open = (k = 1) => `<path d="M${cx - w * k} ${my - 1}Q${cx} ${my - 2} ${cx + w * k} ${my - 1}Q${cx + w * 0.8 * k} ${my + w * 1.3 * k} ${cx} ${my + w * 1.3 * k}Q${cx - w * 0.8 * k} ${my + w * 1.3 * k} ${cx - w * k} ${my - 1}Z" fill="${MOUTH}"/><ellipse cx="${cx}" cy="${my + w * 0.95 * k}" rx="${w * 0.55 * k}" ry="${w * 0.32 * k}" fill="#FF8C9E"/>`
  const tear = (x: number) => `<path d="M${x} ${y + r * 1.4}q-4 7 0 10q4 -3 0 -10Z" fill="#9BD3FF" stroke="#5FA6DE" stroke-width="1.4"/>`
  switch (mood) {
    case 'happy': return ck() + eye(x1) + eye(x2) + L(`M${cx - w} ${my - 1}Q${cx} ${my + w * 1.1} ${cx + w} ${my - 1}`, MOUTH, 3)
    case 'joy': return ck(1.15) + arc(x1, true) + arc(x2, true) + open()
    case 'sad': return eye(x1, 1, 1.5) + eye(x2, 1, 1.5) + brow(x1, -3) + brow(x2, -3) + L(`M${cx - w * 0.8} ${my + 4}Q${cx} ${my - w * 0.5} ${cx + w * 0.8} ${my + 4}`, MOUTH, 3) + tear(x1 - 1)
    case 'angry': return ck(1.1) + eye(x1) + eye(x2) + brow(x1, 4) + brow(x2, 4) + L(`M${cx - w * 0.8} ${my + 3}Q${cx} ${my - 2} ${cx + w * 0.8} ${my + 3}`, MOUTH, 3)
    case 'scared': return eye(x1, 1.12) + eye(x2, 1.12) + brow(x1, -2, 3) + brow(x2, -2, 3) +
      L(`M${cx - w} ${my + 2}q${w / 2} -4 ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0`, MOUTH, 2.8) +
      `<path d="M${x2 + r * 1.9} ${y - r * 1.8}q-4 7 0 9q4 -2 0 -9Z" fill="#CBEBFF" stroke="#7AB6E0" stroke-width="1.4"/>`
    case 'surprised': return ck(0.9) + eye(x1, 1.15) + eye(x2, 1.15) + brow(x1, 0, 4) + brow(x2, 0, 4) + `<ellipse cx="${cx}" cy="${my + 3}" rx="${w * 0.48}" ry="${w * 0.62}" fill="${MOUTH}"/><ellipse cx="${cx}" cy="${my + 3 + w * 0.3}" rx="${w * 0.28}" ry="${w * 0.22}" fill="#FF8C9E"/>`
    case 'upset': {
      const lid = (x: number) => `<path d="M${x - r * 1.15} ${y - 0.5}A${r * 1.15} ${r * 1.4} 0 0 1 ${x + r * 1.15} ${y - 0.5}Z" fill="${skin}"/>` + L(`M${x - r * 1.1} ${y - 0.5}H${x + r * 1.1}`, INK, 2.6)
      return eye(x1) + eye(x2) + lid(x1) + lid(x2) + L(`M${cx - w * 0.8} ${my + 3}Q${cx - w * 0.4} ${my - 1} ${cx} ${my + 2}Q${cx + w * 0.4} ${my - 1} ${cx + w * 0.8} ${my + 3}`, MOUTH, 3)
    }
    case 'sleepy': return ck() + arc(x1, false) + arc(x2, false) + `<ellipse cx="${cx}" cy="${my + 1}" rx="${w * 0.32}" ry="${w * 0.28}" fill="${MOUTH}"/>`
    default: return ck() + eye(x1) + eye(x2) + L(`M${cx - w * 0.7} ${my}Q${cx} ${my + w * 0.7} ${cx + w * 0.7} ${my}`, MOUTH, 3)
  }
}

/* 머리와 몸이 이어진 실루엣 (머리 14~91, 몸 91~140) */
const SIL = 'M60 14C88 14 106 32 106 57C106 75 97 86 85 91C96 98 100 110 100 121C100 134 84 140 60 140C36 140 20 134 20 121C20 110 24 98 35 91C23 86 14 75 14 57C14 32 32 14 60 14Z'
const ARM = 'M-7 -3C-7 -9 7 -9 7 -3L9 18C10 28 -10 28 -9 18Z'

function glasses(y: number) {
  return `<g fill="rgba(255,255,255,.3)" stroke="#6B5444" stroke-width="2.4"><circle cx="44" cy="${y}" r="12"/><circle cx="76" cy="${y}" r="12"/></g><path d="M56 ${y}q4 -3 8 0" fill="none" stroke="#6B5444" stroke-width="2.4" stroke-linecap="round"/>`
}
function adultExtras(k: FAdult, o: string) {
  switch (k) {
    case 'mom': return `<path d="M60 16L42 5L44 27Z" fill="#FF9DBB" stroke="#D16A8C" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 16L78 5L76 27Z" fill="#FF9DBB" stroke="#D16A8C" stroke-width="2.4" stroke-linejoin="round"/><circle cx="60" cy="16" r="6" fill="#FFC0D3" stroke="#D16A8C" stroke-width="2.4"/>` +
      [44, 52, 60, 68, 76].map((x, i) => `<circle cx="${x}" cy="${96 - Math.abs(i - 2) * 1.6}" r="3.2" fill="#FFFDF7" stroke="${o}" stroke-width="1.1"/>`).join('')
    case 'dad': return glasses(60) + `<path d="M56 92L64 92L66 97L60 120L54 97Z" fill="#6E8EE0" stroke="#3F5DA6" stroke-width="2.2" stroke-linejoin="round"/><path d="M55 90L65 90L63 95L57 95Z" fill="#86A3EC" stroke="#3F5DA6" stroke-width="1.8"/>`
    case 'teacher': return glasses(60) + `<rect x="66" y="100" width="18" height="12" rx="3" fill="#fff" stroke="${o}" stroke-width="1.8"/><path d="M75 102l1.6 3.2 3.4.4-2.5 2.3.7 3.4-3.2-1.7-3.2 1.7.7-3.4-2.5-2.3 3.4-.4Z" fill="#FFC93C"/>`
    case 'grandpa': return glasses(61) + `<path d="M33 42q8 -5 16 0M71 42q8 -5 16 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M45 79Q52 72 60 77Q68 72 75 79Q68 84 60 81Q52 84 45 79Z" fill="#fff" stroke="#B9A386" stroke-width="1.8"/>`
    case 'grandma': return `<circle cx="60" cy="12" r="13" fill="#ECECF2" stroke="#A9A9B6" stroke-width="2.4"/><path d="M52 10q8 -6 16 0" fill="none" stroke="#C9C9D3" stroke-width="2"/>` + glasses(60) +
      [46, 53, 60, 67, 74].map((x) => `<circle cx="${x}" cy="97" r="3" fill="#FFFDF5" stroke="#C9AECF" stroke-width="1.1"/>`).join('')
  }
}

export function friendNew(base: FBase, adult: FAdult | null, c: Col, mood: FMood = 'neutral', wave = false, look: FLook = 'jelly') {
  const o = lineC(c.b)
  const { defs, fill } = fdefs(c.b, look)
  const sw = look === 'toy' ? '' : ` stroke="${o}" stroke-width="3.6" stroke-linejoin="round"`
  const thin = look === 'toy' ? '' : ` stroke="${o}" stroke-width="2.4" stroke-linejoin="round"`
  const E = (cx: number, cy: number, rx: number, ry: number, f: string, rot = 0, s = sw) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"${s}${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`
  const inner = '#FFD0DE'
  let back = '', front = '', snout = ''
  if (base === 'bear') back = E(27, 24, 14, 14, fill) + E(93, 24, 14, 14, fill) + E(27, 25, 7, 7, c.l, 0, '') + E(93, 25, 7, 7, c.l, 0, '')
  if (base === 'bunny') back = E(42, 0, 11, 28, fill, -8) + E(78, 0, 11, 28, fill, 8) + E(42, 3, 5, 19, inner, -8, '') + E(78, 3, 5, 19, inner, 8, '')
  if (base === 'cat') back = `<path d="M20 44Q18 10 31 3Q46 13 55 22Z" fill="${fill}"${sw}/><path d="M100 44Q102 10 89 3Q74 13 65 22Z" fill="${fill}"${sw}/><path d="M27 30L31 12L43 21Z" fill="${inner}"/><path d="M93 30L89 12L77 21Z" fill="${inner}"/>`
  if (base === 'puppy') front = E(19, 52, 12, 24, c.d, 14) + E(101, 52, 12, 24, c.d, -14)
  if (base === 'chick') back = `<path d="M58 16q-7 -13 4 -15M62 16q4 -13 13 -9" fill="none" stroke="${o}" stroke-width="3" stroke-linecap="round"/>`
  if (base === 'chick') snout = `<path d="M52 72Q60 82 68 72Q60 67 52 72Z" fill="#FFAE5C" stroke="#D9822F" stroke-width="2"/>`
  if (base === 'bear' || base === 'puppy') snout = E(60, 74, 13, 9, c.l, 0, '') + `<ellipse cx="60" cy="70" rx="5.5" ry="4" fill="${INK}"/><circle cx="58.4" cy="68.8" r="1.4" fill="#fff"/>`
  const my = base === 'chick' ? 86 : base === 'bear' || base === 'puppy' ? 80 : 75
  const arm = (x: number, a: number) => `<g transform="translate(${x} 100) rotate(${a})"><path d="${ARM}" fill="${c.b}"${thin}/></g>`
  const gloss = look === 'toy'
    ? `<ellipse cx="42" cy="30" rx="15" ry="8" transform="rotate(-25 42 30)" fill="#fff" opacity=".5"/><ellipse cx="38" cy="27" rx="4" ry="2.4" transform="rotate(-25 38 27)" fill="#fff" opacity=".9"/>`
    : `<path d="M28 40C33 28 44 21 56 20C46 25 38 33 34 43C32 48 26 46 28 40Z" fill="#fff" opacity=".7"/><circle cx="38" cy="27" r="2.6" fill="#fff" opacity=".85"/><path d="M30 112C29 121 32 130 38 134" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>`
  return defs +
    `<ellipse cx="60" cy="144" rx="38" ry="4.5" fill="#2F4A55" opacity=".1"/>` +
    E(45, 139, 12, 6.5, c.d) + E(75, 139, 12, 6.5, c.d) +
    arm(26, wave ? 150 : 22) + back +
    `<path d="${SIL}" fill="${fill}"${sw}/>` +
    E(60, 120, 22, 15, c.l, 0, '') +
    front + gloss + snout +
    face2(44, 76, 60, 7.5, my, mood, c.b, o) +
    arm(94, -22) +
    (adult ? adultExtras(adult, o) : '')
}

/* ---------- 카드·소품 그림의 테두리: 남색 일괄 → 채운 색의 진한 톤 ---------- */
export function softenStroke(svg: string, ink = '#3B3651') {
  return svg.replace(new RegExp(`fill="(#[0-9A-Fa-f]{6})"(\\s+)stroke="${ink}"`, 'g'), (_m, f: string, sp: string) => `fill="${f}"${sp}stroke="${lineC(f)}"`)
}
