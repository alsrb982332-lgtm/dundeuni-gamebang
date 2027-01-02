import { ANIMALS, CRITTERS, saysEn, saysKo, type Critter } from '../../shared/critters'
import { josa } from '../../shared/useVoice'

/* 👂 누구 소리일까? — 규칙 (화면은 index.tsx)
   16차 (2026-12-08) 새로 만듦: 소리로 노는 놀이 4가지
   - 동물 소리 맞히기: 울음소리 + 흉내말을 듣고 그림 3개 중에 고르기 → 맞히면 영어로도 (Cow! Moo!)
   - 공룡·괴물 소리: 공룡(상상한 소리)과 괴물 그림판 머리 4가지
   - 소리 기억 놀이: 친구들이 차례로 울면 같은 순서로 누르기 (2개 → 3개)
   - 동물 합창단: 눌러서 마음대로 (한국어 · 영어 흉내말) */
export type Mode = 'animal' | 'dino' | 'memory' | 'choir'
export const QUIZ_LEN = 5
export const MEMORY_LENS = [2, 2, 3, 3]

export const poolOf = (mode: Mode): Critter[] =>
  mode === 'dino' ? CRITTERS.filter((c) => c.quiz && c.kind !== 'animal')
    : mode === 'choir' ? CRITTERS.filter((c) => c.quiz && c.kind !== 'monster')
      : ANIMALS

function shuffle<T>(a: T[], rnd: () => number) {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

export type Q = { answer: Critter; options: Critter[] }
/** 문제 n개: 정답은 겹치지 않게, 보기 3개 */
export function makeQuiz(mode: Mode, rnd: () => number = Math.random, n = QUIZ_LEN, opts = 3): Q[] {
  const pool = poolOf(mode)
  const answers = shuffle(pool, rnd).slice(0, Math.min(n, pool.length))
  return answers.map((answer) => ({ answer, options: shuffle([answer, ...shuffle(pool.filter((c) => c.id !== answer.id), rnd).slice(0, opts - 1)], rnd) }))
}

/* 17차 D-4 (아기 방): 소리가 아주 다른 무리끼리만 짝 (소↔병아리는 되고 벌↔생쥐는 안 됨) */
const FAMILY: string[][] = [['cow', 'elephant', 'lion', 'horse'], ['chicken', 'duck', 'bird'], ['dog', 'cat', 'pig', 'frog', 'monkey']]
export const CHOIR_PER = 6
export const familyOf = (id: string) => FAMILY.findIndex((f) => f.includes(id))
export function babyQuiz(rnd: () => number = Math.random, n = 3, prefer: string[] = []): Q[] {
  const pool = ANIMALS.filter((c) => familyOf(c.id) >= 0)
  /* 19차 오늘의 낱말: 말놀이에서 만난 동물(이름 ko)이 있으면 그 친구 소리부터 */
  const mixed = shuffle(pool, rnd)
  return [...mixed.filter((c) => prefer.includes(c.ko)), ...mixed.filter((c) => !prefer.includes(c.ko))].slice(0, n).map((answer) => ({ answer, options: shuffle([answer, shuffle(pool.filter((c) => familyOf(c.id) !== familyOf(answer.id)), rnd)[0]], rnd) }))
}

export type M = { seq: Critter[]; options: Critter[] }
/** 기억 놀이 한 판: 순서(len개, 겹치지 않게) + 누를 친구(순서 친구 + 1마리) */
export function makeMemory(len: number, rnd: () => number = Math.random): M {
  const pick = shuffle(ANIMALS, rnd).slice(0, len + 1)
  return { seq: pick.slice(0, len), options: shuffle(pick, rnd) }
}

/** 누른 것이 순서에 맞나: 'ok' 다 맞음 · 'go' 아직 · 'no' 틀림 */
export function checkSeq(seq: { id: string }[], taps: string[]): 'ok' | 'go' | 'no' {
  for (let i = 0; i < taps.length; i++) if (seq[i]?.id !== taps[i]) return 'no'
  return taps.length >= seq.length ? 'ok' : 'go'
}

/* ---------- 말 ---------- */
export const rightKo = (c: Critter) => (c.kind === 'monster' ? `맞아! ${josa(c.ko, '이')} ${c.cry} 하고 말했어!` : `맞아! ${saysKo(c)}`)
/** 33번 2-4: 짧게 */
export const wrongKo = (c: Critter) => `이건 ${c.ko}!`
export const rightEn = (c: Critter) => `${c.en[0].toUpperCase() + c.en.slice(1)}! ${c.cryEn}`
export const meetKo = (c: Critter) => (c.kind === 'monster' ? `나는 ${c.ko}야! ${c.cry}` : `${c.ko}! ${c.cry}`)

/** 고급 목소리로 미리 만들 문장 (scripts/collect-lines.mjs) */
export function quizLines(): { text: string; lang: string }[] {
  const out: { text: string; lang: string }[] = []
  for (const c of CRITTERS.filter((x) => x.quiz)) {
    out.push({ text: rightKo(c), lang: 'ko-KR' }, { text: wrongKo(c), lang: 'ko-KR' })
    if (c.kind !== 'monster') out.push({ text: rightEn(c), lang: 'en-US' }, { text: `${c.ko}!`, lang: 'ko-KR' }, { text: saysEn(c), lang: 'en-US' })
  }
  return out
}
