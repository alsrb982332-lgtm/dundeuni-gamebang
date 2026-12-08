import { describe, expect, it } from 'vitest'
import { critter } from '../../../../shared/critters'
import { freq, lineMs, parseNotes, RHYMES, rhymeLines, spokenOf, syllableCount } from './rhymes'

describe('영어 동요 (16차)', () => {
  it('소리마디 수 = 음표 수 (모든 줄)', () => {
    for (const r of RHYMES) for (const l of r.lines) expect([r.id, l.text, syllableCount(l.text)]).toEqual([r.id, l.text, parseNotes(l.notes).length])
  })
  it('음표가 모두 소리 높이로 바뀜', () => {
    expect(freq('A4')).toBe(440)
    expect(Math.round(freq('C4'))).toBe(262)
    for (const r of RHYMES) for (const l of r.lines) for (const n of parseNotes(l.notes)) expect(n.f).toBeGreaterThan(150)
  })
  it('읽을 문장에는 「-」 소리마디 표시가 없음', () => {
    for (const r of RHYMES) for (const l of r.lines) expect(spokenOf(l)).not.toMatch(/\w-\w/)
    expect(spokenOf({ text: 'ev-ery-where a moo', notes: '' })).toBe('everywhere a moo')
  })
  it('울음소리 친구가 있음', () => {
    for (const r of RHYMES) for (const l of r.lines) if (l.cry) expect(critter(l.cry)).toBeTruthy()
  })
  it('한 줄 길이·문장 모음', () => {
    expect(lineMs({ text: '', notes: 'C4 C4:2' }, 60)).toBe(3000)
    expect(rhymeLines().length).toBeGreaterThan(50)
    expect(new Set(RHYMES.map((r) => r.id)).size).toBe(RHYMES.length)
  })
})
