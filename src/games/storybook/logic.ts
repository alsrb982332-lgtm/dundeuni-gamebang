import { hasBatchim, josa } from '../../shared/useVoice'
import { THEMES, theme, TITLE_MODS, TITLE_TAILS, type Adv, type Deed, type Friend, type Outfit, type Place, type Theme } from './data'

/* 내가 주인공 동화책 — 규칙 (화면 없이 시험할 수 있게)
   - 나이: 동생 방 = 3살(3단계 고르기·선택지 3개·6장면·활동 2개), 형 방 = 4살(6단계·선택지 4개·8장면·활동 3개)
   - 문장: 화면에는 아이 이름, 목소리는 「나는·내가·나를…」 (이름은 소리로 읽지 않음 — 모든 문장을 고급 목소리 파일로 미리 만듦)
   - 제목 다양화: 구조 10가지 × 낱말 풀 × 이야기 정보(세었던 물건 수·계절), 최근에 쓴 구조·낱말은 덜 고름, 같은 제목이면 「2편」 */

export type Age = 3 | 4
export type Step = 'theme' | 'outfit' | 'place' | 'friend' | 'deed' | 'adv'
export type Choice = Record<Step, string>
export const STEPS: Record<Age, Step[]> = { 3: ['theme', 'friend', 'place'], 4: ['theme', 'outfit', 'place', 'friend', 'deed', 'adv'] }
export const PER_SCREEN: Record<Age, number> = { 3: 3, 4: 4 }
export const STEP_ASK: Record<Step, string> = {
  theme: '어떤 이야기를 만들까?', outfit: '어떤 옷을 입을까?', place: '어디로 떠나 볼까?',
  friend: '누구를 만날까?', deed: '무엇을 할까?', adv: '어떤 모험을 할까?',
}

type R = () => number
export const shuffleR = <T,>(a: readonly T[], r: R = Math.random): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const pickR = <T,>(a: readonly T[], r: R = Math.random) => a[Math.floor(r() * a.length)]

export type AnyOpt = { id: string; ko: string; short?: string; e: string }
export function optionsOf(step: Step, themeId: string): AnyOpt[] {
  const t = theme(themeId)
  if (step === 'theme') return THEMES.map((x) => ({ id: x.id, ko: x.ko, e: x.e }))
  return ({ outfit: t.outfits, place: t.places, friend: t.friends, deed: t.deeds, adv: t.advs } as Record<Exclude<Step, 'theme'>, AnyOpt[]>)[step]
}
/** 한 화면에 보여 줄 선택지 (나이별 개수, 섞어서) */
export const screenOptions = (step: Step, themeId: string, age: Age, r: R = Math.random) => shuffleR(optionsOf(step, themeId), r).slice(0, PER_SCREEN[age])

/** 안 고른 단계는 저절로 (동생 방 = 옷차림·하는 일·모험) */
export function completeChoice(c: Partial<Choice>, r: R = Math.random): Choice {
  const themeId = c.theme && THEMES.some((t) => t.id === c.theme) ? c.theme : pickR(THEMES, r).id
  const out = { theme: themeId } as Choice
  for (const s of ['outfit', 'place', 'friend', 'deed', 'adv'] as Step[]) {
    const list = optionsOf(s, themeId)
    out[s] = c[s] && list.some((o) => o.id === c[s]) ? c[s]! : pickR(list, r).id
  }
  return out
}

export type Parts = { t: Theme; outfit: Outfit; place: Place; friend: Friend; deed: Deed; adv: Adv }
export function partsOf(c: Choice): Parts {
  const t = theme(c.theme)
  const f = <T extends { id: string }>(l: T[], id: string) => l.find((x) => x.id === id) ?? l[0]
  return { t, outfit: f(t.outfits, c.outfit), place: f(t.places, c.place), friend: f(t.friends, c.friend), deed: f(t.deeds, c.deed), adv: f(t.advs, c.adv) }
}

/* ---------- 문장 채우기 ---------- */
/** 받침이 ㄹ 이면 「로」 */
const ro = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (hasBatchim(w) && c % 28 !== 8 ? '으로' : '로') }
function fillWord(word: string, tail: string) {
  if (!tail) return word
  if (tail === '의') return word + '의'
  if (tail === '으로' || tail === '로') return ro(word)
  return josa(word, tail)
}
const I: Record<string, string> = { '': '나', 은: '나는', 는: '나는', 이: '내가', 가: '내가', 을: '나를', 를: '나를', 과: '나와', 와: '나와', 의: '나의', 랑: '나랑', 이랑: '나랑' }
export type Ctx = { name: string; p?: Partial<Parts> }
/** 화면 글: {N…} = 아이 이름, voice=true 면 목소리 글 (이름 대신 「나」) */
export function render(text: string, ctx: Ctx, voice = false): string {
  let out = text.replace(/\{([NFPO])([^}]*)\}/g, (m, k: string, tail: string) => {
    if (k === 'N') {
      if (!voice) return tail === '아' || tail === '야' ? fillWord(ctx.name, '아') : fillWord(ctx.name, tail)
      if (tail === '아' || tail === '야') return '\u0000'
      return I[tail] ?? '나'
    }
    const p = ctx.p
    const w = k === 'F' ? p?.friend?.ko : k === 'P' ? p?.place?.ko : p?.outfit?.ko
    return w ? fillWord(w, tail) : m
  })
  if (voice) out = out.replace(/\u0000,?\s*/g, '').replace(/「\s*/g, '「')
  return out.trim()
}
/** 목소리로 읽을 글 (「」 따옴표는 빼고) */
export const voiceText = (text: string, ctx: Ctx) => render(text, ctx, true).replace(/[「」]/g, '').replace(/\s+/g, ' ').trim()

/* ---------- 이야기 ---------- */
export type ActKind = 'name' | 'english' | 'number'
export type Scene =
  | { kind: 'story'; key: string; lines: string[]; show: { friend?: boolean; prop?: string; touch?: string; home?: boolean; night?: boolean } }
  | { kind: 'act'; act: ActKind }

export function buildStory(c: Choice, age: Age): Scene[] {
  const { t, friend, deed, adv } = partsOf(c)
  const S = (key: string, lines: string[], show: Extract<Scene, { kind: 'story' }>['show'] = {}): Scene => ({ kind: 'story', key, lines: age === 3 ? lines.slice(0, 1) : lines, show })
  const A = (act: ActKind): Scene => ({ kind: 'act', act })
  const start = S('start', [t.start, '{N은} {O} 옷을 입었어요.'])
  const depart = S('depart', ['{P으로} 출발!', `${t.onoma[0]}! 신나게 가요.`])
  const meet = S('meet', [`{F을} 만났어요.`, friend.hello], { friend: true })
  const advS = S('adv', [...adv.line, ...adv.ok], { friend: true, touch: adv.touch })
  const go = S('go', deed.go, { friend: true, prop: deed.prop })
  const done = S('done', deed.done, { friend: true, prop: deed.prop })
  const home = S('home', ['{F과} 함께 집으로 돌아왔어요.', '「{N아}, 오늘 정말 고마워!」'], { friend: true, home: true })
  const night = S('night', ['오늘도 신나는 하루였어요.', '잘 자요. 내일 또 만나요!'], { night: true })
  if (age === 3) return [S('start', ['{N은} {O} 옷을 입었어요.']), meet, A('name'), go, A('number'), done, home, night]
  return [start, depart, meet, advS, A('name'), go, A('english'), done, A('number'), home, night]
}

/* ---------- 학습 활동 (나이별 난이도 + 자동 조절) ---------- */
export type Levels = Record<ActKind, number>
export type Streaks = Record<ActKind, number>
/** 나이별 단계 범위 [시작, 최대] */
export const LEVEL_RANGE: Record<Age, Record<ActKind, [number, number]>> = {
  3: { name: [1, 2], english: [1, 2], number: [1, 3] },
  4: { name: [2, 3], english: [2, 3], number: [1, 4] },
}
export const startLevels = (age: Age): Levels => ({ name: LEVEL_RANGE[age].name[0], english: LEVEL_RANGE[age].english[0], number: LEVEL_RANGE[age].number[0] })
/** 3번 연속 맞히면 한 단계 위, 2번 연속 다시 하면 한 단계 아래 (streak: +연속 맞힘 / -연속 다시) */
export function adjust(levels: Levels, streaks: Streaks, act: ActKind, right: boolean, age: Age): { levels: Levels; streaks: Streaks; moved: -1 | 0 | 1 } {
  const [lo, hi] = LEVEL_RANGE[age][act]
  let s = streaks[act] ?? 0
  s = right ? Math.max(0, s) + 1 : Math.min(0, s) - 1
  let lv = Math.min(hi, Math.max(lo, levels[act] ?? lo))
  let moved: -1 | 0 | 1 = 0
  if (s >= 3 && lv < hi) { lv++; s = 0; moved = 1 }
  else if (s <= -2 && lv > lo) { lv--; s = 0; moved = -1 }
  return { levels: { ...levels, [act]: lv }, streaks: { ...streaks, [act]: s }, moved }
}

/** 이름 활동: 1단계 = 이름 카드 2장 중 내 이름 / 2단계 이상 = 글자를 순서대로 (2단계 헷갈리는 글자 1개, 3단계 2개) */
const DECOY = ['가', '나', '다', '라', '마', '바', '사', '아', '자', '하', '도', '루', '미', '소', '지']
export function nameAct(name: string, level: number, r: R = Math.random) {
  const letters = [...name]
  if (level <= 1 || letters.length < 1) {
    const other = pickR(['든든이', '마음이', '토토', '뭉치'].filter((x) => x !== name), r)
    return { mode: 'card' as const, cards: shuffleR([name, other], r), answer: name }
  }
  const extra = shuffleR(DECOY.filter((d) => !letters.includes(d)), r).slice(0, level >= 3 ? 2 : 1)
  return { mode: 'letters' as const, letters, tiles: shuffleR([...letters, ...extra], r) }
}

/** 영어 활동: 단어 1개 + 보기 (1단계 2개, 2단계 3개, 3단계 4개) */
export function englishAct(t: Theme, level: number, r: R = Math.random, avoid?: string) {
  const pool = t.words.length > 1 ? t.words.filter((w) => w.en !== avoid) : t.words
  const target = pickR(pool, r)
  const n = Math.min(t.words.length, level + 1)
  const others = shuffleR(t.words.filter((w) => w.en !== target.en), r).slice(0, n - 1)
  return { target, options: shuffleR([target, ...others], r) }
}

/** 숫자 활동 단계 */
export const NUM_LADDER: Record<Age, { op: 'count' | 'add' | 'sub'; max: number }[]> = {
  3: [{ op: 'count', max: 3 }, { op: 'count', max: 5 }, { op: 'add', max: 3 }],
  4: [{ op: 'count', max: 5 }, { op: 'count', max: 10 }, { op: 'add', max: 5 }, { op: 'sub', max: 5 }],
}
export type NumQ = { op: 'count' | 'add' | 'sub'; a: number; b: number; answer: number; options: number[] }
export function numberAct(age: Age, level: number, r: R = Math.random): NumQ {
  const L = NUM_LADDER[age]
  const st = L[Math.min(L.length, Math.max(1, level)) - 1]
  let a = 1, b = 0, answer = 1
  if (st.op === 'count') { a = 1 + Math.floor(r() * st.max); answer = a }
  else if (st.op === 'add') { answer = 2 + Math.floor(r() * (st.max - 1)); a = 1 + Math.floor(r() * (answer - 1)); b = answer - a }
  else { a = 2 + Math.floor(r() * (st.max - 1)); b = 1 + Math.floor(r() * (a - 1)); answer = a - b }
  const near = shuffleR([answer - 1, answer + 1, answer + 2, answer - 2].filter((x) => x >= 1 && x <= 10 && x !== answer), r).slice(0, 2)
  return { op: st.op, a, b, answer, options: shuffleR([answer, ...near], r).sort((x, y) => x - y) }
}
const NATIVE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
const NATIVE_ADJ = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
export const nativeNum = (n: number) => NATIVE[n] ?? String(n)
/** 숫자 문제 말 (목소리 파일을 미리 만들 수 있게 경우가 정해짐) */
export function numSay(t: Theme, q: NumQ): string {
  const c = t.count
  if (q.op === 'count') return `${c.ko}${hasBatchim(c.ko) ? '이' : '가'} 몇 ${c.unit}일까? 하나씩 눌러서 세어 보자!`
  if (q.op === 'add') return `${c.ko} ${NATIVE_ADJ[q.a]} ${c.unit}에 ${NATIVE_ADJ[q.b]} ${c.unit}가 더 왔어. 모두 몇 ${c.unit}일까?`
  return `${c.ko} ${NATIVE_ADJ[q.a]} ${c.unit} 중에 ${NATIVE_ADJ[q.b]} ${c.unit}가 떠났어. 몇 ${c.unit} 남았을까?`
}
export const numAnswerSay = (t: Theme, n: number) => `${NATIVE_ADJ[n]} ${t.count.unit}! 맞았어!`

/* ---------- 제목 짓기 (구조 10가지) ---------- */
export type TitleInfo = { struct: number; tpl: string; words: string[] }
export type BookLite = { title: string; struct: number; words: string[]; at: number }
const SEASONS = ['겨울날', '겨울날', '봄날', '봄날', '봄날', '여름날', '여름날', '여름날', '가을날', '가을날', '가을날', '겨울날']
export const seasonOf = (d: Date) => (d.getMonth() === 11 && d.getDate() >= 18 && d.getDate() <= 26 ? '크리스마스' : SEASONS[d.getMonth()])
const VOC = (w: string) => josa(w, '아')
const STORY_FIND = new Set(['egg', 'hide', 'lost', 'treasure', 'collect'])

/** 가능한 제목 후보 전부 (나이별 구조) */
export function titleCandidates(c: Choice, age: Age, info: { count?: number; date?: Date } = {}): TitleInfo[] {
  const { t, outfit, place, friend, deed } = partsOf(c)
  const F = friend.short ?? friend.ko, O = outfit.short ?? outfit.ko, P = place.short ?? place.ko
  const out: TitleInfo[] = []
  const add = (struct: number, tpl: string, words: string[] = []) => out.push({ struct, tpl, words })
  for (const tail of TITLE_TAILS) add(1, `{N과} ${F}의 ${tail}`, [tail])
  for (const mod of TITLE_MODS) add(2, `${mod} ${O} {N}`, [mod])
  for (const on of t.onoma) for (const mv of t.moves) add(3, `${on}! {N} ${mv}`, [on, mv])
  add(4, `${P}에 간 {N}`)
  for (const ask of t.asks) add(5, `${VOC(F)}, ${ask}!`, [ask])
  if (age === 4) {
    for (const mod of ['반짝반짝', '신나는', '즐거운', '멋진']) add(6, `{N의} ${mod} 하루`, [mod])
    if (STORY_FIND.has(deed.id)) add(7, `${josa(deed.propEn?.ko ?? F, '은')} 어디 있을까?`)
    const pi = t.deeds.indexOf(deed)
    if (pi >= 0 && t.problems[pi]) add(8, `{N아}, ${t.problems[pi]}!`)
    const season = seasonOf(info.date ?? new Date())
    for (const tail of TITLE_TAILS) add(9, `${season} {N의} ${tail}`, [tail, season])
    if (info.count && info.count >= 2 && info.count <= 5) add(10, `${NATIVE_ADJ[info.count]} ${t.count.unit}의 ${josa(t.count.ko, '과')} {N}`)
  }
  return out
}
export const TITLE_MAX: Record<Age, number> = { 3: 12, 4: 18 }

/** 제목 고르기: 점수 상위 3개 중 하나 + 다른 후보 2개 (r 은 시험용) */
export function chooseTitle(c: Choice, age: Age, name: string, shelf: BookLite[], info: { count?: number; date?: Date } = {}, r: R = Math.random) {
  const recent = [...shelf].sort((a, b) => b.at - a.at)
  const recentStructs = recent.slice(0, 10).map((b) => b.struct)
  const recentWords = new Set(recent.slice(0, 5).flatMap((b) => b.words))
  const have = new Set(shelf.map((b) => b.title))
  const scored = titleCandidates(c, age, info)
    .map((ti) => ({ ...ti, text: render(ti.tpl, { name }) }))
    .filter((ti) => ti.text.length <= TITLE_MAX[age] && !hasRepeat(ti.text))
    .map((ti) => {
      let s = r() * 2
      s -= recentStructs.filter((x) => x === ti.struct).length * 1.2
      if (recentStructs[0] === ti.struct) s -= 3
      s -= ti.words.filter((w) => recentWords.has(w)).length * 2
      if ([7, 8, 10].includes(ti.struct)) s += 1.5
      if (ti.struct === 9) s += 0.8
      if (have.has(ti.text)) s -= 6
      return { ...ti, score: s }
    })
    .sort((a, b) => b.score - a.score)
  /* 구조가 다른 상위 3개 */
  const top: typeof scored = []
  for (const x of scored) { if (!top.some((y) => y.struct === x.struct)) top.push(x); if (top.length >= 3) break }
  if (!top.length) top.push({ struct: 4, tpl: '{N}의 이야기', words: [], text: name + '의 이야기', score: 0 })
  const i = Math.floor(r() * top.length)
  const pickOne = top[i]
  const alts = top.filter((_, j) => j !== i)
  return { ...pickOne, text: dedupe(pickOne.text, have), alts: alts.map((a) => ({ ...a, text: dedupe(a.text, have) })) }
}
const hasRepeat = (t: string) => { const w = t.replace(/[!?,]/g, '').split(' ').filter((x) => x.length > 1); return new Set(w).size !== w.length }
export function dedupe(title: string, have: Set<string>) {
  if (!have.has(title)) return title
  for (let n = 2; n < 50; n++) if (!have.has(`${title} ${n}편`)) return `${title} ${n}편`
  return title
}

/* ---------- 목소리 파일로 미리 만들 문장 (scripts/collect-lines.mjs) ---------- */
export function voiceTexts(): string[] {
  const out = new Set<string>()
  const add = (t: string) => { const v = t.trim(); if (v) out.add(v) }
  for (const t of THEMES) {
    add(t.start); add(t.ko + '!')
    for (const o of t.outfits) { add(voiceText('{N은} {O} 옷을 입었어요.', { name: '', p: { outfit: o } })); add(o.ko + '!') }
    for (const p of t.places) { add(voiceText('{P으로} 출발!', { name: '', p: { place: p } })); add(p.ko + '!') }
    add(`${t.onoma[0]}! 신나게 가요.`)
    for (const f of t.friends) {
      add(voiceText('{F을} 만났어요.', { name: '', p: { friend: f } })); add(f.hello); add(f.ko + '!')
      add(voiceText('{F과} 함께 집으로 돌아왔어요.', { name: '', p: { friend: f } }))
      for (const d of t.deeds) for (const l of [...d.go, ...d.done]) add(voiceText(l, { name: '', p: { friend: f } }))
      for (const a of t.advs) for (const l of [...a.line, ...a.ok]) add(voiceText(l, { name: '', p: { friend: f } }))
    }
    for (const d of t.deeds) add(d.ko + '!')
    for (const a of t.advs) add(a.ko + '!')
    for (const w of t.words) add(`${w.ko}! 맞았어!`)
    const q = (op: NumQ['op'], a: number, b: number) => add(numSay(t, { op, a, b, answer: 0, options: [] }))
    for (let a = 1; a <= 10; a++) q('count', a, 0)
    for (let a = 1; a < 5; a++) for (let b = 1; a + b <= 5; b++) q('add', a, b)
    for (let a = 2; a <= 5; a++) for (let b = 1; b < a; b++) q('sub', a, b)
    for (let n = 1; n <= 10; n++) add(numAnswerSay(t, n))
    /* 제목 (모든 계절 · 수) */
    const combos: Choice[] = []
    for (const o of t.outfits) for (const p of t.places) for (const f of t.friends) for (const d of t.deeds) combos.push({ theme: t.id, outfit: o.id, place: p.id, friend: f.id, deed: d.id, adv: t.advs[0].id })
    const seen = new Set<string>()
    for (const c of combos) for (const m of [0, 3, 6, 9, 11]) for (const count of [undefined, 2, 3, 4, 5]) {
      for (const ti of titleCandidates(c, 4, { count, date: new Date(2026, m, m === 11 ? 20 : 5) })) {
        if (seen.has(ti.tpl)) continue
        seen.add(ti.tpl)
        add(voiceText(ti.tpl, { name: '' }) + '!')
      }
    }
  }
  out.add('잘 자요. 내일 또 만나요!'); out.add('오늘도 신나는 하루였어요.'); out.add('오늘 정말 고마워!')
  return [...out].filter((t) => /[가-힣]/.test(t))
}
export { THEMES }
