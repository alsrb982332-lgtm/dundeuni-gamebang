import { createStore, flushStores, pick, todayKey } from './storage'
import { ROOM } from './room'
import { has } from './roomFeatures'
import { nameWordDefaults, settingsStore, type Settings } from './settings'
import { areaStage, nextItems, recordAnswer, type Area } from './learn/engine'
import { ilgiStore } from '../games/maeum-ilgi/store'
import ITEMS from './learn/write-items.json'

/* 13번 의뢰서 A-2 (2026-12-25): 쓰기 미션 — 형 방의 「쓰기 먼저」를 바꿈 (dundeuni:hyeong:mission)
   - 그날 처음: 「놀러 가기」 → 메인을 거치지 않고 따라 쓰기 「내 이름 쓰기」 (missionName 번, 기본 3)
     1번째 점선+화살표 · 2번째 점선만 · 3번째 흐린 글자만. 다 마치면 「미션 성공!」 → 메인이 열림
   - 다른 놀이를 writeEveryMin 분(기본 10) 하면 → 하던 판이 끝난 뒤(큰 축하 dd:praise) 또는 5분 더 지나면 봉투 「똑똑! 쓰기 미션이 왔어!」
     → 따라 쓰기를 그대로 불러와 정해진 writeGoal 개(기본 3) → 「미션 성공!」 → 하던 놀이로
     미션마다 한글 → 숫자 → 영어 차례로 (예: ㄷ·다리·도넛 / 7·8·9 / c·a·t), 학습 엔진이 지금 배우는 것·틀렸던 것 위주로 고름
   - 쓴 만큼 바로 저장 (앱을 꺼도 남음) · 마음일기는 잠그지 않고 시간도 안 셈 · 잘 시간 알림 뒤엔 새 미션 없음
   - 따라 쓰기 복사본: window.parent.ddMission() 으로 읽고, 하나 쓸 때마다 window.parent.ddMissionDone() */

export type MItem = { t: 'name' | 'ko' | 'num' | 'en'; v: string; hint?: number; who?: string; skill?: string }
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
export const nameNeed = (s: Settings = settingsStore.get()) => s.missionName ?? 3
export const mixCount = (s: Settings = settingsStore.get()) => s.writeGoal || 3
export const everyMin = (s: Settings = settingsStore.get()) => s.writeEveryMin || 10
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
  const items: MItem[] = Array.from({ length: need }, (_, i) => (name ? { t: 'name', v: name, hint: Math.min(2, i), who: ROOM ?? 'hyeong', skill: 'ko.write.name' } : { t: 'ko', v: ['ㄱ', 'ㄴ', 'ㄷ'][i % 3], hint: Math.min(2, i), skill: 'ko.write.jamo' }))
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

/* ---------- 섞어 쓰기 미션 고르기 ---------- */
const KO = ITEMS.ko as Record<string, { plain: string[]; batchim: string[] }>
const EN = ITEMS.en as string[]
const order: Area[] = ['ko', 'num', 'en']
export function makeMix(area: Area, n: number, rnd = Math.random): MItem[] {
  if (area === 'ko') {
    const st = areaStage('ko')
    const pool = Object.keys(KO).flatMap((c) => [{ skill: 'ko.write.jamo', item: c }, ...KO[c].plain.map((w) => ({ skill: 'ko.write.word', item: w })), ...KO[c].batchim.map((w) => ({ skill: 'ko.write.batchim', item: w }))])
    const first = nextItems('ko', 1, { pool, game: 'mission', rnd })[0] ?? { skill: 'ko.write.jamo', item: 'ㄱ' }
    const c = first.skill === 'ko.write.jamo' ? first.item : Object.keys(KO).find((k) => KO[k].plain.includes(first.item) || KO[k].batchim.includes(first.item)) ?? 'ㄱ'
    const words = st >= 4 ? [...KO[c].batchim] : st >= 3 ? [...KO[c].plain] : [...KO[c].plain, ...KO[c].batchim.filter((w) => w.length === 1)]
    const ws: string[] = []
    while (ws.length < n - 1 && words.length) ws.push(words.splice(Math.floor(rnd() * words.length), 1)[0])
    return [{ t: 'ko' as const, v: c, skill: 'ko.write.jamo' }, ...ws.map((w) => ({ t: 'ko' as const, v: w, skill: st >= 4 ? 'ko.write.batchim' : 'ko.write.word' }))].slice(0, n)
  }
  if (area === 'num') {
    const st = areaStage('num')
    const hi = st <= 2 ? 10 : st === 3 ? 30 : 50
    const pool = Array.from({ length: hi }, (_, i) => ({ skill: i < 10 ? 'num.write' : i < 30 ? 'num.to30' : 'num.to50', item: String(i + 1) }))
    const a = Math.min(hi - n + 1, Math.max(1, +(nextItems('num', 1, { pool, game: 'mission', rnd })[0]?.item ?? 1)))
    return Array.from({ length: n }, (_, i) => ({ t: 'num' as const, v: String(a + i), skill: a + i <= 10 ? 'num.write' : a + i <= 30 ? 'num.to30' : 'num.to50' }))
  }
  const pool = EN.map((w) => ({ skill: 'en.write.word', item: w }))
  const w = nextItems('en', 1, { pool, game: 'mission', rnd })[0]?.item ?? pick(EN)
  const letters = [...w]
  /* 3개가 아니면 낱말을 이어 붙이거나 자름 */
  while (letters.length < n) letters.push(...pick(EN))
  return letters.slice(0, n).map((l) => ({ t: 'en' as const, v: l, skill: 'en.write.letter' }))
}
export function startMix(back: string, now = new Date(), rnd = Math.random) {
  const m = today(now)
  const area = order[m.count % order.length]
  const items = makeMix(area, mixCount(), rnd)
  const word = area === 'en' ? items.map((i) => i.v).join('') : undefined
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
  if (it?.skill) recordAnswer({ skill: it.skill, item: it.v, firstTry: true, game: 'mission' }, now)
  const done = c.done + 1
  const finished = done >= c.items.length
  if (c.kind === 'mix' && finished && c.word) recordAnswer({ skill: 'en.write.word', item: c.word, firstTry: true, game: 'mission' }, now)
  missionStore.set({ ...m, nameDone: c.kind === 'name' ? Math.max(m.nameDone, done) : m.nameDone, cur: finished ? null : { ...c, done }, otherSec: finished ? 0 : m.otherSec })
  flushStores()
  if (finished && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dd:missionDone', { detail: { kind: c.kind, back: c.back } }))
  return { left: c.items.length - done, finished, kind: c.kind }
}

/* 따라 쓰기 복사본이 부르는 창구 */
declare global { interface Window { ddMission?: () => Mission | null; ddMissionDone?: () => ReturnType<typeof missionStep> } }
if (typeof window !== 'undefined') {
  window.ddMission = () => (missionOn() ? today().cur : null)
  window.ddMissionDone = () => missionStep()
}
