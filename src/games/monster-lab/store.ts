import { createStore, todayKey } from '../../shared/storage'
import { monsterStore, sharedMonsters } from '../monster-maker/progress'
import { monsterInfo, parseId, pushMonster } from '../monster-maker/logic'
import { isBabyRoom, ROOM } from '../../shared/room'
import { BABY_SLOTS, babyOwned } from './baby'
import { nowLimit } from './offline'
import { autoName, FIRST, fromOld, isRecipeId, ownedOf, parseRecipe, PARTS, recipeId, SLOTS, starterOf, type Owned, type Recipe, type Slot } from './recipe'

/* 형 방 괴물 연구소 저장 (dundeuni:hyeong:monsterlab)
   - got: 선물로 받은 부품 / 섞어서 만든 색  · album: 내 괴물들 (최근 60, 하트·옮겨 온 괴물은 남김)
   - 옛 기록(dundeuni:hyeong:monster)은 읽기만 하고 그대로 둠 */
export type Mon = { id: string; r: Recipe; name: string; at: number; day: string; heart?: boolean; old?: string }
type Store = {
  version: 1
  got: Partial<Record<Slot, string[]>>
  /** 부모 설정 「부품 모두 열기」 */
  all: boolean
  album: Mon[]
  moved: boolean
  rounds: number
  orders: number
  /** 만든 뒤 놀이 차례 (하루 안에 여러 판이면 다음 것) */
  act: { day: string; n: number }
}
export const labStore = createStore<Store>('monsterlab', { version: 1, got: {}, all: false, album: [], moved: false, rounds: 0, orders: 0, act: { day: '', n: 0 } })
export const ALBUM_MAX = 60

/** 가진 부품. 인터넷이 없으면 그중 받아 둔 그림이 있는 것만 (받아 둔 것과 겹치는 게 모자라면 받아 둔 것 그대로) */
export function owned(s = labStore.get()): Owned {
  const o = isBabyRoom() ? babyOwned(s.got, s.all) : ownedOf(s.got, s.all), lim = nowLimit()
  if (!lim) return o
  return Object.fromEntries(SLOTS.map((k) => { const x = o[k].filter((id) => lim[k].includes(id)); return [k, x.length >= (k === 'color' ? 1 : 2) ? x : lim[k]] })) as Owned
}
export function gain(slot: Slot, id: string) {
  labStore.set((s) => ({ ...s, got: { ...s.got, [slot]: [...new Set([...(s.got[slot] ?? []), id])] } }))
}
/** 선물 상자: 아직 없는 부품 하나 (부위가 골고루) */
export function pickGift(o: Owned = isBabyRoom() ? babyOwned(labStore.get().got, labStore.get().all) : ownedOf(labStore.get().got, labStore.get().all), rnd: () => number = Math.random): { slot: Slot; id: string } | null {
  const lim = nowLimit()
  const left = (isBabyRoom() ? BABY_SLOTS : SLOTS).filter((s) => s !== 'color').map((s) => ({ s, ids: PARTS[s].map((p) => p.id).filter((id) => !o[s].includes(id) && (!lim || lim[s].includes(id))) })).filter((x) => x.ids.length)
  if (!left.length) return null
  const most = Math.min(...left.map((x) => o[x.s].length - starterOf(x.s).length))
  const pool = left.filter((x) => o[x.s].length - starterOf(x.s).length === most)
  const x = pool[Math.floor(rnd() * pool.length)]
  return { slot: x.s, id: x.ids[Math.floor(rnd() * x.ids.length)] }
}

/** 60마리를 넘으면 오래된 것부터 — 하트·옮겨 온 괴물은 남김 */
export function trimAlbum(a: Mon[]): Mon[] {
  let over = a.filter((m) => !m.old).length - ALBUM_MAX
  if (over <= 0) return a
  return a.filter((m) => { if (over > 0 && !m.old && !m.heart) { over--; return false } return true })
}
export function addMonster(r: Recipe, name = autoName(r)): Mon {
  const at = Date.now()
  const m: Mon = { id: at.toString(36) + Math.floor(Math.random() * 1296).toString(36), r, name, at, day: todayKey() }
  labStore.set((s) => ({ ...s, album: trimAlbum([...s.album, m]) }))
  return m
}
export const renameMonster = (id: string, name: string) => labStore.set((s) => ({ ...s, album: s.album.map((m) => (m.id === id ? { ...m, name } : m)) }))
export const toggleHeart = (id: string) => labStore.set((s) => ({ ...s, album: s.album.map((m) => (m.id === id ? { ...m, heart: !m.heart } : m)) }))

/* ---------- 옛 도감 옮기기 (한 번만, 옛 기록은 그대로 둠) ---------- */
export function moveOldDex() {
  if (labStore.get().moved) return
  const k = monsterStore.get().kids
  const out: Mon[] = []
  const seen = new Set<string>()
  for (const dex of ROOM === 'dong' ? [k.dong?.dex, k.both?.dex] : [k.hyeong?.dex, k.both?.dex]) for (const [id, e] of Object.entries(dex ?? {})) {
    const p = parseId(id)
    if (!p || seen.has(id)) continue
    seen.add(id)
    const at = new Date((e.first || '2026-12-01') + 'T12:00:00').getTime() || 0
    out.push({ id: 'old-' + id, r: fromOld(p, e.color), name: monsterInfo(id).name, at, day: e.first, old: id })
  }
  out.sort((a, b) => a.at - b.at)
  labStore.set((s) => ({ ...s, moved: true, album: [...out, ...s.album] }))
}
/** 가장 최근에 만든 괴물 (놀이 첫 화면·축하·댄스파티). 없으면 null */
export function latest(): Mon | null {
  moveOldDex()
  return labStore.get().album.at(-1) ?? null
}
export const lastRecipe = (): Recipe => latest()?.r ?? FIRST

/* ---------- 상상도화지 「내 괴물」 ---------- */
export const sendMonster = (m: Mon) => sharedMonsters.set((v) => ({ ...v, list: pushMonster(v.list, { id: recipeId(m.r), at: Date.now() }) }))
/** 21차 1-5: 「도화지에 데려가기」 — 도화지를 열면 가운데에 서서 자기소개 (한 번 쓰고 비움) */
export const bring = { id: '' }
export const takeToCanvas = (m: Mon) => { sendMonster(m); bring.id = recipeId(m.r) }
/** 도화지 「내 괴물」: 만든 괴물 모두 저절로 — 하트, 최근 순으로 max 마리 + 예전에 보낸 괴물 */
export function canvasMonsters(max: number, album = labStore.get().album, sent = sharedMonsters.get().list): { id: string; at: number }[] {
  const old = sent.flatMap((m) => { const r = recipeOfSent(m.id, m.color); return r ? [{ id: recipeId(r), at: m.at, heart: false }] : [] })
  const all = [...album.map((m) => ({ id: recipeId(m.r), at: m.at, heart: !!m.heart })), ...old].sort((a, b) => +b.heart - +a.heart || b.at - a.at).filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i)
  const ids = new Set(old.map((m) => m.id))
  return all.filter((m, i) => i < max || ids.has(m.id)).map(({ id, at }) => ({ id, at }))
}
/** 상상도화지에 보낸 괴물의 레시피 (옛 id 도 새 모습으로) */
export function recipeOfSent(id: string, color?: string): Recipe | null {
  if (isRecipeId(id)) return parseRecipe(id)
  const p = parseId(id)
  return p ? fromOld(p, color) : null
}
/** 이름: 앨범에 옮겨 온 이름이 있으면 그 이름(목소리 있음), 아니면 「파란 괴물」 */
export const sentName = (id: string): string => {
  if (!isRecipeId(id)) return monsterInfo(id).name
  const o = labStore.get().album.find((m) => m.old && recipeId(m.r) === id)
  if (o) return o.name
  const r = parseRecipe(id)
  return r ? PARTS.color.find((c) => c.id === r.color)!.adj + ' 괴물' : '괴물'
}
