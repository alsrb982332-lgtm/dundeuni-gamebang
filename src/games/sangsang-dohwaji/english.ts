import { stickerById, SIZES, type Placed, type Scene } from './logic'
import { article, enOf, NUM_EN, plural } from './words'
export { article, cap, EN, enOf, NUM_EN, plural } from './words'

/* 23차 (형 방 수정의뢰서 요청 11): 상상도화지 영어 — 내 그림 이야기 · 영어 미션. 낱말 표는 words.ts */
const NUM_KO = ['', '한', '두', '세', '네', '다섯']

/** 내 그림 이야기: 「I see a cat.」 (서로 다른 그림 4개까지) */
export function storyLines(sc: Scene): string[] {
  const seen: string[] = []
  for (const p of [...sc.stickers].sort((a, b) => a.u - b.u)) {
    const w = enOf(p.id)
    if (w && !seen.includes(w) && !stickerById(p.id)?.hidden) seen.push(w)
    if (seen.length >= 4) break
  }
  return seen.map((w) => `I see ${article(w)}.`)
}

/* ---------- 영어 미션: 위치(on · under · next to)와 수 ---------- */
export type Rel = 'under' | 'on' | 'next to'
export type Mission = { m: string; a?: string; r?: Rel; n?: number }
export const MISSIONS: Mission[] = [
  { m: 'cat', a: 'tree', r: 'under' }, { m: 'dog', a: 'house', r: 'next to' }, { m: 'rabbit', a: 'flower', r: 'next to' }, { m: 'boat', a: 'bridge', r: 'under' },
  { m: 'car', a: 'bridge', r: 'on' }, { m: 'bird', a: 'cloud', r: 'under' }, { m: 'cow', a: 'barn', r: 'next to' }, { m: 'monkey', a: 'tree', r: 'next to' },
  { m: 'pig', a: 'mushroom', r: 'next to' }, { m: 'kid-a', a: 'slide', r: 'next to' }, { m: 'duck', a: 'rock', r: 'on' }, { m: 'panda', a: 'tree', r: 'under' },
  { m: 'duck', n: 2 }, { m: 'flower', n: 3 }, { m: 'fish', n: 2 }, { m: 'tree', n: 3 }, { m: 'chicken', n: 2 }, { m: 'cloud', n: 2 },
]
const REL_KO: Record<Rel, string> = { under: '아래', on: '위', 'next to': '옆' }
export const REL_ICON: Record<Rel, string> = { under: '⬇️', on: '⬆️', 'next to': '↔️' }
export function missionEn(ms: Mission) {
  const m = enOf(ms.m)
  if (ms.n) return `Put ${NUM_EN[ms.n]} ${plural(m)} in the picture.`
  return `Put the ${m} ${ms.r} the ${enOf(ms.a!)}.`
}
export function missionKo(ms: Mission, name: (id: string) => string, josa: (w: string, j: string) => string) {
  const d = stickerById(ms.m)
  if (ms.n) return `${name(ms.m)} ${NUM_KO[ms.n]} ${josa(d?.counter ?? '개', '을')} 놓아 줘!`
  return `${josa(name(ms.m), '을')} ${name(ms.a!)} ${REL_KO[ms.r!]}에 놓아 줘!`
}
const hOf = (p: Placed) => (stickerById(p.id)?.h ?? 150) * SIZES[p.s]
/** 미션을 이뤘나 (스티커의 y 는 발 밑) */
export function missionDone(ms: Mission, sc: Scene): boolean {
  const movers = sc.stickers.filter((s) => s.id === ms.m)
  if (ms.n) return movers.length >= ms.n
  const anchors = sc.stickers.filter((s) => s.id === ms.a)
  return movers.some((m) => anchors.some((a) => {
    const dx = Math.abs(m.x - a.x), ah = hOf(a)
    if (ms.r === 'next to') return Math.abs(m.y - a.y) < 140 && dx > 60 && dx < 380
    if (ms.r === 'under') return dx < Math.max(170, ah * 0.6) && m.y > a.y - ah * 0.35 && m.y < a.y + 220
    return dx < 160 && Math.abs(m.y - (a.y - ah * 0.75)) < 120 /* on: 발이 그 위쪽에 */
  }))
}
