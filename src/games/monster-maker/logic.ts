import { hasBatchim } from '../../shared/useVoice'
import PARTS_JSON from './data/parts.json'
import NAMES_JSON from './data/monsters.json'

/* 괴물 그림판 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/05_괴물그림판_앱제작의뢰서.md
   부품·이름은 data/parts.json, data/monsters.json — 부품을 추가하면 조합이 저절로 늘고, 이름이 없는 조합은 자동 이름
   7차(2026-12-02): 부위 6개 = 머리 4 · 몸통 4 · 다리 5 · 팔 4 · 날개 4 · 뿔 4 (5,120가지) */

export const SLOTS = ['head', 'body', 'leg', 'arm', 'wing', 'horn'] as const
export type Slot = (typeof SLOTS)[number]
export type Pick = Partial<Record<Slot, string>>
export type Full = Record<Slot, string>

type Pt = { x: number; y: number }
export type Part = {
  id: string; name: string; nick: string; color: string
  sound?: string; sfx?: string; fx?: string
  top?: number; pitch?: number; rate?: number
  seam?: string; food?: string; tickle?: string
  sockets?: { neck: Pt & { w: number }; hip: Pt & { w: number }; back: Pt }
  /** 형 모드 이 레벨부터 나오는 부품 (없으면 처음부터) */
  level?: number
}
export type Parts = Record<Slot, Part[]> & { paints: string[] }
export type NameBook = Record<string, { name: string; line: string; prank?: boolean; calm?: string }>

export const PARTS = PARTS_JSON as unknown as Parts
export const NAMES = NAMES_JSON as NameBook

export const SLOT_NAME: Record<Slot, string> = { head: '머리', body: '몸통', leg: '다리', arm: '팔', wing: '날개', horn: '뿔' }

export const comboId = (c: Full) => SLOTS.map((s) => c[s]).join('-')

/* 7차 전 괴물 id = 머리-몸통-다리-뿔날개 4칸 (A~D · 1~3 · s/d · r/b) → 새 부품으로 옮겨 읽음 (도감·상상도화지 기록이 안 깨지게) */
const OLD_HEAD: Record<string, string> = { A: 'cy', B: 'li', C: 'dn', D: 'dk' }
const OLD_LEG: Record<string, string> = { s: 'sp', d: 'bd' }
const OLD_EXTRA: Record<string, { wing: string; horn: string }> = { r: { wing: 'bd', horn: 'rb' }, b: { wing: 'bug', horn: 'ant' } }

export const parseId = (id: string): Full | null => {
  const v = id.split('-')
  if (v.length === 4) {
    const [h, body, l, e] = v
    const x = OLD_EXTRA[e]
    return OLD_HEAD[h] && body && OLD_LEG[l] && x ? { head: OLD_HEAD[h], body, leg: OLD_LEG[l], arm: 'hu', ...x } : null
  }
  if (v.length !== SLOTS.length || v.some((x) => !x)) return null
  return Object.fromEntries(SLOTS.map((s, i) => [s, v[i]])) as Full
}
/** 옛 id 를 새 id 로 (새 id 는 그대로) */
export const normalizeId = (id: string) => { const c = parseId(id); return c ? comboId(c) : id }
export const isFull = (p: Pick): p is Full => SLOTS.every((s) => !!p[s])

export const partOf = (slot: Slot, id: string | undefined, parts: Parts = PARTS) => parts[slot].find((p) => p.id === id)

/** 모든 조합 (머리 × 몸통 × 다리 × 팔 × 날개 × 뿔) — 부품이 늘면 저절로 늘어남 */
export function allCombos(parts: Parts = PARTS): string[] {
  let out: string[][] = [[]]
  for (const s of SLOTS) out = out.flatMap((pre) => parts[s].map((p) => [...pre, p.id]))
  return out.map((v) => v.join('-'))
}

/** 아무 괴물 하나 */
export const randomId = (rnd: () => number = Math.random, parts: Parts = PARTS) =>
  SLOTS.map((s) => parts[s][Math.floor(rnd() * parts[s].length)].id).join('-')

/** 자동 이름 규칙: 다리 별명 + 몸통 별명 + 머리 별명(+이)
    예) 통통 + 젤리 + 외눈 → 「통통 젤리외눈이」, 쿵쿵 + 수박 + 사자 → 「쿵쿵 수박사자」 */
export function autoName(c: Full, parts: Parts = PARTS) {
  const h = partOf('head', c.head, parts)?.nick ?? '?'
  const b = partOf('body', c.body, parts)?.nick ?? ''
  const l = partOf('leg', c.leg, parts)?.nick ?? ''
  const tail = hasBatchim(h) ? h + '이' : h
  return (l ? l + ' ' : '') + b + tail
}

export function monsterInfo(id: string, opts: { parts?: Parts; names?: NameBook; prank?: boolean } = {}) {
  const parts = opts.parts ?? PARTS
  const names = opts.names ?? NAMES
  const c = parseId(id)
  const key = c ? comboId(c) : id
  const known = names[key]
  if (known) {
    const line = known.prank && opts.prank === false && known.calm ? known.calm : known.line
    return { id: key, name: known.name, line, auto: false }
  }
  const name = c ? autoName(c, parts) : id
  /* 자동 대사: 날개 + 팔 이야기 */
  const say = c ? [partOf('wing', c.wing, parts)?.sound, partOf('arm', c.arm, parts)?.sound].filter(Boolean).join(' ') : ''
  return { id: key, name, line: (say + ' 만나서 반가워!').trim(), auto: true }
}

/** 괴물 자기소개를 두 마디로 — 「(안녕!) 나는 ○○야!」 + 대사
    16차: 마디마다 캐릭터 고급 목소리 파일을 미리 만들 수 있게 (이름 80가지 · 대사 몇십 가지 — 한 문장으로 붙이면 5,120가지) */
export function introParts(info: { name: string; line: string }, hello: boolean) {
  return [`${hello ? '안녕! ' : ''}나는 ${info.name}${hasBatchim(info.name) ? '이야' : '야'}!`, info.line]
}

/* ---------- 난이도 ---------- */
export type Mode = 'dong' | 'hyeong'

/** 고를 수 있는 부품: 동생 = 부위마다 앞의 2개, 형 = 레벨에 맞는 전부. off = 부모가 꺼 둔 부품 "slot:id" */
export function optionsFor(slot: Slot, mode: Mode, level: number, off: string[] = [], parts: Parts = PARTS) {
  let list = parts[slot].filter((p) => !off.includes(slot + ':' + p.id))
  if (!list.length) list = parts[slot].slice(0, 1) /* 다 꺼도 하나는 남김 */
  if (mode === 'dong') return list.filter((p) => !p.level).slice(0, 2)
  /* 16차 (부모 요청 「앱 다 열어놔」): 형 모드는 레벨과 상관없이 모든 부품 (level 은 기록용으로만 남김) */
  void level
  return list
}

/** 비어 있는 부위를 자동으로 채워 줄지 (동생 모드, 형 레벨 1~2) */
export const autoFills = (mode: Mode, level: number) => mode === 'dong' || level <= 2

/** 「합체!」 버튼이 나오는지 */
export function canMerge(p: Pick, mode: Mode, level: number) {
  const n = SLOTS.filter((s) => p[s]).length
  return autoFills(mode, level) ? n >= 1 : n === SLOTS.length
}

/** 빈 부위 채우기 (rnd 로 시험 가능) */
export function fillEmpty(p: Pick, choices: Record<Slot, Part[]>, rnd: () => number = Math.random): Full {
  const out = { ...p }
  for (const s of SLOTS) if (!out[s]) { const l = choices[s]; out[s] = l[Math.floor(rnd() * l.length)].id }
  return out as Full
}

/** 뒤죽박죽: 아무 조합이나 */
export const randomPick = (choices: Record<Slot, Part[]>, rnd: () => number = Math.random): Full => fillEmpty({}, choices, rnd)

/** 따라 만들기 판정: 부위별로 맞았는지, 처음 틀린 부위 (힌트용) */
export function judgeCopy(target: Full, p: Pick) {
  const ok = Object.fromEntries(SLOTS.map((s) => [s, p[s] === target[s]])) as Record<Slot, boolean>
  const miss = SLOTS.find((s) => !ok[s]) ?? null
  return { ok, all: !miss, miss }
}

/** 형 모드 레벨 (아이 화면에 숫자로 보이지 않음)
    1: 처음 · 괴물 5마리를 만들면 2 (따라 만들기가 열림) · 그 뒤 따라 만들기 3번 성공할 때마다 한 단계씩 (최대 5) */
export function levelOf(made: number, copyOk: number, override = 0) {
  if (override >= 1 && override <= 5) return override
  if (made < 5) return 1
  return Math.min(5, 2 + Math.floor(copyOk / 3))
}

/** 따라 만들기에서 아이가 골라야 하는 부위 (레벨 2 = 머리·몸통 2곳만, 나머지는 견본대로 미리 붙여 줌) */
export const copySlots = (level: number): Slot[] => (level <= 2 ? ['head', 'body'] : [...SLOTS])

/** 머리 별로 도감 쪽 나누기 — 조합이 5천 가지가 넘어서 만난 괴물만 보여 줌 */
export function dexPages(ids: string[], parts: Parts = PARTS) {
  return parts.head.map((h) => ({ head: h, ids: ids.filter((id) => parseId(id)?.head === h.id) }))
}

/** 도감 칸 수에 따른 배지 (12·24·36·48) */
export const DEX_BADGES = [
  { at: 12, name: '꼬마 괴물박사' },
  { at: 24, name: '괴물박사' },
  { at: 36, name: '대단한 괴물박사' },
  { at: 48, name: '괴물 연구소장' },
]
export const newBadges = (before: number, after: number) => DEX_BADGES.filter((b) => before < b.at && after >= b.at)

/** 괴물 밥 주기: 몸통마다 좋아하는 간식 */
export const FOODS = [
  { id: 'candy', icon: '🍬', name: '무지개 사탕' },
  { id: 'cookie', icon: '⭐', name: '별 과자' },
  { id: 'melon', icon: '🍉', name: '수박 조각' },
  { id: 'berry', icon: '🍓', name: '딸기' },
]
export const likesFood = (id: string, food: string, parts: Parts = PARTS) => {
  const c = parseId(id)
  return !!c && partOf('body', c.body, parts)?.food === food
}

/** 상상도화지로 보내는 괴물 (최대 30마리, 넘으면 오래된 것부터 밀려남 — 부모 설정에 안내) */
export type SentMonster = { id: string; color?: string; at: number }
export const MY_MONSTERS_MAX = 30
export function pushMonster(list: SentMonster[], m: SentMonster) {
  const next = [...list.filter((x) => !(x.id === m.id && x.color === m.color)), m]
  return next.slice(-MY_MONSTERS_MAX)
}
