import { afterEach, describe, expect, it, vi } from 'vitest'

/* 2027-01-02: 소리 모두 받기 — 받은 것은 건너뛰고 이어서, 통신이 잠깐 안 되어도 끝까지 */
const files = Array.from({ length: 60 }, (_, k) => k.toString(16).padStart(16, '0'))
function setup(bad: (u: string, n: number) => boolean) {
  const box = new Map<string, unknown>(), seen = new Map<string, number>(), ls = new Map<string, string>()
  const c = { keys: async () => [...box.keys()].map((url) => ({ url: 'https://x' + url })), put: async (u: string, r: unknown) => { box.set(u, r) }, match: async (u: string) => box.get(u), delete: async (u: string) => box.delete(u) }
  const caches = { open: async () => c }
  vi.stubGlobal('caches', caches); vi.stubGlobal('window', { caches }); vi.stubGlobal('location', { hash: '#/parent' }); vi.stubGlobal('navigator', { onLine: true })
  vi.stubGlobal('document', { hidden: false, visibilityState: 'visible', addEventListener: () => {} })
  vi.stubGlobal('localStorage', { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => void ls.set(k, v), removeItem: (k: string) => void ls.delete(k) })
  vi.stubGlobal('fetch', async (u: string) => {
    if (u.endsWith('names.txt')) return { ok: true, text: async () => files.join('') }
    if (!u.includes('.mp3')) return { ok: false, status: 404 }
    const n = (seen.get(u) ?? 0) + 1; seen.set(u, n)
    if (bad(u, n)) throw new TypeError('network')
    return { ok: true, blob: async () => new Blob(['x']) }
  })
  return { box, seen, ls }
}
const quick = () => new Promise<void>((r) => setTimeout(r, 0))
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

describe('소리 모두 받기', () => {
  it('이미 받은 것은 다시 받지 않고 그만큼에서 시작', async () => {
    const m = await import('./voiceCache'), t = setup(() => false)
    for (const f of files.slice(0, 20)) t.box.set('/audio/tts/' + f + '.mp3', 1)
    const first: number[] = []; m.onGet((s) => { if (s.total) first.push(s.done) })
    await m.startGet(quick)
    expect(first[0]).toBe(20); expect(t.seen.size).toBe(40); expect(t.box.size).toBe(60); expect(t.ls.size).toBe(0)
  })
  it('두 번 실패해도 다시 시도해 끝까지', async () => {
    const m = await import('./voiceCache'), t = setup((_, n) => n < 3)
    await m.startGet(quick)
    expect(t.box.size).toBe(60); expect(m.getState()).toMatchObject({ on: false, fail: 0, done: 60 })
  })
  it('끝내 못 받은 것이 있으면 다음에 이어 받게 표시를 남김', async () => {
    const m = await import('./voiceCache'), t = setup((u) => u.includes(files[3]))
    await m.startGet(quick)
    expect(t.box.size).toBe(59); expect(m.getState().fail).toBe(1); expect(t.ls.get('dundeuni:voiceGet')).toBe('1')
  })
})
