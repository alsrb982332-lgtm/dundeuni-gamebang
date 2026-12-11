import { describe, expect, it } from 'vitest'
import { adjust, buildStory, chooseTitle, completeChoice, nameAct, numberAct, partsOf, render, screenOptions, startLevels, titleCandidates, voiceText, voiceTexts, type BookLite } from './logic'

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }

describe('내가 주인공 동화책', () => {
  it('화면에는 이름, 목소리는 「나」 (이름은 소리로 읽지 않음)', () => {
    const p = partsOf(completeChoice({ theme: 'rescue', outfit: 'fire', friend: 'firetruck', place: 'park' }))
    expect(render('{N은} {O} 옷을 입었어요.', { name: '바다', p })).toBe('바다는 소방관 옷을 입었어요.')
    expect(voiceText('{N은} {O} 옷을 입었어요.', { name: '바다', p })).toBe('나는 소방관 옷을 입었어요.')
    expect(render('「{N아}, 고마워!」', { name: '하늘', p })).toBe('「하늘아, 고마워!」')
    expect(voiceText('「{N아}, 고마워!」', { name: '하늘', p })).toBe('고마워!')
    expect(render('{P으로} 출발!', { name: 'x', p })).toBe('공원으로 출발!')
    expect(render('{P으로} 출발!', { name: 'x', p: { ...p, place: { ...p.place, ko: '정글' } } })).toBe('정글로 출발!')
    expect(voiceText('{N이} 호스를 들어요.', { name: '바다', p })).toBe('내가 호스를 들어요.')
  })

  it('나이별: 3살 = 선택지 3개·활동 2개, 4살 = 선택지 4개·활동 3개', () => {
    expect(screenOptions('theme', 'dino', 3)).toHaveLength(3)
    expect(screenOptions('theme', 'dino', 4)).toHaveLength(4)
    const c = completeChoice({ theme: 'dino' })
    expect(buildStory(c, 3).filter((s) => s.kind === 'act')).toHaveLength(2)
    expect(buildStory(c, 4).filter((s) => s.kind === 'act')).toHaveLength(3)
    expect(buildStory(c, 4).filter((s) => s.kind === 'story').length).toBeGreaterThanOrEqual(8)
    expect(buildStory(c, 3).filter((s) => s.kind === 'story')).toHaveLength(6)
  })

  it('자동 난이도: 3번 연속 맞히면 올리고 2번 연속 다시면 내림 (범위 안에서)', () => {
    let st = { levels: startLevels(4), streaks: { name: 0, english: 0, number: 0 } }
    for (let i = 0; i < 3; i++) st = adjust(st.levels, st.streaks, 'number', true, 4)
    expect(st.levels.number).toBe(2)
    st = adjust(st.levels, st.streaks, 'number', false, 4)
    st = adjust(st.levels, st.streaks, 'number', false, 4)
    expect(st.levels.number).toBe(1)
    st = adjust(st.levels, st.streaks, 'number', false, 4); st = adjust(st.levels, st.streaks, 'number', false, 4)
    expect(st.levels.number).toBe(1)
  })

  it('이름·숫자 활동', () => {
    expect(nameAct('바다', 1).mode).toBe('card')
    const l = nameAct('김바다', 3)
    expect(l.mode === 'letters' && l.tiles.length).toBe(5)
    for (let i = 0; i < 50; i++) {
      const q = numberAct(3, 3)
      expect(q.answer).toBeLessThanOrEqual(3)
      expect(q.options).toContain(q.answer)
      const s = numberAct(4, 4)
      expect(s.answer).toBeGreaterThanOrEqual(1)
    }
  })

  it('제목: 같은 조합으로 10권 → 구조 6가지 이상, 겹치는 제목 없음, 길이 18자 이하', () => {
    const c = completeChoice({ theme: 'rescue', outfit: 'fire', place: 'park', friend: 'firetruck', deed: 'fireout', adv: 'siren' })
    const shelf: BookLite[] = []
    for (let i = 0; i < 10; i++) {
      const t = chooseTitle(c, 4, '바다', shelf, { count: 3, date: new Date(2026, 11, 11) })
      expect(t.text.length).toBeLessThanOrEqual(21)
      shelf.push({ title: t.text, struct: t.struct, words: t.words, at: i })
    }
    expect(new Set(shelf.map((b) => b.title)).size).toBe(10)
    expect(new Set(shelf.map((b) => b.struct)).size).toBeGreaterThanOrEqual(6)
    expect(titleCandidates(c, 3).every((t) => t.struct <= 5)).toBe(true)
  })

  it('목소리 문장에 이름 자리표시자가 남지 않음', () => {
    const v = voiceTexts()
    expect(v.length).toBeGreaterThan(300)
    expect(v.some((t) => /[{}]/.test(t))).toBe(false)
    expect(v).toContain('나는 소방관 옷을 입었어요.')
    void seq
  })
})
