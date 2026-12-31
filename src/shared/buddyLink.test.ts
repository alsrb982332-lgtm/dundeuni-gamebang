import { beforeEach, describe, expect, it } from 'vitest'
import { BUDDY_LOCAL, buddyAddress, buddyUrl } from './buddyLink'
import { settingsStore } from './settings'

describe('내 친구 버디 주소', () => {
  beforeEach(() => settingsStore.patch({ buddyUrl: '' }))
  it('이 기기 자신과 집 사설 연결만 받음', () => {
    expect(buddyAddress('https://pc.tail1a2b.ts.net/')).toBe('https://pc.tail1a2b.ts.net/')
    expect(buddyAddress(' pc.tail1a2b.ts.net ')).toBe('https://pc.tail1a2b.ts.net/')
    expect(buddyAddress('http://localhost:8790')).toBe('http://localhost:8790/')
    for (const x of ['', null, 'https://example.com', 'https://pc.tail1.ts.net.evil.com', 'http://pc.tail1.ts.net', 'https://a:b@pc.tail1.ts.net', 'javascript:alert(1)', 'https://evil.com/?x=.ts.net', 'http://192.168.0.2:8790']) expect(buddyAddress(x)).toBe('')
  })
  it('안 정했거나 이상하면 PC 자기 주소', () => {
    expect(buddyUrl()).toBe(BUDDY_LOCAL)
    settingsStore.patch({ buddyUrl: 'https://example.com' }); expect(buddyUrl()).toBe(BUDDY_LOCAL)
    settingsStore.patch({ buddyUrl: 'https://pc.tail1.ts.net' }); expect(buddyUrl()).toBe('https://pc.tail1.ts.net/')
  })
})
