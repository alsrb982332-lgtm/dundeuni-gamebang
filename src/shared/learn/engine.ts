import { createStore, todayKey } from '../storage'
import { kidConfig } from '../kidConfig'
import { isBabyRoom } from '../room'
import SKILLS from './skills.json'
import { issued } from './issued'

/* 13번 의뢰서 A (2026-12-25): 학습 엔진 — 모든 놀이가 같이 쓰는 기준 (방마다: dundeuni:<방>:learn)
   - 놀이는 문제 하나를 끝낼 때 recordAnswer({ skill, item, firstTry, game })
   - 문제를 고를 때 nextItems(area, n, { pool, game }) — 지금 배우는 것 60% · 복습 30% · 쉬운 것 10%
   - 한 기술에서 최근 10문제 중 8개 이상 첫 시도에 맞히면 그 기술은 「해냄」 → 다음 기술이 열림
     5개 이하면 「어려움」 → 앞 기술을 절반 섞음 (아이에게는 말하지 않음)
   - 틀린 것은 1·3·7일 뒤 실제 놀이에 다시 나옴 (하루 최대 5개, 되도록 다른 놀이에서)
   - 영역(한글·수·영어·생각) 단계는 따로 감: 부모가 정하면 그 값, 아니면 시작 놀이(placement) → 해낸 정도로 올라감 */

export type Area = 'ko' | 'num' | 'en' | 'think'
export const AREAS: Area[] = ['ko', 'num', 'en', 'think']
export const AREA_NAME: Record<Area, string> = SKILLS.areas as Record<Area, string>
/** 0 = 아기 단계 (17차 — 동생 방만, 부모가 눌러야 1단계로) */
export type Stage = 0 | 1 | 2 | 3 | 4
export type Skill = { id: string; area: Area; stage: Stage; name: string; after?: string[]; /** 25번: 단계 올리기 계산에서는 빼는 기술 (문장 기차) — 기술이 늘어도 지금 쌓은 단계가 막히지 않게 */ extra?: boolean }
const EVERY = SKILLS.skills as Skill[]
/** 이 방에서 쓰는 기술 (아기 단계 기술은 동생 방에서만 — 형 방 단계 계산은 그대로) */
export const SKILL_LIST = isBabyRoom() ? EVERY : EVERY.filter((s) => s.stage > 0)
export const BABY_SKILLS = EVERY.filter((s) => s.stage === 0)
const BY_ID = new Map(EVERY.map((s) => [s.id, s]))
export const skillById = (id: string) => BY_ID.get(id)
export const areaOf = (skill: string): Area => (BY_ID.get(skill)?.area ?? (skill.split('.')[0] as Area))

export type SkillRec = { recent: boolean[]; n: number; ok: number; first: string; last: string; done?: string }
export type ItemRec = { skill: string; first: string; last: string; n: number; miss: number; due?: string; step?: number; games: string[] }
export type DayLog = Partial<Record<Area, { n: number; ok: number }>>
export type LearnState = {
  version: 1
  /** 부모가 정한 단계 (0 = 자동) */
  parent: Record<Area, 0 | Stage>
  /** 자동 단계 (시작 놀이 뒤 / 해낸 정도로 올라감) — 0 = 아직 시작 놀이 전 */
  auto: Record<Area, 0 | Stage>
  skills: Record<string, SkillRec>
  /** 문제 하나 (영역:항목 — 예 en:cat, ko:사과, num:7) */
  items: Record<string, ItemRec>
  /** 오늘 복습으로 낸 것 (하루 최대 REVIEW_MAX) */
  review: { day: string; shown: string[] }
  log: Record<string, DayLog>
  /** 옮겨 온 기록 (learnWords) */
  moved?: boolean
  /** 19차 1-2: 공룡나라 먹이 나누기 기록을 수(10 가르기)에서 생각(두 무리)으로 옮김 — 옮기기 전 원본은 bak19 */
  fix19?: boolean
  bak19?: { skill?: SkillRec; items: Record<string, ItemRec> }
  /** 19차 4-5: 날마다 찍은 것 같은 답 수 (부모 설정 한 줄) */
  quick?: Record<string, number>
  /** 2027-01-02 부모 요청: 모든 단계를 1로 다시 맞추기 전의 기록 (지우지 않고 남김) */
  bak35?: { skills: Record<string, SkillRec>; parent: Record<Area, 0 | Stage>; auto: Record<Area, 0 | Stage> }
}

export const REVIEW_DAYS = [1, 3, 7]
export const REVIEW_MAX = 5
/** 하루에 다시 내는 것: 형 방 5개 · 아기 방 2개 (17차 E-2) */
export const reviewMax = () => (isBabyRoom() ? 2 : REVIEW_MAX)
export const WINDOW = 10
export const PASS = 8
export const WEAK = 5

const blank = (): LearnState => ({ version: 1, parent: { ko: 0, num: 0, en: 0, think: 0 }, auto: { ko: 0, num: 0, en: 0, think: 0 }, skills: {}, items: {}, review: { day: '', shown: [] }, log: {} })
export const learnState = createStore<LearnState>('learn', blank())

/** 19차 1-2: 예전 기록에서 dino-food-* 는 수 영역 계산에서 뺌 (원본은 bak19 에 남김) */
export function fixFood19(s: LearnState): LearnState {
  if (s.fix19) return s
  const food = Object.entries(s.items).filter(([k]) => k.startsWith('num:dino-food-'))
  if (!food.length) return { ...s, fix19: true }
  const items = { ...s.items }
  for (const [k, it] of food) { delete items[k]; items['think:' + k.slice(4)] = { ...it, skill: 'think.sort2' } }
  const others = Object.values(items).some((it) => it.skill === 'num.split')
  const skills = { ...s.skills }
  if (!others) delete skills['num.split'] /* 10 가르기를 기록한 놀이가 공룡 먹이뿐이었으면 그 기록은 지움 */
  return { ...s, items, skills, fix19: true, bak19: { skill: s.skills['num.split'], items: Object.fromEntries(food) } }
}
if (typeof window !== 'undefined') { const s = learnState.get(); if (!s.fix19) learnState.set(fixFood19(s)) }

export const addDays = (day: string, n: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return todayKey(d) }
export const itemKey = (skill: string, item: string) => areaOf(skill) + ':' + item

/* ---------- 단계 ---------- */
/** 이 영역의 지금 단계 (부모 → 자동 → 아이별 기본) */
export function areaStage(area: Area, st = learnState.get()): Stage {
  if (kidConfig().stage === 0) return st.parent[area] as Stage /* 아기 방: 저절로 오르지 않음 (부모가 정한 값, 없으면 0단계) */
  return (st.parent[area] || st.auto[area] || kidConfig().stage) as Stage
}
export const placed = (area: Area, st = learnState.get()) => !!st.parent[area] || !!st.auto[area]
/** 33번 2-1: 쉬운 영어 (부모가 영어를 2단계 이상으로 정해 두지 않음) — 묻는 말은 우리말, 영어는 낱말 하나 */
export const easyEn = () => { const p = learnState.get().parent.en; return p ? p <= 1 : areaStage('en') <= 2 } /* 저절로 오르는 중에는 3단계부터 영어 문장 */
/** 2027-01-02 부모 요청: 아직 한글을 읽고 고르지 못함 → 글자를 읽어야 맞히는 문제는 단계가 저절로 올라도 내지 않고, 부모가 한글을 2단계 이상으로 직접 눌렀을 때만 (그 전에는 듣고 그림으로) */
export const readsKo = () => learnState.get().parent.ko >= 2
export const easyKo = () => !readsKo()
/** 글자를 읽어야 하는 기술 — 저절로 올라갈 때는 세지 않음 (내지 않으므로) */
const READING = /^ko\.(word\.whole|syllable|batchim)/
/** 2027-01-02 부모 요청: 모든 영역을 1단계부터 다시 시작 — 고정이 아니라 해내면 저절로 오름. 해낸 정도는 새로 세고 예전 것은 bak35 에 남김 (틀린 낱말·날마다 기록은 그대로) */
export function restartAll() {
  learnState.set((s) => ({ ...s, bak35: s.bak35 ?? { skills: s.skills, parent: s.parent, auto: s.auto }, skills: {}, parent: { ko: 0, num: 0, en: 0, think: 0 }, auto: { ko: 1, num: 1, en: 1, think: 1 } }))
}
/** 이 영역이 지금 단계를 다 해냈나 (낼 놀이가 있는 기술의 2/3) */
function stageDone(area: Area, st: LearnState) {
  const here = SKILL_LIST.filter((k) => k.area === area && k.stage === areaStage(area, st) && !k.extra && issued(k.id) && !READING.test(k.id))
  return here.length > 0 && here.filter((k) => st.skills[k.id]?.done).length >= Math.ceil((here.length * 2) / 3)
}
const PAIR: Partial<Record<Area, Area>> = { ko: 'en', en: 'ko' }
/** 한글과 영어는 같이 오름: 먼저 해낸 쪽은 기다리고, 둘 다 해내면 함께 한 단계. 뒤처진 쪽은 따라잡을 때까지 혼자 오름 */
function raisePair(area: Area, other: Area, st: LearnState): LearnState['auto'] {
  const a = areaStage(area, st), b = areaStage(other, st)
  if (a >= 4 || !stageDone(area, st)) return st.auto
  const up = { ...st.auto, [area]: (a + 1) as Stage }
  if (st.parent[other] || a < b) return up /* 다른 쪽을 어른이 정해 두었으면 기다리지 않음 */
  return a === b && stageDone(other, st) ? { ...up, [other]: (b + 1) as Stage } : st.auto
}
export function setParentStage(area: Area, stage: 0 | Stage) { learnState.set((s) => ({ ...s, parent: { ...s.parent, [area]: stage } })) }
/** 시작 놀이 5문제 결과 → 단계 (맞힌 문제의 단계로: 1단계 문제부터 차례로 냈다고 보고, 처음 틀린 곳 바로 앞 단계) */
export function placeFrom(results: { stage: Stage; ok: boolean }[]): Stage {
  let st: Stage = 1
  for (const r of [...results].sort((a, b) => a.stage - b.stage)) { if (r.ok) st = Math.max(st, r.stage) as Stage; else break }
  return st
}
export function setPlaced(area: Area, stage: Stage) { learnState.set((s) => ({ ...s, auto: { ...s.auto, [area]: stage } })) }

/* ---------- 기술 상태 ---------- */
export const mastered = (id: string, st = learnState.get()) => !!st.skills[id]?.done
const okCount = (r?: SkillRec) => (r ? r.recent.filter(Boolean).length : 0)
export const isWeak = (id: string, st = learnState.get()) => { const r = st.skills[id]; return !!r && r.recent.length >= WINDOW && okCount(r) <= WEAK }
/** 열린 기술 (단계 안이고, 앞 기술 중 하나라도 해냈거나 앞 기술이 이 단계보다 낮은 단계에 없음) */
export function isOpen(sk: Skill, st = learnState.get()) {
  const stage = areaStage(sk.area, st)
  if (sk.stage > stage) return false
  if (sk.stage < stage || !sk.after?.length) return true
  return sk.after.some((a) => { const p = BY_ID.get(a); return !p || p.stage < sk.stage || mastered(a, st) })
}
/** 지금 배우는 기술 (열렸고 아직 해내지 못한 것, 지금 단계 먼저) */
export function currentSkills(area: Area, st = learnState.get()) {
  const stage = areaStage(area, st)
  return SKILL_LIST.filter((s) => s.area === area && isOpen(s, st) && !mastered(s.id, st)).sort((a, b) => Math.abs(stage - a.stage) - Math.abs(stage - b.stage) || a.stage - b.stage)
}

/* ---------- 기록 ---------- */
export type Answer = { skill: string; item: string; firstTry: boolean; game: string; /** 19차 4-5: 찍은 것 같은 답 — 해냈다 계산(recent·ok)에서 뺌 */ quick?: boolean }
/** 문제 하나를 끝냈을 때 (첫 시도에 맞혔나) — 돌려주는 값: 새로 해낸 기술 id (없으면 undefined) */
export function recordAnswer(a: Answer, now = new Date()): string | undefined {
  const day = todayKey(now)
  const area = areaOf(a.skill)
  const key = itemKey(a.skill, a.item)
  let newly: string | undefined
  learnState.set((s) => {
    const sr = s.skills[a.skill] ?? { recent: [], n: 0, ok: 0, first: day, last: day }
    const counted = !(a.quick && a.firstTry) /* 찍어서 맞힌 것은 셈하지 않음 (틀린 것은 그대로 복습에 넣음) */
    const recent = counted ? [...sr.recent, a.firstTry].slice(-WINDOW) : sr.recent
    const done = sr.done || (recent.length >= WINDOW && recent.filter(Boolean).length >= PASS ? day : undefined)
    if (done && !sr.done) newly = a.skill
    const it = s.items[key] ?? { skill: a.skill, first: day, last: day, n: 0, miss: 0, games: [] }
    let next: ItemRec = { ...it, skill: a.skill, last: day, n: it.n + 1, games: [...it.games.filter((g) => g !== a.game), a.game].slice(-4) }
    if (!a.firstTry) next = { ...next, miss: it.miss + 1, step: 0, due: addDays(day, REVIEW_DAYS[0]) }
    else if (it.due && it.due <= day) { const step = (it.step ?? 0) + 1; next = { ...next, step, due: step < REVIEW_DAYS.length ? addDays(day, REVIEW_DAYS[step]) : undefined } }
    const lg = s.log[day] ?? {}
    const la = lg[area] ?? { n: 0, ok: 0 }
    const log = { ...s.log, [day]: { ...lg, [area]: { n: la.n + 1, ok: la.ok + (a.firstTry ? 1 : 0) } } }
    /* 오래된 날 기록은 60일만 */
    for (const d of Object.keys(log)) if (d < addDays(day, -60)) delete log[d]
    let auto = s.auto
    const quick = a.quick ? { ...Object.fromEntries(Object.entries(s.quick ?? {}).filter(([d]) => d >= addDays(day, -13))), [day]: (s.quick?.[day] ?? 0) + 1 } : s.quick
    const st0 = { ...s, quick, skills: { ...s.skills, [a.skill]: { ...sr, recent, n: sr.n + 1, ok: sr.ok + (a.firstTry && counted ? 1 : 0), last: day, done } } }
    /* 이 단계 기술의 2/3 이상을 해내면 다음 단계 (부모가 정했으면 그 값 그대로) */
    const pair = PAIR[area]
    if (pair && !skillById(a.skill)?.extra && !s.parent[area] && kidConfig().stage !== 0) auto = raisePair(area, pair, st0)
    else if (!skillById(a.skill)?.extra && !s.parent[area] && kidConfig().stage !== 0) {
      const stage = areaStage(area, st0)
      const here = SKILL_LIST.filter((k) => k.area === area && k.stage === stage && !k.extra && issued(k.id)) /* 19차: 낼 놀이가 있는 기술만 셈 */
      const got = here.filter((k) => st0.skills[k.id]?.done).length
      /* 28번: 셀 기술이 줄어 이미 다 해낸 단계면 새로 해낸 것이 없어도 다음 단계로 */
      if (stage < 4 && here.length && (newly ? got >= Math.ceil((here.length * 2) / 3) : got === here.length)) auto = { ...s.auto, [area]: (stage + 1) as Stage }
    }
    return { ...st0, auto, items: { ...s.items, [key]: next }, log }
  })
  return newly
}

/* ---------- 복습 ---------- */
/** 오늘 다시 볼 것 (날짜가 된 것, 영역별) */
export function dueItems(area?: Area, now = new Date(), st = learnState.get()) {
  const day = todayKey(now)
  return Object.entries(st.items).filter(([k, it]) => it.due && it.due <= day && (!area || k.startsWith(area + ':'))).map(([k, it]) => ({ key: k, ...it }))
}
/** 복습으로 낼 수 있나 (오늘 이미 낸 것은 다시, 새로는 하루 REVIEW_MAX 개까지) */
function reviewRoom(key: string, now: Date, st: LearnState) {
  const day = todayKey(now)
  const shown = st.review.day === day ? st.review.shown : []
  return shown.includes(key) || shown.length < reviewMax()
}
function noteReview(keys: string[], now: Date) {
  if (!keys.length) return
  const day = todayKey(now)
  learnState.set((s) => {
    const shown = s.review.day === day ? s.review.shown : []
    return { ...s, review: { day, shown: [...new Set([...shown, ...keys])].slice(0, reviewMax()) } }
  })
}

/* ---------- 문제 고르기 ---------- */
export type Cand = { skill: string; item: string }
const shuffled = <T,>(a: T[], rnd: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** 놀이가 낼 수 있는 문제(pool) 가운데 n 개 고르기 — 지금 배우는 것 60% · 복습 30% · 쉬운 것 10%
 *  - 배우는 기술이 「어려움」이면 그 자리의 절반을 앞 기술(after)로
 *  - 복습은 되도록 다른 놀이에서 틀렸던 것 먼저 (같은 낱말이 다른 놀이에서 나오게)
 *  - pool 에 단계보다 높은 문제는 내지 않음 */
export function nextItems<T extends Cand>(area: Area, n: number, opts: { pool: T[]; game?: string; now?: Date; rnd?: () => number; noReview?: boolean }): T[] {
  const { pool, game = '', now = new Date(), rnd = Math.random } = opts
  const st = learnState.get()
  const stage = areaStage(area, st)
  const ok = pool.filter((c) => (skillById(c.skill)?.stage ?? 1) <= stage)
  const cur = new Set(currentSkills(area, st).map((s) => s.id))
  const weakPrev = new Set([...cur].filter((id) => isWeak(id, st)).flatMap((id) => skillById(id)?.after ?? []))
  const dueKeys = new Map(dueItems(area, now, st).map((d) => [d.key, d]))
  const review = shuffled(ok.filter((c) => { const k = itemKey(c.skill, c.item); return dueKeys.has(k) && reviewRoom(k, now, st) }), rnd)
    .sort((a, b) => Number(dueKeys.get(itemKey(a.skill, a.item))!.games.at(-1) === game) - Number(dueKeys.get(itemKey(b.skill, b.item))!.games.at(-1) === game))
  const learning = shuffled(ok.filter((c) => cur.has(c.skill)), rnd)
  const prev = shuffled(ok.filter((c) => weakPrev.has(c.skill)), rnd)
  const easy = shuffled(ok.filter((c) => !cur.has(c.skill) && !weakPrev.has(c.skill)), rnd)
  const out: T[] = []
  const used = new Set<string>()
  const take = (from: T[], k: number) => { for (const c of from) { if (k <= 0) break; const id = c.skill + '|' + c.item; if (used.has(id)) continue; used.add(id); out.push(c); k-- } }
  const nRev = opts.noReview ? 0 : Math.min(review.length, Math.round(n * 0.3))
  const nEasy = Math.round(n * 0.1)
  const nCur = n - nRev - nEasy
  take(review, nRev)
  const revTaken = out.map((c) => itemKey(c.skill, c.item))
  if (prev.length) { take(prev, Math.floor(nCur / 2)); take(learning, n - nEasy - out.length) } else take(learning, nCur)
  take(easy, n - out.length)
  /* 모자라면 아무거나 (같은 문제 두 번은 안 냄) */
  take(shuffled(ok, rnd), n - out.length)
  /* 단계에 맞는 문제가 하나도 없을 때만 가장 쉬운 단계 문제로 */
  if (!out.length && pool.length) { const lo = Math.min(...pool.map((c) => skillById(c.skill)?.stage ?? 1)); take(shuffled(pool.filter((c) => (skillById(c.skill)?.stage ?? 1) === lo), rnd), n) }
  noteReview(revTaken, now)
  return shuffled(out, rnd)
}

/** 17차 E-2: 아기 단계 기술을 모두 해냈으면 부모에게 「1단계로 올려 볼까요?」 */
export const readyUp = (area: Area, st = learnState.get()) => {
  const l = BABY_SKILLS.filter((s) => s.area === area)
  return kidConfig().stage === 0 && !st.parent[area] && l.length > 0 && l.every((s) => mastered(s.id, st))
}

/* ---------- 요약 (부모 화면) ---------- */
export function weekSummary(area: Area, now = new Date(), st = learnState.get()) {
  const since = addDays(todayKey(now), -6)
  const newDone = SKILL_LIST.filter((s) => s.area === area && st.skills[s.id]?.done && st.skills[s.id].done! >= since).map((s) => s.name)
  const again = Object.entries(st.items).filter(([k, it]) => k.startsWith(area + ':') && it.miss > 0 && (it.due || it.last >= since)).sort((a, b) => b[1].miss - a[1].miss).map(([k]) => k.slice(area.length + 1))
  let n = 0, ok = 0
  for (const [d, lg] of Object.entries(st.log)) if (d >= since) { n += lg[area]?.n ?? 0; ok += lg[area]?.ok ?? 0 }
  return { stage: areaStage(area, st), newDone, again, n, ok, learning: currentSkills(area, st).slice(0, 3).map((s) => s.name) }
}

/* ---------- 예전 기록 옮기기 (learnWords → 여기) ---------- */
export function moveOld(words: Record<string, { first: string; last: string; n: number; miss: number; due?: string; step?: number; src: string[] }>) {
  if (learnState.get().moved) return
  learnState.set((s) => {
    const items = { ...s.items }
    for (const [w, r] of Object.entries(words)) {
      const key = 'en:' + w
      if (!items[key]) items[key] = { skill: 'en.word.listen', first: r.first, last: r.last, n: r.n, miss: r.miss, due: r.due, step: r.step, games: r.src.slice(-4) }
    }
    return { ...s, items, moved: true }
  })
}

/* 1단계 복사본(공룡나라·따라 쓰기·블록)은 window.parent.ddLearn 으로 */
declare global { interface Window { ddLearn?: { record: (a: Answer) => string | undefined; stage: (area: Area) => Stage; next: <T extends Cand>(area: Area, n: number, pool: T[], game?: string) => T[] } } }
if (typeof window !== 'undefined') window.ddLearn = { record: (a) => recordAnswer(a), stage: (area) => areaStage(area), next: (area, n, pool, game) => nextItems(area, n, { pool, game }) }

/** 하루 새로 소개하는 것 제한 (영역마다 kidConfig().learn.newWordsPerDay 개 — 3~5개)
 *  pool 가운데 이미 만난 것은 모두, 처음 보는 것은 남은 자리만큼 pool 순서대로 (같은 날엔 같은 새 낱말) */
export function withNewCap<T extends Cand>(area: Area, pool: T[], now = new Date(), cap = kidConfig().learn.newWordsPerDay): T[] {
  const st = learnState.get(), day = todayKey(now)
  const used = Object.entries(st.items).filter(([k, it]) => k.startsWith(area + ':') && it.first === day).length
  const left = Math.max(0, cap - used)
  const known = pool.filter((c) => st.items[itemKey(c.skill, c.item)])
  const fresh = pool.filter((c) => !st.items[itemKey(c.skill, c.item)]).slice(0, left)
  return [...known, ...fresh]
}
