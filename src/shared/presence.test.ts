import { describe, expect, it } from 'vitest'
import { inQuietHours } from './presence'
import { freshPlayTime, tick } from '../parent/playtime'

/* 18차 12번: 조용한 시간 (자정을 넘는 구간) · 놀이 시계 */
const at = (h: number, m = 0) => new Date(2026, 11, 27, h, m)
describe('조용한 시간', () => {
  it('밤 10시 ~ 아침 7시 (자정을 넘음)', () => {
    expect(inQuietHours(at(21, 59))).toBe(false)
    expect(inQuietHours(at(22, 0))).toBe(true)
    expect(inQuietHours(at(23, 59))).toBe(true)
    expect(inQuietHours(at(0, 0))).toBe(true)
    expect(inQuietHours(at(3, 0))).toBe(true)
    expect(inQuietHours(at(6, 59))).toBe(true)
    expect(inQuietHours(at(7, 0))).toBe(false)
    expect(inQuietHours(at(14, 0))).toBe(false)
  })
  it('자정을 넘지 않는 구간 · 같은 시각이면 꺼짐', () => {
    expect(inQuietHours(at(13, 30), '13:00', '15:00')).toBe(true)
    expect(inQuietHours(at(15, 0), '13:00', '15:00')).toBe(false)
    expect(inQuietHours(at(3, 0), '07:00', '07:00')).toBe(false)
  })
  it('놀이 시계: 게임 밖에서는 연속 시간이 늘지 않음', () => {
    let p = freshPlayTime('2026-12-27')
    for (let i = 0; i < 10; i++) p = tick(p, at(14, i), false, 60)
    expect(p.streakSec).toBe(0)
    for (let i = 0; i < 10; i++) p = tick(p, at(14, 10 + i), true, 60)
    expect(p.streakSec).toBe(600)
  })
})
