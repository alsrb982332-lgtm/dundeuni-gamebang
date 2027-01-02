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
    expect(M.missionStore.get().cur?.items[2].stage).toBe(3) /* 3단계 = 성+이름 */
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
    expect(c.items.length).toBe(3) /* 낱말 하나 = 3단계 */
    expect(c.back).toBe('/play/dino')
    M.missionStep(t0); M.missionStep(t0)
    expect(M.missionStep(t0)?.finished).toBe(true)
    expect(M.missionStore.get().cur).toBeNull()
    for (let i = 0; i < 600; i++) M.tickOther(t0)
    M.startMix('/play/blocks', t0)
    expect(M.missionStore.get().cur!.area).toBe('num')
    expect(M.missionStore.get().cur!.items.map((i) => +i.v)).toEqual(expect.arrayContaining([expect.any(Number)]))
  })
  it('영어 미션은 c → ca → cat', () => {
    const it = M.makeMix('en', 1)
    expect(it.length).toBe(3)
    expect(it[0].v.length).toBe(1)
    expect(it[1].v).toBe(it[2].v.slice(0, 2))
    expect(M.hasPicEn(it[2].v)).toBe(true)
  })
})

describe('18차 11번: 쓰기 미션 1 → 2 → 3단계', () => {
  it('산 · 소 · 시소 · 바나나', () => {
    expect(M.stagesKo('산')).toEqual(['ㅅ', '사', '산'])
    expect(M.stagesKo('소')).toEqual(['ㅅ', 'ㅗ', '소'])
    expect(M.stagesKo('시소')).toEqual(['시', '소', '시소'])
    expect(M.stagesKo('바나나')).toEqual(['바', '바나', '바나나'])
    expect(M.finalKo('산')).toBe('사, 산! 산이 됐네!')
    expect(M.finalKo('소')).toBe('소! 소가 됐네!')
    expect(M.finalKo('시소')).toBe('시, 소, 시소!')
    expect(M.finalKo('바나나')).toBe('바, 바나, 바나나!')
  })
  it('cat · 3 · 7 · 1 · 2', () => {
    expect(M.stagesEn('cat')).toEqual(['c', 'ca', 'cat'])
    expect(M.stagesNum(3)).toEqual(['3', '3', '1,2,3'])
    expect(M.stagesNum(7)).toEqual(['7', '7', '5,6,7'])
    expect(M.stagesNum(1)[2]).toBe('1,2,3')
    expect(M.stagesNum(2)[2]).toBe('1,2,3')
    expect(M.finalNum(3)).toBe('하나, 둘, 셋!')
    expect(M.finalNum(7)).toBe('다섯, 여섯, 일곱!')
    const n = M.wordItems('num', '3', 'num.write')
    expect(n.map((x) => x.t)).toEqual(['num', 'count', 'num'])
  })
  it('이름: 성 → 이름 → 성+이름 (예: 김 → 하늘 → 김하늘), 성이 없으면 글자를 늘려 가며, 두 글자 성', () => {
    expect(M.nameStages('김하늘', 1)).toEqual(['김', '하늘', '김하늘'])
    expect(M.nameStages('남궁하늘', 2)).toEqual(['남궁', '하늘', '남궁하늘'])
    expect(M.nameStages('하늘', 0)).toEqual(['하', '늘', '하늘'])
    expect(M.nameStages('김하늘', 0)).toEqual(['김', '김하', '김하늘'])
    expect(M.surnameLen('김하늘')).toBe(1)
  })
  it('성을 쓰는 첫 단계만 「성」 표시 (「내 이름이야」라고 하지 않게)', () => {
    S.settingsStore.patch({ nameWords: [{ w: '김하늘', who: 'hyeong' }] }); M.startName()
    const it = M.missionStore.get().cur!.items
    expect(it.map((x) => [x.v, !!x.sur])).toEqual([['김', true], ['하늘', false], ['김하늘', false]])
  })
  it('미션 낱말은 모두 맞는 그림이 있음', () => {
    for (let i = 0; i < 40; i++) {
      const k = M.makeMix('ko', 1)
      expect(M.hasPicKo(k[2].word!)).toBe(true)
      expect(k[2].say?.[0][0]).toContain(k[2].word!)
    }
  })
})
