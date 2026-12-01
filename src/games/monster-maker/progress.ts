import { createStore, todayKey } from '../../shared/storage'
import { addSticker } from '../../shared/useStickers'
import type { Who } from '../../shared/useProfile'
import { levelOf, newBadges, normalizeId, PARTS, pushMonster, SLOTS, type SentMonster } from './logic'

/* 괴물 그림판 저장
   - dundeuni:monster          아이별 도감·만든 수·따라 만들기 성공 수 + 부모 설정
   - dundeuni:shared:myMonsters 상상도화지로 보낸 괴물 (조합 id + 색, 그림 파일 아님) */

export const GAME_ID = 'monster-maker'

export type KidKey = 'hyeong' | 'dong' | 'both'
export type DexEntry = { color?: string; first: string; times: number }
export type KidRec = { made: number; copyOk: number; dex: Record<string, DexEntry>; fed: number }
const emptyKid = (): KidRec => ({ made: 0, copyOk: 0, dex: {}, fed: 0 })

export type MonsterSettings = {
  off: string[] // 꺼 둔 부품 "head:A"
  dice: boolean // 🎲 뒤죽박죽
  drag: boolean // 형 모드 끌어다 놓기
  prank: boolean // 「방귀」 같은 장난 대사
  level: number // 형 레벨 고정 (0 = 자동)
}
type Store = {
  version: 2
  kids: Record<KidKey, KidRec>
  settings: MonsterSettings
  today: { day: string; ids: { id: string; color?: string }[]; sticker: boolean }
}

/* version 2 (7차, 2026-12-02): 부위 4개 → 6개. 옛 괴물 id 를 새 id 로 옮기고, 없어진 부품 끄기 설정은 버림 */
const migrateDex = (dex: Record<string, DexEntry> = {}) => {
  const out: Record<string, DexEntry> = {}
  for (const [id, e] of Object.entries(dex)) {
    const k = normalizeId(id)
    const o = out[k]
    out[k] = o ? { ...o, times: o.times + e.times, first: o.first < e.first ? o.first : e.first } : e
  }
  return out
}
export const monsterStore = createStore<Store>('monster', {
  version: 2,
  kids: { hyeong: emptyKid(), dong: emptyKid(), both: emptyKid() },
  settings: { off: [], dice: true, drag: true, prank: true, level: 0 },
  today: { day: '', ids: [], sticker: false },
}, (old) => {
  const o = old as Partial<Store>
  const kids: Partial<Store['kids']> = Object.fromEntries(Object.entries(o.kids ?? {}).map(([k, r]) => [k, { ...emptyKid(), ...r, dex: migrateDex(r?.dex) }]))
  const valid = new Set(SLOTS.flatMap((s) => PARTS[s].map((p) => s + ':' + p.id)))
  const out: Partial<Store> = { kids: { ...{ hyeong: emptyKid(), dong: emptyKid(), both: emptyKid() }, ...kids } }
  if (o.settings) out.settings = { ...o.settings, off: (o.settings.off ?? []).filter((x) => valid.has(x)) }
  if (o.today) out.today = { ...o.today, ids: (o.today.ids ?? []).map((m) => ({ ...m, id: normalizeId(m.id) })) }
  return out
})

export const sharedMonsters = createStore<{ version: 2; list: SentMonster[] }>('shared:myMonsters', { version: 2, list: [] },
  (old) => ({ list: ((old.list as SentMonster[] | undefined) ?? []).map((m) => ({ ...m, id: normalizeId(m.id) })) }))

export const kidKey = (who: Who | null): KidKey => (who === 'dong' ? 'dong' : who === 'both' ? 'both' : 'hyeong')
export const kidRec = (k: KidKey) => monsterStore.get().kids[k] ?? emptyKid()
export const hyeongLevel = () => {
  const s = monsterStore.get()
  const r = s.kids.hyeong ?? emptyKid()
  return levelOf(r.made, r.copyOk, s.settings.level)
}

const todayOf = (s: Store) => (s.today.day === todayKey() ? s.today : { day: todayKey(), ids: [], sticker: false })

/** 괴물 1마리 완성 → 도감에 넣음. 새 괴물이면 true, 새로 받은 배지 이름 */
export function recordMonster(k: KidKey, id: string, color?: string) {
  let isNew = false
  let badges: string[] = []
  monsterStore.set((s) => {
    const r = { ...emptyKid(), ...s.kids[k] }
    const before = Object.keys(r.dex).length
    const old = r.dex[id]
    isNew = !old
    const dex = { ...r.dex, [id]: { first: old?.first ?? todayKey(), times: (old?.times ?? 0) + 1, ...(color ? { color } : old?.color ? { color: old.color } : {}) } }
    badges = newBadges(before, Object.keys(dex).length).map((b) => b.name)
    const t = todayOf(s)
    return { ...s, kids: { ...s.kids, [k]: { ...r, made: r.made + 1, dex } }, today: { ...t, ids: [...t.ids, { id, color }].slice(-12) } }
  })
  for (const b of badges) addSticker(GAME_ID, { kind: 'gold', who: k, icon: '👾', tag: 'badge:' + b })
  return { isNew, badges }
}

export function recordCopyOk(k: KidKey) {
  monsterStore.set((s) => ({ ...s, kids: { ...s.kids, [k]: { ...emptyKid(), ...s.kids[k], copyOk: (s.kids[k]?.copyOk ?? 0) + 1 } } }))
}
export function recordFeed(k: KidKey) {
  monsterStore.set((s) => ({ ...s, kids: { ...s.kids, [k]: { ...emptyKid(), ...s.kids[k], fed: (s.kids[k]?.fed ?? 0) + 1 } } }))
}

/** 오늘 만든 괴물 (오늘은 여기까지 화면) */
export const todayMonsters = () => todayOf(monsterStore.get()).ids

/** 한 번 놀 때 공통 스티커 1개 (괴물을 1마리 이상 만들었을 때, 하루 한 번) */
export function finishSticker(who: Who | null) {
  const s = monsterStore.get()
  const t = todayOf(s)
  if (!t.ids.length || t.sticker) return false
  addSticker(GAME_ID, { who, icon: '👾' })
  monsterStore.set((v) => ({ ...v, today: { ...todayOf(v), sticker: true } }))
  return true
}

export function sendToCanvas(id: string, color?: string) {
  sharedMonsters.set((v) => ({ ...v, list: pushMonster(v.list, { id, color, at: Date.now() }) }))
}

export const setMonsterSettings = (p: Partial<MonsterSettings>) => monsterStore.set((s) => ({ ...s, settings: { ...s.settings, ...p } }))
