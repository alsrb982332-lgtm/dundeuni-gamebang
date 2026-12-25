import { beforeAll, describe, expect, it, vi } from 'vitest'

/* 13번 A-2 완료 기준: 새 날짜로 열면 이름 쓰기 · 3번 쓰면 메인 · 10분 뒤 미션 · 3개 마치면 돌아감 · 2번 쓰고 껐다 켜면 1번만 남음 */
vi.mock('./room', async (orig) => ({ ...(await orig<typeof import('./room')>()), ROOM: 'hyeong' }))

let M: typeof import('./mission')
let S: typeof import('./settings')
beforeAll(async () => {
  S = await import('./settings')
  M = await import('./mission')
  S.settingsStore.patch({ writeFirst: true, writeGoal: 3, writeEveryMin: 10, missionName: 3, gamesOff: [] })
})
const D = (s: string) => new Date(s)

describe('쓰기 미션 (13번 A-2)', () => {
  it('새 날짜로 열면 이름 쓰기 3번이 남음', () => {
    expect(M.nameLeft(D('2026-12-26T09:00:00'))).toBe(3)
  })
  it('2번 쓰고 껐다 켜면 1번만 남음 (저장된 값으로)', () => {
    const now = D('2026-12-26T09:01:00')
    M.startName(now)
    M.missionStep(now); M.missionStep(now)
    const saved = JSON.parse(localStorage.getItem(M.missionStore.key)!)
    expect(saved.nameDone).toBe(2)
    expect(M.nameLeft(now)).toBe(1)
    M.startName(now)
    expect(M.missionStore.get().cur?.done).toBe(2)
    expect(M.missionStore.get().cur?.items[2].hint).toBe(2) /* 3번째 = 흐린 글자만 */
    const r = M.missionStep(now)
    expect(r?.finished).toBe(true)
    expect(M.nameLeft(now)).toBe(0)
  })
  it('다른 놀이 10분 → 미션 차례 → 3개 마치면 끝 (한글 → 숫자 → 영어 차례)', () => {
    const t0 = D('2026-12-26T10:00:00')
    for (let i = 0; i < 599; i++) M.tickOther(t0)
    expect(M.missionStore.get().dueAt).toBe(0)
    M.tickOther(t0)
    expect(M.missionStore.get().dueAt).toBeGreaterThan(0)
    M.startMix('/play/dino', t0)
    const c = M.missionStore.get().cur!
    expect(c.area).toBe('ko')
    expect(c.items.length).toBe(3)
    expect(c.back).toBe('/play/dino')
    M.missionStep(t0); M.missionStep(t0)
    expect(M.missionStep(t0)?.finished).toBe(true)
    expect(M.missionStore.get().cur).toBeNull()
    for (let i = 0; i < 600; i++) M.tickOther(t0)
    M.startMix('/play/blocks', t0)
    expect(M.missionStore.get().cur!.area).toBe('num')
    expect(M.missionStore.get().cur!.items.map((i) => +i.v)).toEqual(expect.arrayContaining([expect.any(Number)]))
  })
  it('영어 미션은 세 글자 낱말의 글자들', () => {
    const it = M.makeMix('en', 3)
    expect(it.every((x) => /^[a-z]$/.test(x.v))).toBe(true)
  })
})
