import { hasBatchim, hasVoice, josa } from '../../shared/useVoice'
import { enOf, wordLine } from './words'
import WORLDS_JSON from './data/worlds.json'
import STICKERS_JSON from './data/stickers.json'
import PROJECTS_JSON from './data/projects.json'
import { FISH } from './fishing/logic'
import type { DunAsk } from './asks'

/* 상상도화지 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/06_상상도화지_앱제작의뢰서.md
   도화지 = 1600 × 1000 논리 좌표 (16:10). 스티커 위치(x, y)는 「발 밑 가운데」 */

export const W = 1600
export const H = 1000
/** 21차: 도화지에 새로 붙이는 괴물은 1.5배 (얼굴이 잘 보이게) */
export const MON_K = 1.5

/* ---------- 데이터 ---------- */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type LandId = 'field' | 'mountain' | 'sea' | 'volcano' | 'ice' | 'forest'
export type SkyId = 'day' | 'sunset' | 'night'
export type World = { season: Season; land: LandId; sky: SkyId }
export type Weather = 'clear' | 'rain' | 'snow' | 'wind' | 'rainbow'

type Water = { kind: 'band'; top: number } | { kind: 'lake'; cx: number; cy: number; rx: number; ry: number }
export type Land = { id: LandId; name: string; icon: string; horizon: number; traits: string[]; water?: Water }
export type Special = { id: string; season?: Season; land?: LandId; sky?: SkyId; line: string; fx: string }
export const WORLDS = WORLDS_JSON as unknown as {
  seasons: { id: Season; name: string; icon: string; phrase: string }[]
  lands: Land[]
  skies: { id: SkyId; name: string; icon: string }[]
  specials: Special[]
}

export type Place = 'ground' | 'road' | 'water' | 'sky' | 'rail'
export type StickerDef = {
  id: string; drawer: string; /** 25번 1-6: 동물 서랍 다섯 칸 (zoo·farm·sea·sky·bug) */ zone?: string; name: string; place: Place; h: number; counter: string; motion: string
  likes?: string[]; tap?: string; hint?: string; sfx?: string; lit?: boolean; siren?: boolean
  dong?: boolean; person?: boolean; family?: string; flat?: boolean; road?: boolean; hidden?: boolean; virtual?: boolean
}
export const STICKER_DATA = STICKERS_JSON as unknown as { zones: { id: string; en: string; icon: string }[]; drawers: { id: string; name: string; icon: string; dong?: boolean }[]; stickers: StickerDef[] }
/* 앱개선 D: 풍덩 낚시 「내 수족관」 친구 → 「내 물고기」 서랍 스티커 (id = sea-<물고기 id>, 만난 친구만 서랍에 보임) */
for (const f of FISH) {
  if (!STICKER_DATA.stickers.some((s) => s.id === 'sea-' + f.id)) STICKER_DATA.stickers.push({ id: 'sea-' + f.id, drawer: 'myfish', name: f.name, place: 'water', h: f.size === 'l' ? 170 : f.size === 'm' ? 120 : 90, counter: f.toy ? '개' : '마리', motion: 'none', likes: ['water'], tap: f.fact, dong: true })
}
export const STICKERS = STICKER_DATA.stickers
/** 25번 1-6 에서 더한 동물 — 우리말 문장은 짧게 나눠 만듦 (목소리 글자 수를 아끼려고) */
export const isNew = (d: { zone?: string; tap?: string } | undefined) => !!d?.zone && !d.tap
export const stickerById = (id: string) => STICKERS.find((s) => s.id === id)

/** 21차 4-4: rule 이 있으면 「든든이 부탁」과 같은 규칙으로 (asks.ts) */
export type Ask = { drawer: string; want: string[]; line: string; rule?: Omit<DunAsk, 'c'>; /** 25번 1-6: 할 때마다 동물원 칸에서 아무 동물이나 이만큼 */ zoo?: number }
export type Project = {
  id: string; name: string; icon: string; badge: string; world: World
  preset: { id: string; x: number; y: number }[]; asks: Ask[]; dong?: number[]
  finale: 'ribbon' | 'party' | 'night'; done: string; after?: string; /** 문이 열릴 때 영어 한마디 */ en?: string
}
export const PROJECTS = PROJECTS_JSON as unknown as Project[]

export const landOf = (id: LandId) => WORLDS.lands.find((l) => l.id === id) ?? WORLDS.lands[0]
export const allWorlds = (): World[] =>
  WORLDS.seasons.flatMap((s) => WORLDS.lands.flatMap((l) => WORLDS.skies.map((k) => ({ season: s.id, land: l.id, sky: k.id }))))

/** 특별한 나라 (조합을 고르면 든든이 한마디 + 작은 연출) */
export const specialOf = (w: World) =>
  WORLDS.specials.find((s) => (!s.season || s.season === w.season) && (!s.land || s.land === w.land) && (!s.sky || s.sky === w.sky)) ?? null

/** 나라의 성질: 동물이 사는 곳 판정에 씀 */
export function traitsOf(w: World) {
  const t = new Set(landOf(w.land).traits)
  if (w.season === 'winter') t.add('cold')
  if (w.season === 'summer' && w.land !== 'ice') t.add('hot')
  if (w.land === 'ice') t.delete('hot')
  return t
}

/* ---------- 장면 ---------- */
export type Placed = { u: number; id: string; x: number; y: number; s: 0 | 1 | 2; f: boolean; m?: { id: string; color?: string }; /** 17차: 아기 도화지에서 붙인 것 (그림 파일) */ b?: true; /** 21차 4-2: 붙여 준 글자 이름표 */ t?: string; /** 21차: 붙일 때 크기 배수 (괴물은 1.5배, 예전 그림 속 괴물은 그대로) */ k?: number; /** 22차: 아이가 붙인 것이 아님 (처음부터 있던 것·든든이 부탁·연못·기찻길) → 개수에 안 셈 */ a?: true }
export type Ink =
  | { t: 'line'; c: string; w: 1 | 2; p: number[] } // p = [x0,y0,x1,y1,…] (정수)
  | { t: 'stamp'; k: string; c: string; x: number; y: number }
export type Scene = { v: 1; world: World; weather: Weather; stickers: Placed[]; ink: Ink[]; project?: string; done?: number; /** 21차 4-3: 내 그림으로 만든 문장 (마디마디) */ tell?: string[]; /** 25번: 아기 도화지에서 고른 나라 (들판 배경을 같이 쓰는 동물원을 구별) */ bw?: string }
/** 화면 전체 (25번: 아이가 붙인 것은 kidConfig.dohwaji.maxItems = 60개까지, 나머지는 든든이 부탁·길·문 자리) */
export const MAX_STICKERS = 100
export const SIZES = [0.72, 1, 1.4] as const
/** 22차: 아이가 직접 붙인 것만 센 수 */
export const ownCount = (sc: { stickers: Placed[] }) => sc.stickers.filter((x) => !x.a && !stickerById(x.id)?.hidden).length

/** 많이 붙이면 새로 붙는 것이 조금씩 작아짐 (이미 붙인 것은 그대로). 25번: 높이 90 아래로는 줄이지 않음 (원래 작은 것은 제 크기) */
export const crowdScale = (n: number) => (n < 12 ? 1 : n < 20 ? 0.85 : n < 30 ? 0.7 : n < 40 ? 0.6 : 0.52)
export const crowdK = (n: number, h: number) => Math.max(crowdScale(n), Math.min(1, 90 / h))

/* ---------- 25번 1-5: 같은 것은 5개까지 ----------
   영어 낱말이 같으면 같은 것 (엄마 = 우리 엄마). 괴물은 모습이 똑같은 것. 부탁이 놓은 것(a)은 세지 않음 */
export const SAME_MAX = 5
export const sameKey = (p: { id: string; m?: { id: string } }) => (p.m ? 'm:' + p.m.id : enOf(p.id) || p.id)
export const sameOf = (sc: { stickers: Placed[] }, p: { id: string; m?: { id: string } }) => { const k = sameKey(p); return sc.stickers.filter((x) => !x.a && sameKey(x) === k) }

/* ---------- 25번 1-5: 넓게 퍼지는 자리 ----------
   자리를 60번 뽑아 덜 겹치면서 다른 스티커와 멀리 떨어진 곳. 그래도 1/4 넘게 겹치면 자리를 넓혀(wide) 다시 60번. 상자는 아래 가운데(x, y) 기준 */
export type Box = { x: number; y: number; w: number; h: number }
const over = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)) * Math.max(0, Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h)) / Math.min(a.w * a.h, b.w * b.h)
export function spread<T extends { x: number; y: number }>(gen: (wide: boolean) => T, w: number, h: number, boxes: Box[], tries = 60): T & { top: number } {
  let best: (T & { top: number }) | null = null, low = Infinity
  for (const wide of [false, true]) {
    for (let i = 0; i < tries; i++) {
      const p = gen(wide)
      p.x = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, p.x))
      const me = { x: p.x, y: p.y, w, h }
      let sum = 0, top = 0, near = 400
      for (const b of boxes) {
        const o = over(me, b)
        sum += o * 0.3; if (o > top) top = o
        near = Math.min(near, Math.hypot(p.x - b.x, p.y - h / 2 - (b.y - b.h / 2)))
      }
      const s = sum + top * 2 - near / 4000 /* 하나를 푹 가리는 것이 여럿과 살짝 닿는 것보다 나쁨 */
      if (s < low) { low = s; best = { ...p, top } }
    }
    if (best!.top < 0.25) break
  }
  return best!
}
/** 스티커가 놓일 위아래 범위 [위, 아래] (발 밑 기준). wide = 바닷가가 꽉 차면 얕은 물까지 */
export function zone(place: 'sky' | 'water' | 'ground', w: World, h: number, wide: boolean): [number, number] {
  const land = landOf(w.land), hz = land.horizon, band = land.water?.kind === 'band' ? land.water.top : null
  if (place === 'sky') return [h + 20, Math.max(h + 60, hz - 20)]
  if (place === 'water' && band !== null) return [band + h * 0.6, 980]
  if (band !== null) return [hz + 40, wide ? band + 190 : band - 10]
  return [hz + (wide ? 10 : 50), 980]
}
/** 자리를 차지하는 스티커들 (길·연못·기찻길처럼 바닥에 깔리는 것은 빼고) */
export const boxesOf = (sc: Scene, hOf: (p: Placed) => number = (p) => (stickerById(p.id)?.h ?? 150) * (p.k ?? 1)): Box[] =>
  sc.stickers.filter((p) => { const d = stickerById(p.id); return !(d?.flat || d?.road || d?.hidden || p.id === 'pond' || p.id === 'rail') }).map((p) => { const h = hOf(p) * SIZES[p.s]; return { x: p.x, y: p.y, w: h * 0.9, h } })

export const newScene = (world: World): Scene => ({ v: 1, world, weather: 'clear', stickers: [], ink: [] })
let uid = 1
export const nextU = (sc: Scene) => Math.max(uid, ...sc.stickers.map((s) => s.u + 1))

/** 원근: 아래쪽(y 가 큰) 스티커가 앞 */
export const depthSort = (list: Placed[]) => [...list].sort((a, b) => a.y - b.y || a.u - b.u)

/* ---------- 자동 자리 잡기 (탭으로 붙일 때) ---------- */
export type Rnd = () => number
const within = (a: number, b: number, r: number) => a + (b - a) * r

/** 호수 안 (얼음나라) */
type Lake = Extract<Water, { kind: 'lake' }>
const inLake = (l: Lake, x: number, y: number) => ((x - l.cx) / l.rx) ** 2 + ((y - l.cy) / l.ry) ** 2
function lakeSpot(l: Lake, rnd: Rnd, wide: boolean) {
  const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (wide ? 0.95 : 0.8)
  return { x: l.cx + Math.cos(a) * l.rx * r, y: l.cy + Math.sin(a) * l.ry * r + l.ry * 0.04 }
}
/** 하늘·물·땅 아무 데나 (도화지 왼쪽 끝부터 오른쪽 끝까지). 땅은 호수를 피하고, 넓힐 때만 호숫가까지 */
export function anySpot(place: 'sky' | 'water' | 'ground', w: World, h: number, rnd: Rnd, wide = false): { x: number; y: number } {
  const lake = landOf(w.land).water?.kind === 'lake' ? (landOf(w.land).water as Lake) : null
  if (place === 'water' && lake) return lakeSpot(lake, rnd, wide)
  const [y0, y1] = zone(place, w, h, wide), half = h * 0.45 + 10
  let p = { x: 0, y: 0 }
  for (let i = 0; i < 8; i++) {
    p = { x: within(half, W - half, rnd()), y: within(y0, Math.max(y0, y1), rnd()) }
    if (place !== 'ground' || !lake || inLake(lake, p.x, p.y) >= (wide ? 1 : 1.3)) return p
  }
  return { x: within(half, W / 2, rnd()), y: p.y }
}

/** 탭으로 붙일 때 어디에 붙을지. extra = 같이 생기는 것 (물이 없으면 연못, 기차면 기찻길) */
export type Spot = { x: number; y: number; extra?: { id: string; x: number; y: number } }
const PONDS = 4
export function autoPlace(def: StickerDef, sc: Scene, rnd: Rnd = Math.random, k = 1, h = def.h * k): Spot {
  const flat = def.flat || def.road || def.id === 'pond' || def.id === 'rail'
  const { x, y, extra } = spread((wide) => spotOnce(def, sc, rnd, wide, h), h * 0.9, h, flat ? [] : boxesOf(sc))
  return { x, y, ...(extra ? { extra } : {}) }
}
function spotOnce(def: StickerDef, sc: Scene, rnd: Rnd, wide: boolean, h: number): Spot {
  const w = sc.world
  if (def.place === 'sky') return anySpot('sky', w, h, rnd)
  if (def.place === 'water') {
    if (landOf(w.land).water) return anySpot('water', w, h, rnd, wide)
    /* 물이 없는 나라: 연못에. 연못이 붐비면 새 연못을 하나 더 (네 개까지) */
    const ponds = sc.stickers.filter((s) => s.id === 'pond')
    if (ponds.length && (!wide || ponds.length >= PONDS)) { const p = ponds[Math.floor(rnd() * ponds.length)]; return { x: p.x + within(-70, 70, rnd()), y: p.y - within(2, 30, rnd()) } }
    const g = anySpot('ground', w, h, rnd)
    const x = Math.max(170, Math.min(W - 170, g.x)), y = Math.min(960, g.y)
    return { x, y, extra: { id: 'pond', x, y: y + 20 } }
  }
  if (def.place === 'rail') {
    const rail = sc.stickers.find((s) => s.id === 'rail')
    if (rail) return { x: within(120, W - 120, rnd()), y: rail.y - 4 }
    const y = landOf(w.land).water?.kind === 'band' ? 560 : H - 60
    return { x: within(300, W - 300, rnd()), y: y - 4, extra: { id: 'rail', x: W / 2, y } }
  }
  if (def.place === 'road' && !wide) {
    const roads = sc.stickers.filter((s) => stickerById(s.id)?.road)
    if (roads.length) { const r = roads[Math.floor(rnd() * roads.length)]; return { x: r.x + within(-260, 260, rnd()), y: r.y - 12 } }
  }
  return anySpot('ground', w, h, rnd, wide)
}

/** 끌어서 놓은 곳이 그 스티커에 어울리지 않을 때 웃긴 반응 (예: 하늘에 자동차) */
export function placeJoke(def: StickerDef, y: number, w: World) {
  const horizon = landOf(w.land).horizon
  if ((def.place === 'road' || def.place === 'rail') && y < horizon - 40) return 'sky-car'
  return null
}

/* ---------- 동물이 사는 곳 (벌 없음, 웃긴 반응 + 한마디) ---------- */
export function habitat(def: StickerDef, w: World): 'happy' | 'hot' | 'cold' | null {
  if (!def.likes?.length) return null
  const t = traitsOf(w)
  if (def.likes.some((k) => t.has(k))) return 'happy'
  if (def.likes.includes('cold') && t.has('hot')) return 'hot'
  if (def.likes.includes('cold') && !t.has('cold')) return 'hot'
  if (!def.likes.includes('cold') && t.has('cold') && def.likes.includes('hot')) return 'cold'
  return null
}
export function habitatLine(def: StickerDef, w: World, kind: 'happy' | 'hot' | 'cold') {
  const place = landOf(w.land).name
  if (kind === 'happy') return `${josa(def.name, '이')} ${place}에서 신났대!`
  if (isNew(def)) return `${def.name}! ${kind === 'hot' ? '추운' : '따뜻한'} 곳을 좋아한대. 그래도 놀러 왔구나!`
  if (kind === 'hot') return `앗 뜨거! ${josa(def.name, '은')} 추운 곳을 좋아한대. 그래도 놀러 왔구나!`
  return `으슬으슬~ ${josa(def.name, '은')} 따뜻한 곳을 좋아한대. 그래도 놀러 왔구나!`
}

/** 이 점이 물 위인지 (바다·얼음 호수) */
export function inWater(w: World, x: number, y: number) {
  const water = landOf(w.land).water
  if (!water) return false
  if (water.kind === 'band') return y > water.top + 10
  return inLake(water, x, y) < 1
}

/** 25번 1-2: 영어 낱말과 그 목소리 파일이 있는 스티커만 */
export const speaks = (id: string) => { const t = wordLine(id); return !!t && hasVoice(t) }

/** 서랍에 나오는 스티커 (부모가 끈 것·숨은 것 빼고, 동생 모드는 서랍마다 6개) */
export function projectAsks(p: Project, mode: Mode, rnd: Rnd = Math.random): Ask[] {
  const l = mode === 'dong' && p.dong ? p.dong.map((i) => p.asks[i]) : p.asks
  return l.flatMap((a) => {
    if (!a.zoo) return [a]
    /* 25번 1-6: 할 때마다 다른 동물원 — 동물원 칸에서 아무 동물이나 */
    const zoo = STICKERS.filter((s) => s.zone === 'zoo' && speaks(s.id)).map((s) => ({ s, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, mode === 'dong' ? 1 : a.zoo)
    return zoo.map(({ s }) => ({ drawer: 'animal', want: [s.id], line: zooLine(s.name) }))
  })
}
export const zooLine = (name: string) => `${name}! 동물원에 데려와 볼까?`
export function drawerList(drawer: string, mode: Mode, off: string[] = []) {
  const all = STICKERS.filter((s) => s.drawer === drawer && !s.hidden && !s.virtual && !off.includes(s.id) && speaks(s.id))
  if (mode !== 'dong') return all
  return [...all.filter((s) => s.dong), ...all.filter((s) => !s.dong)].slice(0, 6)
}

/* ---------- 이야기 들려주기 (규칙으로 문장 조립, 인터넷·AI 없음) ---------- */
/** 고유어 수 (10 이하), 넘으면 숫자 — 공통 src/shared/numerals.ts (앱개선 B) */
import { countWord } from '../../shared/numerals'
export { countWord }

export function worldPhrase(w: World) {
  const s = WORLDS.seasons.find((x) => x.id === w.season)!
  const l = landOf(w.land)
  return `${s.phrase} ${l.name}`
}

/** 이름 + 수 + 조사: (펭귄, 3, 마리, 가) → 「펭귄 세 마리가」, 1개면 「펭귄 한 마리가」 */
export function nounCount(name: string, n: number, counter: string, tail: string) {
  const phrase = `${name} ${countWord(n, counter)}`
  return josa(phrase, tail)
}

type Group = { def: StickerDef; n: number; name: string; first: number }
export function groupsOf(sc: Scene, names: Record<string, string> = {}): Group[] {
  const m = new Map<string, Group>()
  sc.stickers.forEach((p, i) => {
    const def = stickerById(p.id)
    if (!def || def.hidden || def.flat) return
    const key = p.m ? 'monster:' + p.m.id : p.id
    const name = p.m ? names['monster:' + p.m.id] ?? '괴물' : names[p.id] ?? def.name
    const g = m.get(key)
    if (g) g.n++
    else m.set(key, { def, n: 1, name, first: i })
  })
  return [...m.values()].sort((a, b) => b.n - a.n || a.first - b.first)
}

/** 「호랑이가 살아요.」 「호랑이들이 살아요.」 */
export const newLine = (d: StickerDef, name: string, n: number) => `${josa(name + (n > 1 ? '들' : ''), '이')} ${d.place === 'sky' ? '날아요' : d.place === 'water' ? '헤엄쳐요' : '살아요'}.`
export function storyOf(sc: Scene, names: Record<string, string> = {}): string[] {
  const w = sc.world
  const where = worldPhrase(w) + (w.sky === 'night' ? '의 밤' : w.sky === 'sunset' ? '의 노을' : '')
  const groups = groupsOf(sc, names)
  const out: string[] = []
  if (!groups.length) return [`${josa(where, '은')} 아직 조용해요. 다음엔 친구들을 데려와 볼까?`]
  const monsters = groups.filter((g) => g.def.drawer === 'monster')
  const rest = groups.filter((g) => g.def.drawer !== 'monster').slice(0, 3)
  /* 17차: 「○○에」 를 따로 한 문장으로 (장소 × 친구 × 수를 한 문장에 넣으면 고급 목소리 파일을 미리 만들 수 없음) */
  out.push(`여기는 ${josa(where, '이에요')}.`)
  rest.forEach((g) => {
    const d = g.def
    if (isNew(d)) { out.push(newLine(d, g.name, g.n)); return }
    const subj = nounCount(g.name, g.n, d.counter, '이')
    const lead = ''
    if (d.drawer === 'animal' || d.person) {
      if (d.place === 'sky') out.push(`${lead}하늘에는 ${subj} 훨훨 날아요.`)
      else if (d.place === 'water') out.push(`${lead}물에는 ${subj} 둥실둥실 놀아요.`)
      else out.push(`${lead}${subj} 살아요.`)
    } else if (d.drawer === 'vehicle') {
      if (d.place === 'sky') out.push(`${lead}하늘에는 ${subj} 둥실 떠 있어요.`)
      else if (d.place === 'water') out.push(`${lead}물 위에는 ${subj} 떠 있어요.`)
      else out.push(`${lead}${subj} 부릉부릉 달려요.`)
    } else out.push(`${lead}${subj} 있어요.`)
  })
  for (const g of monsters.slice(0, 2)) out.push(`그리고 ${josa(g.name, '이')} 놀러 왔어요!`)
  out.push('정말 멋진 나라야!')
  return out
}

/* ---------- 찾기·세기 놀이 (내 그림에 있는 스티커로만) ---------- */
export type Quiz = { kind: 'find'; id: string; name: string; hint?: string } | { kind: 'count'; id: string; name: string; n: number; counter: string }
export function makeQuiz(sc: Scene, opts: { count: boolean; max: number; names?: Record<string, string> }, rnd: Rnd = Math.random): Quiz[] {
  const groups = groupsOf(sc, opts.names).filter((g) => g.def.drawer !== 'monster')
  if (!groups.length) return []
  const shuffled = [...groups].sort(() => rnd() - 0.5)
  const out: Quiz[] = []
  const finds = shuffled.filter((g) => g.n === 1 || !opts.count).slice(0, opts.count ? 1 : 2)
  for (const g of finds) out.push({ kind: 'find', id: g.def.id, name: g.name, hint: g.def.hint })
  if (opts.count) {
    const c = shuffled.find((g) => g.n >= 2 && g.n <= opts.max)
    if (c) out.push({ kind: 'count', id: c.def.id, name: c.name, n: c.n, counter: c.def.counter })
    else if (shuffled[1]) out.push({ kind: 'find', id: shuffled[1].def.id, name: shuffled[1].name, hint: shuffled[1].def.hint })
  }
  return out.slice(0, 3)
}

/* ---------- 지우개: 이 점 근처의 크레용 선·도장 ---------- */
export function eraseAt(ink: Ink[], x: number, y: number, r = 34): Ink[] {
  const r2 = r * r
  return ink.filter((k) => {
    if (k.t === 'stamp') return (k.x - x) ** 2 + (k.y - y) ** 2 > r2 * 2
    for (let i = 0; i < k.p.length; i += 2) if ((k.p[i] - x) ** 2 + (k.p[i + 1] - y) ** 2 < r2) return false
    return true
  })
}

/** 크레용 점 줄이기: 이전 점과 gap 이상 떨어진 점만 */
export function addPoint(p: number[], x: number, y: number, gap = 7) {
  const n = p.length
  if (n >= 2 && (p[n - 2] - x) ** 2 + (p[n - 1] - y) ** 2 < gap * gap) return p
  p.push(Math.round(x), Math.round(y))
  return p
}

/* ---------- 되돌리기 (장면 기록 스택, 최소 20단계) ---------- */
export const UNDO_MAX = 30
export function pushUndo(stack: Scene[], sc: Scene) { return [...stack, sc].slice(-UNDO_MAX) }

/* ---------- 레벨 (형 모드, 아이 화면에 숫자 안 보임) — 만들기 놀이 완성 횟수로 천천히 ---------- */
export function levelOf(projectsDone: number, override = 0) {
  if (override >= 1 && override <= 5) return override
  return Math.min(5, 1 + Math.floor(projectsDone / 1.5))
}
export type Mode = 'dong' | 'hyeong'
/* 16차 (2026-12-08, 부모 요청 「앱 다 열어놔」): 형 모드는 레벨과 상관없이 모든 기능 (하늘·크기·날씨·굵기·세기 문제·모든 만들기). 레벨은 세는 수(countMax)에만 */
export const rules = (mode: Mode, level: number) => ({
  pickSeason: mode === 'hyeong',
  pickSky: mode === 'hyeong',
  drag: mode === 'hyeong',
  resize: mode === 'hyeong',
  weather: mode === 'hyeong',
  habitat: mode === 'hyeong',
  quiz: mode === 'hyeong',
  quizCount: mode === 'hyeong',
  countMax: level >= 5 ? 10 : 5,
  allColors: mode === 'hyeong',
  widths: mode === 'hyeong',
  drawers: mode === 'dong' ? STICKER_DATA.drawers.filter((d) => d.dong).map((d) => d.id) : STICKER_DATA.drawers.map((d) => d.id),
  perDrawer: mode === 'dong' ? 6 : 99,
  projects: mode === 'dong' ? ['zoo'] : PROJECTS.map((p) => p.id),
})

/** 「둘이 같이」 나 이름 자리(형·동생) 채우기 */
export const fillName = (name: string, names: Record<string, string>) => name.replace(/\{(형|동생)\}/g, (_, k: string) => names[k] ?? k)

export const endsBatchim = hasBatchim
