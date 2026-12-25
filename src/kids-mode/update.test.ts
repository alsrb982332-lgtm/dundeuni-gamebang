import { expect, it } from 'vitest'
import { mayReload } from './update'

it('새로고침은 한 버전에 한 번, 20초 안에는 다시 하지 않음', () => {
  expect(mayReload(null, 'a', 0)).toBe(true)
  expect(mayReload({ to: ['a'], at: 0 }, 'a', 9e9)).toBe(false)
  expect(mayReload({ to: ['a'], at: 1000 }, 'b', 5000)).toBe(false)
  expect(mayReload({ to: ['a'], at: 1000 }, 'b', 30000)).toBe(true)
})
