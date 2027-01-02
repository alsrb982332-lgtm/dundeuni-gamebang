import { createStore, shuffle, todayKey } from '../storage'

/* 33번 의뢰서 2-1 (2027-01-02, 형 방): 처음 낱말 20개 — 버디와 같은 낱말. 쉬운 영어 놀이는 모두 여기서 고름 (React 없이)
   규칙: 안내·질문은 우리말, 영어는 배울 낱말 하나만 · 보기 4개는 서로 다른 종류 · 한 판에 아는 것 셋 : 새것 하나 · 새 낱말은 하루 2개까지 */
export type Kind = 'land' | 'sea' | 'sky' | 'fruit' | 'ride' | 'thing'
export type FirstWord = { en: string; ko: string; kind: Kind; /** 동물이 아니면 그림 */ e?: string }
export type Line = [text: string, lang: 'en' | 'ko']
const W = (en: string, ko: string, kind: Kind, e?: string): FirstWord => ({ en, ko, kind, e })
export const FIRST: FirstWord[] = [
  W('lion', '사자', 'land'), W('tiger', '호랑이', 'land'), W('bat', '박쥐', 'sky'), W('shark', '상어', 'sea'), W('banana', '바나나', 'fruit', '🍌'), W('apple', '사과', 'fruit', '🍎'),
  W('elephant', '코끼리', 'land'), W('rabbit', '토끼', 'land'), W('panda', '판다', 'land'), W('fox', '여우', 'land'),
  W('whale', '고래', 'sea'), W('turtle', '거북이', 'sea'), W('dolphin', '돌고래', 'sea'), W('bee', '벌', 'sky'), W('butterfly', '나비', 'sky'), W('owl', '부엉이', 'sky'),
  W('car', '자동차', 'ride', '🚗'), W('bus', '버스', 'ride', '🚌'), W('ball', '공', 'thing', '⚽'), W('star', '별', 'thing', '⭐'),
]
/** 처음부터 아는 것 */
export const KNOWN = 6
const BY = new Map(FIRST.map((w) => [w.en, w]))
export const firstWord = (en: string) => BY.get(en)
export const isPal = (w: FirstWord) => !w.e

/* ---------- 말 ---------- */
const up = (s: string) => s[0].toUpperCase() + s.slice(1)
const jong = (s: string) => (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0
const ga = (w: FirstWord) => w.ko + (jong(w.ko) ? '이' : '가'), ya = (w: FirstWord) => w.ko + (jong(w.ko) ? '아' : '야')
const a = (s: string) => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s
const T: Record<Kind, { cheer: (w: FirstWord) => string; ko: (w: FirstWord) => string; full: (w: FirstWord) => string; call: (w: FirstWord) => string }> = {
  land: { cheer: (w) => `Run, ${w.en}!`, ko: (w) => `${ga(w)} 달리네!`, full: (w) => `The ${w.en} is running!`, call: (w) => `${ya(w)} 달려! 하고 불러 볼까?` },
  sea: { cheer: (w) => `Swim, ${w.en}!`, ko: (w) => `${ga(w)} 헤엄치네!`, full: (w) => `The ${w.en} is swimming!`, call: (w) => `${ya(w)} 헤엄쳐! 하고 불러 볼까?` },
  sky: { cheer: (w) => `Fly, ${w.en}!`, ko: (w) => `${ga(w)} 나네!`, full: (w) => `The ${w.en} is flying!`, call: (w) => `${ya(w)} 날아라! 하고 불러 볼까?` },
  fruit: { cheer: (w) => `Yummy ${w.en}!`, ko: (w) => `${ga(w)} 맛있네!`, full: (w) => `The ${w.en} is yummy!`, call: (w) => `${w.ko} 맛있다! 하고 말해 볼까?` },
  ride: { cheer: (w) => `Go, ${w.en}!`, ko: (w) => `${ga(w)} 가네!`, full: (w) => `The ${w.en} is going!`, call: (w) => `${ya(w)} 출발! 하고 불러 볼까?` },
  thing: { cheer: (w) => `Big ${w.en}!`, ko: (w) => `${ga(w)} 크네!`, full: (w) => `The ${w.en} is big!`, call: (w) => `큰 ${w.ko}! 하고 말해 볼까?` },
}
export const FIRST_KO = { listen: '잘 듣고 찾아봐!', yes: '맞아!' }
export const nameLine = (w: FirstWord): Line => [up(w.en) + '!', 'en']
/** 처음 나오는 낱말: 「이건 상어야.」 */
export const newLine = (w: FirstWord): Line => [`이건 ${w.ko}${jong(w.ko) ? '이야' : '야'}.`, 'ko']
export const cheerLine = (w: FirstWord): Line => [T[w.kind].cheer(w), 'en']
export const koLine = (w: FirstWord): Line => [T[w.kind].ko(w), 'ko']
export const fullLine = (w: FirstWord): Line => [T[w.kind].full(w), 'en']
export const callLine = (w: FirstWord): Line => [T[w.kind].call(w), 'ko']
const bigLine = (w: FirstWord): Line => [`Big ${w.en}!`, 'en'], seeLine = (w: FirstWord, big = false): Line => [big ? `I see a big ${w.en}!` : `I see ${a(w.en)}!`, 'en']
/** 듣고 고르는 말 (계단 1 낱말 · 2 두 낱말 · 3 짧은 문장) */
export const askLine = (w: FirstWord, step = firstStore.get().step): Line => (step === 1 ? nameLine(w) : step === 2 ? (Math.random() < 0.5 ? bigLine(w) : cheerLine(w)) : seeLine(w))
/** 맞힌 뒤 한 칸 길게 */
export const moreLines = (w: FirstWord, step = firstStore.get().step): Line[] => (step === 1 ? [koLine(w), cheerLine(w)] : step === 2 ? [fullLine(w), koLine(w)] : [seeLine(w, true)])
export function firstLines(): [string, 'en-US' | 'ko-KR', undefined][] {
  const l = FIRST.flatMap((w) => [nameLine(w), newLine(w), cheerLine(w), koLine(w), fullLine(w), callLine(w), bigLine(w), seeLine(w), seeLine(w, true)])
  return [...l, ...Object.values(FIRST_KO).map((t): Line => [t, 'ko'])].map(([t, g]) => [t, g === 'en' ? 'en-US' : 'ko-KR', undefined])
}

/* ---------- 기억 (dundeuni:<방>:firstwords) ---------- */
/** hit = 처음에 맞힌 횟수 · open = 「다음」부터 열린 낱말 · told = 「이건 상어야」를 들은 낱말 · step = 계단 (부모가 올림) */
export const firstStore = createStore<{ version: 1; hit: Record<string, number>; open: string[]; told: string[]; day: string; today: number; last: string[]; step: 1 | 2 | 3 }>('firstwords', { version: 1, hit: {}, open: [], told: [], day: '', today: 0, last: [], step: 1 })
const EASY_AT = 3, PER_DAY = 2
const easy = (en: string) => (firstStore.get().hit[en] ?? 0) >= EASY_AT
/** 배우는 중인 새 낱말이 둘보다 적으면 하나씩 엶 (하루 2개까지) */
function openMore() {
  for (;;) {
    const s = firstStore.get(), day = todayKey(), n = s.day === day ? s.today : 0, next = FIRST.slice(KNOWN).find((w) => !s.open.includes(w.en))
    if (!next || n >= PER_DAY || s.open.filter((x) => !easy(x)).length >= 2) return
    firstStore.set({ ...s, open: [...s.open, next.en], day, today: n + 1 })
  }
}
export function opened(): { known: FirstWord[]; fresh: FirstWord[] } {
  openMore(); const s = firstStore.get()
  return { known: FIRST.filter((w, i) => i < KNOWN || (s.open.includes(w.en) && easy(w.en))), fresh: FIRST.filter((w) => s.open.includes(w.en) && !easy(w.en)) }
}
/** 한 판에 쓸 낱말 n 개 — 아는 것 셋에 새것 하나꼴, 지난번에 안 나온 것 먼저 */
export function drawWords(n: number, ok: (w: FirstWord) => boolean = () => true, skip: string[] = []): FirstWord[] {
  const o = opened(), last = firstStore.get().last, good = (w: FirstWord) => ok(w) && !skip.includes(w.en)
  const by = (l: FirstWord[]) => shuffle(l.filter(good)).sort((x, y) => last.indexOf(x.en) - last.indexOf(y.en))
  const news = Math.floor(n / 4) + (Math.random() < (n % 4) / 4 ? 1 : 0), f = by(o.fresh).slice(0, news), k = by(o.known).slice(0, n - f.length)
  const out = [...f, ...k]; for (const w of [...by(o.fresh), ...by(FIRST)]) if (out.length < n && !out.includes(w)) out.push(w)
  firstStore.set((s) => ({ ...s, last: [...s.last.filter((x) => !out.some((w) => w.en === x)), ...out.map((w) => w.en)].slice(-8) }))
  return shuffle(out)
}
/** 보기: 정답 + 서로 다른 종류에서 하나씩 */
export function optsFor(w: FirstWord, n = 4, ok: (x: FirstWord) => boolean = () => true): FirstWord[] {
  const out = [w]; for (const x of shuffle(FIRST)) if (out.length < n && ok(x) && !out.some((y) => y.kind === x.kind)) out.push(x)
  return shuffle(out)
}
/** 새 낱말을 처음 만났나 (한 번만 true) */
export function firstMeet(w: FirstWord): boolean {
  const s = firstStore.get(); if (FIRST.indexOf(w) < KNOWN || s.told.includes(w.en) || easy(w.en)) return false
  firstStore.set({ ...s, told: [...s.told, w.en] }); return true
}
export function noteFirst(en: string, firstTry: boolean) { if (firstTry && BY.has(en)) firstStore.set((s) => ({ ...s, hit: { ...s.hit, [en]: (s.hit[en] ?? 0) + 1 } })) }
/** 처음에 맞혀 본 낱말 수 — 15개면 부모에게 「올려 볼까요?」 */
export const gotWords = () => FIRST.filter((w) => firstStore.get().hit[w.en]).length
export const STEP_AT = 15
export const setStep = (step: 1 | 2 | 3) => firstStore.set((s) => ({ ...s, step }))
