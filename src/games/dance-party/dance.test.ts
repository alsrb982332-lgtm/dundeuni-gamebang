import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { accelAt, babyMove, BABY_MOVES, Clock, inFreezeWindow, lineAt, midiOf, moveAt, MOVES, parseNotes, pickFreezes, timeline, type Song } from './logic'

const dir = path.join(__dirname, 'data/songs')
const SONGS: Song[] = fs.readdirSync(dir).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }

describe('19차 D: 든든 댄스파티 곡 데이터', () => {
  it('모든 곡 JSON 읽기 — 음 높이·동작이 다 알려진 것, 가사 소리마디 수 = 음표 수', () => {
    expect(SONGS.length).toBeGreaterThanOrEqual(8)
    for (const s of SONGS) {
      expect(s.bpm).toBeGreaterThan(60)
      for (const ln of s.lines) {
        const notes = parseNotes(ln.n)
        for (const tok of ln.n.split(/\s+/)) if (!tok.startsWith('R')) expect(midiOf(tok.split(':')[0]), `${s.id} ${tok}`).not.toBeNull()
        const syl = [...ln.t].filter((c) => /[가-힣]/.test(c)).length
        expect(syl, `${s.id}: ${ln.t}`).toBe(notes.filter((n) => n.midi != null).length)
        const mv = typeof ln.m === 'string' ? [ln.m] : ln.m.map((x) => x[1])
        for (const m of mv) expect(MOVES[m], `${s.id} ${m}`).toBeTruthy()
      }
    }
    /* 아기 댄스파티: 작은 별 · 나비야 · 든든이 댄스 · 곰 세 마리 */
    expect(SONGS.filter((s) => s.baby).map((s) => s.id).sort()).toEqual(['butterfly', 'dundeuni', 'threebears', 'twinkle'])
  })
  it('박 → 동작 타임라인 (줄 안에서 바뀌는 동작, 반복)', () => {
    const s = SONGS.find((x) => x.id === 'dundeuni')!
    const tl = timeline(s)
    expect(tl.passBeats).toBe(32)
    expect(tl.total).toBe(64)
    expect(moveAt(tl, 0)).toBe('wiggle')
    expect(moveAt(tl, 9)).toBe('clap')
    expect(moveAt(tl, 16)).toBe('spin')
    expect(moveAt(tl, 20.5)).toBe('jump')
    expect(moveAt(tl, 33)).toBe('wiggle')
    expect(lineAt(tl, 25)).toBe(3)
  })
  it('얼음 땡 멈춤 시점은 허용 구간 안, 서로 8박 넘게 떨어짐', () => {
    for (const s of SONGS) {
      const tl = timeline(s)
      for (const r of [seq(0), seq(0.5, 0.2, 0.9), seq(0.99)]) {
        const f = pickFreezes(s, tl, r)
        expect(f.length).toBeGreaterThan(0)
        for (const b of f) expect(inFreezeWindow(s, tl, b), `${s.id} ${b}`).toBe(true)
        for (let i = 1; i < f.length; i++) expect(f[i] - f[i - 1]).toBeGreaterThan(8)
      }
    }
  })
  it('오디오 시계: 빠르기 바꾸기 · 얼음 멈춤에도 박이 이어짐', () => {
    const c = new Clock(10, 0.5) // 120 bpm
    expect(c.beatAt(11).beat).toBeCloseTo(2)
    c.retime(4, 0.4) // 4박부터 빠르게
    expect(c.timeOf(4)).toBeCloseTo(12)
    expect(c.beatAt(12.4).beat).toBeCloseTo(5)
    const t6 = c.timeOf(6)
    c.hold(6, 3, 0.4) // 6박에서 3초 얼음
    expect(c.beatAt(t6 + 1)).toEqual({ beat: 6, frozen: true })
    expect(c.beatAt(t6 + 3.4).beat).toBeCloseTo(7)
    expect(c.beatAt(t6 + 3.4).frozen).toBe(false)
  })
  it('몸 노래는 부를 때마다 빨라짐, 아기 동작은 세 가지만', () => {
    const s = SONGS.find((x) => x.id === 'body')!
    const tl = timeline(s)
    expect(accelAt(s, tl, 0)).toBe(1)
    expect(accelAt(s, tl, tl.passBeats * 2 + 1)).toBe(1.3)
    for (const m of Object.keys(MOVES)) expect(BABY_MOVES).toContain(babyMove(m as never))
  })
})
