/* 수 읽기 (앱개선 B, 2026-12-06) — 상상도화지·숫자 친구 카드·낚시 놀이가 같이 씀
   1단계 따라 쓰기 복사본(public/legacy/trace/index.html)에도 같은 표가 있음 (iframe 이라 가져올 수 없어서) — 고치면 같이 */
export const NATIVE_COUNT = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'] /* 셀 때 */
export const NATIVE_ADN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'] /* 단위 앞 (세 대, 두 마리) */
const EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** 한자어: 3 → 삼, 25 → 이십오 */
export function sino(n: number) {
  if (n === 0) return '영'
  if (n === 100) return '백'
  const d = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], t = Math.floor(n / 10), o = n % 10
  return (t ? (t === 1 ? '' : d[t]) + '십' : '') + d[o]
}
/** 고유어로 세기: 하나, 둘 … 열 (넘으면 숫자 그대로) */
export const countAloud = (n: number) => NATIVE_COUNT[n] ?? String(n)
/** 영어 (0~10) */
export const english = (n: number) => EN[n] ?? String(n)
/** 단위와 함께: (3, '대') → 「세 대」, 10 넘으면 「12 개」 */
export const countWord = (n: number, counter: string) => `${n >= 1 && n <= 10 ? NATIVE_ADN[n] : n} ${counter}`.trim()
/** 「자동차 세 대」 · 0 이면 이름만 */
export const countPhrase = (name: string, n: number, counter: string) => (n === 0 || !counter ? name : `${name} ${countWord(n, counter)}`)
