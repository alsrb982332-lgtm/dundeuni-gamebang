import { createStore, flushStores, todayKey } from './storage'
import { ROOM } from './room'
import { has } from './roomFeatures'
import { nameWordDefaults, settingsStore, type Settings } from './settings'
import { areaStage, nextItems, recordAnswer, type Area } from './learn/engine'
import { ilgiStore } from '../games/maeum-ilgi/store'
import ITEMS from './learn/write-items.json'
import PICS from './learn/write-pics.json'
import { countAloud, sino } from './numerals'

/* 13번 의뢰서 A-2 (2026-12-25): 쓰기 미션 — 형 방의 「쓰기 먼저」를 바꿈 (dundeuni:hyeong:mission)
   - 그날 처음: 「놀러 가기」 → 메인을 거치지 않고 따라 쓰기 「내 이름 쓰기」 (missionName 번, 기본 3)
     1번째 점선+화살표 · 2번째 점선만 · 3번째 흐린 글자만. 다 마치면 「미션 성공!」 → 메인이 열림
   - 다른 놀이를 writeEveryMin 분(기본 15) 하면 → 하던 판이 끝난 뒤(큰 축하 dd:praise) 또는 5분 더 지나면 봉투 「똑똑! 쓰기 미션이 왔어!」
     → 따라 쓰기를 그대로 불러와 정해진 writeGoal 개(기본 3) → 「미션 성공!」 → 하던 놀이로
     미션마다 한글 → 숫자 → 영어 차례로 (예: ㄷ·다리·도넛 / 7·8·9 / c·a·t), 학습 엔진이 지금 배우는 것·틀렸던 것 위주로 고름
   - 쓴 만큼 바로 저장 (앱을 꺼도 남음) · 마음일기는 잠그지 않고 시간도 안 셈 · 잘 시간 알림 뒤엔 새 미션 없음
   - 따라 쓰기 복사본: window.parent.ddMission() 으로 읽고, 하나 쓸 때마다 window.parent.ddMissionDone() */

/* 18차 11번: 미션 하나 = 낱말 하나를 1 → 2 → 3단계로 조금씩 완성 (ㅅ → 사 → 산 · 시 → 소 → 시소 · c → ca → cat · 3 → 사과 세기 → 1, 2, 3 · 성 → 이름 → 성+이름)
   t: count = 그림을 눌러 세기 · num 의 v 가 「1,2,3」이면 차례로 · en 의 v 가 여러 글자면 차례로. pic = 낱말 그림(단계마다 또렷해짐), say = 마지막 단계 뒤 이어 읽기 */
export type MItem = { t: 'name' | 'ko' | 'num' | 'en' | 'count'; v: string; hint?: number; who?: string; skill?: string; stage?: 1 | 2 | 3; word?: string; pic?: string; say?: [string, string][]; /** 이름 쓰기의 첫 단계가 성 → 「내 이름이야」 대신 「내 성이야」 */ sur?: true }
export type Mission = { kind: 'name' | 'mix'; area?: Area; items: MItem[]; done: number; back?: string; word?: string }
export type MissionState = {
  version: 1
  day: string
  nameDone: number
  /** 다른 놀이 시간 (초) */
  otherSec: number
  /** 미션 차례가 됨 (판이 끝나길 기다리는 중) — 그때 시각 (ms) */
  dueAt: number
  /** 오늘 낸 미션 수 (한글·숫자·영어 차례) */
  count: number
  cur: Mission | null
  /** 이름이 없어서 자음으로 대신함 → 부모 화면 알림 */
  noName?: boolean
}
const fresh = (day: string): MissionState => ({ version: 1, day, nameDone: 0, otherSec: 0, dueAt: 0, count: 0, cur: null })
export const missionStore = createStore<MissionState>('mission', fresh(todayKey()))

export const missionRoom = () => has('writeMission')
export const missionOn = (s: Pick<Settings, 'writeFirst' | 'gamesOff'> = settingsStore.get()) => missionRoom() && s.writeFirst && !s.gamesOff.includes('trace')
/** 18차 11번: 이름은 성 → 이름 → 성+이름 3단계 (예전 「이름 3번」 대신) */
export const nameNeed = (_s: Settings = settingsStore.get()) => 3
/** 한 번에 쓸 낱말 수 (1·2·3, 기본 1) — 낱말마다 3단계 */
export const wordCount = (s: Settings = settingsStore.get()) => Math.max(1, Math.min(3, s.missionWords ?? 1))
export const everyMin = (s: Settings = settingsStore.get()) => s.writeEveryMin || 15
/** 미션 차례가 됐는데 판이 안 끝나면 이만큼 뒤 그냥 엶 */
export const WAIT_MAX_MS = 5 * 60 * 1000

/** 날짜가 바뀌었으면 새로 */
export function today(now = new Date()): MissionState {
  const m = missionStore.get(), day = todayKey(now)
  if (m.day === day) return m
  const f = fresh(day)
  missionStore.set(f)
  return f
}

/* ---------- 잘 시간 (마음일기 설정) ---------- */
const minutesOf = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + (m || 0) }
/** 잘 시간 알림(10분 전)이 뜬 뒤 ~ 잘 시간 지나 5시간까지 */
export function bedSoon(now = new Date()) {
  const c = ilgiStore.get().cfg
  if (!c.bedOn) return false
  const wk = now.getDay() === 0 || now.getDay() === 6
  const diff = minutesOf(wk ? c.weekend : c.weekday) - (now.getHours() * 60 + now.getMinutes())
  return diff <= 10 && diff > -300
}

/* ---------- 이름 ---------- */
/** 이 방 아이 이름 (이름 쓰기 낱말 중 이 방 아이 → 성까지 쓴 이름 → 부르는 이름) — 코드에 실명 없음, 없으면 null */
export function myName(s: Settings = settingsStore.get()): string | null {
  const who = ROOM ?? 'hyeong'
  /* 14차: 부모가 넣은 이름이 먼저 — 고치지 않은 기본 낱말(「형아」·「동생」)이 실제 이름을 가리던 문제 */
  const mine = (s.nameWords ?? []).find((x) => x.who === who && x.w.trim())?.w
  const env = nameWordDefaults().find((x) => x.who === who)?.w
  const generic = new Set(['형아', '동생', '형'])
  const named = [s.fullNames?.[who], s.names?.[who]].map((x) => (x ?? '').trim()).find((x) => x && !generic.has(x))
  const v = (mine || named || env || '').trim()
  return v && /^[가-힣]+$/.test(v) ? v : null
}

/* ---------- 지금 해야 할 것 ---------- */
/** 이름 쓰기가 남았나 (그날 처음, 잘 시간이면 건너뜀) */
export function nameLeft(now = new Date(), s: Settings = settingsStore.get()) {
  if (!missionOn(s) || bedSoon(now)) return 0
  return Math.max(0, nameNeed(s) - today(now).nameDone)
}
/** 이름 쓰기 미션 만들기 (이미 쓴 만큼은 빼고) */
export function startName(now = new Date()) {
  const s = settingsStore.get(), m = today(now)
  const name = myName(s)
  const need = nameNeed(s)
  void need
  const items: MItem[] = name
    ? nameStages(name, surnameLen(name, s)).map((v, i) => ({ t: 'name' as const, v, hint: 0, who: ROOM ?? 'hyeong', skill: 'ko.write.name', stage: (i + 1) as 1 | 2 | 3, word: name, ...(i === 0 && surnameLen(name, s) > 0 && surnameLen(name, s) < [...name].length ? { sur: true as const } : {}), ...(i === 2 ? { say: [['이름 완성!', 'ko-KR']] as [string, string][] } : {}) }))
    : wordItems('ko', '곰', 'ko.write.word')
  missionStore.set({ ...m, noName: !name, cur: { kind: 'name', items, done: m.nameDone } })
  flushStores()
}

/** 다른 놀이 1초 (마음일기·따라 쓰기·오늘의 학습·메인은 부르지 않음) */
export function tickOther(now = new Date(), dt = 1) {
  const s = settingsStore.get()
  if (!missionOn(s)) return
  const m = today(now)
  if (m.cur || m.dueAt || nameLeft(now, s) > 0) return
  const otherSec = m.otherSec + dt
  if (otherSec >= everyMin(s) * 60 && !bedSoon(now)) missionStore.set({ ...m, otherSec: 0, dueAt: now.getTime() })
  else missionStore.set({ ...m, otherSec })
}
/** 오늘의 학습을 마쳤을 때 → 그때부터 다시 셈 */
export const resetClock = () => missionStore.set({ ...today(), otherSec: 0 })
/** 미션 봉투를 띄울 때인가: 차례가 됐고 (판이 끝났거나 5분이 지남) */
export const missionDue = (now = Date.now()) => { const m = today(); return !!m.dueAt && !m.cur && missionOn() && !bedSoon() ? (now - m.dueAt >= WAIT_MAX_MS ? 'late' : 'wait') : null }

/* ---------- 섞어 쓰기 미션 고르기 (18차 11번: 낱말 하나 = 3단계) ---------- */
const KO = ITEMS.ko as Record<string, { plain: string[]; batchim: string[] }>
const EN = ITEMS.en as string[]
const KPIC = PICS.ko as Record<string, string>
const EPIC = PICS.en as Record<string, string>
const order: Area[] = ['ko', 'num', 'en']
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
const parts = (ch: string) => { const c = ch.charCodeAt(0) - 0xac00; return c < 0 || c > 11171 ? null : { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 } }
/** 한글 낱말의 3단계: 받침 있는 한 글자 ㅅ·사·산 / 받침 없는 한 글자 ㅅ·ㅗ·소 / 두 글자 시·소·시소 / 세 글자 바·바나·바나나 */
export function stagesKo(w: string): [string, string, string] {
  const s = [...w]
  if (s.length === 1) {
    const p = parts(s[0])
    if (!p) return [w, w, w]
    if (p.jong) return [CHO[p.cho], String.fromCharCode(0xac00 + (p.cho * 21 + p.jung) * 28), w]
    return [CHO[p.cho], JUNG[p.jung], w]
  }
  if (s.length === 2) return [s[0], s[1], w]
  return [s[0], s[0] + s[1], w]
}
const iga = (w: string) => w + (parts([...w].pop() ?? '')?.jong ? '이' : '가')
/** 마지막 단계 뒤 이어 읽기: 「사, 산! 산이 됐네!」 「시, 소, 시소!」 「바, 바나, 바나나!」 */
export function finalKo(w: string): string {
  const [a, b] = stagesKo(w), n = [...w].length
  if (n === 1) return parts(w)?.jong ? `${b}, ${w}! ${iga(w)} 됐네!` : `${w}! ${iga(w)} 됐네!`
  return `${a}, ${b}, ${w}!`
}
export const stagesEn = (w: string): [string, string, string] => [w[0], w.slice(0, 2), w]
export const finalEn = (w: string): [string, string][] => [['이어서 읽으면', 'ko-KR'], [w + '!', 'en-US']]
/** 숫자 3단계: n 쓰기 → 사과 n개 세기 → 끝이 n 인 세 수 (1·2 는 1, 2, 3) */
export function stagesNum(n: number): [string, string, string] {
  const a = Math.max(1, n - 2)
  return [String(n), String(n), [a, a + 1, a + 2].join(',')]
}
const readN = (n: number) => (n <= 10 ? countAloud(n) : sino(n))
export const finalNum = (n: number) => { const a = Math.max(1, n - 2); return `${readN(a)}, ${readN(a + 1)}, ${readN(a + 2)}!` }
/** 이름: 성 → 이름 → 성+이름. 성이 없으면 글자를 하나씩 늘려 가며 */
export function nameStages(name: string, sur: number): [string, string, string] {
  const s = [...name]
  if (sur > 0 && sur < s.length) return [s.slice(0, sur).join(''), s.slice(sur).join(''), name]
  if (s.length <= 1) return [name, name, name]
  if (s.length === 2) return [s[0], s[1], name]
  return [s[0], s[0] + s[1], name]
}
/** 성 글자 수 (부모 설정에서 나눈 것 → 없으면 세 글자 이름이면 1) */
export const surnameLen = (name: string, s: Settings = settingsStore.get()) => { const v = s.surname?.[ROOM ?? 'hyeong']; return v !== undefined && v >= 0 ? v : [...name].length >= 3 ? 1 : 0 }

const picURLOf = (e: string | undefined) => (e && typeof window !== 'undefined' ? window.ddPicURL?.(e) ?? undefined : undefined)
export const hasPicKo = (w: string) => !!KPIC[w]
export const hasPicEn = (w: string) => !!EPIC[w]
/** 낱말 하나의 3단계 미션 */
export function wordItems(area: Area, w: string, skill: string): MItem[] {
  if (area === 'en') {
    const pic = picURLOf(EPIC[w])
    return stagesEn(w).map((v, i) => ({ t: 'en' as const, v, skill: i === 2 ? 'en.write.word' : 'en.write.letter', stage: (i + 1) as 1 | 2 | 3, word: w, pic, ...(i === 2 ? { say: finalEn(w) } : {}) }))
  }
  if (area === 'num') {
    const n = +w, st = stagesNum(n), pic = picURLOf(PICS.num)
    const sk = n <= 10 ? 'num.write' : n <= 30 ? 'num.to30' : 'num.to50'
    return [
      { t: 'num', v: st[0], skill: sk, stage: 1, word: w, pic },
      { t: 'count', v: st[1], stage: 2, word: w, pic },
      { t: 'num', v: st[2], skill: sk, stage: 3, word: w, pic, say: [[finalNum(n), 'ko-KR']] },
    ]
  }
  const pic = picURLOf(KPIC[w])
  return stagesKo(w).map((v, i) => ({ t: 'ko' as const, v, skill: i === 2 ? skill : 'ko.write.jamo', stage: (i + 1) as 1 | 2 | 3, word: w, pic, ...(i === 2 ? { say: [[finalKo(w), 'ko-KR']] as [string, string][] } : {}) }))
}
/** 미션 낱말 고르기 — 그림이 꼭 맞는 낱말만, 배운 단계에 맞는 것만 (학습 엔진) */
export function pickWord(area: Area, rnd = Math.random, not: string[] = []): { w: string; skill: string } {
  if (area === 'ko') {
    const st = areaStage('ko')
    const pool = Object.values(KO).flatMap((c) => [
      ...(st >= 4 ? [] : c.plain.map((w) => ({ skill: 'ko.write.word', item: w }))),
      ...c.batchim.filter((w) => st >= 3 || [...w].length === 1).map((w) => ({ skill: st >= 4 ? 'ko.write.batchim' : 'ko.write.word', item: w })),
    ]).filter((c) => hasPicKo(c.item) && !not.includes(c.item))
    const p = nextItems('ko', 1, { pool, game: 'mission', rnd })[0] ?? pool[Math.floor(rnd() * pool.length)] ?? { skill: 'ko.write.word', item: '곰' }
    return { w: p.item, skill: p.skill }
  }
  if (area === 'num') {
    const st = areaStage('num')
    const hi = st <= 2 ? 10 : st === 3 ? 30 : 50
    const pool = Array.from({ length: hi }, (_, i) => ({ skill: i < 10 ? 'num.write' : i < 30 ? 'num.to30' : 'num.to50', item: String(i + 1) })).filter((c) => !not.includes(c.item))
    const p = nextItems('num', 1, { pool, game: 'mission', rnd })[0] ?? pool[Math.floor(rnd() * pool.length)]
    return { w: p?.item ?? '3', skill: p?.skill ?? 'num.write' }
  }
  const pool = EN.filter((w) => hasPicEn(w) && !not.includes(w)).map((w) => ({ skill: 'en.write.word', item: w }))
  const p = nextItems('en', 1, { pool, game: 'mission', rnd })[0] ?? pool[Math.floor(rnd() * pool.length)]
  return { w: p?.item ?? 'cat', skill: 'en.write.word' }
}
/** 예전 이름 유지 (시험·다른 곳에서 부름): 낱말 n개 × 3단계 */
export function makeMix(area: Area, words: number, rnd = Math.random): MItem[] {
  const used: string[] = []
  const out: MItem[] = []
  for (let i = 0; i < words; i++) { const p = pickWord(area, rnd, used); used.push(p.w); out.push(...wordItems(area, p.w, p.skill)) }
  return out
}
export function startMix(back: string, now = new Date(), rnd = Math.random) {
  const m = today(now)
  const area = order[m.count % order.length]
  const items = makeMix(area, wordCount(), rnd)
  const word = items.filter((i) => i.stage === 3).map((i) => i.word).join(' ')
  missionStore.set({ ...m, count: m.count + 1, dueAt: 0, otherSec: 0, cur: { kind: 'mix', area, items, done: 0, back, word } })
  flushStores()
}
/** 부모 설정 「지금 바로 열어 주기」 */
export const openNow = () => missionStore.set({ ...today(), dueAt: Date.now() - WAIT_MAX_MS })

/** 하나 다 씀 → 남은 수, 다 끝났으면 finished */
export function missionStep(now = new Date()) {
  const m = today(now)
  const c = m.cur
  if (!c) return null
  const it = c.items[c.done]
  if (it?.skill) recordAnswer({ skill: it.skill, item: it.stage === 3 ? (it.word ?? it.v) : it.v, firstTry: true, game: 'mission' }, now)
  const done = c.done + 1
  const finished = done >= c.items.length
  missionStore.set({ ...m, nameDone: c.kind === 'name' ? Math.max(m.nameDone, done) : m.nameDone, cur: finished ? null : { ...c, done }, otherSec: finished ? 0 : m.otherSec })
  flushStores()
  if (finished && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dd:missionDone', { detail: { kind: c.kind, back: c.back } }))
  return { left: c.items.length - done, finished, kind: c.kind }
}

/* 따라 쓰기 복사본이 부르는 창구 */
declare global { interface Window { ddMission?: () => Mission | null; ddMissionDone?: () => ReturnType<typeof missionStep>; ddPicURL?: (e: string) => string | null } }
if (typeof window !== 'undefined') {
  window.ddMission = () => (missionOn() ? today().cur : null)
  window.ddMissionDone = () => missionStep()
}

/** 18차 11번: 미리 만들 말 (scripts/collect-lines.mjs) — 단계 글자·이어 읽기·세기 */
export function missionLines(): [string, string][] {
  const out: [string, string][] = []
  const ko = (t: string) => { out.push([t, 'ko-KR']) }
  for (const w of Object.keys(KPIC)) { for (const v of stagesKo(w)) { ko(v); for (const s of v) ko(s) } ko(finalKo(w)) }
  for (const w of Object.keys(EPIC)) { for (const l of w) out.push([l, 'en-US']); out.push([w + '!', 'en-US']) }
  for (let n = 1; n <= 52; n++) { ko(finalNum(n)); ko(readN(n)) }
  for (const t of ['이어서 읽으면', '하나씩 눌러서 세어 보자!', '다 세었다!', '이름 완성!', '내 성이야!', '끝까지 쭉!', '쓰기 미션! 이 글자를 써 보자.']) ko(t)
  return out
}
