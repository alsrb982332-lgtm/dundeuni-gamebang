import DATA from '../../data/en-patterns.json'
import { createStore, todayKey } from '../../../../shared/storage'
import { addDays, areaStage, dueItems, isOpen, isWeak, learnState, mastered, skillById } from '../../../../shared/learn/engine'
import { heardStore } from '../../../../shared/heardWords'
import { kidConfig } from '../../../../shared/kidConfig'
import { article, cap, plural } from '../../../sangsang-dohwaji/words'
import { WORD_LIST } from '../../logic'
import { englishStore, type KidId } from '../../progress'

/* 25번 5장 영어 문장 기차 — 규칙 (화면은 EnTrain.tsx · shared/train/TrainBoard.tsx)
   문장 틀은 data/en-patterns.json (형식은 부모 화면에만). 문법은 앱이 맞춤: eat/eats, a/an, 셀 수 없는 것, like 뒤 여러 개, I'm/We're
   낱말은 지금까지 배운 것에서: 아는 것 2 + 다시 볼 것 1 + 새 것 1 (하루 새 낱말 제한) — 다른 기록은 읽기만 함 */
export type Role = 'S' | 'V' | 'O' | 'M' | 'C' | 'IO'
export type Pattern = { id: string; form: number; step: number; stage: number; slots: Role[]; open: boolean; skill?: string; verbs?: string[]; subjects?: string[]; ex: string }
export type Wd = { id: string; ko: string; pic: string; base?: boolean; en?: string; third?: string; move?: string; k?: string[]; who?: string[]; un?: boolean; pl?: string; look?: string; n?: number }
export type Picks = Partial<Record<Role, string>>
export const PATTERNS = DATA.patterns as Pattern[]
export const OPEN = PATTERNS.filter((p) => p.open)
const D = DATA as unknown as Record<'S' | 'V1' | 'V2' | 'V4' | 'V5' | 'O' | 'C' | 'M' | 'IO', Wd[]>
export const patternOf = (id: string) => PATTERNS.find((p) => p.id === id)!

/* ---------- 고를 수 있는 낱말 ---------- */
const fitsK = (v: Wd | undefined, o: Wd) => !v?.k || v.k.includes('any') || v.k.some((k) => o.k!.includes(k))
/** 이 틀의 이 칸에 올 수 있는 낱말 (문법에 맞는 것만 — 뜻이 웃긴 것은 됨) */
export function pool(p: Pattern, role: Role, picks: Picks = {}): Wd[] {
  if (role === 'S') return p.subjects ? D.S.filter((s) => p.subjects!.includes(s.id)) : D.S
  if (role === 'V') return p.slots.includes('IO') ? D.V4 : p.slots.includes('C') ? D.V5 : p.slots.length === 2 ? D.V1 : p.verbs ? D.V2.filter((v) => p.verbs!.includes(v.id)) : D.V2
  if (role === 'O') return D.O.filter((o) => (!p.slots.includes('M') || !o.un) && o.id !== picks.S)
  return D[role]
}
const find = (p: Pattern, role: Role, id?: string) => (id ? pool(p, role).find((w) => w.id === id) : undefined)
/** 뜻이 통하는 짝인가 */
export function sane(p: Pattern, x: Picks) {
  const v = find(p, 'V', x.V)
  if (v?.who && x.S && !v.who.includes(x.S)) return false
  const o = find(p, 'O', x.O)
  return !o || fitsK(v, o)
}

/* ---------- 문법 ---------- */
const first = (s?: string) => s === 'I' || s === 'We'
export const verbForm = (v: Wd, s?: string) => (first(s) ? v.id : v.third!)
const pl = (o: Wd) => (o.un ? o.id : o.pl ?? plural(o.id))
/** 목적어 한 덩어리: a banana / milk / apples(like) / a big banana / two dogs */
export function objText(o: Wd, x: Picks) {
  const m = x.M ? D.M.find((w) => w.id === x.M) : undefined
  if (m?.n) return m.id + ' ' + pl(o)
  if (m) return article(m.id) + ' ' + o.id
  if (x.V === 'make') return 'the ' + o.id
  if (x.V === 'like') return pl(o)
  return o.un ? o.id : article(o.id)
}
const beOf = (s?: string) => (s === 'I' ? 'am' : s === 'We' ? 'are' : 'is')
/** 카드·기차 칸에 쓰는 글자 (사람이 바뀌면 동사 모양도 같이 바뀜) */
export function cardText(p: Pattern, role: Role, w: Wd, x: Picks): string {
  if (role === 'S' || role === 'IO') return w.en!
  if (role === 'V') return verbForm(w, x.S)
  if (role === 'C') return p.slots.includes('V') ? w.id : beOf(x.S) + ' ' + w.id
  if (role === 'M') return w.n ? w.id : article(w.id)
  const m = x.M ? D.M.find((q) => q.id === x.M) : undefined
  return m ? (m.n ? pl(w) : w.id) : objText(w, x)
}
/** 카드를 누르면 나오는 말 */
export function cardSay(p: Pattern, role: Role, w: Wd, x: Picks): string {
  if (role === 'O') return objText(w, x) + (p.slots.at(-1) === 'O' ? '.' : '!')
  if (role === 'M') return cap(w.id) + '!'
  return cardText(p, role, w, x) + '!'
}
/** 우리말 뜻 (길게 누르거나 「우리말 뜻도 같이」) */
const batchim = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 > 0 }
export function cardKo(role: Role, w: Wd): string {
  if (role === 'S') return first(w.id) ? koSubj(w) : w.ko + '!'
  if (role === 'V' || role === 'C') return w.ko + '.'
  return w.ko + '!'
}
const koSubj = (w: Wd) => (w.id === 'I' ? '나는' : w.id === 'We' ? '우리는' : w.ko + (batchim(w.ko) ? '이' : '가'))
const koObj = (w: Wd) => w.ko + (batchim(w.ko) ? '을' : '를')
const koCount = (n: number, o: Wd) => (n === 2 ? '두 ' : '세 ') + (o.k!.some((k) => k === 'pet' || k === 'animal') ? '마리' : o.k!.includes('ride') ? '대' : '개')
/** 문장 전체의 우리말 조각 */
export function koPieces(p: Pattern, x: Picks): string[] {
  const s = find(p, 'S', x.S), v = find(p, 'V', x.V), o = find(p, 'O', x.O), c = find(p, 'C', x.C), m = find(p, 'M', x.M)
  return [s && koSubj(s), m && !m.n && m.ko, o && koObj(o), m?.n && o && koCount(m.n, o), v && v.ko + '.', c && !v && c.ko + '.'].filter(Boolean) as string[]
}
/** 완성된 문장: 글자 + 목소리 조각 (목적어가 있으면 「The lion eats」 + 「a banana.」, 없으면 통째) */
export function sentence(p: Pattern, x: Picks): { text: string; pieces: string[] } {
  const s = find(p, 'S', x.S)!, v = find(p, 'V', x.V), o = find(p, 'O', x.O), c = find(p, 'C', x.C)
  if (c && !v) {
    const t = (s.id === 'I' ? "I'm " : s.id === 'We' ? "We're " : s.en + ' is ') + c.id + '.'
    return { text: t, pieces: [t] }
  }
  const head = s.en + ' ' + verbForm(v!, s.id)
  if (!o) return { text: head + '.', pieces: [head + '.'] }
  const io = find(p, 'IO', x.IO)
  const tail = (io ? io.en + ' ' : '') + objText(o, x) + (c ? ' ' + c.id : '') + '.'
  return { text: head + ' ' + tail, pieces: [head, tail] }
}

/* ---------- 기록 (dundeuni:<방>:enTrain) ---------- */
export type Spec = { p: string; x: Picks }
export type EnTrainState = { version: 1; /** 부모가 정한 칸 (0 = 자동) */ fix: number; /** 만든 문장 최근 10개 */ made: string[]; /** 오늘 처음 만난 낱말 */ fresh: { day: string; w: string[] }; /** 놓친 문장 (1·3·7일 뒤 다시) */ miss: Record<string, Spec>; /** 낱말별 만난 횟수 (첫 문장은 만난 것만) */ met: Record<string, number> }
export const enTrainStore = createStore<EnTrainState>('enTrain', { version: 1, fix: 0, made: [], fresh: { day: '', w: [] }, miss: {}, met: {} })
export const noteMade = (t: string) => enTrainStore.set((s) => ({ ...s, made: [t, ...s.made.filter((x) => x !== t)].slice(0, 10) }))
export function noteMet(id: string, kid: KidId = 'hyeong') {
  const day = todayKey(), isNew = !knows(id, kid)
  enTrainStore.set((s) => {
    const w = s.fresh.day === day ? s.fresh.w : []
    return { ...s, met: { ...s.met, [id]: (s.met[id] ?? 0) + 1 }, fresh: { day, w: isNew && !w.includes(id) ? [...w, id] : w } }
  })
}

/* ---------- 지금 칸 ---------- */
/** 영어 단계가 허락하는 틀 (칸 차례) */
export const allowed = (stage = areaStage('en')) => OPEN.filter((p) => p.stage <= stage).sort((a, b) => a.step - b.step)
/** 지금 칸: 부모가 정했으면 그 칸, 아니면 아직 해내지 못한 첫 칸 (단계가 높으면 앞 단계 칸부터 시작) */
export function currentPattern(): Pattern {
  const fix = enTrainStore.get().fix
  if (fix) { const f = OPEN.find((p) => p.step === fix); if (f) return f }
  const st = learnState.get(), stage = areaStage('en'), list = allowed(stage)
  const from = list.filter((p) => p.stage >= stage - 1)
  return from.find((p) => !mastered(p.skill!, st)) ?? list.at(-1) ?? OPEN[0]
}
export const nextPattern = (p = currentPattern()) => OPEN.find((q) => q.step === p.step + 1)
/** 이번 문장의 틀: 어려워하면 앞 칸을 절반 섞고, 다 해냈으면 골고루 */
export function patternFor(rnd = Math.random): Pattern {
  const p = currentPattern(), list = allowed()
  if (enTrainStore.get().fix) return p
  if (isWeak(p.skill!) && rnd() < 0.5) return list.find((q) => q.step === p.step - 1) ?? p
  if (list.every((q) => mastered(q.skill!))) return list[Math.floor(rnd() * list.length)]
  return p
}

/* ---------- 낱말 고르기 ---------- */
const LV1 = new Set(WORD_LIST.filter((w) => w.level === 1).map((w) => w.id))
const BASE = new Set(Object.values(D).flat().filter((w) => (w as Wd)?.base).map((w) => (w as Wd).id))
const freshToday = () => { const f = enTrainStore.get().fresh; return f.day === todayKey() ? f.w : [] }
/** 아는 낱말인가 (학습 엔진 · 영어 마을 별 · 상상도화지에서 들은 말 · level 1) */
export function knows(id: string, kid: KidId = 'hyeong') {
  if (BASE.has(id) || LV1.has(id)) return true
  const day = todayKey(), it = learnState.get().items['en:' + id]
  if (it) return true
  if ((englishStore.get().kids[kid]?.words?.[id]?.s ?? 0) > 0) return true
  if (heardStore.get().words[id]) return true
  return (enTrainStore.get().met[id] ?? 0) > 0 && !(enTrainStore.get().fresh.day === day && enTrainStore.get().fresh.w.includes(id))
}
export const newLeft = () => Math.max(0, kidConfig().learn.newWordsPerDay - freshToday().length)
const shuffle = <T,>(a: T[], rnd: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** 카드 차례: 4장마다 아는 것 2 + 다시 볼 것 1 + 새 것 1. budget = 이번에 더 내도 되는 새 낱말 수 (여러 줄이 나눠 씀) */
export function order(ws: Wd[], budget: { n: number }, kid: KidId = 'hyeong', rnd = Math.random): Wd[] {
  const yst = addDays(todayKey(), -1), heard = heardStore.get().words
  const due = new Set(dueItems('en').map((d) => d.key.slice(3)))
  const stars = englishStore.get().kids[kid]?.words ?? {}
  const again = (w: Wd) => due.has(w.id) || ((stars[w.id]?.miss ?? 0) > 0 && (stars[w.id]?.s ?? 0) < 2)
  const today = freshToday()
  const all = shuffle(ws, rnd)
  const rev = all.filter(again)
  const neu = all.filter((w) => !again(w) && !knows(w.id, kid)).sort((a, b) => Number(today.includes(b.id)) - Number(today.includes(a.id)))
  const old = all.filter((w) => !again(w) && knows(w.id, kid)).sort((a, b) => Number(heard[b.id]?.last === yst) - Number(heard[a.id]?.last === yst))
  const ok: Wd[] = []
  for (const w of neu) { if (today.includes(w.id)) ok.push(w); else if (budget.n > 0) { budget.n--; ok.push(w) } }
  const out: Wd[] = []
  while (old.length || rev.length || ok.length) {
    const four = [old.shift(), old.shift(), rev.shift(), ok.shift()].filter(Boolean) as Wd[]
    while (four.length < 4 && old.length) four.push(old.shift()!)
    while (four.length < 4 && (rev.length || ok.length)) four.push((rev.shift() ?? ok.shift())!)
    out.push(...shuffle(four, rnd))
  }
  if (out.length < 4) out.push(...neu.filter((w) => !out.includes(w)).slice(0, 4 - out.length)) /* 줄이 비지 않게 */
  return out
}
/** 목적어 줄: 어울리는 것 3 + 엉뚱한 것 1 (4장마다) */
export function objOrder(p: Pattern, x: Picks, budget: { n: number }, silly: boolean, kid: KidId = 'hyeong', rnd = Math.random): Wd[] {
  const v = find(p, 'V', x.V), all = pool(p, 'O', x)
  const fit = order(all.filter((o) => fitsK(v, o)), budget, kid, rnd), odd = order(all.filter((o) => !fitsK(v, o)), { n: 0 }, kid, rnd)
  if (!silly || !odd.length) return fit.length >= 4 ? fit : [...fit, ...odd.slice(0, 4 - fit.length)]
  const out: Wd[] = []
  while (fit.length) { const f = fit.splice(0, 3); while (f.length < 4 && odd.length) f.push(odd.shift()!); out.push(...shuffle(f, rnd)) }
  return out
}

/** 「듣고 만들기」 문장: 다시 볼 문장이 있으면 먼저, 아니면 아는 낱말로 뜻이 통하는 문장 */
export function target(kid: KidId = 'hyeong', not: string[] = [], o: { cvc?: boolean } = {}, rnd = Math.random): Spec {
  const miss = enTrainStore.get().miss, ok = new Set(allowed().map((p) => p.id).concat(currentPattern().id))
  for (const d of dueItems('en')) { const s = miss[d.key.slice(3)]; if (s && ok.has(s.p) && !not.includes(sentence(patternOf(s.p), s.x).text)) return s }
  for (let n = 0; ; n++) {
    const p = patternFor(rnd), x: Picks = {}, b = { n: newLeft() }
    for (const r of p.slots) {
      let l = pool(p, r, x)
      if (r === 'V' && x.S) l = l.filter((v) => !v.who || v.who.includes(x.S!))
      if (r === 'O') l = l.filter((w) => fitsK(find(p, 'V', x.V), w))
      const four = order(l, b, kid, rnd).slice(0, 4)
      const c = o.cvc && n < 30 ? l.filter((w) => canBlank(r, w.id, kid)) : []
      x[r] = (c.length && r === p.slots.at(-1) ? c : four)[Math.floor(rnd() * (c.length && r === p.slots.at(-1) ? c.length : four.length))].id
    }
    if ((sane(p, x) && !not.includes(sentence(p, x).text)) || n > 60) return { p: p.id, x }
  }
}
/** 틀린 문장은 엔진이 1·3·7일 뒤로 잡음 → 그때 다시 내려고 모양을 남겨 둠 (최근 30개) */
export const noteMiss = (s: Spec) => enTrainStore.set((st) => ({ ...st, miss: Object.fromEntries([...Object.entries(st.miss).filter(([k]) => k !== sentence(patternOf(s.p), s.x).text), [sentence(patternOf(s.p), s.x).text, s]].slice(-30)) }))

/* ---------- 스펠링 (영어 3단계부터 한 판에 한 번) ---------- */
export const spellOpen = () => { const k = skillById('en.spell.blank'); return !!k && areaStage('en') >= k.stage && isOpen(k) }
const CVC = /^[^aeiouwy][aeiou][^aeiouwxy]$/
export const canBlank = (r: Role, id: string, kid: KidId = 'hyeong') => (r === 'O' || r === 'S') && CVC.test(id) && knows(id, kid)
export const blankOpts = (id: string, rnd = Math.random) => shuffle([id[1], ...shuffle(['a', 'e', 'i', 'o', 'u'].filter((v) => v !== id[1]), rnd).slice(0, 2)], rnd)

/* ---------- 목소리 (collect-lines) ---------- */
/** 이 틀로 만들 수 있는 모든 문장 (시험·목소리 확인용) */
export function* allPicks(p: Pattern): Generator<Picks> {
  function* go(i: number, x: Picks): Generator<Picks> {
    if (i >= p.slots.length) { yield x; return }
    for (const w of pool(p, p.slots[i], x)) yield* go(i + 1, { ...x, [p.slots[i]]: w.id })
  }
  yield* go(0, {})
}
export function trainLines(): [string, string][] {
  const en = new Set<string>(), ko = new Set<string>()
  for (const p of OPEN) for (const x of allPicks(p)) {
    for (const t of sentence(p, x).pieces) en.add(t)
    for (const t of koPieces(p, x)) ko.add(t)
    for (const r of p.slots) { const w = find(p, r, x[r])!; en.add(cardSay(p, r, w, x)); ko.add(cardKo(r, w)) }
  }
  return [...[...en].map((t) => [t, 'en-US'] as [string, string]), ...[...ko].map((t) => [t, 'ko-KR'] as [string, string])]
}
export const wordOf = find
