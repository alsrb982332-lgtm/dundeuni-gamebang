import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, nameWordsOf, parseNameWords } from './settings'

describe('19차: 이름 쓰기 낱말', () => {
  it('「낱말:누구」 목록 읽기 — 한글만, 모르는 누구는 기타', () => {
    expect(parseNameWords('엄마:mom, 아빠:dad,가나:zzz,abc:dad,')).toEqual([{ w: '엄마', who: 'mom' }, { w: '아빠', who: 'dad' }, { w: '가나', who: 'etc' }])
    expect(parseNameWords(undefined)).toEqual([])
  })
  it('부모가 고친 목록이 있으면 그것, 없으면 기본', () => {
    expect(nameWordsOf({ ...DEFAULT_SETTINGS, nameWords: [{ w: '할머니', who: 'etc' }] })).toEqual([{ w: '할머니', who: 'etc' }])
    expect(nameWordsOf(DEFAULT_SETTINGS).length).toBeGreaterThan(0)
    expect(nameWordsOf({ ...DEFAULT_SETTINGS, nameWords: [{ w: ' ', who: 'etc' }] }).length).toBeGreaterThan(0)
  })
})
