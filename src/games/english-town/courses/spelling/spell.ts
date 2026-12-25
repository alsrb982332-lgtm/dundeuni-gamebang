import SP from '../../data/spelling.json'
import PH from '../../data/phonics.json'
import { createStore, todayKey } from '../../../../shared/storage'
import { dueItems } from '../../../../shared/learn/engine'
import { kidConfig } from '../../../../shared/kidConfig'

/* 13번 D 🏪 스펠링 가게 — 규칙 (화면은 SpellShop.tsx)
   낱말마다 6걸음: 1 첫소리 → 글자 · 2 소리 잇기 → 그림 · 3 빈칸 (첫 → 끝 → 가운데) · 4 글자 3개 순서대로 · 5 글자 5개 중 골라 만들기 · 6 문장 빈칸
   - 글자는 phonics.json 의 순서(s a t p i n → …), 모음은 a → i → o → u → e. 아직 안 배운 글자는 낱말에도 보기에도 쓰지 않음
   - 소문자만. 하루 새 낱말은 kidConfig().learn.newWordsPerDay 개까지 (형 4개)
   - 처음 누른 게 맞으면 다음 걸음, 틀리면 그 걸음 그대로 (벌 없음) */
export type Kind = 'n' | 'adj' | 'v' | 'num'
export type SpWord = { w: string; pic: string; kind: Kind; ko: string }
export const SP_WORDS = SP.words as SpWord[]
const FRAMES = SP.frames as Record<Kind, string[]>
export const VOWELS = ['a', 'i', 'o', 'u', 'e']
/** 글자 순서: phonics.json 순서에서 모음만 a → i → o → u → e 로 */
export const SPELL_ORDER: string[] = (() => {
  const o = (PH as { order: string[] }).order.filter((l) => !VOWELS.includes(l))
  const out: string[] = []
  /* 모음 자리 = 원래 순서에서 모음이 나오던 자리들을 a i o u e 순서로 채움 */
  const slots = (PH as { order: string[] }).order.map((l) => VOWELS.includes(l))
  let c = 0, v = 0
  for (const isV of slots) out.push(isV ? VOWELS[v++] : o[c++])
  return out
})()
export const STEP_SKILL: Record<number, string> = { 1: 'en.letter.sound', 2: 'en.blend', 3: 'en.spell.blank', 4: 'en.spell.tiles', 5: 'en.spell.build', 6: 'en.sentence' }
export const learned = (L: number) => new Set(SPELL_ORDER.slice(0, L))
export const canSpell = (w: string, set: Set<string>) => [...w].every((c) => set.has(c))
export const availableAt = (L: number) => { const s = learned(L); return SP_WORDS.filter((x) => canSpell(x.w, s)) }
/** 낱말이 4개 이상 나오는 가장 짧은 글자 수 (처음 시작) */
export function minL() { for (let L = 6; L <= 26; L++) if (availableAt(L).length >= 4) return L; return 26 }
const hash = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0)
/** 문장 (I see a cat. / I like the bus. / It is hot. / I like to run. / I see six dots.) */
export const sentenceOf = (x: SpWord) => { const f = FRAMES[x.kind]; return f[hash(x.w) % f.length].replace('{w}', x.w) }
export const blankOf = (x: SpWord) => sentenceOf(x).replace(new RegExp('\\b' + x.w + '\\b'), '___')
export const up = (s: string) => s[0].toUpperCase() + s.slice(1)

/* ---------- 기록 (dundeuni:<방>:enSpell) ---------- */
export type WState = { step: number; sub: number; first: string }
export type SpState = { version: 1; L: number; words: Record<string, WState>; newDay: { day: string; n: number } }
export const spellStore = createStore<SpState>('enSpell', { version: 1, L: 0, words: {}, newDay: { day: '', n: 0 } })
export const curL = (s = spellStore.get()) => Math.max(s.L || 0, minL())
export const doneCount = (s = spellStore.get()) => Object.values(s.words).filter((w) => w.step >= 7).length

export type Item = { x: SpWord; step: number; sub: number; isNew: boolean }
const shuffle = <T,>(a: T[], rnd = Math.random) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** 한 판 낱말 n 개: 복습할 때가 된 것 → 하던 것(걸음 낮은 것 먼저) → 새 낱말(하루 상한) → 다 한 것 다시 */
export function pickRound(n = 5, now = new Date(), rnd = Math.random): Item[] {
  const s = spellStore.get()
  const avail = availableAt(curL(s))
  const day = todayKey(now)
  const newLeft = Math.max(0, kidConfig().learn.newWordsPerDay - (s.newDay.day === day ? s.newDay.n : 0))
  const due = new Set(dueItems('en', now).filter((d) => d.key.includes(':')).map((d) => d.key.split(':').pop()!))
  const st = (x: SpWord) => s.words[x.w]
  const out: Item[] = []
  const add = (x: SpWord, isNew = false) => { if (out.length < n && !out.some((o) => o.x.w === x.w)) { const w = st(x); out.push({ x, step: !w ? 1 : w.step >= 7 ? 3 + Math.floor(rnd() * 4) : w.step, sub: w?.sub ?? 0, isNew }) } }
  for (const x of shuffle(avail.filter((x) => st(x) && due.has(x.w)), rnd).slice(0, 2)) add(x)
  for (const x of shuffle(avail.filter((x) => st(x) && st(x)!.step < 7), rnd).sort((a, b) => st(a)!.step - st(b)!.step)) add(x)
  for (const x of avail.filter((x) => !st(x)).slice(0, newLeft)) add(x, true)
  for (const x of shuffle(avail.filter((x) => st(x)), rnd)) add(x)
  /* 처음 하는 날 새 낱말 상한이 0 이면: 그래도 한 판은 되게 */
  for (const x of avail) if (out.length < Math.min(3, n)) add(x, !st(x))
  return shuffle(out, rnd).sort((a, b) => a.step - b.step)
}
/** 맞힌 뒤: 처음 누른 게 맞으면 다음 걸음 (3 빈칸은 첫·끝·가운데 세 번) */
export function advance(w: string, firstTry: boolean, step: number, now = new Date()) {
  const day = todayKey(now)
  spellStore.set((s) => {
    const cur = s.words[w]
    const isNew = !cur
    let ws: WState = cur ?? { step: 1, sub: 0, first: day }
    if (firstTry && step >= ws.step && ws.step < 7) ws = ws.step === 3 && ws.sub < 2 ? { ...ws, sub: ws.sub + 1 } : { ...ws, step: ws.step + 1, sub: 0 }
    const newDay = isNew ? { day, n: (s.newDay.day === day ? s.newDay.n : 0) + 1 } : s.newDay
    return { ...s, words: { ...s.words, [w]: ws }, newDay }
  })
}
/** 한 판 끝: 지금 낱말이 모두 3걸음 이상이면 글자 두 개 더 (모음은 a i o u e 순서) */
export function maybeGrow() {
  const s = spellStore.get()
  const L = curL(s)
  if (L >= 26) return false
  const avail = availableAt(L)
  if (avail.every((x) => (s.words[x.w]?.step ?? 0) >= 3)) { spellStore.set((x) => ({ ...x, L: Math.min(26, L + 2) })); return true }
  return false
}
/** 보기 글자: 정답 + 배운 글자 중 k 개 (모음 자리엔 모음, 자음 자리엔 자음 먼저) */
export function letterOpts(ans: string, L: number, k: number, rnd = Math.random, not: string[] = []) {
  const set = [...learned(L)].filter((l) => l !== ans && !not.includes(l))
  const same = set.filter((l) => VOWELS.includes(l) === VOWELS.includes(ans))
  const other = set.filter((l) => VOWELS.includes(l) !== VOWELS.includes(ans))
  return shuffle([ans, ...[...shuffle(same, rnd), ...shuffle(other, rnd)].slice(0, k)], rnd)
}
/** 빈칸 자리: sub 0 = 첫 글자, 1 = 끝 글자, 2 = 가운데 */
export const blankAt = (sub: number) => (sub === 0 ? 0 : sub === 1 ? 2 : 1)

/** 고급 목소리로 미리 만들 영어 (collect-lines) */
export function spellLines(): string[] {
  const out: string[] = []
  for (const x of SP_WORDS) out.push(up(x.w) + '!', x.w + '!', sentenceOf(x), x.w + ',', x.w)
  return out
}
