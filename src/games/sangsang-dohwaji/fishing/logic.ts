import { josa } from '../../../shared/useVoice'
import { easyEn } from '../../../shared/learn/engine'
import FISHING from '../data/fishing.json'
import MISSIONS from '../data/fishing-missions.json'

/* 🎣 풍덩 낚시 놀이 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/08_앱개선개발서 D장 (2026-12-06)
   바다 = 1000 × 1400 논리 좌표 (세로 태블릿). 위 470 = 하늘·모래밭, 아래 = 바다 */

export const SEA = { W: 1000, H: 1400, SURFACE: 470, TOP: 560, BOTTOM: 1320 } as const

export type Size = 's' | 'm' | 'l'
export type FishDef = { id: string; en: string; toy?: boolean; name: string; size: Size; speed: number; colors: string[]; fact: string; hint: string; bigCatch?: boolean }
export type ColorDef = { id: string; name: string; noun: string; en: string; hex: string; dark: string }
export type TrashDef = { id: string; name: string; bin: string }
export const DATA = FISHING as unknown as {
  fish: FishDef[]; colors: ColorDef[]; shapes: { id: string; en: string; name: string; mark: string }[]
  letters: { kor: string[]; korNames: string[]; alpha: string[] }; trash: TrashDef[]; bins: { id: string; name: string; color: string }[]
}
export const FISH = DATA.fish
export const fishById = (id: string) => FISH.find((f) => f.id === id) ?? FISH[0]
export const colorById = (id: string) => DATA.colors.find((c) => c.id === id) ?? DATA.colors[0]
export const isToy = (sp: string) => !!fishById(sp).toy
/** 장난감이 걸릴 확률 (물고기 대신) */
export const TOY_RATE = 0.25
export const SIZE_SCALE: Record<Size, number> = { s: 0.78, m: 1, l: 1.32 }

/* ---------- 몸 옆 스티커 ---------- */
export type StickerKind = 'number' | 'shape' | 'kor' | 'alpha'
export type Sticker = { kind: StickerKind; v: string }
export const stickerText = (s: Sticker) => (s.kind === 'shape' ? DATA.shapes.find((x) => x.id === s.v)?.mark ?? '○' : s.v)
export const stickerName = (s: Sticker) => {
  if (s.kind === 'shape') return DATA.shapes.find((x) => x.id === s.v)?.name ?? s.v
  if (s.kind === 'kor') return DATA.letters.korNames[DATA.letters.kor.indexOf(s.v)] ?? s.v
  return s.v
}
type Rnd = () => number
const pick = <T,>(a: readonly T[], rnd: Rnd) => a[Math.floor(rnd() * a.length) % a.length]
export function makeSticker(kind: StickerKind, rnd: Rnd): Sticker {
  if (kind === 'number') return { kind, v: String(Math.floor(rnd() * 11) % 11) }
  if (kind === 'shape') return { kind, v: pick(DATA.shapes, rnd).id }
  if (kind === 'kor') return { kind, v: pick(DATA.letters.kor, rnd) }
  return { kind, v: pick(DATA.letters.alpha, rnd) }
}

export type Fish = { uid: number; sp: string; color: string; st: Sticker; size: Size }
let uidN = 1
export function makeFish(rnd: Rnd, kind: StickerKind, p: Partial<Omit<Fish, 'uid'>> = {}, pool?: FishDef[]): Fish {
  /* 기본: 물고기 넷에 장난감 하나쯤 (로봇·곰 인형·자동차…) */
  const toy = !p.sp && !pool && rnd() < TOY_RATE
  const def = p.sp ? fishById(p.sp) : pick(pool ?? FISH.filter((f) => !f.bigCatch && !!f.toy === toy), rnd)
  const color = p.color && def.colors.includes(p.color) ? p.color : pick(def.colors, rnd)
  return { uid: uidN++, sp: def.id, color, st: p.st ?? makeSticker(kind, rnd), size: def.size }
}

/* ---------- 난이도 (D-7) ---------- */
export type Mode = 'dong' | 'hyeong'
export type BucketGame = 'count' | 'sort' | 'order' | 'total'
export function fishRules(mode: Mode, level: number) {
  const L = Math.max(1, Math.min(5, level))
  if (mode === 'dong') return { count: 4, speed: 0.45, windowMs: 0, tapFish: true, missions: false, perRound: 3, games: ['count'] as BucketGame[], bins3: false, countMax: 3, bigFish: false, skies: false }
  return {
    count: L <= 2 ? 6 : L <= 4 ? 7 : 8,
    speed: L <= 2 ? 0.7 : 1,
    windowMs: L <= 2 ? 3000 : L <= 4 ? 2000 : 1500, /* 입질 뒤 낚아챌 수 있는 시간 */
    tapFish: false,
    missions: true,
    perRound: 5,
    games: (L <= 2 ? ['count', 'sort'] : L <= 4 ? ['count', 'sort', 'order'] : ['count', 'sort', 'order', 'total']) as BucketGame[],
    bins3: L >= 3, /* 분리수거 통 3개 */
    countMax: 10,
    bigFish: true,
    skies: L >= 3, /* 노을·밤 낚시터 */
  }
}

/* ---------- 손가락 판정 ---------- */
export type Pt = { x: number; y: number; t: number }
/** 위로 휙 쓸어올리기 (넉넉하게): 손을 댄 뒤 0.5초 안에 위로 60px 넘게, 빠르기 0.5px/ms 이상 */
export function isSwipeUp(pts: Pt[]) {
  if (pts.length < 2) return false
  const a = pts[0]
  for (const b of pts.slice(1)) {
    const dt = b.t - a.t, dy = a.y - b.y
    if (dt > 500) break
    if (dy >= 60 && dy / Math.max(1, dt) >= 0.5 && dy > Math.abs(b.x - a.x) * 0.7) return true
  }
  return false
}
/** 입질: 입이 열린 물고기의 입이 내려가 멈춘 자석 근처에 오면 덥석 */
export const BITE_R = 78
export function canBite(mouth: { x: number; y: number }, open: boolean, hook: { x: number; y: number } | null, settled: boolean, r = BITE_R) {
  if (!open || !hook || !settled) return false
  return Math.hypot(mouth.x - hook.x, mouth.y - hook.y) <= r
}

/* ---------- 든든이의 부탁 (D-6 ①) ---------- */
export type MissionKind = 'color' | 'shape' | 'number' | 'species' | 'letter' | 'two'
export type Mission = { kind: MissionKind; color?: string; shape?: string; n?: string; sp?: string; letter?: string }
export type MissionsOn = { color: boolean; shape: boolean; number: boolean; letter: boolean }
export const ALL_ON: MissionsOn = { color: true, shape: true, number: true, letter: true }
const LV = (MISSIONS as { levels: Record<string, MissionKind[]> }).levels
const LINES = (MISSIONS as { lines: Record<MissionKind, string[]> }).lines
export const kindsFor = (level: number) => LV[String(Math.max(1, Math.min(5, level)))] ?? ['color']

/** 이번 판 물고기 몸 스티커 종류 (부탁과 맞게) */
export function roundSticker(level: number, on: MissionsOn, rnd: Rnd, kinds = kindsFor(level), noKor = false): StickerKind {
  const ks = kinds.filter((k) => kindOn(k, on))
  const opts: StickerKind[] = []
  if (ks.includes('shape')) opts.push('shape')
  if (ks.includes('number') || ks.includes('two')) opts.push('number')
  if (ks.includes('letter')) opts.push(noKor || rnd() >= 0.5 ? 'alpha' : 'kor')
  return opts.length ? pick(opts, rnd) : 'number'
}
const kindOn = (k: MissionKind, on: MissionsOn) =>
  k === 'color' ? on.color : k === 'shape' ? on.shape : k === 'number' ? on.number : k === 'letter' ? on.letter : k === 'two' ? on.color && on.number : true

/** 바다에 있는 물고기 하나를 골라 그 물고기로 부탁을 만듦 → 부탁한 물고기는 늘 바다에 있음 */
export function pickMission(level: number, sea: Fish[], on: MissionsOn, rnd: Rnd, prev?: Mission | null, kindList = kindsFor(level)): Mission | null {
  const fish = sea.filter((f) => !fishById(f.sp).bigCatch)
  if (!fish.length) return null
  const stKind = fish[0].st.kind
  const ok = kindList.filter((k) => kindOn(k, on)).filter((k) =>
    k === 'shape' ? stKind === 'shape' : k === 'number' || k === 'two' ? stKind === 'number' : k === 'letter' ? stKind === 'kor' || stKind === 'alpha' : true)
  const kinds: MissionKind[] = ok.length ? ok : ['species']
  for (let tries = 0; tries < 6; tries++) {
    const f = pick(fish, rnd)
    const kind = pick(kinds, rnd)
    const m: Mission = kind === 'color' ? { kind, color: f.color }
      : kind === 'shape' ? { kind, shape: f.st.v }
        : kind === 'number' ? { kind, n: f.st.v }
          : kind === 'letter' ? { kind, letter: f.st.v }
            : kind === 'two' ? { kind, color: f.color, n: f.st.v }
              : { kind, sp: f.sp }
    if (!prev || JSON.stringify(prev) !== JSON.stringify(m) || tries === 5) return m
  }
  return null
}
export function matches(f: Fish, m: Mission | null) {
  if (!m) return true
  switch (m.kind) {
    case 'color': return f.color === m.color
    case 'shape': return f.st.kind === 'shape' && f.st.v === m.shape
    case 'number': return f.st.kind === 'number' && f.st.v === m.n
    case 'letter': return (f.st.kind === 'kor' || f.st.kind === 'alpha') && f.st.v === m.letter
    case 'two': return f.color === m.color && f.st.kind === 'number' && f.st.v === m.n
    case 'species': return f.sp === m.sp
  }
}
/** 부탁한 물고기가 바다에 하나도 없으면 (잡혀 가거나 바뀌어서) 하나를 그 조건으로 바꿈 */
export function ensureTarget(sea: Fish[], m: Mission | null, rnd: Rnd): Fish[] {
  if (!m || sea.some((f) => matches(f, m))) return sea
  const i = sea.findIndex((f) => !fishById(f.sp).bigCatch)
  if (i < 0) return sea
  const kind = sea[i].st.kind
  const st: Sticker | undefined = m.kind === 'shape' ? { kind: 'shape', v: m.shape! } : m.kind === 'number' || m.kind === 'two' ? { kind: 'number', v: m.n! } : m.kind === 'letter' ? { kind: /[A-Z]/.test(m.letter!) ? 'alpha' : 'kor', v: m.letter! } : undefined
  let sp = m.sp
  if (!sp && m.color) sp = (FISH.find((d) => !d.bigCatch && d.colors.includes(m.color!) && d.id === sea[i].sp) ?? FISH.find((d) => !d.bigCatch && !d.toy && d.colors.includes(m.color!)))?.id
  const f = makeFish(rnd, kind, { sp: sp ?? sea[i].sp, color: m.color, st })
  return sea.map((x, k) => (k === i ? { ...f, uid: x.uid } : x))
}
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
export function missionText(m: Mission, rnd: Rnd = Math.random) {
  const sp = m.sp ? fishById(m.sp) : null
  const v: Record<string, string> = {
    color: m.color ? colorById(m.color).name : '',
    shape: m.shape ? stickerName({ kind: 'shape', v: m.shape }) : '',
    n: m.n ?? '',
    fish: sp ? josa(sp.name, '을') : '',
    hint: sp?.hint ?? '',
    letter: m.letter ? stickerName({ kind: /[A-Z]/.test(m.letter) ? 'alpha' : 'kor', v: m.letter }) : '',
  }
  return fill(pick(LINES[m.kind], rnd), v)
}
/** 잡은 물고기 이름: 「빨간 복어」 */
export const fishLabel = (f: Fish) => `${colorById(f.color).name} ${fishById(f.sp).name}`

/* ---------- 영어 (영어 마을 「영어 낚시」) ---------- */
/** a / an: 「an orange crab」 */
export const aOrAn = (w: string) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w
/** 「red crab」 */
export const fishLabelEn = (f: Fish) => `${colorById(f.color).en} ${fishById(f.sp).en}`
const EN_LINES: Record<MissionKind, string[]> = {
  color: ['Catch a {color} one!', 'Can you find something {color}?'],
  shape: ['Find the {shape} sticker!', 'Catch the one with a {shape}!'],
  number: ['Find number {n}!', 'Catch number {n}!'],
  species: ['Catch the {fish}!', 'Where is the {fish}?'],
  letter: ['Find the letter {letter}!', 'Catch letter {letter}!'],
  two: ['Catch the {color} number {n}!', 'Find {color} number {n}!'],
}
export function missionTextEn(m: Mission, rnd: Rnd = Math.random, easy = easyEn()) {
  const v: Record<string, string> = {
    color: m.color ? colorById(m.color).en : '',
    shape: m.shape ? DATA.shapes.find((x) => x.id === m.shape)?.en ?? m.shape : '',
    n: m.n ?? '', fish: m.sp ? fishById(m.sp).en : '', letter: m.letter ?? '',
  }
  /* 33번: 쉬운 단계는 낱말 하나 「Red!」「Three!」「Crab!」 */
  if (easy && EN_ONE.includes(m.kind)) { const w = m.kind === 'number' ? NUM_EN[+m.n!] ?? m.n! : m.kind === 'color' ? v.color : v.fish; return w[0].toUpperCase() + w.slice(1) + '!' }
  return fill(pick(EN_LINES[m.kind], rnd), v)
}
/** 쉬운 단계에 나오는 부탁 */
export const EN_ONE: MissionKind[] = ['color', 'number', 'species']
const NUM_EN = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/* ---------- 양동이 놀이 (D-6 ②) ---------- */
export const sizesOf = (list: Fish[]) => new Set(list.map((f) => f.size))
export const colorsOf = (list: Fish[]) => [...new Set(list.map((f) => f.color))]
/** 돌아가며 하나. 할 수 없는 놀이(색이 하나뿐이면 나눠 담기 X, 크기가 세 가지가 아니면 줄 세우기 X)는 건너뜀 */
export function bucketGame(games: BucketGame[], round: number, caught: Fish[]): BucketGame {
  const can = (g: BucketGame) => g === 'count' || ((g === 'sort' || g === 'total') && colorsOf(caught).length >= 2) || (g === 'order' && sizesOf(caught).size >= 3)
  for (let k = 0; k < games.length; k++) {
    const g = games[(round + k) % games.length]
    if (can(g)) return g
  }
  return 'count'
}
/** 나눠 담기 수조: 많이 잡은 색부터 2~3개 */
export function sortTanks(caught: Fish[]) {
  const n = new Map<string, number>()
  for (const f of caught) n.set(f.color, (n.get(f.color) ?? 0) + 1)
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c)
}
/** 줄 세우기: 크기가 다른 세 마리 (작은 → 큰) */
export function orderPick(caught: Fish[]) {
  const out: Fish[] = []
  for (const s of ['s', 'm', 'l'] as Size[]) { const f = caught.find((x) => x.size === s); if (f) out.push(f) }
  return out.length === 3 ? out : null
}

/* ---------- 레벨 (06번과 같은 방식, 저장만 따로) ---------- */
export type LevelRec = { level: number; clean: number; hard: number }
/** 부탁을 힌트 없이 첫 번에 들어준 횟수가 쌓이면 천천히 오르고(6번), 놓친 게 많은 판(4번 넘게)이 두 번 이어지면 내려감 */
export function nextLevel(rec: LevelRec, game: { firstTry: number; misses: number }): LevelRec {
  if (game.misses > 4) {
    const hard = rec.hard + 1
    return hard >= 2 ? { level: Math.max(1, rec.level - 1), clean: 0, hard: 0 } : { ...rec, hard }
  }
  const clean = rec.clean + game.firstTry
  if (clean >= 6) return { level: Math.min(5, rec.level + 1), clean: 0, hard: 0 }
  return { level: rec.level, clean, hard: 0 }
}

/* ---------- 바다 청소 (D-6 ③) ---------- */
/** 한 판에 쓰레기 1~2번: 몇 번째로 잡을 때 쓰레기가 걸릴지 */
export function trashTurns(perRound: number, rnd: Rnd) {
  const n = rnd() < 0.5 ? 1 : 2
  const turns = new Set<number>()
  while (turns.size < Math.min(n, perRound - 1)) turns.add(1 + Math.floor(rnd() * (perRound - 1)))
  return [...turns].sort((a, b) => a - b)
}
