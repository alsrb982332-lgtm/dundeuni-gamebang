import { describe, expect, it } from 'vitest'
import {
  ALL_ON, aOrAn, bucketGame, canBite, DATA, ensureTarget, FISH, fishRules, isSwipeUp, makeFish, matches, missionText, missionTextEn, fishLabelEn, nextLevel, orderPick,
  pickMission, roundSticker, sortTanks, trashTurns, type Fish, type Mission,
} from './logic'

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('풍덩 낚시: fishing.json', () => {
  it('물고기 12종 + 장난감 6개, 아기 고래는 왕물고기, 색은 모두 있는 색, 영어 이름', () => {
    expect(FISH.filter((f) => !f.toy)).toHaveLength(12)
    expect(FISH.filter((f) => f.toy).map((f) => f.id)).toEqual(['robot', 'teddy', 'car', 'ball', 'duck', 'rocket'])
    for (const f of FISH) expect(f.en, f.id).toMatch(/^[a-z ]+$/)
    for (const sh of DATA.shapes) expect(sh.en, sh.id).toBeTruthy()
    expect(FISH.filter((f) => f.bigCatch).map((f) => f.id)).toEqual(['babywhale'])
    const cols = DATA.colors.map((c) => c.id)
    for (const f of FISH) {
      expect(f.colors.length, f.id).toBeGreaterThan(0)
      for (const c of f.colors) expect(cols, f.id).toContain(c)
      expect(f.fact && f.name && f.hint, f.id).toBeTruthy()
    }
  })
})

describe('풍덩 낚시: 장난감 · 영어', () => {
  it('기본으로 장난감이 가끔 (넷에 하나쯤) 섞여 나옴, 왕물고기는 안 나옴', () => {
    let s2 = 3
    const r = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647)
    const list = Array.from({ length: 400 }, () => makeFish(r, 'number'))
    const toys = list.filter((f) => FISH.find((d) => d.id === f.sp)!.toy).length
    expect(toys).toBeGreaterThan(50)
    expect(toys).toBeLessThan(160)
    expect(list.some((f) => f.sp === 'babywhale')).toBe(false)
    expect(list.some((f) => f.sp === 'robot')).toBe(true)
  })
  it('영어 부탁·이름', () => {
    expect(missionTextEn({ kind: 'color', color: 'red' }, () => 0, false)).toBe('Catch a red one!')
    expect(missionTextEn({ kind: 'species', sp: 'robot' }, () => 0, false)).toBe('Catch the robot!')
    expect(missionTextEn({ kind: 'two', color: 'blue', n: '3' }, () => 0, false)).toBe('Catch the blue number 3!')
    expect(missionTextEn({ kind: 'letter', letter: 'B' }, () => 0, false)).toBe('Find the letter B!')
    expect(missionTextEn({ kind: 'shape', shape: 'heart' }, () => 0, false)).toBe('Find the heart sticker!')
    expect(fishLabelEn({ uid: 1, sp: 'teddy', color: 'orange', st: { kind: 'number', v: '1' }, size: 'm' })).toBe('orange teddy bear')
    expect(aOrAn('orange crab')).toBe('an orange crab')
    expect(aOrAn('red robot')).toBe('a red robot')
  })
  it('영어 낚시: 한글 스티커 없이 알파벳', () => {
    for (let i = 0; i < 20; i++) expect(roundSticker(5, ALL_ON, rnd, ['letter'], true)).toBe('alpha')
  })
})

describe('풍덩 낚시: 손가락 판정', () => {
  it('쓸어올리기: 0.5초 안에 위로 60px, 0.5px/ms 이상', () => {
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 5, y: 430, t: 100 }])).toBe(true)
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 0, y: 450, t: 80 }])).toBe(false) // 50px 밖에 안 됨
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 0, y: 420, t: 400 }])).toBe(false) // 느림 (0.2px/ms)
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 0, y: 300, t: 700 }])).toBe(false) // 0.5초 넘음
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 0, y: 580, t: 100 }])).toBe(false) // 아래로
    expect(isSwipeUp([{ x: 0, y: 500, t: 0 }, { x: 200, y: 430, t: 100 }])).toBe(false) // 옆으로
  })
  it('입질: 입이 열리고, 자석이 다 내려왔고, 가까울 때만', () => {
    const hook = { x: 500, y: 800 }
    expect(canBite({ x: 540, y: 820 }, true, hook, true)).toBe(true)
    expect(canBite({ x: 540, y: 820 }, false, hook, true)).toBe(false)
    expect(canBite({ x: 540, y: 820 }, true, hook, false)).toBe(false)
    expect(canBite({ x: 700, y: 820 }, true, hook, true)).toBe(false)
    expect(canBite({ x: 540, y: 820 }, true, null, true)).toBe(false)
  })
  it('레벨별 낚아채기 시간: 1~2 = 3초, 3~4 = 2초, 5 = 1.5초, 동생 = 자동', () => {
    expect([1, 2, 3, 4, 5].map((l) => fishRules('hyeong', l).windowMs)).toEqual([3000, 3000, 2000, 2000, 1500])
    expect(fishRules('dong', 3).windowMs).toBe(0)
    expect([1, 3, 5].map((l) => fishRules('hyeong', l).count)).toEqual([6, 7, 8])
    expect(fishRules('dong', 1)).toMatchObject({ count: 4, perRound: 3, tapFish: true, missions: false })
  })
})

describe('풍덩 낚시: 든든이의 부탁', () => {
  const f = (p: Partial<Fish>): Fish => ({ uid: 1, sp: 'crab', color: 'red', st: { kind: 'number', v: '3' }, size: 's', ...p })
  it('조건 맞추기 (두 가지 조건 포함)', () => {
    expect(matches(f({}), { kind: 'color', color: 'red' })).toBe(true)
    expect(matches(f({}), { kind: 'color', color: 'blue' })).toBe(false)
    expect(matches(f({}), { kind: 'number', n: '3' })).toBe(true)
    expect(matches(f({}), { kind: 'two', color: 'red', n: '3' })).toBe(true)
    expect(matches(f({ color: 'blue' }), { kind: 'two', color: 'red', n: '3' })).toBe(false)
    expect(matches(f({ st: { kind: 'number', v: '2' } }), { kind: 'two', color: 'red', n: '3' })).toBe(false)
    expect(matches(f({}), { kind: 'species', sp: 'crab' })).toBe(true)
    expect(matches(f({ st: { kind: 'shape', v: 'star' } }), { kind: 'shape', shape: 'star' })).toBe(true)
    expect(matches(f({ st: { kind: 'kor', v: 'ㄱ' } }), { kind: 'letter', letter: 'ㄱ' })).toBe(true)
  })
  it('부탁한 물고기는 늘 바다에 있음 (여러 번 잡혀 가도)', () => {
    for (const level of [1, 3, 5]) {
      const kind = roundSticker(level, ALL_ON, rnd)
      let sea = Array.from({ length: fishRules('hyeong', level).count }, () => makeFish(rnd, kind))
      let m: Mission | null = null
      for (let turn = 0; turn < 40; turn++) {
        m = pickMission(level, sea, ALL_ON, rnd, m)
        expect(m).toBeTruthy()
        sea = ensureTarget(sea, m, rnd)
        expect(sea.some((x) => matches(x, m)), JSON.stringify(m)).toBe(true)
        /* 부탁한 물고기를 잡아 감 → 새 물고기가 들어옴, 다음 부탁 */
        const i = sea.findIndex((x) => matches(x, m))
        sea = sea.map((x, k) => (k === i ? makeFish(rnd, kind) : x))
        sea = ensureTarget(sea, m, rnd)
        expect(sea.some((x) => matches(x, m))).toBe(true)
      }
    }
  })
  it('레벨 1~2 는 색 부탁만, 부모가 끈 종류는 안 나옴', () => {
    const sea = Array.from({ length: 6 }, () => makeFish(rnd, 'number'))
    for (let i = 0; i < 20; i++) expect(pickMission(1, sea, ALL_ON, rnd)?.kind).toBe('color')
    const noColor = { ...ALL_ON, color: false }
    for (let i = 0; i < 20; i++) expect(pickMission(2, sea, noColor, rnd)?.kind).toBe('species')
  })
  it('부탁 문장', () => {
    expect(missionText({ kind: 'species', sp: 'crab' }, () => 0)).toBe('꽃게를 잡아 볼까? 옆으로 걷는 친구!')
    expect(missionText({ kind: 'color', color: 'red' }, () => 0)).toBe('빨간 친구를 잡아 줄래?')
    expect(missionText({ kind: 'two', color: 'blue', n: '2' }, () => 0)).toBe('파란 2번 친구!')
    expect(missionText({ kind: 'letter', letter: 'ㄱ' }, () => 0)).toBe('기역 스티커 친구!')
  })
})

describe('풍덩 낚시: 양동이 놀이', () => {
  const c = (color: string, size: 's' | 'm' | 'l'): Fish => ({ uid: Math.random(), sp: 'dongle', color, st: { kind: 'number', v: '1' }, size })
  it('돌아가며 고르고, 할 수 없는 놀이는 건너뜀', () => {
    const one = [c('red', 's'), c('red', 's'), c('red', 'm')]
    const many = [c('red', 's'), c('blue', 'm'), c('red', 'l'), c('green', 'm'), c('blue', 's')]
    const g = fishRules('hyeong', 5).games
    expect([0, 1, 2, 3].map((r) => bucketGame(g, r, many))).toEqual(['count', 'sort', 'order', 'total'])
    expect([0, 1, 2, 3].map((r) => bucketGame(g, r, one))).toEqual(['count', 'count', 'count', 'count'])
    expect(bucketGame(fishRules('dong', 1).games, 3, many)).toBe('count')
    expect(sortTanks(many)).toEqual(['red', 'blue', 'green'])
    expect(orderPick(many)?.map((f) => f.size)).toEqual(['s', 'm', 'l'])
    expect(orderPick(one)).toBe(null)
  })
})

describe('풍덩 낚시: 레벨·쓰레기', () => {
  it('첫 번에 들어준 부탁 6번이면 한 단계 위, 놓친 게 많은 판이 두 번 이어지면 아래', () => {
    let r = { level: 2, clean: 0, hard: 0 }
    r = nextLevel(r, { firstTry: 4, misses: 1 }); expect(r.level).toBe(2)
    r = nextLevel(r, { firstTry: 3, misses: 0 }); expect(r.level).toBe(3)
    r = nextLevel(r, { firstTry: 0, misses: 6 }); expect(r.level).toBe(3)
    r = nextLevel(r, { firstTry: 0, misses: 5 }); expect(r.level).toBe(2)
  })
  it('쓰레기는 한 판에 1~2번, 마지막 물고기 전에', () => {
    for (let i = 0; i < 30; i++) {
      const t = trashTurns(5, rnd)
      expect(t.length).toBeGreaterThanOrEqual(1)
      expect(t.length).toBeLessThanOrEqual(2)
      for (const x of t) { expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(4) }
    }
  })
})

describe('풍덩 낚시: 아이별 저장', () => {
  it('동생이 해도 형의 수족관·레벨은 그대로', async () => {
    const { meetFish, kidFishing, finishRound } = await import('./progress')
    expect(meetFish('dong', 'crab')).toBe(true)
    expect(meetFish('dong', 'crab')).toBe(false)
    finishRound('dong', 'dong', { caught: 3, trash: 1, missions: 0, firstTry: 0, misses: 0 })
    expect(kidFishing('dong').get().seen).toEqual(['crab'])
    expect(kidFishing('hyeong').get().seen).toEqual([])
    expect(kidFishing('hyeong').get().plays).toBe(0)
    expect(kidFishing('dong').get().trash).toBe(1)
  })
})
