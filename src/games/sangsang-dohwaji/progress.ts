import { createStore, todayKey } from '../../shared/storage'
import { addSticker } from '../../shared/useStickers'
import type { Who } from '../../shared/useProfile'
import { levelOf, WORLDS, type Scene } from './logic'

/* 상상도화지 저장 (이 기기 localStorage)
   - dundeuni:dohwaji                 아이별 완성한 만들기 놀이·발견한 특별한 나라 + 부모 설정 + 오늘 기록
   - dundeuni:dohwaji:gallery:<아이>  아이별 갤러리 (그림 파일이 아니라 장면 JSON — 다시 열어 이어 그리기)
   갤러리는 최대 30장. 넘으면 새 그림을 저장하지 않고 부모 설정에서 정리하도록 안내 (아이가 모르게 지우지 않음) */

export const GAME_ID = 'sangsang-dohwaji'
export type KidKey = 'hyeong' | 'dong' | 'both'
export const kidKey = (who: Who | null): KidKey => (who === 'dong' ? 'dong' : who === 'both' ? 'both' : 'hyeong')

export type DohwajiSettings = {
  quiz: boolean // 찾기·세기 놀이
  habitat: boolean // 동물 사는 곳 반응
  drawersOff: string[]
  off: string[] // 꺼 둔 스티커 id
  level: number // 형 레벨 고정 (0 = 자동)
}
type KidRec = { projects: string[]; specials: string[]; drawn: number }
type Store = { version: 1; kids: Record<KidKey, KidRec>; settings: DohwajiSettings; today: { day: string; stickers: number; drawn: number }; /** 21차 4-2: 든든이 부탁 id → 마지막으로 해낸 날 */ asks?: Record<string, string>; /** 21차 4-3: 다 그린 뒤 놀이 (이야기 만들기 ↔ 찾기·세기, 하루씩 번갈아) */ after?: { day: string; kind: 'tell' | 'quiz' } }
const emptyKid = (): KidRec => ({ projects: [], specials: [], drawn: 0 })

export const dohwajiStore = createStore<Store>('dohwaji', {
  version: 1,
  kids: { hyeong: emptyKid(), dong: emptyKid(), both: emptyKid() },
  settings: { quiz: true, habitat: true, drawersOff: [], off: [], level: 0 },
  today: { day: '', stickers: 0, drawn: 0 },
})
export const setDohwajiSettings = (p: Partial<DohwajiSettings>) => dohwajiStore.set((s) => ({ ...s, settings: { ...s.settings, ...p } }))

export type Picture = { id: string; at: number; day: string; scene: Scene }
export const GALLERY_MAX = 30
const galleries = {
  hyeong: createStore<{ version: 1; list: Picture[] }>('dohwaji:gallery:hyeong', { version: 1, list: [] }),
  dong: createStore<{ version: 1; list: Picture[] }>('dohwaji:gallery:dong', { version: 1, list: [] }),
  both: createStore<{ version: 1; list: Picture[] }>('dohwaji:gallery:both', { version: 1, list: [] }),
}
export const galleryOf = (k: KidKey) => galleries[k]

const kid = (s: Store, k: KidKey) => ({ ...emptyKid(), ...s.kids[k] })
export const levelFor = (k: KidKey) => {
  const s = dohwajiStore.get()
  return levelOf(kid(s, k).projects.length, s.settings.level)
}

/** 그림 저장 (같은 id 면 고쳐 저장 = 이어 그리기). 꽉 차면 false */
export function savePicture(k: KidKey, pic: Picture) {
  const g = galleries[k]
  const has = g.get().list.some((p) => p.id === pic.id)
  if (!has && g.get().list.length >= GALLERY_MAX) return false
  g.set((v) => ({ ...v, list: has ? v.list.map((p) => (p.id === pic.id ? pic : p)) : [...v.list, pic] }))
  return true
}
export const deletePicture = (k: KidKey, id: string) => galleries[k].set((v) => ({ ...v, list: v.list.filter((p) => p.id !== id) }))

const todayOf = (s: Store) => (s.today.day === todayKey() ? s.today : { day: todayKey(), stickers: 0, drawn: 0 })

/** 「다 그렸어!」 — 공통 스티커 1개 (하루 최대 3개). 받았으면 true */
export function finishedDrawing(k: KidKey, who: Who | null) {
  let got = false
  dohwajiStore.set((s) => {
    const t = todayOf(s)
    got = t.stickers < 3
    return { ...s, kids: { ...s.kids, [k]: { ...kid(s, k), drawn: kid(s, k).drawn + 1 } }, today: { ...t, drawn: t.drawn + 1, stickers: t.stickers + (got ? 1 : 0) } }
  })
  if (got) addSticker(GAME_ID, { who, icon: '🖼️' })
  return got
}
export const drawnToday = () => todayOf(dohwajiStore.get()).drawn

/** 만들기 놀이 완성 → 놀이 배지 (처음 한 번) */
export function finishedProject(k: KidKey, id: string, badge: string, who: Who | null) {
  const before = kid(dohwajiStore.get(), k).projects
  if (before.includes(id)) return false
  dohwajiStore.set((s) => ({ ...s, kids: { ...s.kids, [k]: { ...kid(s, k), projects: [...kid(s, k).projects, id] } } }))
  addSticker(GAME_ID, { kind: 'gold', who, icon: '🏅', tag: 'badge:' + badge })
  return true
}

/** 특별한 나라 발견. 6개를 다 찾으면 「상상 탐험가」 배지. 반환: { isNew, explorer } */
export function foundSpecial(k: KidKey, id: string, who: Who | null) {
  const before = kid(dohwajiStore.get(), k).specials
  if (before.includes(id)) return { isNew: false, explorer: false }
  const after = [...before, id]
  dohwajiStore.set((s) => ({ ...s, kids: { ...s.kids, [k]: { ...kid(s, k), specials: after } } }))
  const explorer = WORLDS.specials.every((sp) => after.includes(sp.id))
  if (explorer) addSticker(GAME_ID, { kind: 'gold', who, icon: '🧭', tag: 'badge:상상 탐험가' })
  return { isNew: true, explorer }
}

/** 21차 4-2: 부탁을 해냄 (사흘 안에는 같은 부탁이 안 나옴 · 해낸 것만 영어로) */
export const askDone = (id: string) => dohwajiStore.set((s) => ({ ...s, asks: { ...s.asks, [id]: todayKey() } }))
/** 21차 4-3: 오늘 「다 그렸어!」 뒤에 할 놀이 — 하루씩 번갈아 */
export function afterToday(): 'tell' | 'quiz' {
  const a = dohwajiStore.get().after, day = todayKey()
  if (a?.day === day) return a.kind
  const kind = a?.kind === 'tell' ? 'quiz' : 'tell'
  dohwajiStore.set((s) => ({ ...s, after: { day, kind } }))
  return kind
}

/** 25번 1-4: 영어 이름표 켜고 끄기 (「ABC」 단추, 기본 켬) */
export const abcStore = createStore<{ version: 1; on: boolean }>('dohwaji:abc', { version: 1, on: true })
