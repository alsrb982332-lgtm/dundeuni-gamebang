import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { sha1hex } from './sha1'

describe('14차 A-1 sha1 (목소리 파일 이름 계산)', () => {
  it('node crypto 와 같음 (한글·영어·그림 글자)', () => {
    for (const s of ['t:ko:안녕! 나랑 놀자.', 't:en:Find the bear!', 't:ko~low:크아앙!', '', 'a'.repeat(200), '🦖 공룡'])
      expect(sha1hex(s)).toBe(createHash('sha1').update(s).digest('hex'))
  })
})
