/* 28번 의뢰서: 놀이터 네 놀이의 규칙 */
import fs from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { learnState, recordAnswer, skillById, areaStage, SKILL_LIST } from '../../shared/learn/engine'
import { DINO_ONLY, issued } from '../../shared/learn/issued'
import { settingsStore } from '../../shared/settings'
import { textKey } from '../../shared/useVoice'
import { sha1hex as sha1 } from '../../shared/sha1'
import { ROWS, split } from '../hangul-town/data'
import { alike, fixes, LEN, makeMarch, makeOdd, makeRow, readings } from './marchRules'
import { makeHide } from './hideRules'
import { bugClash } from '../animal-race/bugs'
import { isBug } from '../animal-race/lines'
import { glue, makeLetters, opened, openedJong, SWAPS } from './letterRules'
import { makeStop, RULE, StopGame, type Hooks } from './stopRules'
import { pgLines, SYL_WORDS, whereEn } from './lines'

const pics = JSON.parse(fs.readFileSync('public/art/fluent/index.json', 'utf8')) as Record<string, string>
const hasPic = (e: string) => !!pics[[...e].map((c) => c.codePointAt(0)!.toString(16)).filter((h) => h !== 'fe0f').join('-')]
const START = JSON.stringify(learnState.get())
beforeEach(() => learnState.set(JSON.parse(START)))

describe('흔들흔들 다리 행진', () => {
  it('5,000줄: 답이 하나, 두 규칙으로 읽히지 않음, 닮은 동물 없음, 보기 4개', () => {
    for (let n = 0; n < 5000; n++) {
      const r = makeRow(1 + (n % 4))
      expect(r.seq).toHaveLength(LEN); expect(readings(r.seq, r.hole)).toEqual([r.ans])
      expect(new Set(r.opts).size).toBe(4); expect(r.opts.filter((o) => o === r.ans)).toHaveLength(1)
      expect(r.opts.some((a) => r.opts.some((b) => alike(a, b)))).toBe(false)
      if (n % 4 < 3) expect(r.hole).toBe(LEN - 1)
    }
  })
  it('잘못 선 친구 4,000줄: 고칠 자리가 하나뿐, 둘이 되풀이되는 줄, 1·2단계는 줄에 없던 친구', () => {
    for (let n = 0; n < 4000; n++) {
      const st = 1 + (n % 4), r = makeOdd(st); expect(fixes(r.seq)).toEqual([r.hole]); expect(r.seq[r.hole]).toBe(r.ans); expect(r.right).not.toBe(r.ans)
      const good = r.seq.map((x, k) => (k === r.hole ? r.right! : x)); expect(good.every((x, k) => x === good[k % 2])).toBe(true); expect(good.includes(r.ans)).toBe(st > 2)
    }
  })
  it('한 판: 빈자리 2 + 잘못 선 친구 2, 못 맞힌 줄부터, 쉬운 판은 보기 3개', () => { for (let s = 1; s <= 4; s++) for (let n = 0; n < 50; n++) { const l = makeMarch(s); expect(l.filter((r) => r.k === 'odd')).toHaveLength(2); expect(l).toHaveLength(4); expect(new Set(l.map((r) => r.seq.join())).size).toBe(4); const m = makeMarch(s, { carry: [l[1], l[2]], size: 3 }); expect(m.slice(0, 2).map((r) => r.seq)).toEqual([l[1].seq, l[2].seq]); expect(m.filter((r) => r.k === 'odd')).toHaveLength(2); for (const r of m) if (r.k === 'gap') { expect(r.opts).toHaveLength(3); expect(r.opts).toContain(r.ans) } } })
})
describe('살금살금 숨바꼭질', () => {
  it('말한 곳과 숨은 곳이 늘 같음, 사자·호랑이는 같이 없음, 장면 답은 하나', () => {
    for (let n = 0; n < 400; n++) {
      const s = 1 + (n % 4), l = makeHide(s)
      expect(l).toHaveLength(3); expect(new Set(l.map((x) => x.id)).size).toBe(3); expect(new Set(l.map((x) => x.at)).size).toBe(3)
      expect(l.some((a) => l.some((b) => alike(a.id, b.id)))).toBe(false)
      for (const f of l) {
        if (s <= 2) expect(f.say[0][0]).toBe(`${f.item[0].toUpperCase()}${f.item.slice(1)}!`)
        if (s >= 3) { expect(new Set(f.cards!.map(whereEn)).size).toBe(3); expect(f.say[0][0].split('|')[1]).toBe(whereEn(f.cards![f.ok!])) }
        expect(skillById(f.skill)).toBeTruthy()
      }
    }
    for (let s = 1; s <= 4; s++) for (let n = 0; n < 100; n++) { const l = makeHide(s), m = makeHide(s, { carry: l.slice(1), size: 3 }); expect(m.slice(0, 2).map((x) => x.id)).toEqual(l.slice(1).map((x) => x.id)); expect(new Set(m.map((x) => x.id)).size).toBe(3); expect(new Set(m.map((x) => x.at)).size).toBe(3); if (s >= 3) for (const f of m) { expect(f.cards).toHaveLength(3); expect(f.say[0][0].split('|')[1]).toBe(whereEn(f.cards![f.ok!])) } }

  })
})
describe('34번 곤충', () => {
  it('숨바꼭질 곤충 셋, 헷갈리는 짝 없음 · 3단계부터는 동물', () => { for (let n = 0; n < 300; n++) { const l = makeHide(1 + (n % 2), { bugs: true }); expect(l).toHaveLength(3); expect(l.every((x) => isBug(x.id))).toBe(true); for (const a of l) for (const b of l) if (a !== b) expect(bugClash(a.id, b.id)).toBe(false); expect(makeHide(3, { bugs: true }).some((x) => isBug(x.id))).toBe(false) } })
  it('행진은 네 줄 가운데 꼭 한 줄만 곤충, 섞이지 않음', () => { for (let n = 0; n < 300; n++) { const l = makeMarch(1 + (n % 4)), b = l.filter((r) => isBug(r.seq[0])); expect(b).toHaveLength(1); for (const r of l) for (const id of [...r.seq, ...r.opts]) expect(isBug(id)).toBe(r === b[0]); const m = makeMarch(1, { carry: b }); expect(m.filter((r) => isBug(r.seq[0]))).toHaveLength(1) } })
})
describe('로봇 충전소', () => {
  it('글자마다 그림 있는 낱말, 조각을 붙이면 그 글자', () => {
    for (const [w, e] of SYL_WORDS) { expect(hasPic(e), w + e).toBe(true); const s = split(w[0])!; expect(s.jong).toBe(''); expect(glue([s.cho, s.jung])).toBe(w[0]) }
    for (const x of SWAPS) for (const [j, w, e] of x.js) { const s = split(x.base)!; expect(glue([s.cho, s.jung, j])).toBe(w); expect(hasPic(e)).toBe(true) }
  })
  it('단계 1~4: 5문제, 답은 보기에 하나, 안 배운 글자는 보기에 없음', () => {
    for (const learned of [0, 3, ROWS.length]) {
      learnState.set((s) => ({ ...s, skills: Object.fromEntries(ROWS.slice(0, learned).map((r) => [r.skill, { recent: Array(10).fill(true), n: 10, ok: 10, first: '2027-01-01', last: '2027-01-01', done: '2027-01-01' }])) }))
      for (let n = 0; n < 200; n++) {
        const st = 1 + (n % 4), l = makeLetters(st), o = opened(), js = openedJong()
        expect(l).toHaveLength(5)
        const en = l.filter((q) => q.k === 'en').length; expect([2, 3]).toContain(en) /* 한글·영어 번갈아 */
        l.forEach((q, i) => { if (i) expect((q.k === 'en') !== (l[i - 1].k === 'en')).toBe(true) })
        l.forEach((q) => {
          if (q.k === 'en') { expect(q.opts).toHaveLength(4); expect(new Set(q.opts.map((x) => x.w)).size).toBe(4); expect(q.opts.some((x) => x.w === (q.first ? q.w[0] : q.w))).toBe(true); expect(q.pics).toBe(st <= 1); expect(l.some((x) => x.w === q.ko)).toBe(false); expect(skillById(q.skill)!.stage).toBeLessThanOrEqual(st); return }
          if (q.k === 'word') { expect(st <= 2).toBe(true); expect(q.opts).toHaveLength(4); expect(q.opts.filter((x) => x.w === q.w)).toHaveLength(1); expect(new Set(q.opts.map((x) => x.e)).size).toBe(4); for (const x of q.opts) expect(hasPic(x.e), x.w + x.e).toBe(true); return }
          expect(hasPic(q.e), q.w).toBe(true); expect(glue(q.parts)).toBe(q.syl)
          expect(new Set(q.opts).size).toBe(Math.min(4, (q.miss === 2 ? js : q.miss === 1 ? o.rows : o.cons).length)); expect(q.opts.filter((x) => x === q.parts[q.miss])).toHaveLength(1)
          const ok = q.miss === 2 ? js : q.miss === 1 ? o.rows.map((r) => r.v) : o.cons
          expect(q.opts.every((x) => (ok as string[]).includes(x))).toBe(true); expect(skillById(q.skill)).toBeTruthy()
        })
      }
    }
  })
})
describe('로봇이 돌아본다!', () => {
  type Hand = (g: StopGame, t: number) => void
  const play = (stage: number, hand: Hand) => {
    const p = makeStop(stage), g = new StopGame(p.cmds, new Proxy({}, { get: () => () => undefined }) as Hooks)
    let t = 0, wait = 0; g.begin()
    while (g.mode !== 'end' && t < 400) { t += 0.05; if (g.mode === 'stop' || g.mode === 'listen' || g.mode === 'rest') { if ((wait += 0.05) > 0.7) { wait = 0; if (g.mode === 'rest') g.next(); else g.said() } } hand(g, t); if (g.mode !== 'rest') g.step(0.05) }
    return g
  }
  const rate = (stage: number, hand: Hand, n = 200) => { let w = 0; for (let k = 0; k < n; k++) { const g = play(stage, hand); expect(g.mode).toBe('end'); if (g.won) w++ } return w / n }
  it('누르고만 있거나, 마구 누르거나, 안 누르면 못 이김 (멈추지 않고 끝까지 감)', () => {
    for (let s = 1; s <= 4; s++) {
      expect(rate(s, (g) => { if (g.held < 0) g.press(0) })).toBe(0)
      expect(rate(s, () => undefined, 20)).toBe(0)
      expect(rate(s, (g) => { if (Math.random() < 0.3) g.press(Math.floor(Math.random() * (s > 1 ? 3 : 1))); else g.release() })).toBeLessThan(0.05)
    }
  })
  it('잘 듣고 하면 늘 이김, 기회는 7번까지', () => {
    for (let s = 1; s <= 4; s++) expect(rate(s, (g) => { const c = g.cmd; if (g.mode === 'go') { if (g.held !== c.lane) g.press(c.lane); if (g.part >= 1) g.release() } else if (g.mode === 'jump') { if (g.count < c.n && g.rest >= 0.3) g.press(0); g.held = -1 } else g.release() }, 40)).toBe(1)
  })
  it('가짜 말은 1단계 세 번째부터, 진짜는 늘 7번', () => { for (let n = 0; n < 200; n++) { const l = makeStop(1).cmds; expect(l.filter((c) => c.kind !== 'fake')).toHaveLength(RULE.turns); expect(l.findIndex((c) => c.kind === 'fake')).toBeGreaterThanOrEqual(2); for (const st of [2, 3, 4]) expect(makeStop(st).cmds.some((c) => c.kind === 'fake')).toBe(false) } })
})
describe('공룡나라를 숨긴 뒤 배움', () => {
  it('공룡나라에서만 내던 기술은 셈에서 빠지고, 생각 1~4단계가 모두 올라감', () => {
    for (const id of DINO_ONLY) { expect(issued(id, false)).toBe(false); expect(issued(id, true)).toBe(true) }
    settingsStore.patch({ dinoShow: false })
    learnState.set((s) => ({ ...s, auto: { ...s.auto, think: 1 } }))
    for (let st = 1; st < 4; st++) {
      expect(areaStage('think')).toBe(st)
      for (const k of SKILL_LIST.filter((x) => x.area === 'think' && x.stage === st && !x.extra && issued(x.id, false))) for (let n = 0; n < 10 && areaStage('think') === st; n++) recordAnswer({ skill: k.id, item: 't' + n, firstTry: true, game: 't' }, undefined)
      expect(areaStage('think')).toBe(st + 1)
    }
  })
})
it('놀이터의 모든 말에 고급 목소리 파일이 있음', () => {
  const names = new Set(fs.readFileSync('public/audio/tts/names.txt', 'utf8').match(/.{16}/g) ?? [])
  expect(pgLines().filter(([t, l]) => !names.has(sha1(textKey(t, l)).slice(0, 16))).map(([t]) => t)).toEqual([])
})
