import WORDS_JSON from './data/words.json'
import PLAY from './data/play.json'

/* 13번 B 한글 마을 자료 (React 없이 — scripts/collect-lines.mjs 도 불러 씀) */

export type Word = { w: string; e: string; adj: string; mim: string; s: string; theme: string; ti: number }
export type Theme = { id: string; name: string; pic: string }
export const THEMES: Theme[] = WORDS_JSON.themes.map((t) => ({ id: t.id, name: t.name, pic: t.pic }))
export const WORDS: Word[] = WORDS_JSON.themes.flatMap((t, ti) => t.words.map(([w, e, adj, mim, s]) => ({ w, e, adj, mim, s, theme: t.id, ti })))
/** 21차 2-3: 그림이 헷갈리는 짝 — 한 화면에 같이 내지 않음 */
const CLASH = [['밥', '김밥'], ['국', '국수']]
export const clash = (a: string, b: string) => CLASH.some((p) => p.includes(a) && p.includes(b) && a !== b)
export const wordOf = (w: string) => WORDS.find((x) => x.w === w)

/** 2027-01-02 부모 요청: 쉬운 단계에서 쓰는 낱말 — 그림만 보고 무엇인지 바로 아는 것만 (삼촌·인사·국처럼 그림으로 헷갈리는 것은 뺌) */
const HARD = ['형', '누나', '동생', '삼촌', '친구', '가족', '인사', '할머니', '할아버지', '머리', '이', '팔', '다리', '얼굴', '국', '국수', '김밥', '파도', '모래', '조개', '헬리콥터', '지하철', '택시', '전등', '텔레비전', '원피스', '목도리', '단추', '외투', '회전목마', '관람차', '킥보드', '요요', '나팔', '바람', '번개', '천둥', '화석', '발자국', '화산', '초식공룡', '익룡', '풀', '도마뱀', '숲', '알']
export const EASY_WORDS = WORDS.filter((x) => !HARD.includes(x.w))

/* ---------- 한글 짜임 ---------- */
export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ']
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
export const split = (ch: string) => { const k = ch.charCodeAt(0) - 0xac00; return k < 0 || k > 11171 ? null : { cho: CHO[Math.floor(k / 588)], jung: JUNG[Math.floor((k % 588) / 28)], jong: JONG[k % 28] } }
export const join = (cho: string, jung: string, jong = '') => String.fromCharCode(0xac00 + CHO.indexOf(cho) * 588 + JUNG.indexOf(jung) * 28 + JONG.indexOf(jong))
export const hasBatchim = (w: string) => !!split(w.at(-1) ?? '')?.jong
/** 조사: 은/는 · 이/가 · 을/를 · 와/과 · 이야/야 */
export function josa(w: string, t: '은' | '이' | '을' | '과' | '이야') {
  const b = hasBatchim(w)
  return w + ({ 은: b ? '은' : '는', 이: b ? '이' : '가', 을: b ? '을' : '를', 과: b ? '과' : '와', 이야: b ? '이야' : '야' }[t])
}
/** 첫소리 (초성) */
export const firstSound = (w: string) => split(w[0])?.cho ?? w[0]

/* ---------- 글자 공장: ㅏ 줄 → ㅓ → ㅗ → ㅜ → ㅡ → ㅣ (자음 14개 순서대로) ---------- */
export const BASIC_CONS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
export const ROWS = [
  { v: 'ㅏ', skill: 'ko.syllable.a' }, { v: 'ㅓ', skill: 'ko.syllable.eo' }, { v: 'ㅗ', skill: 'ko.syllable.o' },
  { v: 'ㅜ', skill: 'ko.syllable.u' }, { v: 'ㅡ', skill: 'ko.syllable.eu' }, { v: 'ㅣ', skill: 'ko.syllable.i' },
]
/** 모음 이름 (읽는 소리) */
export const VOWEL_SAY: Record<string, string> = { 'ㅏ': '아', 'ㅓ': '어', 'ㅗ': '오', 'ㅜ': '우', 'ㅡ': '으', 'ㅣ': '이' }
export const CONS_NAME: Record<string, string> = { 'ㄱ': '기역', 'ㄴ': '니은', 'ㄷ': '디귿', 'ㄹ': '리을', 'ㅁ': '미음', 'ㅂ': '비읍', 'ㅅ': '시옷', 'ㅇ': '이응', 'ㅈ': '지읒', 'ㅊ': '치읓', 'ㅋ': '키읔', 'ㅌ': '티읕', 'ㅍ': '피읖', 'ㅎ': '히읗' }

/* ---------- 받침 다리 ---------- */
export const BRIDGE = {
  groups: PLAY.bridge.groups,
  skill: PLAY.bridge.skill as Record<string, string>,
  words: PLAY.bridge.words.map(([w, e]) => ({ w, e, base: join(split(w)!.cho, split(w)!.jung), jong: split(w)!.jong })),
}

/* ---------- 문장 기차 ---------- */
export type Subj = { w: string; e: string; adj: string; likes: string[] }
export type Obj = { w: string; e: string; k: string }
export type Verb = { w: string; e: string; move: string; k?: string[] }
export type Place = { w: string; e: string; bg: string }
export type Link = { why: string; e: string; then: string }
export const TRAIN = PLAY.train as { subjects: Subj[]; objects: Obj[]; verbs1: Verb[]; verbs2: Verb[]; places: Place[]; links: Link[]; thenPic: Record<string, string> }

/* ---------- 말놀이 연못 ---------- */
export const POND = PLAY.pond as { riddles: { q: string; a: string }[]; opposites: [string, string][][] }
/** 끝말잇기: 이 낱말 끝 글자로 시작하는 낱말 */
export const nextWords = (w: string) => WORDS.filter((x) => x.w !== w && x.w[0] === w.at(-1))
export const CHAIN = WORDS.filter((w) => nextWords(w.w).length > 0)

/* ---------- 이번 주 주제 (12주 돌기 — F 오늘의 학습도 같이 씀) ---------- */
const BASE_MONDAY = new Date('2026-01-05T00:00:00')
export const weekIndex = (now = new Date()) => Math.floor((now.getTime() - BASE_MONDAY.getTime()) / (7 * 86400000))
export const themeOfWeek = (now = new Date()) => THEMES[((weekIndex(now) % THEMES.length) + THEMES.length) % THEMES.length]
/** 낱말을 이번 주 주제 먼저, 그다음 주제 차례로 */
export const wordsByWeek = (now = new Date()) => { const t = themeOfWeek(now); const i = THEMES.indexOf(t); return [...WORDS].sort((a, b) => ((a.ti - i + 12) % 12) - ((b.ti - i + 12) % 12)) }
