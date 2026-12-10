import { describe, expect, it } from 'vitest'
import { scopeKey } from './room'
import { migrateRooms, MIGRATED } from './roomMigrate'

/* 18차: 형제별 방 — 저장 키 나누기 · 처음 한 번 옮기기 */
class Mem implements Storage {
  m = new Map<string, string>()
  get length() { return this.m.size }
  key(i: number) { return [...this.m.keys()][i] ?? null }
  getItem(k: string) { return this.m.get(k) ?? null }
  setItem(k: string, v: string) { this.m.set(k, String(v)) }
  removeItem(k: string) { this.m.delete(k) }
  clear() { this.m.clear() }
}
const old = () => {
  const s = new Mem()
  s.setItem('dundeuni:stickers', '{"version":1,"list":[1]}')
  s.setItem('dundeuni:settings', '{"version":1,"names":{"hyeong":"","dong":""}}')
  s.setItem('dundeuni:english:progress', '{"version":3}')
  s.setItem('dundeuni:dohwaji:fishing:dong', '{"version":1}')
  s.setItem('trace.hyeong.stars', '5')
  s.setItem('trace.dong.stars', '2')
  s.setItem('dino.museum', '[1]')
  s.setItem('other-app', 'x')
  return s
}

describe('방 키 (scopeKey)', () => {
  it('방별 기록은 방 키, 기기 공통·이미 방 키·남의 키는 그대로', () => {
    expect(scopeKey('dundeuni:stickers', 'hyeong')).toBe('dundeuni:hyeong:stickers')
    expect(scopeKey('dundeuni:stickers', 'dong')).toBe('dundeuni:dong:stickers')
    expect(scopeKey('dundeuni:settings', 'dong')).toBe('dundeuni:settings')
    expect(scopeKey('dundeuni:fx', 'dong')).toBe('dundeuni:fx')
    expect(scopeKey('dundeuni:hyeong:stickers', 'hyeong')).toBe('dundeuni:hyeong:stickers')
    expect(scopeKey('dino.museum', 'dong')).toBe('dong.dino.museum')
    expect(scopeKey('trace.hyeong.stars', 'hyeong')).toBe('hyeong.trace.hyeong.stars')
    expect(scopeKey('other-app', 'hyeong')).toBe('other-app')
    expect(scopeKey('dundeuni:stickers', null)).toBe('dundeuni:stickers')
  })
})

describe('처음 한 번 옮기기 (migrateRooms)', () => {
  it('형 방: 예전 기록 전부 복사, 원래 키는 남김, 기기 공통은 복사 안 함', () => {
    const s = old()
    migrateRooms('hyeong', s)
    expect(s.getItem('dundeuni:hyeong:stickers')).toBe('{"version":1,"list":[1]}')
    expect(s.getItem('hyeong.trace.hyeong.stars')).toBe('5')
    expect(s.getItem('hyeong.dino.museum')).toBe('[1]')
    expect(s.getItem('dundeuni:stickers')).toBe('{"version":1,"list":[1]}')
    expect(s.getItem('dundeuni:hyeong:settings')).toBeNull()
    expect(s.getItem(MIGRATED('hyeong'))).toBeTruthy()
  })
  it('동생 방: 아이별로 나뉜 기록만 (스티커·형 기록은 안 가져옴)', () => {
    const s = old()
    migrateRooms('dong', s)
    expect(s.getItem('dundeuni:dong:stickers')).toBeNull()
    expect(s.getItem('dong.trace.hyeong.stars')).toBeNull()
    expect(s.getItem('dong.dino.museum')).toBeNull()
    expect(s.getItem('dong.trace.dong.stars')).toBe('2')
    expect(s.getItem('dundeuni:dong:english:progress')).toBe('{"version":3}')
    expect(s.getItem('dundeuni:dong:dohwaji:fishing:dong')).toBe('{"version":1}')
  })
  it('두 번 옮기지 않음 — 방에서 바뀐 기록을 예전 기록으로 덮지 않음', () => {
    const s = old()
    expect(migrateRooms('hyeong', s)).toBeGreaterThan(0)
    s.setItem('dundeuni:hyeong:stickers', '{"version":1,"list":[1,2,3]}')
    s.setItem('dundeuni:stickers', '{"version":1,"list":[9]}')
    expect(migrateRooms('hyeong', s)).toBe(0)
    expect(s.getItem('dundeuni:hyeong:stickers')).toBe('{"version":1,"list":[1,2,3]}')
  })
  it('두 방의 기록이 섞이지 않음', () => {
    const s = old()
    migrateRooms('hyeong', s); migrateRooms('dong', s)
    s.setItem(scopeKey('dundeuni:stickers', 'dong'), '{"version":1,"list":["d"]}')
    expect(s.getItem('dundeuni:hyeong:stickers')).toBe('{"version":1,"list":[1]}')
  })
})

describe('18차-B: 부르는 말', () => {
  it('받침 있으면 「아」, 없으면 「야」', async () => {
    const { callName } = await import('./settings')
    expect(callName('형')).toBe('형아')
    expect(callName('동생')).toBe('동생아')
    expect(callName('바다')).toBe('바다야')
    expect(callName('Sam')).toBe('Sam')
  })
})
