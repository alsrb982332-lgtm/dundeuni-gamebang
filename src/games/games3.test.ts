import { beforeEach, describe, expect, it } from 'vitest'
import * as M from './monster-maker/logic'
import * as D from './sangsang-dohwaji/logic'
import { kidRec, monsterStore, recordCopyOk, recordMonster } from './monster-maker/progress'
import { galleryOf, savePicture, GALLERY_MAX } from './sangsang-dohwaji/progress'
import STICKERS_JSON from './sangsang-dohwaji/data/stickers.json'
import { GAMES, guestsOf, hostOf, inRoom, mainGames } from './registry'

/* 3차: 괴물 그림판 · 상상도화지 규칙 시험 (2026-11-30) */
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }
beforeEach(() => localStorage.clear())

describe('게임 목록', () => {
  it('23번: 마음일기를 숨기면 형 방은 내 친구 버디, 동생 방은 댄스파티가 맨 끝 (어느 때나 8장)', () => {
    const ids = (l: { id: string }[]) => l.map((g) => g.id)
    for (const [room, stand, host] of [['hyeong', 'buddy-talk', 'hyeonga-rang'], ['dong', 'dance-party', 'sound-quiz']] as const) {
      const on = ids(mainGames(room, true)), off = ids(mainGames(room, false))
      expect(on).toHaveLength(8); expect(off).toHaveLength(8)
      expect(off.slice(0, 7)).toEqual(on.slice(0, 7))
      expect(on[7]).toBe('maeum-ilgi'); expect(off[7]).toBe(stand)
      expect(ids(guestsOf(host, room, false))).not.toContain(stand); expect(ids(guestsOf(host, room, true))).toContain(stand)
      const g = GAMES.find((x) => x.id === stand)!
      expect(hostOf(g, room, false)).toBeUndefined(); expect(hostOf(g, room, true)).toBe(host)
      expect(inRoom(GAMES.find((x) => x.id === 'maeum-ilgi')!, room, false)).toBe(false)
    }
    expect(ids(mainGames('hyeong'))).not.toContain('maeum-ilgi') /* 처음 값 = 숨김 */
    expect(ids(guestsOf('hyeonga-rang', 'hyeong', false)).sort()).toEqual(['dance-party', 'monster-maker', 'puzzle', 'sangsang-dohwaji', 'sound-quiz'])
    expect(guestsOf('sound-quiz', 'dong', false)).toEqual([])
  })
  it('18차-B: 방마다 메인 카드 — 형 방 = 공룡나라·따라 쓰기·블록·영어 마을·상상 놀이·마음·습관 / 동생 방 = 쉬운 놀이 6개', () => {
    expect(mainGames('hyeong', true).map((g) => g.id)).toEqual(['playground', 'hangul-town', 'num-think', 'english-town', 'hyeonga-rang', 'dino-village', 'storybook', 'maeum-ilgi'])
    /* 13차: 따라 쓰기는 한글 마을 안, 블록 놀이는 수·생각 놀이터 안 */
    expect(guestsOf('hangul-town', 'hyeong').map((g) => g.id)).toEqual(['trace'])
    expect(guestsOf('num-think', 'hyeong').map((g) => g.id)).toEqual(['blocks'])
    expect(mainGames('dong', true).map((g) => g.id)).toEqual(['dino', 'baby-words', 'baby-nums', 'sound-quiz', 'baby-imagine', 'heart-hub', 'storybook', 'maeum-ilgi'])
    expect(GAMES.find((g) => g.id === 'hyeonga-rang')?.name).toBe('상상 놀이')
    for (const id of ['sangsang-dohwaji', 'puzzle', 'monster-maker', 'sound-quiz', 'dance-party']) expect(guestsOf('hyeonga-rang', 'hyeong', true).map((g) => g.id)).toContain(id)
    expect(guestsOf('heart-hub', 'dong').map((g) => g.id).sort()).toEqual(['banjjak-habits', 'maeum-nalssi'])
    expect(guestsOf('baby-imagine', 'dong').map((g) => g.id).sort()).toEqual(['monster-maker', 'puzzle', 'sangsang-dohwaji', 'trace'])
    expect(GAMES.filter((g) => inRoom(g, 'hyeong')).some((g) => /^baby-|play-path/.test(g.id))).toBe(false)
    expect(guestsOf('heart-hub', 'hyeong')).toEqual([]) /* 29번: 형 방은 공룡 마을로 (동생 방은 그대로) */
    for (const id of ['heart-hub', 'maeum-nalssi', 'banjjak-habits']) { const g = GAMES.find((x) => x.id === id)!; expect(inRoom(g, 'hyeong')).toBe(false); expect(inRoom(g, 'dong')).toBe(true) }
    expect(guestsOf('english-town', 'hyeong').map((g) => g.id)).toEqual(['alpha-monster'])
    expect(guestsOf('english-town', 'dong')).toEqual([])
    expect(guestsOf('sound-quiz', 'dong', true).map((g) => g.id)).toEqual(['dance-party'])
    expect(guestsOf('sound-quiz', 'hyeong')).toEqual([])
    /* 28번: 공룡나라 — 형 방은 숨김, 켜면 상상 놀이 안 (메인은 늘 8장) · 동생 방은 그대로 */
    const dino = GAMES.find((g) => g.id === 'dino')!
    expect(inRoom(dino, 'hyeong')).toBe(false); expect(inRoom(dino, 'dong')).toBe(true); expect(hostOf(dino, 'hyeong')).toBe('hyeonga-rang'); expect(hostOf(dino, 'dong')).toBeUndefined()
    for (const on of [true, false]) { expect(mainGames('hyeong', false, on)).toHaveLength(8); expect(guestsOf('hyeonga-rang', 'hyeong', false, on).some((g) => g.id === 'dino')).toBe(on) }
    expect(guestsOf('hyeonga-rang', 'hyeong').map((g) => g.id)).not.toContain('magic-mirror')
    expect(GAMES.filter((g) => inRoom(g, 'dong') || inRoom(g, 'hyeong')).map((g) => g.id)).not.toContain('magic-mirror')
    for (const id of ['blocks', 'english-town', 'hyeonga-rang', 'alpha-monster']) expect(inRoom(GAMES.find((g) => g.id === id)!, 'dong')).toBe(false)
  })
})

describe('괴물 그림판', () => {
  it('7차: 머리 4 × 몸통 4 × 다리 5 × 팔 4 × 날개 4 × 뿔 4 = 5,120가지, 부위마다 4개 이상', () => {
    expect(M.SLOTS).toEqual(['head', 'body', 'leg', 'arm', 'wing', 'horn'])
    for (const s of M.SLOTS) expect(M.PARTS[s].length).toBeGreaterThanOrEqual(4)
    expect(M.PARTS.head.map((p) => p.name)).toEqual(['도깨비 머리', '외눈박이 머리', '공룡 머리', '사자 머리'])
    expect(M.PARTS.leg.map((p) => p.name)).toEqual(['스프링 다리', '참새 다리', '코끼리 다리', '공룡 다리', '사람 다리'])
    expect(M.PARTS.wing.map((p) => p.name)).toEqual(['새 날개', '곤충 날개', '공룡 날개', '박쥐 날개'])
    const all = M.allCombos()
    expect(all).toHaveLength(5120)
    expect(new Set(all).size).toBe(5120)
    for (const id of Object.keys(M.NAMES)) expect(all).toContain(id)
    /* 모든 몸통에 좋아하는 간식이 있음 */
    for (const b of M.PARTS.body) expect(M.FOODS.map((f) => f.id)).toContain(b.food)
  })

  it('이름 없는 조합은 자동 이름 (다리+몸통+머리), 대사는 날개·팔 이야기', () => {
    const c = { head: 'cy', body: '1', leg: 'sp', arm: 'hu', wing: 'bat', horn: 'rb' }
    expect(M.autoName(c)).toBe('통통 젤리외눈이')
    expect(M.autoName({ ...c, head: 'li', body: '3', leg: 'el' })).toBe('쿵쿵 수박사자')
    const info = M.monsterInfo(M.comboId(c))
    expect(info.auto).toBe(true)
    expect(info.line).toContain('박쥐')
    expect(M.parseId(M.comboId(c))).toEqual(c)
  })

  it('옛 괴물 id(4칸)도 새 부품으로 읽힘', () => {
    expect(M.parseId('A-1-s-r')).toEqual({ head: 'cy', body: '1', leg: 'sp', arm: 'hu', wing: 'bd', horn: 'rb' })
    expect(M.normalizeId('D-3-d-b')).toBe('dk-3-bd-hu-bug-ant')
    expect(M.parseId('Z-9')).toBeNull()
  })

  it('장난 대사(방귀 등)는 부모가 끄면 다른 대사로', () => {
    const id = Object.keys(M.NAMES).find((k) => M.NAMES[k].prank)!
    expect(M.monsterInfo(id).line).toContain('방귀')
    expect(M.monsterInfo(id, { prank: false }).line).not.toContain('방귀')
  })

  it('동생 모드는 부위마다 카드 2개, 빈 부위는 자동으로 채움', () => {
    for (const s of M.SLOTS) expect(M.optionsFor(s, 'dong', 1)).toHaveLength(2)
    expect(M.optionsFor('head', 'hyeong', 1)).toHaveLength(4)
    expect(M.optionsFor('leg', 'hyeong', 1)).toHaveLength(5)
    expect(M.canMerge({ head: 'cy' }, 'dong', 1)).toBe(true)
    expect(M.canMerge({ head: 'cy' }, 'hyeong', 3)).toBe(false)
    expect(M.canMerge({ head: 'cy', body: '1', leg: 'sp', arm: 'hu', wing: 'bd' }, 'hyeong', 3)).toBe(false)
    expect(M.canMerge({ head: 'cy', body: '1', leg: 'sp', arm: 'hu', wing: 'bd', horn: 'rb' }, 'hyeong', 3)).toBe(true)
    const choices = Object.fromEntries(M.SLOTS.map((s) => [s, M.optionsFor(s, 'dong', 1)])) as Record<M.Slot, M.Part[]>
    expect(M.fillEmpty({ head: 'li' }, choices, seq(0.9))).toEqual({ head: 'li', body: '2', leg: 'bd', arm: 'mk', wing: 'bug', horn: 'dk' })
    /* 부모가 다 꺼도 하나는 남김 */
    expect(M.optionsFor('horn', 'hyeong', 1, M.PARTS.horn.map((p) => 'horn:' + p.id))).toHaveLength(1)
  })

  it('따라 만들기: 다른 부위만 힌트 (벌 없음)', () => {
    const t = { head: 'cy', body: '2', leg: 'bd', arm: 'cr', wing: 'bat', horn: 'ant' }
    expect(M.judgeCopy(t, t).all).toBe(true)
    const j = M.judgeCopy(t, { ...t, wing: 'bd' })
    expect(j.all).toBe(false)
    expect(j.miss).toBe('wing')
    expect(M.copySlots(2)).toEqual(['head', 'body'])
    expect(M.copySlots(3)).toHaveLength(6)
  })

  it('도감 쪽은 만난 괴물만 머리별로', () => {
    const pages = M.dexPages(['cy-1-sp-hu-bd-rb', 'A-2-s-b', 'li-1-el-cr-bat-dk'])
    expect(pages.map((p) => p.ids.length)).toEqual([0, 2, 0, 1])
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
    const all = M.allCombos()
    for (let i = 0; i < 40; i++) l = M.pushMonster(l, { id: all[i], at: i })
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
    expect(story[0]).toBe('여기는 눈 오는 겨울 바다예요.')
    expect(story[1]).toBe('펭귄 세 마리가 살아요.')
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
    expect(D.rules('hyeong', 1).projects.length).toBeGreaterThan(3) /* 16차: 처음부터 모든 만들기 */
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
