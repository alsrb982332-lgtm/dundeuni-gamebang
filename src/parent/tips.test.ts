import { describe, expect, it } from 'vitest'
import TIPS from './tips.json'
import { SKILL_LIST } from '../shared/learn/engine'

describe('13번 G 부모 한마디', () => {
  it('모든 기술에 「오늘 집에서 이렇게 말해 보세요」 한 줄', () => {
    for (const s of SKILL_LIST) expect((TIPS.tips as Record<string, string>)[s.id], s.id).toBeTruthy()
  })
})
