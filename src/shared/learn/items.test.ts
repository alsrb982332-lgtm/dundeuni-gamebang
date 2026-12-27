import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import { clayPic, keyOf } from '../art/pics'
import { CLAY_DINOS } from '../art/clay'
import { ORD_DINOS } from '../../games/num-think/Num'
import { T as NT } from '../../games/num-think/lines'
import ND from '../../games/num-think/data.json'
import HW from '../../games/hangul-town/data/words.json'
import WI from './write-items.json'
import WP from './write-pics.json'
import OS from '../../games/num-think/openStory.json'

/* 18차 8번: npm run check:items — 묻는 말의 종류와 보기 그림의 종류가 맞는지
   (예전 「몇 번째 공룡」 줄에 악어·개구리가 섞여 나온 문제) · 그림이 실제로 있는지 · 한 문제 안에 같은 그림이 둘 나오지 않는지 */
const FLUENT = JSON.parse(fs.readFileSync('public/art/fluent/index.json', 'utf8')) as Record<string, string>
const hasPic = (e: string) => { const c = clayPic(e); if (c) return fs.existsSync('public/art/clay/' + c.split('art/clay/')[1]); const k = keyOf(e); return !!(FLUENT[k] ?? FLUENT[k.split('-')[0]]) }
const NOT_DINO = [42, 44, 46, 92, 94, 98] /* 익룡·어룡·수장룡 (공룡이 아님) */

describe('몇 번째 줄: 「공룡」을 물으면 줄에 선 것은 모두 공룡', () => {
  it('점토 공룡만, 바다 파충류·익룡 없음, 서로 다른 공룡', () => {
    expect(ORD_DINOS.every((n) => CLAY_DINOS.includes(n))).toBe(true)
    expect(ORD_DINOS.some((n) => NOT_DINO.includes(n))).toBe(false)
    expect(new Set(ORD_DINOS).size).toBe(ORD_DINOS.length)
    expect(ORD_DINOS.length).toBeGreaterThanOrEqual(8) /* 줄이 8마리까지 */
    for (let k = 1; k <= 8; k++) expect(NT.ord(k, false)).toContain('공룡')
  })
  it('그림 파일이 모두 있음', () => {
    for (const n of ORD_DINOS) expect(fs.existsSync(`public/art/clay/dino/${String(n).padStart(3, '0')}.webp`)).toBe(true)
  })
})

describe('한글 마을 낱말', () => {
  type Theme = { id: string; words: string[][] }
  const themes = (HW as unknown as { themes: Theme[] }).themes
  it('낱말마다 그림이 있고, 한 주제 안에 같은 그림이 둘 없음 (찾기 문제가 헷갈리지 않게)', () => {
    const bad: string[] = []
    for (const t of themes) {
      const seen = new Map<string, string>()
      for (const [w, e] of t.words) {
        if (!hasPic(e)) bad.push(`${t.id}:${w} 그림 없음 ${e}`)
        if (seen.has(e)) bad.push(`${t.id}: ${seen.get(e)}·${w} 같은 그림 ${e}`)
        seen.set(e, w)
      }
    }
    expect(bad).toEqual([])
  })
})

describe('쓰기 미션 낱말 (18차 2번·11번)', () => {
  const ko = Object.values((WI as unknown as { ko: Record<string, { plain: string[]; batchim: string[] }> }).ko).flatMap((x) => [...x.plain, ...x.batchim])
  const kp = (WP as unknown as { ko: Record<string, string> }).ko
  const ep = (WP as unknown as { en: Record<string, string> }).en
  it('그림이 정해진 낱말은 모두 미션 목록에 있고, 그림 파일이 있음', () => {
    for (const w of Object.keys(kp)) { expect(ko).toContain(w); expect(hasPic(kp[w])).toBe(true) }
    for (const w of Object.keys(ep)) { expect((WI as unknown as { en: string[] }).en).toContain(w); expect(hasPic(ep[w])).toBe(true) }
    expect(hasPic((WP as unknown as { num: string }).num)).toBe(true)
  })
})

describe('수·생각 놀이터 나누기 물건', () => {
  it('색·모양·쓰임이 이름표에 있는 것', () => {
    const d = ND as unknown as { sortItems: { e: string; w: string; color: string; shape: string; use: string }[]; colorName: Record<string, string>; useName: Record<string, string> }
    for (const s of d.sortItems) {
      expect(d.colorName[s.color], s.w).toBeTruthy()
      expect(d.useName[s.use], s.w).toBeTruthy()
      expect(hasPic(s.e), s.w + ' 그림').toBe(true)
    }
  })
})

/* 18차 3번: 오늘의 생각 — 모든 질문·모든 보기에 이야기가 있음 (변신 말·그림·영어·누르기 2번·생각 하나 더 3개) */
describe('오늘의 생각: 질문·보기마다 이야기', () => {
  it('빠진 보기 없음 · 그림이 있음', () => {
    type S = { say: string; pic: string; en: string; taps: string[]; more: { q: string; ideas: string[][] } }
    const ST = OS.stories as unknown as Record<string, S>[]
    expect(ST.length).toBe(ND.open.length)
    ND.open.forEach((o, i) => {
      for (const [w] of o.ideas) {
        const s = ST[i][w]
        expect(s, `${o.q} → ${w}`).toBeTruthy()
        expect(s.say.length).toBeGreaterThan(3)
        expect(/^[a-z ]+$/.test(s.en)).toBe(true)
        expect(s.taps.length).toBe(2)
        expect(s.more.ideas.length).toBe(3)
        for (const e of [s.pic, ...s.more.ideas.map((x) => x[1])]) expect(hasPic(e), `${w}: ${e}`).toBe(true)
      }
      expect(Object.keys(ST[i]).sort()).toEqual(o.ideas.map((x) => x[0]).sort())
    })
  })
})
