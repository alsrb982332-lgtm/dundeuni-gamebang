import { beforeEach, describe, expect, it } from 'vitest'
import * as M from './monster-maker/logic'
import * as D from './sangsang-dohwaji/logic'
import { kidRec, monsterStore, recordCopyOk, recordMonster } from './monster-maker/progress'
import { galleryOf, savePicture, GALLERY_MAX } from './sangsang-dohwaji/progress'
import STICKERS_JSON from './sangsang-dohwaji/data/stickers.json'
import { GAMES, MAIN_GAMES } from './registry'

/* 3차: 괴물 그림판 · 상상도화지 규칙 시험 (2026-11-30) */
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }
beforeEach(() => localStorage.clear())

describe('게임 목록', () => {
  it('5차: 메인 카드 4개(2×2), 상상 놀이 안에 마음 날씨·습관·상상도화지·퍼즐·괴물 그림판', () => {
    expect(MAIN_GAMES.map((g) => g.id)).toEqual(['dino', 'trace', 'blocks', 'hyeonga-rang'])
    expect(GAMES.find((g) => g.id === 'hyeonga-rang')?.name).toBe('상상 놀이')
    for (const id of ['maeum-nalssi', 'banjjak-habits', 'sangsang-dohwaji', 'puzzle', 'monster-maker']) expect(GAMES.find((g) => g.id === id)?.host).toBe('hyeonga-rang')
  })
})

describe('괴물 그림판', () => {
  it('머리 4 × 몸통 3 × 다리 2 × 뿔/날개 2 = 48가지, 모두 고유 이름·대사가 있음', () => {
    const all = M.allCombos()
    expect(all).toHaveLength(48)
    expect(new Set(all).size).toBe(48)
    for (const id of all) {
      const info = M.monsterInfo(id)
      expect(info.auto).toBe(false)
      expect(info.line.length).toBeGreaterThan(5)
    }
    expect(new Set(all.map((id) => M.monsterInfo(id).name)).size).toBe(48)
    expect(M.autoNamed()).toEqual([])
  })

  it('부품을 추가하면 조합이 저절로 늘고, 이름 없는 조합은 자동 이름', () => {
    const parts: M.Parts = { ...M.PARTS, head: [...M.PARTS.head, { id: 'E', name: '구름 머리', nick: '구름', color: '#fff' }] }
    expect(M.allCombos(parts)).toHaveLength(60)
    expect(M.autoNamed(parts)).toHaveLength(12)
    const info = M.monsterInfo('E-1-s-r', { parts })
    expect(info.auto).toBe(true)
    expect(info.name).toBe('통통 젤리구름이')
    expect(M.autoName({ head: 'B', body: '3', leg: 'd', extra: 'b' })).toBe('뒤뚱 수박하마')
  })

  it('장난 대사(방귀 등)는 부모가 끄면 다른 대사로', () => {
    expect(M.monsterInfo('B-1-d-r').line).toContain('방귀')
    expect(M.monsterInfo('B-1-d-r', { prank: false }).line).not.toContain('방귀')
  })

  it('동생 모드는 부위마다 카드 2개, 빈 부위는 자동으로 채움', () => {
    for (const s of M.SLOTS) expect(M.optionsFor(s, 'dong', 1)).toHaveLength(2)
    expect(M.optionsFor('head', 'hyeong', 1)).toHaveLength(4)
    expect(M.canMerge({ head: 'A' }, 'dong', 1)).toBe(true)
    expect(M.canMerge({ head: 'A' }, 'hyeong', 3)).toBe(false)
    expect(M.canMerge({ head: 'A', body: '1', leg: 's', extra: 'r' }, 'hyeong', 3)).toBe(true)
    const choices = Object.fromEntries(M.SLOTS.map((s) => [s, M.optionsFor(s, 'dong', 1)])) as Record<M.Slot, M.Part[]>
    expect(M.fillEmpty({ head: 'B' }, choices, seq(0.9))).toEqual({ head: 'B', body: '2', leg: 'd', extra: 'b' })
    /* 부모가 다 꺼도 하나는 남김 */
    expect(M.optionsFor('leg', 'hyeong', 1, ['leg:s', 'leg:d'])).toHaveLength(1)
  })

  it('따라 만들기: 다른 부위만 힌트 (벌 없음)', () => {
    const t = { head: 'A', body: '2', leg: 'd', extra: 'b' }
    expect(M.judgeCopy(t, t).all).toBe(true)
    const j = M.judgeCopy(t, { ...t, leg: 's' })
    expect(j.all).toBe(false)
    expect(j.miss).toBe('leg')
    expect(M.copySlots(2)).toEqual(['head', 'body'])
    expect(M.copySlots(3)).toHaveLength(4)
  })

  it('형 레벨: 5마리 만들면 2, 따라 만들기 3번마다 한 단계 (최대 5), 부모 고정 우선', () => {
    expect(M.levelOf(4, 9)).toBe(1)
    expect(M.levelOf(5, 0)).toBe(2)
    expect(M.levelOf(5, 3)).toBe(3)
    expect(M.levelOf(99, 99)).toBe(5)
    expect(M.levelOf(0, 0, 4)).toBe(4)
  })

  it('도감은 아이별, 새 괴물만 「발견」, 12칸마다 배지', () => {
    const ids = M.allCombos()
    expect(recordMonster('hyeong', ids[0]).isNew).toBe(true)
    expect(recordMonster('hyeong', ids[0]).isNew).toBe(false)
    expect(kidRec('dong').made).toBe(0)
    let badges: string[] = []
    for (const id of ids.slice(0, 12)) badges = badges.concat(recordMonster('dong', id).badges)
    expect(badges).toEqual(['꼬마 괴물박사'])
    recordCopyOk('dong')
    expect(kidRec('dong').copyOk).toBe(1)
    expect(kidRec('hyeong').copyOk).toBe(0)
    expect(Object.keys(monsterStore.get().kids.hyeong.dex)).toHaveLength(1)
  })

  it('상상도화지로 보내기: 조합 id + 색, 최대 30마리 (같은 괴물은 한 번만)', () => {
    let l: M.SentMonster[] = []
    for (let i = 0; i < 40; i++) l = M.pushMonster(l, { id: M.allCombos()[i], at: i })
    expect(l).toHaveLength(30)
    l = M.pushMonster(l, { id: l[0].id, at: 99 })
    expect(l).toHaveLength(30)
    expect(l[l.length - 1].at).toBe(99)
  })
})

describe('상상도화지', () => {
  it('나라 = 계절 4 × 땅 6 × 하늘 3 = 72가지, 특별한 나라 6개', () => {
    expect(D.allWorlds()).toHaveLength(72)
    const sp = D.allWorlds().map(D.specialOf).filter(Boolean).map((s) => s!.id)
    expect(new Set(sp).size).toBe(6)
  })

  it('스티커 80개 이상, 서랍·자리 태그가 맞음', () => {
    const vis = D.STICKERS.filter((s) => !s.hidden && !s.virtual)
    expect(vis.length).toBeGreaterThanOrEqual(80)
    const drawers = STICKERS_JSON.drawers.map((d) => d.id)
    for (const s of D.STICKERS) {
      expect(drawers).toContain(s.drawer)
      expect(['ground', 'road', 'water', 'sky', 'rail']).toContain(s.place)
    }
    /* 만들기 놀이가 부탁하는 스티커는 모두 있음 */
    for (const p of D.PROJECTS) for (const a of p.asks) for (const id of a.want) expect(D.stickerById(id), id).toBeTruthy()
  })

  it('자동 자리 잡기: 배는 물에, 비행기는 하늘에, 물 없으면 연못을, 기차는 기찻길을 같이', () => {
    const sea = D.newScene({ season: 'summer', land: 'sea', sky: 'day' })
    const r = Math.random
    for (let i = 0; i < 30; i++) {
      const b = D.autoPlace(D.stickerById('boat')!, sea, r)
      expect(D.inWater(sea.world, b.x, b.y)).toBe(true)
      const a = D.autoPlace(D.stickerById('airplane')!, sea, r)
      expect(a.y).toBeLessThan(D.landOf('sea').horizon)
      const h = D.autoPlace(D.stickerById('house')!, sea, r)
      expect(D.inWater(sea.world, h.x, h.y)).toBe(false)
    }
    const field = D.newScene({ season: 'spring', land: 'field', sky: 'day' })
    expect(D.autoPlace(D.stickerById('fish')!, field, r).extra?.id).toBe('pond')
    expect(D.autoPlace(D.stickerById('train')!, field, r).extra?.id).toBe('rail')
    const ice = D.newScene({ season: 'winter', land: 'ice', sky: 'day' })
    for (let i = 0; i < 20; i++) { const f = D.autoPlace(D.stickerById('fish')!, ice, r); expect(f.extra).toBeUndefined(); expect(D.inWater(ice.world, f.x, f.y)).toBe(true) }
  })

  it('동물이 사는 곳: 어울리지 않으면 웃긴 반응만 (벌 없음)', () => {
    const bear = D.stickerById('polarbear')!, peng = D.stickerById('penguin')!, lion = D.stickerById('lion')!
    expect(D.habitat(bear, { season: 'summer', land: 'field', sky: 'day' })).toBe('hot')
    expect(D.habitat(peng, { season: 'spring', land: 'volcano', sky: 'day' })).toBe('hot')
    expect(D.habitat(peng, { season: 'spring', land: 'ice', sky: 'day' })).toBe('happy')
    expect(D.habitat(lion, { season: 'winter', land: 'ice', sky: 'day' })).toBe('cold')
    expect(D.habitatLine(bear, { season: 'summer', land: 'field', sky: 'day' }, 'hot')).toBe('앗 뜨거! 북극곰은 추운 곳을 좋아한대. 그래도 놀러 왔구나!')
  })

  it('이야기: 조사와 고유어 수가 자연스러움', () => {
    expect(D.countWord(3, '마리')).toBe('세 마리')
    expect(D.countWord(1, '대')).toBe('한 대')
    expect(D.nounCount('펭귄', 3, '마리', '이')).toBe('펭귄 세 마리가')
    expect(D.nounCount('코끼리', 1, '마리', '이')).toBe('코끼리 한 마리가')
    const sc = D.newScene({ season: 'winter', land: 'sea', sky: 'day' })
    let u = 1
    const put = (id: string, n: number) => { for (let i = 0; i < n; i++) sc.stickers.push({ u: u++, id, x: 100, y: 700, s: 1, f: false }) }
    put('penguin', 3); put('firetruck', 1); put('balloon-air', 1); put('rail', 1)
    sc.stickers.push({ u: u++, id: 'monster', x: 1, y: 1, s: 1, f: false, m: { id: 'A-1-s-r' } })
    const story = D.storyOf(sc, { 'monster:A-1-s-r': '말랑깜빡이' })
    expect(story[0]).toBe('눈 오는 겨울 바다에 펭귄 세 마리가 살아요.')
    expect(story).toContain('소방차 한 대가 부릉부릉 달려요.')
    expect(story).toContain('하늘에는 열기구 한 개가 둥실 떠 있어요.')
    expect(story).toContain('그리고 말랑깜빡이가 놀러 왔어요!')
    expect(story.join(' ')).not.toContain('기찻길')
    expect(D.storyOf(D.newScene({ season: 'spring', land: 'field', sky: 'day' }))[0]).toContain('아직 조용해요')
  })

  it('찾기·세기 놀이: 내 그림에 있는 스티커로만, 세기는 2~5개', () => {
    const sc = D.newScene({ season: 'spring', land: 'field', sky: 'day' })
    let u = 1
    for (const id of ['car', 'car', 'car', 'giraffe', 'house']) sc.stickers.push({ u: u++, id, x: 1, y: 1, s: 1, f: false })
    const q = D.makeQuiz(sc, { count: true, max: 5 }, seq(0.1, 0.9, 0.5))
    expect(q.length).toBeGreaterThanOrEqual(2)
    for (const x of q) expect(sc.stickers.some((s) => s.id === x.id)).toBe(true)
    const c = q.find((x) => x.kind === 'count')
    expect(c && c.kind === 'count' && c.n).toBe(3)
    expect(D.makeQuiz(sc, { count: false, max: 5 }).every((x) => x.kind === 'find')).toBe(true)
  })

  it('지우개는 근처 크레용 선만, 되돌리기는 최소 20단계', () => {
    const ink: D.Ink[] = [{ t: 'line', c: 'red', w: 1, p: [0, 0, 100, 0] }, { t: 'line', c: 'red', w: 1, p: [500, 500, 600, 500] }, { t: 'stamp', k: 'star', c: 'red', x: 100, y: 10 }]
    expect(D.eraseAt(ink, 100, 5)).toEqual([ink[1]])
    let st: D.Scene[] = []
    for (let i = 0; i < 50; i++) st = D.pushUndo(st, D.newScene({ season: 'spring', land: 'field', sky: 'day' }))
    expect(st.length).toBeGreaterThanOrEqual(20)
  })

  it('동생 모드: 땅만 고르고, 서랍 4개에 6장씩, 탭으로만', () => {
    const r = D.rules('dong', 1)
    expect(r.pickSeason).toBe(false)
    expect(r.pickSky).toBe(false)
    expect(r.drag).toBe(false)
    expect(r.drawers).toEqual(['vehicle', 'people', 'animal', 'nature'])
    for (const d of r.drawers) expect(D.drawerList(d, 'dong')).toHaveLength(6)
    expect(D.rules('hyeong', 3).pickSky).toBe(true)
    expect(D.rules('hyeong', 1).projects).toEqual(['zoo', 'park', 'farm'])
  })

  it('갤러리는 아이별, 30장까지 (꽉 차면 저장하지 않음 — 몰래 지우지 않음)', () => {
    const sc = D.newScene({ season: 'spring', land: 'field', sky: 'day' })
    for (let i = 0; i < GALLERY_MAX; i++) expect(savePicture('hyeong', { id: 'p' + i, at: i, day: 'd', scene: sc })).toBe(true)
    expect(savePicture('hyeong', { id: 'new', at: 0, day: 'd', scene: sc })).toBe(false)
    expect(savePicture('hyeong', { id: 'p3', at: 5, day: 'd', scene: sc })).toBe(true) /* 이어 그리기는 고쳐 저장 */
    expect(galleryOf('hyeong').get().list).toHaveLength(GALLERY_MAX)
    expect(galleryOf('dong').get().list).toHaveLength(0)
  })
})
