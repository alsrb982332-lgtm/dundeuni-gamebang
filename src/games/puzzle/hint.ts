/* 쏙쏙 퍼즐 힌트 버튼 규칙 — 앱개선 개발서 C (2026-12-06)
   - 처음엔 숨김. 끌기 실패가 연속 hintAt 번(기본 2) 또는 15초 가만히 있으면 나옴 (hintAt 0 = 항상 보이기)
   - 버튼이 나온 뒤 스스로 2조각을 이어서 맞추면 다시 들어감
   - 누르면 2단계: ① 길 안내(손가락 시범) ② 같은 조각을 또 실패하거나 또 누르면 대신 넣기. 동생(탭→탭)은 바로 대신 넣기
   - 레벨에는 「대신 넣기」만 셈 (길 안내는 안 셈)
   - 음성 안내는 한 판에 처음 2번만, 그다음은 띠링 소리만 */
export type HintAt = 0 | 1 | 2 | 3
export const IDLE_SHOW_MS = 15000
export const SPEAK_MAX = 2

export type HintState = {
  fails: number /* 이어진 끌기 실패 */
  streak: number /* 버튼이 나온 뒤 스스로 이어 맞춘 조각 */
  shown: boolean
  offers: number /* 이번 판에 음성으로 안내한 횟수 */
  guided: number | null /* 길 안내를 받은 조각 */
  last: number | null /* 마지막으로 실패한 조각 */
}
export type Show = { show: boolean; speak: boolean }

export const hintInit = (at: HintAt): HintState => ({ fails: 0, streak: 0, shown: at === 0, offers: 0, guided: null, last: null })

const reveal = (s: HintState): [HintState, Show] =>
  s.shown ? [s, { show: false, speak: false }] : [{ ...s, shown: true, streak: 0, offers: s.offers + 1 }, { show: true, speak: s.offers < SPEAK_MAX }]

/** 끌기 실패 (20px 넘게 끌어 그림판 위에 놓았는데 안 붙음). 길 안내 받은 조각을 또 실패하면 auto = 대신 넣기 */
export function hintFail(s: HintState, i: number, at: HintAt): [HintState, Show & { auto: boolean }] {
  if (s.guided === i) return [{ ...s, fails: 0, last: i }, { show: false, speak: false, auto: true }]
  const n: HintState = { ...s, fails: s.fails + 1, streak: 0, last: i }
  if (at > 0 && n.fails >= at) { const [r, sh] = reveal(n); return [r, { ...sh, auto: false }] }
  return [n, { show: false, speak: false, auto: false }]
}

/** 스스로 맞춤 (힌트 없이) */
export function hintSelfPlace(s: HintState, i: number, at: HintAt): HintState {
  const n: HintState = { ...s, fails: 0, guided: s.guided === i ? null : s.guided, streak: s.shown ? s.streak + 1 : 0 }
  if (at > 0 && n.shown && n.streak >= 2 && n.guided == null) return { ...n, shown: false, streak: 0 }
  return n
}

/** 가만히 있은 시간 */
export function hintIdle(s: HintState, idleMs: number): [HintState, Show] {
  if (s.shown || idleMs < IDLE_SHOW_MS) return [s, { show: false, speak: false }]
  return reveal(s)
}

/** 힌트 버튼 누름 → 어떤 조각에 무엇을 할지 */
export function hintPress(s: HintState, left: number[], direct: boolean, at: HintAt): [HintState, { i: number; act: 'guide' | 'auto' } | null] {
  if (!left.length) return [s, null]
  const pick = s.guided != null && left.includes(s.guided) ? s.guided : s.last != null && left.includes(s.last) ? s.last : left[0]
  if (direct || s.guided === pick) return [{ ...s, guided: null, fails: 0, streak: 0, shown: at === 0, last: null }, { i: pick, act: 'auto' }]
  return [{ ...s, guided: pick, fails: 0, streak: 0 }, { i: pick, act: 'guide' }]
}

/** 대신 넣기가 끝난 뒤 (실패로 넘어간 경우도) 버튼 들어가기 */
export const hintAfterAuto = (s: HintState, at: HintAt): HintState => ({ ...s, guided: null, fails: 0, streak: 0, shown: at === 0, last: null })
