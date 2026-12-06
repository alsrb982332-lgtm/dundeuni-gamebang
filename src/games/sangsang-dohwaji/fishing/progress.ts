import { createStore, todayKey } from '../../../shared/storage'
import { addSticker } from '../../../shared/useStickers'
import type { Who } from '../../../shared/useProfile'
import { GAME_ID, type KidKey } from '../progress'
import { ALL_ON, FISH, nextLevel, type MissionsOn } from './logic'

/* 풍덩 낚시 저장 (이 기기 localStorage) — 앱개선 D
   - dundeuni:dohwaji:fishing          부모 설정 + 오늘 받은 스티커
   - dundeuni:dohwaji:fishing:<아이>   아이별 내 수족관(만난 친구)·레벨·치운 쓰레기·배지·기록 (동생이 놀아도 형 기록은 그대로) */

export type FishingSettings = { on: boolean; missions: MissionsOn; clean: boolean; vibrate: boolean; english: boolean; level: number }
type Shared = { version: 1; settings: FishingSettings; today: { day: string; stickers: number } }
export const fishingStore = createStore<Shared>('dohwaji:fishing', {
  version: 1,
  settings: { on: true, missions: { color: true, shape: true, number: true, letter: true }, clean: true, vibrate: true, english: true, level: 0 },
  today: { day: '', stickers: 0 },
})
export const fishingSettings = (): FishingSettings => ({ ...fishingStore.get().settings, missions: { ...ALL_ON, ...(fishingStore.get().settings.missions as Partial<MissionsOn>) } })
export const setFishingSettings = (p: Partial<FishingSettings>) => fishingStore.set((s) => ({ ...s, settings: { ...fishingSettings(), ...p } }))

export type KidFishing = {
  version: 1
  seen: string[] /* 내 수족관 (만난 친구 id) */
  level: number; clean: number; hard: number
  trash: number /* 치운 쓰레기 */
  badges: string[]
  plays: number; missions: number; firstTry: number /* 기록: 판 수, 부탁 수, 첫 번에 들어준 수 */
}
const emptyKid = (): KidFishing => ({ version: 1, seen: [], level: 1, clean: 0, hard: 0, trash: 0, badges: [], plays: 0, missions: 0, firstTry: 0 })
const kids = {
  hyeong: createStore<KidFishing>('dohwaji:fishing:hyeong', emptyKid()),
  dong: createStore<KidFishing>('dohwaji:fishing:dong', emptyKid()),
  both: createStore<KidFishing>('dohwaji:fishing:both', emptyKid()),
}
export const kidFishing = (k: KidKey) => kids[k]
export const fishLevel = (k: KidKey) => fishingSettings().level || kids[k].get().level

/** 처음 만난 친구면 true (내 수족관에 들어감) */
export function meetFish(k: KidKey, sp: string) {
  if (kids[k].get().seen.includes(sp)) return false
  kids[k].set((r) => ({ ...r, seen: [...r.seen, sp] }))
  return true
}
/** 내 수족관 친구 (상상도화지 「내 물고기」 서랍) — 지금 노는 아이 것 */
export const seenFish = (k: KidKey) => kids[k].get().seen

export type RoundResult = { caught: number; trash: number; missions: number; firstTry: number; misses: number }
/** 한 판 끝: 레벨·기록·배지·공통 스티커(하루 3개). 받은 배지 이름 목록을 돌려줌 */
export function finishRound(k: KidKey, who: Who | null, r: RoundResult) {
  const badges: string[] = []
  kids[k].set((v) => {
    const lv = nextLevel({ level: v.level, clean: v.clean, hard: v.hard }, { firstTry: r.firstTry, misses: r.misses })
    const trash = v.trash + r.trash
    const got = [...v.badges]
    if (!got.includes('꼬마 어부') && FISH.every((f) => v.seen.includes(f.id))) { got.push('꼬마 어부'); badges.push('꼬마 어부') }
    if (!got.includes('바다 지킴이') && trash >= 10) { got.push('바다 지킴이'); badges.push('바다 지킴이') }
    return { ...v, ...lv, trash, badges: got, plays: v.plays + 1, missions: v.missions + r.missions, firstTry: v.firstTry + r.firstTry }
  })
  for (const b of badges) addSticker(GAME_ID, { kind: 'gold', who, icon: b === '꼬마 어부' ? '🎣' : '🌊', tag: 'badge:' + b })
  let sticker = false
  fishingStore.set((s) => {
    const t = s.today.day === todayKey() ? s.today : { day: todayKey(), stickers: 0 }
    sticker = t.stickers < 3
    return { ...s, today: { ...t, stickers: t.stickers + (sticker ? 1 : 0) } }
  })
  if (sticker) addSticker(GAME_ID, { who, icon: '🎣' })
  return { badges, sticker }
}
