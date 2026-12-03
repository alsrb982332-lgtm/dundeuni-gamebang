/* 알파벳 몬스터 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/08_알파벳몬스터_개발계획서.md (2026-12-03 새로 만듦)
   - 그림은 이모지, 말은 모두 영어 (부모 설정에서 녹음 가능 — 이름표 am_*)
   - 오답 3개: 다른 글자 + 첫소리도 다른 단어 (C/K/Q, C/S, G/J, 짧은 모음 A/E/I, M/N 은 서로 안 섞음) */

export type Word = { w: string; e: string; l: string; food?: boolean }

const W = (l: string, list: [string, string, boolean?][]): Word[] => list.map(([w, e, food]) => ({ w, e, l, ...(food ? { food } : {}) }))

export const WORDS: Word[] = [
  ...W('A', [['Ant', '🐜'], ['Apple', '🍎', true], ['Alligator', '🐊']]),
  ...W('B', [['Bear', '🐻'], ['Banana', '🍌', true], ['Bus', '🚌'], ['Bread', '🍞', true]]),
  ...W('C', [['Cat', '🐱'], ['Car', '🚗'], ['Carrot', '🥕', true], ['Cake', '🍰', true], ['Cookie', '🍪', true]]),
  ...W('D', [['Dog', '🐶'], ['Duck', '🦆'], ['Donut', '🍩', true]]),
  ...W('E', [['Egg', '🥚', true], ['Elephant', '🐘']]),
  ...W('F', [['Fish', '🐟', true], ['Frog', '🐸']]),
  ...W('G', [['Goat', '🐐'], ['Grapes', '🍇', true], ['Gift', '🎁']]),
  ...W('H', [['Hat', '🎩'], ['Horse', '🐴'], ['Hamburger', '🍔', true]]),
  ...W('I', [['Iguana', '🦎'], ['Insect', '🐛']]),
  ...W('J', [['Juice', '🧃', true], ['Jacket', '🧥'], ['Jet', '🛩️']]),
  ...W('K', [['Kite', '🪁'], ['Key', '🔑'], ['Koala', '🐨'], ['Kiwi', '🥝', true]]),
  ...W('L', [['Lion', '🦁'], ['Leaf', '🍃'], ['Lemon', '🍋', true]]),
  ...W('M', [['Monkey', '🐵'], ['Moon', '🌙'], ['Milk', '🥛', true], ['Melon', '🍈', true]]),
  ...W('N', [['Nose', '👃'], ['Nut', '🥜', true], ['Noodles', '🍜', true]]),
  ...W('O', [['Octopus', '🐙'], ['Ox', '🐂'], ['Orange', '🍊', true]]),
  ...W('P', [['Pig', '🐷'], ['Panda', '🐼'], ['Pizza', '🍕', true], ['Pear', '🍐', true]]),
  ...W('Q', [['Queen', '👸']]),
  ...W('R', [['Rabbit', '🐰'], ['Rainbow', '🌈'], ['Robot', '🤖'], ['Rice', '🍚', true]]),
  ...W('S', [['Sun', '☀️'], ['Snake', '🐍'], ['Sock', '🧦'], ['Sandwich', '🥪', true], ['Strawberry', '🍓', true]]),
  ...W('T', [['Tiger', '🐯'], ['Tree', '🌳'], ['Tomato', '🍅', true]]),
  ...W('U', [['Umbrella', '☂️']]),
  ...W('V', [['Van', '🚐'], ['Violin', '🎻'], ['Volcano', '🌋']]),
  ...W('W', [['Whale', '🐳'], ['Watch', '⌚'], ['Watermelon', '🍉', true]]),
  ...W('Y', [['Yo-yo', '🪀'], ['Yarn', '🧶']]),
  ...W('Z', [['Zebra', '🦓']]),
]
export const FOODS = WORDS.filter((w) => w.food)

/** 첫소리 (기계 목소리가 읽기 좋게 적은 것 — 부모가 진짜 소리로 녹음하면 더 좋음) */
export const SOUND: Record<string, string> = {
  A: 'aah', B: 'buh', C: 'kuh', D: 'duh', E: 'eh', F: 'fff', G: 'guh', H: 'huh', I: 'ih', J: 'juh', K: 'kuh', L: 'lll', M: 'mmm',
  N: 'nnn', O: 'aw', P: 'puh', Q: 'kwuh', R: 'rrr', S: 'sss', T: 'tuh', U: 'uh', V: 'vvv', W: 'wuh', X: 'ks', Y: 'yuh', Z: 'zzz',
}

/** 서로 헷갈리는 소리 묶음 — 오답으로 같이 내지 않음 */
const CONFUSE = [['C', 'K', 'Q'], ['C', 'S'], ['G', 'J'], ['A', 'E', 'I'], ['M', 'N']]
export const confusable = (a: string, b: string) => a === b || CONFUSE.some((g) => g.includes(a) && g.includes(b))

export const id = (w: Word) => w.w.toLowerCase().replace(/[^a-z]/g, '')
export const an = (w: Word) => (/^[AEIOU]/.test(w.w) ? 'an' : 'a')

/** 문장 (영어) — 이름표마다 하나, 부모가 이름표로 녹음 */
export function lines(): Record<string, string> {
  const out: Record<string, string> = { am_hungry: "I'm hungry!", am_full: "I'm full! Thank you!" }
  for (const l of [...new Set(FOODS.map((f) => f.l))]) out['am_feed_' + l] = `Feed me something that starts with ${l}!`
  for (const l of [...new Set(WORDS.map((f) => f.l))]) out['am_f3_' + l] = `Find something that starts with ${SOUND[l]}!`
  for (const w of WORDS) {
    const s = SOUND[w.l]
    if (w.food) {
      out['am_yum_' + id(w)] = `Yummy! ${w.w}! ${s}, ${s}, ${w.w}!`
      out['am_yuck_' + id(w)] = `Yuck! That's ${w.w}!`
    }
    out['am_f1_' + id(w)] = `Let's find ${an(w)} ${w.w}!`
    out['am_f2_' + id(w)] = `Find ${s}, ${s}, ${w.w}.`
    out['am_yes_' + id(w)] = `Yes! ${w.w}!`
    out['am_no_' + id(w)] = `Hmm, that's ${an(w)} ${w.w}. Try again!`
  }
  return out
}

const shuffle = <T,>(a: T[], rnd: () => number) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

export type Round = { target: Word; options: Word[] }

/** 문제 하나: 정답 1 + 오답 3 (다른 글자 + 헷갈리지 않는 소리, 오답끼리도 다른 글자), 자리는 섞음
    recent: 최근에 낸 글자 (되도록 피함) */
export function makeRound(pool: Word[], recent: string[] = [], rnd: () => number = Math.random): Round {
  const letters = [...new Set(pool.map((w) => w.l))]
  const fresh = letters.filter((l) => !recent.includes(l))
  const letter = shuffle(fresh.length ? fresh : letters, rnd)[0]
  const target = shuffle(pool.filter((w) => w.l === letter), rnd)[0]
  const wrong: Word[] = []
  for (const w of shuffle(pool, rnd)) {
    if (wrong.length >= 3) break
    if (confusable(w.l, letter) || wrong.some((x) => x.l === w.l || confusable(x.l, w.l))) continue
    wrong.push(w)
  }
  return { target, options: shuffle([target, ...wrong], rnd) }
}

/** 찾아 주기 단계: 첫 번에 맞힌 게 3번 이어지면 한 단계 위 (최대 3), 부모가 고정하면 그 단계 */
export const FIND_MAX = 3
export function nextLevel(level: number, streak: number, override = 0) {
  if (override >= 1 && override <= FIND_MAX) return { level: override, streak }
  if (streak >= 3 && level < FIND_MAX) return { level: level + 1, streak: 0 }
  return { level, streak }
}

/** 한 판 = 5개 (배 게이지) */
export const ROUND_LEN = 5
