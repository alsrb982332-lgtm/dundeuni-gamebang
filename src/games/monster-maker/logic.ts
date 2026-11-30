import { hasBatchim } from '../../shared/useVoice'
import PARTS_JSON from './data/parts.json'
import NAMES_JSON from './data/monsters.json'

/* 괴물 그림판 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/05_괴물그림판_앱제작의뢰서.md
   부품·이름은 data/parts.json, data/monsters.json — 부품을 추가하면 조합이 저절로 늘고, 이름이 없는 조합은 자동 이름 */

export const SLOTS = ['head', 'body', 'leg', 'extra'] as const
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

export const SLOT_NAME: Record<Slot, string> = { head: '머리', body: '몸통', leg: '다리', extra: '뿔·날개' }

export const comboId = (c: Full) => `${c.head}-${c.body}-${c.leg}-${c.extra}`
export const parseId = (id: string): Full | null => {
  const [head, body, leg, extra] = id.split('-')
  return head && body && leg && extra ? { head, body, leg, extra } : null
}
export const isFull = (p: Pick): p is Full => SLOTS.every((s) => !!p[s])

export const partOf = (slot: Slot, id: string | undefined, parts: Parts = PARTS) => parts[slot].find((p) => p.id === id)

/** 모든 조합 (머리 × 몸통 × 다리 × 뿔날개) — 부품이 늘면 저절로 늘어남 */
export function allCombos(parts: Parts = PARTS): string[] {
  const out: string[] = []
  for (const h of parts.head) for (const b of parts.body) for (const l of parts.leg) for (const e of parts.extra)
    out.push(comboId({ head: h.id, body: b.id, leg: l.id, extra: e.id }))
  return out
}

/** 자동 이름 규칙 (이름이 아직 없는 조합): 다리 별명 + 몸통 별명 + 머리 별명(+이)
    예) 통통 + 젤리 + 왕눈 → 「통통 젤리왕눈이」, 뒤뚱 + 수박 + 하마 → 「뒤뚱 수박하마」 */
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
  const known = names[id]
  if (known) {
    const line = known.prank && opts.prank === false && known.calm ? known.calm : known.line
    return { id, name: known.name, line, auto: false }
  }
  const name = c ? autoName(c, parts) : id
  const extra = c ? partOf('extra', c.extra, parts) : undefined
  return { id, name, line: `안녕! 나는 ${name}${hasBatchim(name) ? '이야' : '야'}! ${extra?.sound ?? ''} 만나서 반가워!`.replace(/\s+/g, ' '), auto: true }
}

/** 이름·대사가 아직 없어서 자동 이름을 쓰는 조합 (부모 설정에서 보여 줌) */
export const autoNamed = (parts: Parts = PARTS, names: NameBook = NAMES) => allCombos(parts).filter((id) => !names[id])

/* ---------- 난이도 ---------- */
export type Mode = 'dong' | 'hyeong'

/** 고를 수 있는 부품: 동생 = 부위마다 앞의 2개, 형 = 레벨에 맞는 전부. off = 부모가 꺼 둔 부품 "slot:id" */
export function optionsFor(slot: Slot, mode: Mode, level: number, off: string[] = [], parts: Parts = PARTS) {
  let list = parts[slot].filter((p) => !off.includes(slot + ':' + p.id))
  if (!list.length) list = parts[slot].slice(0, 1) /* 다 꺼도 하나는 남김 */
  if (mode === 'dong') return list.filter((p) => !p.level).slice(0, 2)
  return list.filter((p) => (p.level ?? 0) <= level)
}

/** 비어 있는 부위를 자동으로 채워 줄지 (동생 모드, 형 레벨 1~2) */
export const autoFills = (mode: Mode, level: number) => mode === 'dong' || level <= 2

/** 「합체!」 버튼이 나오는지 */
export function canMerge(p: Pick, mode: Mode, level: number) {
  const n = SLOTS.filter((s) => p[s]).length
  return autoFills(mode, level) ? n >= 1 : n === 4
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

/** 따라 만들기에서 아이가 골라야 하는 부위 (레벨 2 = 2곳만, 나머지는 견본대로 미리 붙여 줌) */
export const copySlots = (level: number): Slot[] => (level <= 2 ? ['head', 'body'] : [...SLOTS])

/** 머리 별로 도감 쪽 나누기 */
export function dexPages(parts: Parts = PARTS) {
  const all = allCombos(parts)
  return parts.head.map((h) => ({ head: h, ids: all.filter((id) => id.startsWith(h.id + '-')) }))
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
