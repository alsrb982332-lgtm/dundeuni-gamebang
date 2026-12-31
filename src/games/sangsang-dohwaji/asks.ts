import { hasBatchim, josa } from '../../shared/useVoice'
import { areaOf, skillById } from '../../shared/learn/engine'
import { countAloud, countWord, NATIVE_COUNT } from '../../shared/numerals'
import { missionEn, enOf, type Rel as EnRel } from './english'
import ASKS_JSON from './data/asks.json'
import { inWater, isNew, landOf, sameOf, SAME_MAX, SIZES, STICKERS, stickerById, W, H, type Placed, type Scene, type Weather } from './logic'

/* 21차 4-2 · 4-4: 「든든이 부탁」 규칙 (화면 없이 — 시험·scripts/collect-lines.mjs 도 불러 씀)
   - 답은 카드 고르기가 아니라 스티커를 놓고 옮기는 것. 틀린 그림은 없고, 놓은 자리를 말해 준 뒤 다시 권함
   - 두 번 빗나가면 놓을 곳이 반짝이고, 그때는 스티커를 누르기만 해도 그 자리로 감
   - 자료는 data/asks.json. 만들기 놀이(projects.json)의 부탁도 같은 규칙(rule)을 씀 */
export type Rel = 'side' | 'up' | 'down' | 'front' | 'back' | 'between'
export type Tag = 'sky' | 'wheel' | 'animal' | 'water' | 'plant' | 'person'
export type Rule =
  | { k: 'rel'; m: string; r: Rel; a: string; b?: string }
  | { k: 'num'; m: string; n: number; more?: boolean }
  | { k: 'pair'; /** 짝을 찾는 쪽 ('animals' = 그림에 있는 동물 모두) */ a: string; n: number; m: string; have?: number }
  | { k: 'adj'; big: string; small: string }
  | { k: 'sort'; by: Tag; n: number; then?: Tag }
  | { k: 'pattern'; p: string[]; show: number }
  | { k: 'cause'; who: string; ok: string[]; weather?: Weather }
  | { k: 'label'; a: string; x: string }
  | { k: 'split'; by: 'size' | 'water'; items: string[] }
  | { k: 'grow'; m: string }
  | { k: 'tally' }
export type Concept = 'space' | 'num' | 'pair' | 'adj' | 'sort' | 'pattern' | 'cause' | 'label' | 'en'
export type DunAsk = { id: string; c: Concept; lv?: number; skill: string; line?: string; line2?: string; good?: string; rule: Rule; /** 영어로 하는 부탁 */ en?: boolean }
export type Part = [string, string]
const KO = (t: string): Part => [t, 'ko-KR']

/* 영어 부탁: 우리말로 해낸 것(위·아래·옆, 수)과 같은 것 */
const EN_REL: Partial<Record<Rel, EnRel>> = { side: 'next to', up: 'on', down: 'under' }
const toEn = (a: DunAsk): DunAsk[] => {
  const r = a.rule
  const ok = (r.k === 'rel' && !!EN_REL[r.r] && !!enOf(r.m) && !!enOf(r.a)) || (r.k === 'num' && !r.more && r.n <= 3)
  return ok ? [{ ...a, id: 'en-' + a.id, c: 'en', skill: 'en.sentence', en: true }] : []
}
const KO_ASKS = ASKS_JSON.asks as unknown as DunAsk[]
export const ASKS: DunAsk[] = [...KO_ASKS, ...KO_ASKS.flatMap(toEn)]
export const askById = (id: string) => ASKS.find((a) => a.id === id)

/* ---------- 말 ---------- */
export const nameOf = (id: string) => (stickerById(id)?.name ?? '').replace(/[{}]/g, '')
const WORD: Record<Rel, string> = { side: '옆', up: '위', down: '아래', front: '앞', back: '뒤', between: '사이' }
const and = (w: string) => w + (hasBatchim(w) ? '이랑' : '랑')
const counter = (id: string) => stickerById(id)?.counter ?? '개'
/** 부탁하는 말 */
export function askParts(a: DunAsk, step = 0): Part[] {
  const r = a.rule
  if (a.en) return [[r.k === 'rel' ? missionEn({ m: r.m, a: r.a, r: EN_REL[r.r] }) : missionEn({ m: (r as { m: string }).m, n: (r as { n: number }).n }), 'en-US'], KO(koLine({ ...a, en: false }))]
  if (r.k === 'num' && r.more && step) return [KO('하나 더!')]
  return [KO(step && a.line2 ? a.line2 : koLine(a))]
}
export function koLine(a: DunAsk): string {
  if (a.line) return a.line
  const r = a.rule
  if (r.k === 'rel') return r.b ? `${and(nameOf(r.a))} ${nameOf(r.b)} 사이에 ${josa(nameOf(r.m), '을')} 놓아 줘!` : `${nameOf(r.a)} ${WORD[r.r]}에 ${josa(nameOf(r.m), '을')} 놓아 줘!`
  if (r.k === 'num') return `${josa(nameOf(r.m), '을')} ${josa(countWord(r.n, counter(r.m)), '을')} 놓아 줘!`
  if (r.k === 'label') return '이름표를 달아 줄까? 알맞은 글자를 골라 봐!'
  return ''
}
const TAG_OK: Record<Tag, string> = { sky: '모두 하늘에 있네!', wheel: '모두 바퀴가 있네!', animal: '모두 동물이네!', water: '모두 물에 있네!', plant: '모두 쑥쑥 자라네!', person: '모두 사람이네!' }
const TAG_HINT: Record<Tag, string> = { sky: '하늘에 있는 걸 찾아볼까?', wheel: '바퀴가 있는 걸 찾아볼까?', animal: '동물을 찾아볼까?', water: '물에 있는 걸 찾아볼까?', plant: '땅에서 자라는 걸 찾아볼까?', person: '사람을 찾아볼까?' }
/** 해냈을 때 말 */
export function goodParts(a: DunAsk, step = 0): Part[] {
  const r = a.rule
  if (a.en) return [['Great job!', 'en-US']]
  if (a.good) return [KO(a.good)]
  switch (r.k) {
    case 'rel': return [KO(r.b ? `${josa(nameOf(r.m), '이')} 둘 사이에 있네!` : `${josa(nameOf(r.m), '이')} ${nameOf(r.a)} ${WORD[r.r]}에 있네!`)]
    case 'num': return [KO(countWord(r.n + (r.more && step ? 1 : 0), counter(r.m)) + '!')]
    case 'pair': return [KO(r.have ? '모자란 걸 찾았네! 이제 딱 맞아!' : '하나씩 딱 맞아!')]
    case 'adj': return [KO('커다란 것, 작은 것! 딱 맞아!')]
    case 'sort': return [KO(TAG_OK[step && r.then ? r.then : r.by])]
    case 'pattern': return [KO('차례가 딱 맞아!')]
    case 'label': return [KO('맞아!'), KO(nameOf(r.a) + '!')]
    case 'split': return [KO('끼리끼리 잘 모았네!')]
    case 'grow': return [KO('하나, 둘, 셋! 점점 많아지네!')]
    case 'tally': return []
    default: return [KO('좋아! 잘했어!')]
  }
}

/* ---------- 자리 보기 (스티커의 y = 발 밑) ---------- */
export const tall = (p: Placed) => (stickerById(p.id)?.h ?? 150) * SIZES[p.s] * (p.k ?? 1)
const half = (a: Placed) => Math.max(100, tall(a) * 0.4)
const high = (a: Placed) => stickerById(a.id)?.place === 'sky'
export type Zone = Exclude<Rel, 'between'> | 'far'
/** m 이 a 의 어디에 있나 — 이 다섯 가지 가운데 부탁한 것이 맞는지는 relOk */
export function relOk(r: Rel, m: Placed, a: Placed): boolean {
  const dx = Math.abs(m.x - a.x), up = a.y - m.y, h = half(a), ah = tall(a)
  switch (r) {
    case 'side': return dx > h && dx <= h + 320 && Math.abs(up) <= 140
    case 'up': return dx <= h && up >= ah * 0.6 && up <= ah + 300
    case 'down': return dx <= h && up < (high(a) ? -20 : ah * 0.35) && up > (high(a) ? -760 : -260)
    case 'front': return dx <= h && up < -15 && up > -240
    case 'back': return dx <= h && up > 15 && up < ah * 0.6 + 60
    default: return false
  }
}
export function betweenOk(m: Placed, a: Placed, b: Placed) {
  const l = Math.min(a.x, b.x), r = Math.max(a.x, b.x)
  return r - l >= 200 && m.x > l + 50 && m.x < r - 50 && Math.abs(m.y - (a.y + b.y) / 2) <= 170 + Math.abs(a.y - b.y) / 2
}
/** 놓은 자리 이름 (「거긴 나무 위네!」) */
export function zoneOf(m: Placed, a: Placed): Zone {
  for (const r of (high(a) ? ['side', 'up', 'down'] : ['side', 'up', 'front', 'back']) as Exclude<Rel, 'between'>[]) if (relOk(r, m, a)) return r
  return 'far'
}
const near = (m: Placed, l: Placed[]) => [...l].sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]
export const zoneLine = (a: string, z: Exclude<Zone, 'far'>) => `거긴 ${nameOf(a)} ${WORD[z]}${hasBatchim(WORD[z]) ? '이네' : '네'}!`
export const againLine = (r: Rel) => (r === 'between' ? '둘 사이에 놓아 볼까?' : `${WORD[r]}에도 놓아 볼까?`)
const FAR = '조금만 더 가까이!'

/* ---------- 무리 ---------- */
const WHEEL = ['car', 'bus', 'truck', 'firetruck', 'ambulance', 'policecar', 'excavator', 'train', 'bicycle', 'tractor']
const PLANT = ['tree', 'flower', 'mushroom', 'garden']
export function hasTag(id: string, t: Tag): boolean {
  const d = stickerById(id)
  if (!d) return false
  if (t === 'wheel') return WHEEL.includes(id)
  if (t === 'plant') return PLANT.includes(id)
  if (t === 'person') return !!d.person || id.startsWith('fam-')
  if (t === 'animal') return d.drawer === 'animal' || (d.drawer === 'myfish' && d.counter === '마리')
  return d.place === t && d.id !== 'pond'
}
const BIG = ['cow', 'elephant', 'giraffe', 'whale', 'zebra', 'lion', 'polarbear']

/* ---------- 부탁을 시작할 때 도화지에 놓을 것 ---------- */
const rowY = (sc: Scene) => { const w = landOf(sc.world.land).water; return w?.kind === 'band' ? w.top - 20 : 860 }
const mk = (u: number, id: string, x: number, y: number, s: 0 | 1 | 2 = 1): Placed => ({ u, id, x: Math.round(x), y: Math.round(y), s, f: false })
const homeY = (sc: Scene, id: string) => (stickerById(id)?.place === 'sky' ? 330 : rowY(sc) - 40)
const petsOf = (sc: Scene) => sc.stickers.filter((s) => hasTag(s.id, 'animal'))
export const slotOf = (r: { p: string[]; show: number }, sc: Scene) => ({ x: 170 + r.show * (1260 / r.show), y: rowY(sc) + 80, id: r.p[r.show % r.p.length] })
/** 빈 가로 자리 (이미 있는 것과 멀리) */
function freeX(sc: Scene, y: number, want: number[]) {
  const d = (x: number) => Math.min(...sc.stickers.map((s) => Math.hypot(s.x - x, (s.y - y) * 1.3)), 600)
  return [...want].sort((a, b) => d(b) - d(a))[0]
}
/** 차례 줄에서 크기: 큰 것은 작게, 아주 작은 것은 크게 (한 칸에 맞게) */
export const sizeIn = (id: string): 0 | 1 | 2 => { const h = stickerById(id)?.h ?? 150; return h > 200 ? 0 : h < 120 ? 2 : 1 }
export function stageFor(r: Rule, sc: Scene, u0: number): { add: Placed[]; weather?: Weather } {
  const add: Placed[] = []
  let u = u0
  const has = (id: string) => sc.stickers.some((s) => s.id === id)
  switch (r.k) {
    case 'rel': {
      if (r.b) {
        const as = sc.stickers.filter((s) => s.id === r.a), bs = sc.stickers.filter((s) => s.id === r.b)
        if (!as.some((a) => bs.some((b) => Math.abs(a.x - b.x) >= 420 && Math.abs(a.y - b.y) < 140))) add.push(mk(u++, r.a, 420, homeY(sc, r.a)), mk(u++, r.b, 1180, homeY(sc, r.b)))
      } else if (!has(r.a)) { const y = homeY(sc, r.a); add.push(mk(u++, r.a, freeX(sc, y, [800, 560, 1040]), y)) }
      break
    }
    case 'pair': {
      if (r.a === 'animals') break
      const step = 1300 / r.n
      for (let i = 0; i < r.n; i++) {
        const x = 150 + step * i, y = rowY(sc) + 60
        add.push(mk(u++, r.a, x, y, r.n > 3 ? 0 : 1))
        if (i < (r.have ?? 0)) add.push(mk(u++, r.m, x + step * 0.48, y - 4, 0))
      }
      break
    }
    case 'pattern': for (let i = 0; i < r.show; i++) add.push(mk(u++, r.p[i % r.p.length], 170 + i * (1260 / r.show), rowY(sc) + 80, sizeIn(r.p[i % r.p.length]))); break
    case 'cause': if (!has(r.who)) add.push(mk(u++, r.who, freeX(sc, rowY(sc), [700, 480, 980]), rowY(sc))); break
    case 'label': if (!has(r.a)) add.push(mk(u++, r.a, freeX(sc, homeY(sc, r.a), [800, 520, 1080]), homeY(sc, r.a))); break
    case 'split': r.items.forEach((id, i) => add.push(mk(u++, id, r.by === 'water' ? 300 + i * (1000 / Math.max(1, r.items.length - 1)) : 640 + (i % 2) * 320, r.by === 'water' ? rowY(sc) - 20 : 700 + Math.floor(i / 2) * 240))); break
    case 'grow': add.push(mk(u++, r.m, 230, 640), mk(u++, r.m, 610, 640), mk(u++, r.m, 800, 640)); break
  }
  return { add, weather: r.k === 'cause' ? r.weather : undefined }
}
/** 이 부탁에 쓰는 스티커 (서랍에서 꺼 둔 것이 있으면 내지 않음) */
export function needs(r: Rule): string[] {
  switch (r.k) {
    case 'rel': return [r.m, r.a, ...(r.b ? [r.b] : [])]
    case 'num': case 'grow': return [r.m]
    case 'pair': return r.a === 'animals' ? [r.m] : [r.a, r.m]
    case 'adj': return [r.big, r.small]
    case 'pattern': return [...new Set(r.p)]
    case 'cause': return [r.who, r.ok[0]]
    case 'label': return [r.a]
    case 'split': return r.items
    default: return []
  }
}
/** 도화지에 몇 자리나 필요한가 */
const cost = (r: Rule) => { switch (r.k) { case 'rel': return r.b ? 3 : 2; case 'num': return r.n + 1; case 'pair': return r.n * 2; case 'adj': return 2; case 'sort': return r.n * (r.then ? 2 : 1); case 'pattern': return r.show + 1; case 'grow': return 6; case 'split': return r.items.length; default: return 2 } }

/** 25번 1-5: 아이가 새로 붙여야 하는 것 [스티커, 몇 개] */
export function adds(r: Rule): [string, number][] {
  switch (r.k) {
    case 'rel': return [[r.m, 1]]
    case 'num': return [[r.m, r.n + (r.more ? 1 : 0)]]
    case 'pair': return r.a === 'animals' ? [] : [[r.m, r.n - (r.have ?? 0)]]
    case 'adj': return r.big === r.small ? [[r.big, 2]] : [[r.big, 1], [r.small, 1]]
    case 'pattern': return [[r.p[r.show % r.p.length], 1]]
    case 'grow': return [[r.m, 3]]
    default: return []
  }
}
/** 부탁을 하는 동안 이 스티커를 몇 개까지 (여섯·일곱 개를 놓아 달라는 부탁과 「동물마다 하나씩」은 그만큼 더) */
export function sameLimit(d: DunState | null, id: string): number {
  const r = d?.a.rule
  if (r?.k === 'num' && r.m === id) return Math.max(SAME_MAX, r.n + (r.more ? 1 : 0))
  return r?.k === 'pair' && r.m === id ? 99 : SAME_MAX
}
/* ---------- 해냈나 보기 ---------- */
export type Seen = { ok: boolean; /** 빗나감 (두 번이면 놓을 곳이 반짝) */ miss?: boolean; say: Part[]; /** 반응할 스티커 */ hop?: number[] }
export type DunState = { a: DunAsk; step: number; /** 시작할 때 있던 스티커 번호 */ base: number[]; miss: number }
export const begin = (a: DunAsk, sc: Scene): DunState => ({ a, step: 0, base: sc.stickers.map((s) => s.u), miss: 0 })
/** 이 스티커가 지금 부탁과 상관있나 (상관없으면 붙일 때 하던 말을 그대로 함) */
export function cares(d: DunState, id: string): boolean {
  const r = d.a.rule
  switch (r.k) {
    case 'rel': case 'num': case 'pair': case 'grow': return id === r.m
    case 'adj': return id === r.big || id === r.small
    case 'sort': case 'pattern': return true
    case 'cause': return true
    case 'split': return r.items.includes(id)
    default: return false
  }
}
function matched(r: Extract<Rule, { k: 'pair' }>, sc: Scene) {
  const as = (r.a === 'animals' ? petsOf(sc) : sc.stickers.filter((s) => s.id === r.a)), ms = sc.stickers.filter((s) => s.id === r.m)
  const used = new Set<number>(), left: Placed[] = []
  for (const a of [...as].sort((x, y) => x.x - y.x)) {
    const m = ms.filter((x) => !used.has(x.u) && Math.abs(x.x - a.x) <= 300 && Math.abs(x.y - a.y) <= 200).sort((p, q) => Math.abs(p.x - a.x - 120) - Math.abs(q.x - a.x - 120))[0]
    if (m) used.add(m.u); else left.push(a)
  }
  return { left, all: as }
}
export const itIs = (id: string) => KO(isNew(stickerById(id)) ? nameOf(id) + '!' : `이건 ${josa(nameOf(id), '이야')}.`)
/** u = 방금 붙이거나 옮긴 스티커 */
export function judge(d: DunState, sc: Scene, u: number): Seen {
  const r = d.a.rule, m = sc.stickers.find((s) => s.u === u)
  const no: Seen = { ok: false, say: [] }
  if (!m) return no
  const fresh = (id: string) => sc.stickers.filter((s) => s.id === id && !d.base.includes(s.u))
  switch (r.k) {
    case 'rel': {
      if (m.id !== r.m) return no
      const as = sc.stickers.filter((s) => s.id === r.a && s.u !== u)
      if (r.b) {
        const bs = sc.stickers.filter((s) => s.id === r.b && s.u !== u)
        for (const a of as) for (const b of bs) if (betweenOk(m, a, b)) return { ok: true, say: [], hop: [u, a.u, b.u] }
        return { ok: false, miss: true, say: [KO(againLine('between'))] }
      }
      const good = as.find((a) => relOk(r.r, m, a))
      if (good) return { ok: true, say: [], hop: [u, good.u] }
      const a = near(m, as)
      if (!a) return no
      const z = zoneOf(m, a)
      return { ok: false, miss: true, say: z === 'far' ? [KO(FAR)] : [KO(zoneLine(r.a, z)), KO(againLine(r.r))] }
    }
    case 'num': {
      if (m.id !== r.m || d.base.includes(u)) return no
      const l = fresh(r.m), goal = r.n + (r.more && d.step ? 1 : 0)
      return { ok: l.length >= goal, say: [KO(countAloud(l.length) + '!')], hop: l.map((s) => s.u) }
    }
    case 'pair': {
      if (m.id !== r.m) return no
      const { left, all } = matched(r, sc)
      if (!left.length && all.length) return { ok: true, say: [], hop: all.map((s) => s.u) }
      return { ok: false, say: [KO(countAloud(all.length - left.length) + '!')] }
    }
    case 'adj': {
      const big = sc.stickers.find((s) => s.id === r.big && s.s === 2), small = sc.stickers.find((s) => s.id === r.small && s.s === 0 && s.u !== big?.u)
      if (big && small) return { ok: true, say: [], hop: [big.u, small.u] }
      if (!cares(d, m.id)) return no
      const need = !big ? KO('더 크게, 더하기를 눌러 봐!') : KO('더 작게, 빼기를 눌러 봐!')
      return { ok: false, say: m.id === r.big && m.id === r.small && !d.base.includes(u) && fresh(m.id).length < 2 && (m.s === 2 || m.s === 0) ? [KO('하나 더!')] : [need] }
    }
    case 'sort': {
      const by = d.step && r.then ? r.then : r.by
      if (d.base.includes(u)) return no
      const l = sc.stickers.filter((s) => !d.base.includes(s.u) && hasTag(s.id, by))
      if (hasTag(m.id, by)) return { ok: l.length >= r.n, say: [KO(countAloud(l.length) + '!')], hop: l.map((s) => s.u) }
      return { ok: false, miss: true, say: [itIs(m.id), KO(TAG_HINT[by])] }
    }
    case 'pattern': {
      const s = slotOf(r, sc)
      if (d.base.includes(u)) return no
      if (m.id === s.id && Math.abs(m.x - s.x) <= 130 && Math.abs(m.y - s.y) <= 190) return { ok: true, say: [], hop: sc.stickers.filter((x) => d.base.includes(x.u) && r.p.includes(x.id)).map((x) => x.u) }
      return { ok: false, miss: true, say: m.id === s.id ? [KO(FAR)] : [itIs(m.id), KO('차례를 다시 볼까?')] }
    }
    case 'cause': {
      const w = near(m, sc.stickers.filter((s) => s.id === r.who && s.u !== u))
      if (!w || d.base.includes(u) && !r.ok.includes(m.id)) return no
      if (!r.ok.includes(m.id)) return { ok: false, miss: true, say: [itIs(m.id), KO('또 뭐가 있을까?')] }
      return Math.abs(m.x - w.x) <= 340 && (Math.abs(m.y - w.y) <= 260 || stickerById(m.id)?.place === 'sky') ? { ok: true, say: [], hop: [w.u, u] } : { ok: false, miss: true, say: [KO(FAR)] }
    }
    case 'split': {
      const mine = sc.stickers.filter((s) => r.items.includes(s.id))
      const right = (p: Placed) => (r.by === 'water' ? inWater(sc.world, p.x, p.y) === (stickerById(p.id)?.place === 'water') : BIG.includes(p.id) ? p.x < W * 0.4 : p.x > W * 0.6)
      if (!r.items.includes(m.id)) return no
      if (mine.every(right)) return { ok: true, say: [], hop: mine.map((s) => s.u) }
      return right(m) ? { ok: false, say: [KO('맞아!')] } : { ok: false, miss: true, say: [KO('어느 쪽일까? 옮겨 볼까?')] }
    }
    case 'grow': {
      if (m.id !== r.m || d.base.includes(u)) return no
      const l = sc.stickers.filter((s) => s.id === r.m && s.x > 960)
      return l.length >= 3 ? { ok: true, say: [], hop: l.map((s) => s.u) } : { ok: false, say: [KO(countAloud(Math.max(1, l.length)) + '!')] }
    }
    default: return no
  }
}

/* ---------- 놓을 곳 (반짝 · 누르기만 했을 때) ---------- */
export function spotFor(d: DunState, sc: Scene, id?: string): { x: number; y: number } | null {
  const r = d.a.rule
  const cl = (x: number, y: number) => ({ x: Math.round(Math.max(70, Math.min(W - 70, x))), y: Math.round(Math.max(60, Math.min(H - 8, y))) })
  switch (r.k) {
    case 'rel': {
      const as = sc.stickers.filter((s) => s.id === r.a)
      if (r.b) {
        for (const a of as) for (const b of sc.stickers.filter((s) => s.id === r.b)) if (Math.abs(a.x - b.x) >= 300 && Math.abs(a.y - b.y) < 200) return cl((a.x + b.x) / 2, (a.y + b.y) / 2 + 10)
        return null
      }
      const a = as.at(-1)
      if (!a) return null
      const ah = tall(a), mh = stickerById(r.m)?.h ?? 120
      if (r.r === 'side') { const g = half(a) + 110; return cl(a.x + (a.x + g + 80 < W ? g : -g), a.y) }
      if (r.r === 'up') return cl(a.x, a.y - ah * 0.92)
      if (r.r === 'down') return cl(a.x + (high(a) ? 0 : 20), high(a) ? a.y + mh + 60 : a.y + 45)
      if (r.r === 'front') return cl(a.x + 20, a.y + 90)
      return cl(a.x + half(a) * 0.55, a.y - Math.min(ah * 0.45, 90))
    }
    case 'pair': { const a = matched(r, sc).left[0]; return a ? cl(a.x + (r.a === 'animals' ? 110 : (1300 / r.n) * 0.48), a.y - 4) : null }
    case 'pattern': return slotOf(r, sc)
    case 'cause': { const w = sc.stickers.filter((s) => s.id === r.who).at(-1); if (!w) return null; const up = id && stickerById(id)?.place === 'sky'; return cl(w.x + (up ? 0 : id === 'parasol' ? 90 : w.x > 1100 ? -200 : 200), up ? Math.max(180, w.y - 420) : w.y - 10) }
    case 'grow': return { x: 1060 + Math.min(3, sc.stickers.filter((s) => s.id === r.m && s.x > 960).length) * 170, y: 640 }
    default: return null
  }
}
/** 누르기만 해도 바로 맞는 자리로 가는가 (위치 부탁은 두 번 빗나간 뒤에만) */
export const tapHelps = (d: DunState, id: string) => { const r = d.a.rule; return r.k === 'rel' ? id === r.m && d.miss >= 2 : r.k === 'pair' || r.k === 'grow' ? id === r.m : r.k === 'pattern' ? id === r.p[r.show % r.p.length] : r.k === 'cause' ? r.ok.includes(id) : false }

/* ---------- 고르기 ---------- */
export type AskLog = Record<string, string> // 부탁 id → 마지막으로 해낸 날
export type PickOpts = {
  sc: Scene; log: AskLog; day: string; stage: (area: string) => number
  /** 지금 배우는 기술 */ now: Set<string>
  /** 어제 다른 놀이에서 틀린 낱말 */ missed?: string[]
  /** 이 그림에서 벌써 한 개념 */ used?: Concept[]
  avail: (id: string) => boolean; room: number; rnd?: () => number
}
const gap = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000)
/** 단계 안이면 기록함 (낮은 단계 아이에게도 옆·위·아래는 놀이로만) */
export const records = (a: { skill: string }, stage: (area: string) => number) => { const s = skillById(a.skill); return !!s && s.stage <= stage(areaOf(a.skill)) }
export function canAsk(a: DunAsk, o: PickOpts): boolean {
  if (o.log[a.id] && gap(o.log[a.id], o.day) < 3) return false
  if (a.en) { if (!o.log[a.id.slice(3)]) return false } else if (!records(a, o.stage) && !(a.c === 'space' && a.lv === 1)) return false
  if (a.c === 'space' && (a.lv ?? 1) > 1) { const n = ASKS.filter((x) => x.c === 'space' && x.lv === a.lv! - 1 && o.log[x.id]).length; if (n < (a.lv === 2 ? 3 : 2)) return false }
  if (!needs(a.rule).every(o.avail) || cost(a.rule) > o.room) return false
  if (adds(a.rule).some(([id, n]) => { const have = sameOf(o.sc, { id }).length; return n > SAME_MAX ? have > 0 : have + n > SAME_MAX })) return false /* 이미 다섯 개라 더 못 붙임 */
  if (a.rule.k === 'sort' && a.rule.by === 'water' && !landOf(o.sc.world.land).water && o.room < 6) return false
  return true
}
export function pickAsk(o: PickOpts): DunAsk | null {
  const rnd = o.rnd ?? Math.random
  const l = ASKS.filter((a) => canAsk(a, o)).map((a) => ({
    a, v: rnd() * 2 + (o.now.has(a.skill) ? 3 : 0) - (o.used?.includes(a.c) ? 5 : 0) + (a.en ? 1 : 0) + (o.log[a.id] ? -1 : 0)
      + (o.missed?.length && needs(a.rule).some((id) => o.missed!.includes(nameOf(id)) || o.missed!.includes(enOf(id))) ? 4 : 0),
  }))
  return l.sort((x, y) => y.v - x.v)[0]?.a ?? null
}

/* ---------- 고급 목소리로 만들 문장 (scripts/collect-lines.mjs) ---------- */
export function askLines(extra: DunAsk[] = []): Part[] {
  const out: Part[] = []
  for (const a of [...ASKS, ...extra]) {
    out.push(...askParts(a), ...askParts(a, 1), ...goodParts(a), ...goodParts(a, 1))
    const r = a.rule
    if (r.k === 'rel' && !r.b) for (const z of ['side', 'up', 'down', 'front', 'back'] as const) if (z !== r.r) out.push(KO(zoneLine(r.a, z)))
    if (r.k === 'rel') out.push(KO(againLine(r.r)))
    if (r.k === 'label') out.push(KO(r.x + '!'))
  }
  for (const t of [...Object.values(TAG_HINT), FAR, '차례를 다시 볼까?', '또 뭐가 있을까?', '어느 쪽일까? 옮겨 볼까?', '맞아!', '하나 더!', '더 크게, 더하기를 눌러 봐!', '더 작게, 빼기를 눌러 봐!']) out.push(KO(t))
  for (const n of NATIVE_COUNT.slice(1)) out.push(KO(n + '!'))
  for (const s of STICKERS) if (!s.hidden && s.drawer !== 'monster') out.push(itIs(s.id))
  for (let n = 2; n <= 10; n++) out.push(KO(tallyLine(n)))
  return out
}
export const tallyLine = (n: number) => `모두 ${countWord(n, '마리')}!`
