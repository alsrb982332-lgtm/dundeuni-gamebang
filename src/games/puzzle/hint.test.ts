import { describe, expect, it } from 'vitest'
import { hintAfterAuto, hintFail, hintIdle, hintInit, hintPress, hintSelfPlace } from './hint'

describe('쏙쏙 퍼즐 힌트 버튼 (앱개선 C)', () => {
  it('처음엔 숨김, 연속 2번 실패하면 음성과 함께 나옴', () => {
    let s = hintInit(2)
    expect(s.shown).toBe(false)
    let r = hintFail(s, 3, 2); s = r[0]
    expect(r[1].show).toBe(false)
    r = hintFail(s, 1, 2); s = r[0]
    expect(r[1]).toEqual({ show: true, speak: true, auto: false })
    expect(s.shown).toBe(true)
  })

  it('중간에 맞추면 실패 횟수는 처음부터', () => {
    let s = hintFail(hintInit(2), 0, 2)[0]
    s = hintSelfPlace(s, 4, 2)
    expect(hintFail(s, 1, 2)[1].show).toBe(false)
  })

  it('부모 설정: 1번 / 3번 / 항상', () => {
    expect(hintFail(hintInit(1), 0, 1)[1].show).toBe(true)
    let s = hintInit(3)
    for (const i of [0, 1]) s = hintFail(s, i, 3)[0]
    expect(s.shown).toBe(false)
    expect(hintFail(s, 2, 3)[1].show).toBe(true)
    const a = hintInit(0)
    expect(a.shown).toBe(true)
    expect(hintSelfPlace(hintSelfPlace(a, 0, 0), 1, 0).shown).toBe(true) // 항상 보이기는 안 들어감
  })

  it('15초 가만히 있으면 나옴', () => {
    const s = hintInit(2)
    expect(hintIdle(s, 14000)[0].shown).toBe(false)
    expect(hintIdle(s, 15000)[1].show).toBe(true)
  })

  it('버튼이 나온 뒤 스스로 2조각을 이어 맞추면 들어감', () => {
    let s = hintIdle(hintInit(2), 16000)[0]
    s = hintSelfPlace(s, 0, 2)
    expect(s.shown).toBe(true)
    s = hintSelfPlace(s, 1, 2)
    expect(s.shown).toBe(false)
  })

  it('음성 안내는 한 판에 2번까지', () => {
    let s = hintInit(1)
    const speaks: boolean[] = []
    for (let k = 0; k < 4; k++) {
      const r = hintFail(s, k, 1); s = r[0]; speaks.push(r[1].speak)
      s = hintSelfPlace(hintSelfPlace(s, 10 + k, 1), 20 + k, 1) // 다시 들어가게
    }
    expect(speaks).toEqual([true, true, false, false])
  })

  it('첫 누르기 = 마지막으로 실패한 조각 길 안내, 또 누르면 대신 넣기 → 버튼 들어감', () => {
    let s = hintFail(hintFail(hintInit(2), 5, 2)[0], 2, 2)[0]
    let p = hintPress(s, [1, 2, 5], false, 2); s = p[0]
    expect(p[1]).toEqual({ i: 2, act: 'guide' })
    expect(s.shown).toBe(true)
    p = hintPress(s, [1, 2, 5], false, 2); s = p[0]
    expect(p[1]).toEqual({ i: 2, act: 'auto' })
    expect(s.shown).toBe(false)
    expect(s.fails).toBe(0)
  })

  it('길 안내 받은 조각을 또 실패하면 대신 넣기', () => {
    let s = hintIdle(hintInit(2), 15000)[0]
    s = hintPress(s, [0, 3], false, 2)[0]
    expect(s.guided).toBe(0)
    const r = hintFail(s, 0, 2)
    expect(r[1].auto).toBe(true)
    expect(hintAfterAuto(r[0], 2).shown).toBe(false)
  })

  it('동생(탭→탭)은 바로 대신 넣기, 실패한 조각이 없으면 남은 조각 중 하나', () => {
    const s = hintIdle(hintInit(2), 15000)[0]
    expect(hintPress(s, [4, 6], true, 2)[1]).toEqual({ i: 4, act: 'auto' })
    expect(hintPress(s, [], true, 2)[1]).toBe(null)
  })
})
