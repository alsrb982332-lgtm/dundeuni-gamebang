import { describe, expect, it } from 'vitest'
import { enOf } from './spell'
import { WORDS } from '../games/hangul-town/data'
import { BWORDS } from '../games/baby-play/data'
import { BABY_FISH } from '../games/sangsang-dohwaji/baby'
import { PICTURES } from '../games/puzzle/pictures'

describe('그림 카드의 영어 글자', () => {
  it('한글 마을·아기 말놀이·물고기·퍼즐 낱말에 모두 영어가 있음', () => {
    const miss = [...WORDS.map((x) => x.w), ...BWORDS.map((x) => x.w), ...BABY_FISH.map((x) => x.w), ...PICTURES.map((x) => x.name)].filter((w) => !enOf(w))
    expect(miss).toEqual([])
  })
  it('띄어 쓴 이름도 나눔', () => { expect(enOf('안아 줘')).toBe('hug'); expect(enOf('봄 꽃밭')).toBe('spring'); expect(enOf('소방차')).toBe('fire truck') })
})
