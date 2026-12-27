import DATA from './data/monster-parts.json'
import { josa } from '../../shared/useVoice'

/* 16차 (2026-12-26, 16번 의뢰서): 형 방 괴물 연구소 — 괴물은 그림이 아니라 「레시피」(부위마다 부품 이름)
   좌표·부품 이름·꾸미는 말·영어·개수는 모두 data/monster-parts.json 에만 있음 (여기서 새로 지어내지 않음) */

export const SLOTS = ['body', 'color', 'eye', 'mouth', 'head', 'arm', 'foot', 'back', 'deco'] as const
export type Slot = (typeof SLOTS)[number]
export type Recipe = { v: 2; body: string; color: string; eye: string; mouth: string; head: string | null; arm: string | null; foot: string | null; back: string | null; deco: string | null }
export type Part = { id: string; ko: string; adj: string; en: string; count?: number; tag?: string; starter?: boolean; sprites?: string[]; blink?: string; shape?: string; mix?: [string, string] | null }
type XY = [number, number]
type Anchor = {
  c: number[]; l: number[]; r: number[]; al: number[]; ar: number[]; 'al*': number[]; 'ar*': number[]; fl: number[]; fr: number[]; fc: number[]; bz: number; wing: number[]; tail: number[]
  face: { eyeY: number; mouthY: number; scale: number; decoY: number; decoScale: number }
}
export const UNIT = DATA.unit
export const PARTS = DATA.parts as unknown as Record<Slot, Part[]>
export const ANCHORS = DATA.anchors as unknown as Record<string, Anchor>
export type Sprite = { w: number; h: number; px: number; py: number; color: boolean }
export const SPRITES = DATA.sprites as unknown as Record<string, Sprite>
/* 21차 1-6: 없앤 부품(눈 셋·넷·다섯·짝짝이, 팔 넷, 이빨 입) — 저장된 괴물은 그대로 두고, 그리거나 말할 때만 다른 부품으로 */
export const GONE: Partial<Record<Slot, Record<string, string>>> = { eye: { three: 'two', four: 'two', five: 'two', odd: 'two' }, arm: { four: 'stub' }, mouth: { grin: 'smile' } }
export const nowId = <T extends string | null | undefined>(s: Slot, id: T): T => ((id && GONE[s]?.[id]) || id) as T
export const nowLook = <T extends Partial<Recipe>>(m: T): T => (Object.keys(GONE) as Slot[]).some((s) => nowId(s, m[s]) !== m[s]) ? { ...m, ...Object.fromEntries((Object.keys(GONE) as Slot[]).filter((s) => m[s]).map((s) => [s, nowId(s, m[s])])) } : m
export const partOf = (s: Slot, id: string | null | undefined) => { const k = nowId(s, id); return k ? PARTS[s].find((p) => p.id === k) : undefined }
export const SLOT_NAME: Record<Slot, string> = { body: '몸', color: '색', eye: '눈', mouth: '입', head: '머리', arm: '팔', foot: '발', back: '등', deco: '무늬' }

export const FIRST: Recipe = { v: 2, body: 'ball', color: 'yellow', eye: 'two', mouth: 'smile', head: 'horn2', arm: 'stub', foot: 'two', back: 'dinotail', deco: 'belly' }

/* 이름표: v2:ball.green.two.smile.horn2.stub.two.dinotail.belly (빈 부위는 0) — 앨범·상상도화지에 저장 */
export const recipeId = (r: Recipe) => 'v2:' + SLOTS.map((s) => nowId(s, r[s]) ?? '0').join('.')
export const isRecipeId = (id: string) => id.startsWith('v2:')
export function parseRecipe(id: string): Recipe | null {
  if (!isRecipeId(id)) return null
  const v = id.slice(3).split('.')
  if (v.length !== SLOTS.length) return null
  const r = { v: 2 } as Record<string, unknown>
  for (const [i, s] of SLOTS.entries()) {
    if (v[i] === '0' && !['body', 'color', 'eye', 'mouth'].includes(s)) { r[s] = null; continue }
    if (!partOf(s, v[i])) return null
    r[s] = nowId(s, v[i])
  }
  return r as Recipe
}

/* ---------- 가진 부품 ---------- */
export type Owned = Record<Slot, string[]>
/** 처음 가진 것: starter 4개씩. 색은 물감 3개(빨강·노랑·파랑) — 나머지 다섯 색은 섞어 만들면 바로 고를 수 있게 됨 (C-4) */
export const starterOf = (s: Slot) => PARTS[s].filter((p) => (s === 'color' ? !p.mix : p.starter)).map((p) => p.id)
export function ownedOf(got: Partial<Record<Slot, string[]>>, all = false): Owned {
  return Object.fromEntries(SLOTS.map((s) => {
    const mine = new Set([...starterOf(s), ...(got[s] ?? [])])
    /* 순서: 처음 것 → 받은 차례 (새 부품이 뒤에) */
    return [s, all && s !== 'color' ? PARTS[s].map((p) => p.id) : all ? PARTS.color.map((p) => p.id) : [...mine].filter((id) => PARTS[s].some((p) => p.id === id))]
  })) as Owned
}
const any = <T,>(a: readonly T[], rnd: () => number) => a[Math.floor(rnd() * a.length)]
export const randomRecipe = (o: Owned, rnd: () => number = Math.random): Recipe => ({ v: 2, ...Object.fromEntries(SLOTS.map((s) => [s, any(o[s], rnd)])) }) as Recipe
export const ALL_OWNED = ownedOf({}, true)

/* ---------- 물감 섞기 ---------- */
export const PAINTS = ['red', 'yellow', 'blue', 'white'] as const
export function mixOf(a: string, b: string): string | null {
  if (a === b) return a === 'white' ? null : a
  return PARTS.color.find((c) => c.mix && c.mix.includes(a) && c.mix.includes(b))?.id ?? null
}

/** 눈 하나는 20% 작게 (21차) */
const eyeK = (eye: string) => (eye === 'one' ? 0.8 : 1)

/* ---------- 그리는 순서 (16_조합예시.html 의 layers 를 그대로 옮김) ---------- */
export type Layer = { n: string; x: number; z: number; a: number; s: number; t: string; cheek?: boolean }
export function layers(m0: Partial<Recipe> & { body: string }, blink = false): Layer[] {
  const m = nowLook(m0)
  const A = ANCHORS[m.body], f = A.face, L: Layer[] = []
  const put = (n: string, x: number, z: number, a = 0, s = 1, t = '') => L.push({ n: n.replace('*', '').replace('foot_c', 'foot_l'), x, z, a, s, t })
  const sp = (s: Slot) => partOf(s, m[s])?.sprites ?? []
  for (const s of sp('back')) {
    if (s.endsWith('_l')) put(s, A.wing[0], A.wing[1], 0, 1, 'wl')
    else if (s.endsWith('_r')) put(s, A.wing[2], A.wing[1], 0, 1, 'wr')
    else if (s === 'cape') put(s, 0, -0.1)
    else put(s, A.tail[0], A.tail[1], 0, 1, 'tail')
  }
  for (const s of sp('arm')) {
    const k = ('a' + s.replace('*', '').slice(-1) + (s.endsWith('*') ? '*' : '')) as 'al'
    put(s, A[k][0], A[k][1], 0, 1, k.slice(0, 2))
  }
  for (const s of sp('head')) {
    const a = A[(/_[lr]$/.test(s) ? s.slice(-1) : 'c') as 'l']
    put(s, a[0], a[1] + (/^(horn|crest)_[lr]/.test(s) ? 0.1 : 0), a[2])
  }
  if (m.foot === 'octo') put('octo', 0, A.bz)
  put(m.body, 0, 0)
  if (m.deco) put('p_' + m.deco, 0, f.decoY, 0, f.decoScale)
  L.push({ n: '', cheek: true, x: 0.68 * f.scale, z: f.mouthY + 0.1, a: 0, s: 1, t: '' })
  if (m.mouth) put('m_' + m.mouth, 0, f.mouthY - (m.eye === 'one' ? 0.06 : 0), 0, f.scale, 'mouth')
  if (m.eye) put(blink ? partOf('eye', m.eye)!.blink! : 'eye_' + m.eye, 0, f.eyeY, 0, f.scale * eyeK(m.eye), 'eye')
  for (const s of sp('foot')) {
    if (s === 'octo') continue
    if (s === 'cloudride') put(s, 0, A.fc[1] - 0.12)
    else { const a = A[('f' + s.slice(-1)) as 'fl']; put(s, a[0], a[1]) }
  }
  return L
}
/** 그림 파일 이름: 몸 색을 따라가는 부품은 이름.색 */
export const fileOf = (n: string, color: string) => n + (SPRITES[n]?.color ? '.' + color : '') + '.webp'
/** 이 괴물을 그리는 데 필요한 그림들 (감은 눈까지) */
export function filesOf(m: Partial<Recipe> & { body: string; color: string }, withBlink = true): string[] {
  const L = [...layers(m), ...(withBlink && m.eye ? layers(m, true).filter((l) => l.t === 'eye') : [])]
  return [...new Set(L.filter((l) => !l.cheek).map((l) => fileOf(l.n, m.color)))]
}
/** 색 하나로 만들 수 있는 모든 그림 */
export function filesOfColor(color: string): string[] {
  return Object.keys(SPRITES).map((n) => fileOf(n, color))
}
export const allFiles = () => [...new Set(PARTS.color.flatMap((c) => filesOfColor(c.id)))]

/* 화면 비율: 800×800 바탕, 긴 귀·꼬리가 안 잘리게 0.88 */
export const VIEW = 0.88
/** 누른 자리(800 바탕) → 부위. 몸 앞의 눈·입·무늬가 먼저 */
export function slotAt(m: Recipe, x: number, y: number): Slot {
  const X = (x - 400) / UNIT / VIEW, Z = (410 - y) / UNIT / VIEW, A = ANCHORS[m.body], f = A.face
  if (Math.abs(X) < 0.8 * f.scale && Z > f.eyeY - 0.27 && Z < f.eyeY + 0.36) return 'eye'
  if (Math.abs(X) < 0.5 && Z > f.mouthY - 0.25 && Z <= f.eyeY - 0.27) return 'mouth'
  if (Z > A.c[1]) return 'head'
  if (Z < A.bz + 0.25) return 'foot'
  if (X < A.al[0]) return 'arm'
  if (X > A.ar[0]) return Z < -0.3 ? 'back' : 'arm'
  if (Math.abs(X) < 0.6 && Z < f.mouthY) return 'deco'
  return 'body'
}

/** 뿔 하나하나의 가운데 (괴물 그림 네모의 비율 0~1) — 「뿔은 모두 몇 개?」에서 뿔을 하나씩 누를 때만 씀 */
export function hornSpots(m: Recipe): XY[] {
  return layers(m).filter((l) => /^horn_/.test(l.n)).map((l) => {
    const sp = SPRITES[l.n], a = (l.a * Math.PI) / 180, x = sp.w / 2 - sp.px, y = sp.h * 0.42 - sp.py
    const px = l.x * UNIT + x * Math.cos(a) - y * Math.sin(a), py = -l.z * UNIT + x * Math.sin(a) + y * Math.cos(a)
    return [(400 + px * VIEW) / 800, (410 + py * VIEW) / 800]
  })
}

/* ---------- 개수·특징 ---------- */
export const eyeCount = (r: Recipe) => partOf('eye', r.eye)?.count ?? 2
/** 뿔 개수 (사슴뿔도 뿔) */
export const hornCount = (r: Recipe) => { const p = partOf('head', r.head); return p && (p.tag === 'horn' || p.id === 'antler') ? p.count ?? 0 : 0 }
/** 점 개수 (점 셋·점 다섯) · 단추 개수 */
export const dotCount = (r: Recipe) => (/^dot/.test(r.deco ?? '') ? partOf('deco', r.deco)?.count ?? 0 : 0)
export const buttonCount = (r: Recipe) => (r.deco === 'button' ? 2 : 0)
export const hasWing = (r: Recipe) => partOf('back', r.back)?.tag === 'wing'
export const hasTail = (r: Recipe) => partOf('back', r.back)?.tag === 'tail'

/* ---------- 이름과 말 ---------- */
export const COLOR_ADJ: Record<string, string> = { orange: '주황색', green: '초록색', purple: '보라색', pink: '분홍색', sky: '하늘색' }
export const adjOf = (s: Slot, id: string) => partOf(s, id)?.adj ?? ''
/** 저절로 지은 이름: 「파란 별 모양 괴물」 */
export const autoName = (r: Recipe) => `${adjOf('color', r.color)} ${adjOf('body', r.body)} 괴물`
/** 몸으로 나눈 목소리 (15차 3종) */
export const TONE: Record<string, 'low' | 'mid' | 'high'> = { square: 'low', peanut: 'low', fluff: 'low', ball: 'mid', egg: 'mid', cloud: 'mid', tri: 'mid', star: 'high', heart: 'high', drop: 'high' }
/** 자랑할 부위: 머리·등·눈·입 가운데 눈에 띄는 것 */
export const BOAST: Slot[] = ['head', 'back', 'eye', 'mouth']
export const boastText = (s: Slot, id: string) => `${josa(adjOf(s, id), '이')} 있어!`
/** 자기소개 세 마디 — 「나는 파란」 「별 모양 괴물이야!」 「뿔 두 개가 있어!」 */
export function introPieces(r: Recipe, rnd: () => number = Math.random): string[] {
  const can = BOAST.filter((s) => r[s])
  const s = can[Math.floor(rnd() * can.length)] ?? 'eye'
  return [`나는 ${adjOf('color', r.color)}`, `${adjOf('body', r.body)} 괴물이야!`, boastText(s, r[s]!)]
}
/** 이름 읽기 「뿔 두 개!」「파란색!」 */
export const nameSay = (s: Slot, id: string) => {
  const p = partOf(s, id)
  if (!p) return ''
  if (s === 'color') return p.ko + '!'
  return s === 'body' ? p.ko + '!' : p.adj + '!'
}

/* ---------- 옛 괴물 → 새 레시피 (F-1) ---------- */
const O_HEAD: Record<string, Partial<Recipe>> = { cy: { eye: 'one' }, li: { mouth: 'teeth' }, dn: {}, dk: { deco: 'star' } }
const O_BODY: Record<string, string> = { 1: 'ball', 2: 'fluff', 3: 'egg', 4: 'drop' }
const O_LEG: Record<string, string> = { sp: 'boot', bd: 'duck', el: 'three', dn: 'dino', hu: 'two' }
const O_ARM: Record<string, string> = { bug: 'tent', mk: 'up', hu: 'stub', cr: 'claw' }
const O_WING: Record<string, string | null> = { bd: 'angel', bug: 'fly', dn: 'dinotail', bat: 'bat' }
const O_HORN: Record<string, string> = { rb: 'horn2', dk: 'horn1', ant: 'ant', deer: 'antler' }
const O_COLOR: Record<string, string> = { 1: '#AEDFF4', 2: '#E6C9F3', 3: '#86CF84', 4: '#FFD59A' }
/* 옛 물감은 모두 파스텔이라 색상(hue)으로 견줌 */
const HUE: Record<string, number> = { red: 0, orange: 28, yellow: 50, green: 115, sky: 192, blue: 215, purple: 272, pink: 335 }
export function nearestColor(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16)
  if (!Number.isFinite(n)) return 'yellow'
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b)
  if (!d) return 'sky'
  const h = (60 * (mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360
  const far = (a: number) => Math.min(Math.abs(a - h), 360 - Math.abs(a - h))
  return Object.keys(HUE).sort((x, y) => far(HUE[x]) - far(HUE[y]))[0]
}
/** 옛 6칸(머리·몸통·다리·팔·날개·뿔) 부품 → 레시피 */
export function fromOld(p: { head: string; body: string; leg: string; arm: string; wing: string; horn: string }, color?: string): Recipe {
  const r: Recipe = {
    v: 2, body: O_BODY[p.body] ?? 'ball', color: nearestColor(color ?? O_COLOR[p.body] ?? '#AEDFF4'), eye: 'two', mouth: 'smile',
    head: O_HORN[p.horn] ?? 'horn2', arm: O_ARM[p.arm] ?? 'stub', foot: O_LEG[p.leg] ?? 'two', back: O_WING[p.wing] ?? null, deco: 'belly', ...O_HEAD[p.head],
  }
  /* 가장 처음(48가지) 때 「무지개 뿔」 괴물은 날개가 없었음 → 등을 비움 */
  if (p.arm === 'hu' && p.wing === 'bd' && p.horn === 'rb' && (p.leg === 'sp' || p.leg === 'bd') && p.body !== '4') r.back = null
  return r
}
