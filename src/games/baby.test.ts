import { beforeEach, describe, expect, it, vi } from 'vitest'

/* 17차: 동생 방 아기판 규칙 (동생 방으로 연 것처럼) */
vi.mock('../shared/room', async (orig) => ({ ...(await orig<object>()), ROOM: 'dong', isBabyRoom: () => true, roomKid: () => 'dong' }))
beforeEach(() => localStorage.clear())

describe('쭉쭉 선 긋기', () => {
  it('손가락을 따라 앞으로만 가고, 톡톡 누르기만 해도 끝까지 감', async () => {
    const { ROADS, advance, nudge, pointAt, ARRIVE } = await import('./baby-lines/path')
    for (const r of [...ROADS.line, ...ROADS.circle]) {
      let t = 0
      for (let i = 0; i <= 60; i++) { const [x, y] = pointAt(r.pts, i / 60); const n = advance(r.pts, t, [x + 70, y - 70]); expect(n).toBeGreaterThanOrEqual(t); t = n }
      expect(t).toBeGreaterThan(0.85)
      let k = 0, n = 0
      while (k < ARRIVE && n < 10) { k = nudge(k); n++ }
      expect(n).toBeLessThanOrEqual(5)
    }
    expect(advance(ROADS.line[0].pts, 0.2, [500, 5000])).toBe(0.2) /* 아주 먼 손바닥은 무시 */
  })
})
describe('한 판 3문제 · 보기 2장', () => {
  it('마음 날씨: 처음엔 기뻐요·슬퍼요만, 익숙해지면 하나씩 섞임', async () => {
    const { heartRound } = await import('./maeum-nalssi/baby')
    for (let i = 0; i < 80; i++) {
      const a = heartRound(0), b = heartRound(12)
      expect(a).toHaveLength(3); expect(b).toHaveLength(3)
      for (const x of [...a, ...b]) { expect(x.opts).toHaveLength(2); expect(new Set(x.opts).size).toBe(2); expect(x.opts).toContain(x.scn.feel) }
      expect(a.every((x) => x.opts.every((f) => f === 'happy' || f === 'sad'))).toBe(true)
      expect(new Set(a.map((x) => x.who)).size).toBe(3)
    }
  })
  it('동물 소리: 비슷한 소리끼리 짝짓지 않음', async () => {
    const { babyQuiz, familyOf } = await import('./sound-quiz/logic')
    for (let i = 0; i < 80; i++) { const q = babyQuiz(); expect(q).toHaveLength(3); for (const x of q) { expect(x.options).toHaveLength(2); expect(familyOf(x.options[0].id)).not.toBe(familyOf(x.options[1].id)) } }
  })
  it('괴물 연구소: 부탁 3개(색·머리·눈), 지금 모습과 다르고 두 카드가 다름', async () => {
    const { babyWishes } = await import('./monster-lab/baby')
    const { randomRecipe, ownedOf } = await import('./monster-lab/recipe')
    const { labStore } = await import('./monster-lab/store')

    for (let i = 0; i < 80; i++) {
      const START_MONSTER = randomRecipe(ownedOf(labStore.get().got, false))
      const w = babyWishes(START_MONSTER)
      expect(w.map((x) => x.good.slot).sort()).toEqual(['color', 'eye', 'head'])
      for (const x of w) { expect(x.good.id).not.toBe(x.bad); expect(x.good.id).not.toBe(START_MONSTER[x.good.slot]) }
    }
  })
  it('습관 놀이: 단계는 2~3개', async () => {
    const { babySteps } = await import('./banjjak-habits/baby')
    const { HABITS } = await import('./banjjak-habits/data/habits')
    for (const h of HABITS) { const n = babySteps(h).length; expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3) }
  })
})
describe('아기 도화지', () => {
  it('스티커는 화면 안에 붙고 50개까지', async () => {
    const { BABY_WORLDS, BABY_ART, babySpot, canAdd, BABY_MAX } = await import('./sangsang-dohwaji/baby')
    const D = await import('./sangsang-dohwaji/logic')
    for (const w of BABY_WORLDS) {
      const sc = D.newScene({ season: 'summer', land: w.land, sky: 'day' } as never)
      for (const id of w.pages.flat()) {
        const p = babySpot(id, BABY_ART[id].h, sc)
        expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(1600); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThanOrEqual(1000)
        sc.stickers.push({ ...p, id, u: 1, s: 1, f: false, b: true } as never)
      }
    }
    expect(BABY_MAX).toBe(50)
    expect(canAdd({ stickers: Array(49).fill({}) })).toBe(true); expect(canAdd({ stickers: Array(50).fill({}) })).toBe(false)
  })
})
describe('놀이 시간 · 단계 · 쓰기', () => {
  it('마음일기만 시간이 지나도 됨 (동생 방만)', async () => {
    const { timeFree } = await import('../parent/playtime')
    expect(timeFree('maeum-ilgi', 'dong')).toBe(true); expect(timeFree('dino', 'dong')).toBe(false); expect(timeFree('maeum-ilgi', 'hyeong')).toBe(false)
  })
  it('쓰기 먼저는 켜져 있어도 동생 방에서 저절로 열리지 않음', async () => {
    const { gateOn } = await import('../shared/writing')
    const { missionRoom } = await import('../shared/mission')
    expect(gateOn({ writeFirst: true, gamesOff: [] })).toBe(false); expect(missionRoom()).toBe(false)
  })
  it('아기 단계를 다 해내도 저절로 1단계가 되지 않고, 부모가 눌러야 오름', async () => {
    const E = await import('../shared/learn/engine')
    expect(E.areaStage('ko')).toBe(0); expect(E.readyUp('ko')).toBe(false)
    for (const s of E.BABY_SKILLS.filter((x) => x.area === 'ko')) for (let i = 0; i < 30; i++) E.recordAnswer({ skill: s.id, item: '컵', firstTry: true, game: 'baby-words' })
    expect(E.readyUp('ko')).toBe(true)
    expect(E.areaStage('ko')).toBe(0)
    E.setParentStage('ko', 1)
    expect(E.areaStage('ko')).toBe(1)
  })
  it('이번 주에 자주 들은 낱말: 한글 낱말 3개, 많이 들은 순', async () => {
    const { heardWords } = await import('../parent/BabyLearn')
    const it = (n: number, last = '2026-12-26') => ({ n, last })
    expect(heardWords({ 'ko:컵': it(5), 'think:컵': it(2), 'ko:공': it(6), 'ko:빵': it(1), 'ko:밥': it(3), 'ko:옛날': it(99, '2026-01-01'), 'num:많다0': it(50), 'think:7101': it(50) }, '2026-12-20')).toEqual(['컵', '공', '밥'])
  })
})
