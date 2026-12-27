import { describe, expect, it } from 'vitest'
import { classify, freshWx, HELLO, INTRO_FIRST, INTRO_LATER, pickFresh, planGreeting, planQuestions, QUESTIONS, show, SPECIAL_WX, voice, voiceTexts } from './logic'

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }

describe('마음일기 말 만들기', () => {
  it('이름은 화면에만, 목소리는 이름 없이', () => {
    expect(show('{N아}, 잘 자.', '하늘이')).toBe('하늘아, 잘 자.')
    expect(show('{N아}, 잘 자.', '바다')).toBe('바다야, 잘 자.')
    expect(show('아하, {N이} 왔구나!', '형')).toBe('아하, 형이가 왔구나!')
    expect(voice('{N아}, 잘 자.')).toBe('잘 자.')
    expect(voice('좋은 꿈 꿔, {N아}. 꿈에서 놀자')).not.toMatch(/\{|아\./)
    for (const t of voiceTexts()) expect(t).not.toMatch(/[{}]/)
  })
  it('3일 안에 쓴 말은 피함', () => {
    const used = { [HELLO[0].id]: '2026-12-10' }
    for (let i = 0; i < 20; i++) expect(pickFresh(HELLO, used, '2026-12-11', () => i / 20).id).not.toBe(HELLO[0].id)
    expect(pickFresh(HELLO, used, '2026-12-14', () => 0).id).toBe(HELLO[0].id)
  })
  it('인사: 처음은 자기소개, 첫눈은 특별 인사, 동생은 한마디', () => {
    const base = { used: {}, today: '2026-12-11', date: new Date(2026, 11, 11) }
    expect(planGreeting({ ...base, kid: 'hyeong', first: true, wx: null })).toBe(INTRO_FIRST)
    /* 19차: 둘째 날부터 하루 한 문장씩 나머지 소개 */
    expect(planGreeting({ ...base, kid: 'hyeong', first: false, wx: null })[1]).toBe(INTRO_LATER[0])
    expect(planGreeting({ ...base, kid: 'dong', first: false, wx: 'snow', firstSnow: true })[1]).toBe(SPECIAL_WX.snow)
    expect(planGreeting({ ...base, kid: 'dong', first: false, wx: 'rain' })).toHaveLength(2)
  })
  it('슬픈 날은 「싫었던 것」을 묻지 않고, 싫었던 것 뒤엔 좋은 질문', () => {
    for (let k = 0; k < 30; k++) {
      const r = seq(((k * 7) % 10) / 10, ((k * 3) % 10) / 10, 0.1)
      const qs = planQuestions('hyeong', 'sad', {}, '2026-12-11', null, r)
      expect(qs.some((q) => q.cat === 'dislike')).toBe(false)
      const q2 = planQuestions('hyeong', 'happy', {}, '2026-12-11', null, seq(0.1, 0.1, 0.1))
      expect(q2[q2.length - 1].cat).not.toBe('dislike')
    }
    const dong = planQuestions('dong', 'happy', {}, '2026-12-11', null, () => 0.3)
    expect(dong).toHaveLength(2)
    expect(QUESTIONS.length).toBeGreaterThan(5)
  })
  it('날씨 분류와 12시간 기억', () => {
    expect(classify({ code: 73, tmax: 1, tmin: -3, wind: 5 })).toBe('snow')
    expect(classify({ code: 61, tmax: 10, tmin: 3, wind: 5 })).toBe('rain')
    expect(classify({ code: 0, tmax: 5, tmin: -2, wind: 5 })).toBe('cold')
    expect(classify({ code: 0, tmax: 20, tmin: 10, wind: 5, pm10: 100 })).toBe('dust')
    expect(classify({ code: 1, tmax: 20, tmin: 10, wind: 5 })).toBe('clear')
    const w = { at: 0, today: 'clear' as const, tomorrow: null, place: 'seoul' }
    expect(freshWx(w, 3600e3)).toBe(w)
    expect(freshWx(w, 13 * 3600e3)).toBeNull()
  })
})
