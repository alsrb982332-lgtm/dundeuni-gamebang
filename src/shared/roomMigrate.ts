import { ROOM, scopeKey, type RoomId } from './room'

/* 18차: 방을 처음 열 때 한 번만 — 예전 기록(방 나누기 전)을 이 방으로 복사 (11번 의뢰서 A-5)
   - 형 방: 예전 게임방 기록 전부 (지금까지 거의 형 모드로 놀았으므로)
   - 동생 방: 이미 아이별로 나뉘어 있던 기록만 (영어 마을·괴물 그림판·낚시·갤러리·공룡 도와주기, 복사본의 .dong. 기록)
   - 원래 키는 지우지 않음 (한 달 뒤 정리 단계에서) · 방에 이미 있는 키는 덮어쓰지 않음
   - dundeuni:rooms:migrated:<방> 에 표시 → 두 번 옮기지 않음
   main.tsx 맨 처음에 불러옴 (저장소들이 값을 읽기 전에) */
export const MIGRATED = (room: RoomId) => 'dundeuni:rooms:migrated:' + room

/** 동생 방으로 가져갈 예전 기록 (아이별 칸이 들어 있는 것) */
export function forDong(key: string) {
  if (/^(trace|blocks|dino)\..*\bdong\b/.test(key)) return true
  return /^dundeuni:(english:progress|english:settings|monster|dohwaji:fishing:dong|dohwaji:gallery:dong|dino:rescue:)/.test(key)
}

export function migrateRooms(room: RoomId | null, storage: Storage) {
  if (!room) return 0
  try {
    if (storage.getItem(MIGRATED(room))) return 0
    const keys: string[] = []
    for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k) keys.push(k) }
    let n = 0
    for (const k of keys) {
      const to = scopeKey(k, room)
      if (to === k) continue /* 기기 공통 · 이미 방 키 · 게임방 것이 아님 */
      if (room === 'dong' && !forDong(k)) continue
      if (storage.getItem(to) != null) continue
      const v = storage.getItem(k)
      if (v != null) { storage.setItem(to, v); n++ }
    }
    storage.setItem(MIGRATED(room), JSON.stringify({ version: 1, at: new Date().toISOString(), n }))
    return n
  } catch { return 0 }
}

if (typeof localStorage !== 'undefined') migrateRooms(ROOM, localStorage)
