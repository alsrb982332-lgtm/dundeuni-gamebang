import { beforeEach, describe, expect, it } from 'vitest'
import { bedStep, bedText } from './bedtime'
import { ilgiOn, settingsStore } from '../shared/settings'
import { firstToday } from '../shared/onceToday'
import { bedSoon } from '../shared/mission'
import { ilgiStore } from '../games/maeum-ilgi/store'

/* 23번 의뢰서 3장 */
beforeEach(() => { localStorage.clear(); settingsStore.reload() })
const CFG = { weekday: '20:30', weekend: '21:00' }
const at = (hm: string, day = 30) => new Date(`2026-12-${day}T${hm}:00`) /* 30일 = 수요일 */
describe('잘 시간', () => {
  it('10분 전 · 3분 전 · 잘 시간(1시간 반까지) · 주말은 따로', () => {
    expect(['20:19', '20:20', '20:26', '20:27', '20:29', '20:30', '21:59', '22:00'].map((h) => bedStep(at(h), CFG))).toEqual([null, 'bt10', 'bt10', 'bt3', 'bt3', 'bt0', 'bt0', null])
    expect(bedStep(at('20:30', 27), CFG)).toBe(null); expect(bedStep(at('21:00', 27), CFG)).toBe('bt0')
  })
  it('마음일기가 쉬면 마음일기를 말하지 않음, 켜면 예전 말', () => {
    for (const s of ['bt10', 'bt3', 'bt0'] as const) { expect(bedText(s, false)).not.toMatch(/마음이/); expect(bedText(s, true)).toMatch(/마음이/) }
    expect(bedText('bt10', false)).toBe(bedText('bt3', false))
    expect(bedText('bt0', false)).toBe('이제 잘 시간이야. 잘 자, 내일 또 놀자!')
  })
  it('하루 한 번만', () => { expect(firstToday('bed:bt0')).toBe(true); expect(firstToday('bed:bt0')).toBe(false) })
  it('잘 시간 뒤 쓰기 미션을 안 내는 것은 마음일기와 상관없음', () => {
    ilgiStore.patch({ cfg: { ...ilgiStore.get().cfg, bedOn: true, ...CFG } })
    expect(ilgiOn()).toBe(false); expect(bedSoon(at('20:25'))).toBe(true); expect(bedSoon(at('19:00'))).toBe(false)
  })
})
describe('마음일기 보이기', () => {
  it('처음은 꺼짐, 켜고 끄기 · 다른 설정은 그대로 · 기기 칸에는 안 남음', () => {
    expect(ilgiOn()).toBe(false)
    settingsStore.patch({ volume: 0.5 }); expect(ilgiOn()).toBe(false)
    settingsStore.patch({ ilgiShow: true }); expect(ilgiOn()).toBe(true)
    expect(JSON.parse(localStorage.getItem(settingsStore.key)!).ilgiShow).toBeUndefined()
    settingsStore.reload(); expect(ilgiOn()).toBe(true); expect(settingsStore.get().volume).toBe(0.5)
    settingsStore.patch({ ilgiShow: false }); expect(ilgiOn()).toBe(false)
  })
})
