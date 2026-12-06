import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { countAloud, countPhrase, countWord, english, NATIVE_COUNT, sino } from './numerals'

describe('수 읽기 (앱개선 B)', () => {
  it('단위와 고유어 관형사', () => {
    expect(countPhrase('자동차', 3, '대')).toBe('자동차 세 대')
    expect(countPhrase('오리', 2, '마리')).toBe('오리 두 마리')
    expect(countPhrase('딸기', 1, '개')).toBe('딸기 한 개')
    expect(countPhrase('사과', 4, '개')).toBe('사과 네 개')
    expect(countPhrase('꽃', 6, '송이')).toBe('꽃 여섯 송이')
    expect(countPhrase('빈 접시', 0, '')).toBe('빈 접시')
    expect(countWord(12, '개')).toBe('12 개')
  })
  it('한자어·고유어·영어', () => {
    expect([sino(3), countAloud(3), english(3)]).toEqual(['삼', '셋', 'three'])
    expect(sino(10)).toBe('십')
    expect(sino(25)).toBe('이십오')
    expect(countAloud(10)).toBe('열')
  })
})

/* numbers.json 에 세트를 더 넣어도 틀린 데이터가 들어가지 않게 */
type Set_ = { item: string; name: string; counter: string; emoji?: string; draw?: string; with?: string; colors?: string[]; fact?: string }
const data = JSON.parse(readFileSync('public/legacy/trace/numbers.json', 'utf8')) as { numbers: { digit: number; read: { sino: string; native: string; en: string }; sets: Set_[] }[] }
const DRAWS = ['wheel', 'leg', 'tentacle', 'finger', 'color', 'pin']
describe('숫자 친구 카드 데이터 (public/legacy/trace/numbers.json)', () => {
  it('1~10 이 모두 있고 읽기가 맞음', () => {
    for (let n = 1; n <= 10; n++) {
      const d = data.numbers.find((x) => x.digit === n)
      expect(d, String(n)).toBeTruthy()
      expect(d!.read).toEqual({ sino: sino(n), native: NATIVE_COUNT[n], en: english(n) })
    }
  })
  it('세트마다 이름·단위·그림이 있음', () => {
    for (const d of data.numbers) {
      expect(d.sets.length).toBeGreaterThan(0)
      for (const s of d.sets) {
        expect(s.name && s.item, JSON.stringify(s)).toBeTruthy()
        if (d.digit > 0) {
          expect(s.counter, s.item).toBeTruthy()
          expect(!!s.emoji || DRAWS.includes(s.draw ?? ''), s.item).toBe(true)
        }
        if (s.draw === 'color') expect(s.colors?.length).toBe(d.digit)
      }
    }
  })
})
