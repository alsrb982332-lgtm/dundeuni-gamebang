/* 28번 의뢰서: 놀이터 네 놀이의 규칙 */
import fs from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { learnState, recordAnswer, skillById, areaStage, SKILL_LIST } from '../../shared/learn/engine'
import { DINO_ONLY, issued } from '../../shared/learn/issued'
import { settingsStore } from '../../shared/settings'
import { textKey } from '../../shared/useVoice'
import { sha1hex as sha1 } from '../../shared/sha1'
import { ROWS, split } from '../hangul-town/data'
import { alike, LEN, makeMarch, makeRow, readings } from './marchRules'
import { countQ, makeHide } from './hideRules'
import { glue, makeLetters, opened, openedJong, SWAPS } from './letterRules'
import { makeStop, RULE, StopGame, type Hooks } from './stopRules'
import { pgLines, SPOTS, SYL_WORDS, whereEn } from './lines'

const pics = JSON.parse(fs.readFileSync('public/art/fluent/index.json', 'utf8')) as Record<string, string>
const hasPic = (e: string) => !!pics[[...e].map((c) => c.codePointAt(0)!.toString(16)).filter((h) => h !== 'fe0f').join('-')]
const START = JSON.stringify(learnState.get())
beforeEach(() => learnState.set(JSON.parse(START)))

describe('동물 행진대', () => {
  it('5,000줄: 답이 하나, 두 규칙으로 읽히지 않음, 닮은 동물 없음, 보기 4개', () => {
    for (let n = 0; n < 5000; n++) {
      const r = makeRow(1 + (n % 4))
      expect(r.seq).toHaveLength(LEN); expect(readings(r.seq, r.hole)).toEqual([r.ans])
      expect(new Set(r.opts).size).toBe(4); expect(r.opts.filter((o) => o === r.ans)).toHaveLength(1)
      expect(r.opts.some((a) => r.opts.some((b) => alike(a, b)))).toBe(false)
      if (n % 4 < 3) expect(r.hole).toBe(LEN - 1)
    }
  })
  it('한 판에 같은 줄이 없음', () => { for (let s = 1; s <= 4; s++) for (let n = 0; n < 50; n++) { const l = makeMarch(s, 5); expect(l).toHaveLength(5); expect(new Set(l.map((r) => r.seq.join())).size).toBe(5) } })
})
describe('꼭꼭 숨어라', () => {
  it('말한 곳과 숨은 곳이 늘 같음, 사자·호랑이는 같이 없음, 장면 답은 하나', () => {
    for (let n = 0; n < 400; n++) {
      const s = 1 + (n % 4), l = makeHide(s)
      expect(l).toHaveLength(5); expect(new Set(l.map((x) => x.id)).size).toBe(5); expect(new Set(l.map((x) => x.at)).size).toBe(5)
      expect(l.some((a) => l.some((b) => alike(a.id, b.id)))).toBe(false)
      for (const f of l) {
        if (s === 1) expect(f.say[0][0]).toBe(`Find the ${f.item}!`)
        if (s === 2) expect(f.say[0][0]).toBe(SPOTS.find((x) => x.id === f.at)!.en)
        if (s >= 3) { expect(new Set(f.cards!.map(whereEn)).size).toBe(4); expect(f.say[0][0].split('|')[1]).toBe(whereEn(f.cards![f.ok!])) }
        expect(skillById(f.skill)).toBeTruthy()
      }
    }
    for (let s = 1; s <= 4; s++) { const c = countQ(s); expect(c.ans).toBe(c.ask === 'found' ? 3 : 2); expect(c.opts).toContain(c.ans); expect(skillById(c.skill)).toBeTruthy() }
  })
})
describe('변신! 글자 로봇', () => {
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
        l.forEach((q, k) => {
          if (q.k === 'swap') { expect(st).toBe(4); expect(k).toBe(4); return }
          if (q.k === 'word') { expect(st <= 2).toBe(true); expect(q.opts).toHaveLength(4); expect(q.opts.filter((x) => x.w === q.w)).toHaveLength(1); expect(new Set(q.opts.map((x) => x.e)).size).toBe(4); for (const x of q.opts) expect(hasPic(x.e), x.w + x.e).toBe(true); return }
          expect(hasPic(q.e), q.w).toBe(true); expect(glue(q.parts)).toBe(q.syl)
          expect(new Set(q.opts).size).toBe(3); expect(q.opts.filter((x) => x === q.parts[q.miss])).toHaveLength(1)
          const ok = q.miss === 2 ? js : q.miss === 1 ? o.rows.map((r) => r.v) : o.cons
          expect(q.opts.every((x) => (ok as string[]).includes(x))).toBe(true); expect(skillById(q.skill)).toBeTruthy()
        })
      }
    }
  })
})
describe('달려라 멈춰라', () => {
  const play = (stage: number, hand: (g: StopGame, t: number) => void) => {
    const p = makeStop(stage), log: string[] = [], on = new Proxy({}, { get: (_, k) => (...a: unknown[]) => { log.push(String(k) + (typeof a[0] === 'number' ? a[0] : '')) } }) as Hooks, g = new StopGame(p.cmds, p.ids.length, on)
    let t = 0, wait = 0; g.begin()
    while (g.mode !== 'end' && t < 400) { t += 0.05; if (g.mode === 'stop' && (wait += 0.05) > 0.7) { wait = 0; g.said() } if (g.mode === 'rest' && (wait += 0.05) > 1) { wait = 0; g.next() } hand(g, t); g.step(0.05) }
    return { g, t, log }
  }
  it('계속 눌러도, 한 번도 안 눌러도, 마구 눌러도 별 5개로 끝남', () => {
    for (let s = 1; s <= 4; s++) for (let n = 0; n < 25; n++) {
      for (const hand of [(g: StopGame) => g.press(0), () => undefined, (g: StopGame) => { if (Math.random() < 0.5) g.press(Math.floor(Math.random() * g.run.length)); else g.release() }]) {
        const r = play(s, hand); expect(r.g.mode).toBe('end'); expect(r.g.stars).toBe(5); expect(r.g.log).toEqual(['star0', 'star1', 'star2', 'star3', 'star4'])
      }
    }
  })
  it('「Stop!」 뒤 0.6초 안에 누른 것은 실수가 아님, 그 뒤는 실수', () => {
    const mk = () => { const log: string[] = [], g = new StopGame(makeStop(1).cmds, 1, new Proxy({}, { get: (_, k) => () => { log.push(String(k)) } }) as Hooks); g.begin(); g.press(0); g.release(); while (g.mode === 'go') g.step(0.05); g.said(); return { g, log } }
    const a = mk(); a.g.step(RULE.grace - 0.05); a.g.press(0); a.g.release(); expect(a.log).not.toContain('oops')
    const b = mk(); b.g.step(RULE.grace + 0.05); b.g.press(0); expect(b.log).toContain('oops')
  })
  it('Go 길이가 2~4초로 섞임, 땅 친구는 달리는 친구만', () => { const len = Array.from({ length: 200 }, () => { const g = new StopGame(makeStop(1).cmds, 1, new Proxy({}, { get: () => () => undefined }) as Hooks); g.begin(); return g.len }); expect(Math.min(...len)).toBeLessThan(2.3); expect(Math.max(...len)).toBeGreaterThan(3.7); expect(Math.max(...len)).toBeLessThanOrEqual(4) })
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
