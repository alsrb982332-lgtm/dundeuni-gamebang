/* 18차 12번: 아이가 지금 앱 앞에 있나 (밤에 아무도 없는데 「쉬자」 목소리가 나와 가족이 깬 문제)
   - 실제 원인 (코드에서 확인): 놀이 시계(PlayClock)가 「게임 화면이 보이는 동안」을 모두 셈 + 게임 화면에서는 화면 꺼짐 방지(Wake Lock)를 켜 둠
     → 놀이 도중 태블릿을 두고 가면 화면이 꺼지지 않고, 10분마다 쉬는 시간 말이 밤새 나옴
   - 자리에 있음 = 화면이 보이고 + 마지막으로 누른 지 5분 안 (또는 동화책 듣기·댄스파티·일기 녹화처럼 아이가 시작한 것이 나오는 중)
     + 화면이 꺼졌다 켜졌으면 다시 누르기 전까지는 없음 + 게임방이 여러 곳에 열려 있으면 마지막으로 누른 곳만
   - 자리에 없으면: 모든 소리를 끔(audioBus setAway), 놀이 시계·쓰기 미션 시계가 멈추고 연속 시간은 0, 화면 꺼짐 방지도 풀림
   - 조용한 시간(기본 밤 10시 ~ 아침 7시): 저절로 나오는 말(쉬는 시간·잘 시간·쓰기 미션·다시 말하기·놀러 와 인사)은 그림만, 누른 소리는 남
   - 부모 설정 「저절로 나온 소리 기록」: 최근 50개 (언제 · 어떤 말 · 왜 · 났나/안 났나) */
import { onPointer, setAway, setSoundGate } from './audioBus'
import { createStore } from './storage'
import { settingsStore } from './settings'

export const IDLE_MS = 5 * 60 * 1000
/** 시험(check:quiet)에서만 시간을 빠르게: localStorage dundeuni:test:fast = 배수 */
const FAST = (() => { try { return Math.max(1, Number(localStorage.getItem('dundeuni:test:fast')) || 1) } catch { return 1 } })()
export const timeScale = () => FAST
const idleMs = () => IDLE_MS / FAST
const now = () => Date.now()

let lastTouch = now() /* 처음 열 때는 사람이 연 것으로 침 (홈 화면 아이콘을 눌러 엶) */
/* 화면이 꺼졌다 켜진 뒤 아직 안 누름 — 새 버전으로 저절로 새로고침한 뒤도 */
let needTouch = (() => { try { const v = sessionStorage.getItem('dd-auto-reload'); sessionStorage.removeItem('dd-auto-reload'); return !!v } catch { return false } })()
const holds = new Set<string>()
const TAB = Math.random().toString(36).slice(2)
const LEAD_KEY = 'dundeuni:presence'
let leader = true

function writeLead() {
  try { localStorage.setItem(LEAD_KEY, TAB + '|' + now()) } catch { /* 무시 */ }
  leader = true
}

/** 지금 자리에 있나 */
export function present(t = now()) {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return false
  if (needTouch || !leader) return false
  return holds.size > 0 || t - lastTouch < idleMs()
}
/** 마지막으로 누른 때 (ms) */
export const lastTouchAt = () => lastTouch

let idleTimer: ReturnType<typeof setTimeout> | undefined
const hooks = new Set<(on: boolean) => void>()
let was = true
function update() {
  const on = present()
  setAway(!on)
  if (on !== was) { was = on; hooks.forEach((f) => f(on)) }
  clearTimeout(idleTimer)
  if (on && holds.size === 0) idleTimer = setTimeout(update, Math.max(50, lastTouch + idleMs() - now() + 20))
}
/** 자리에 있음/없음이 바뀔 때 */
export const onPresence = (f: (on: boolean) => void) => { hooks.add(f); return () => { hooks.delete(f) } }

let lastLeadWrite = 0
export function touched() {
  lastTouch = now()
  needTouch = false
  if (!leader || lastTouch - lastLeadWrite > 1000) { lastLeadWrite = lastTouch; writeLead() }
  update()
}

/** 아이가 시작한 것이 나오는 동안은 누르지 않아도 논 것으로 침 (동화책 듣기·댄스파티·일기 녹화) */
const holdTimers = new Map<string, ReturnType<typeof setTimeout>>()
export function holdPresence(id: string, on: boolean, maxMs = 10 * 60 * 1000) {
  clearTimeout(holdTimers.get(id))
  holdTimers.delete(id)
  if (on) {
    holds.add(id)
    /* 끄는 것을 잊어도 10분이면 저절로 풀림 (밤새 「자리에 있음」이 되지 않게) */
    holdTimers.set(id, setTimeout(() => holdPresence(id, false), maxMs / FAST))
  } else if (holds.delete(id)) lastTouch = Math.max(lastTouch, now() - idleMs() + 60_000 / FAST) /* 끝나고 1분은 더 있는 것으로 */
  update()
}

/* ---------- 조용한 시간 ---------- */
const mins = (hm: string | undefined, d: number) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm ?? ''); return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : d }
/** 밤 10시 ~ 아침 7시처럼 자정을 넘는 구간도 */
export function inQuietHours(d: Date, from = '22:00', to = '07:00') {
  const a = mins(from, 22 * 60), b = mins(to, 7 * 60), x = d.getHours() * 60 + d.getMinutes()
  if (a === b) return false
  return a < b ? x >= a && x < b : x >= a || x < b
}
const fakeNow = () => { try { const v = localStorage.getItem('dundeuni:test:clock'); return v ? new Date(v) : new Date() } catch { return new Date() } }
export function quietNow(d = FAST > 1 ? fakeNow() : new Date()) {
  const s = settingsStore.get()
  return s.quietOn !== false && inQuietHours(d, s.quietFrom, s.quietTo)
}

/* ---------- 저절로 나온 소리 기록 (기기에만, 최근 50개) ---------- */
export type AutoLog = { at: number; text: string; why: string; played: boolean; note: string }
export const autoLogStore = createStore<{ version: 1; list: AutoLog[] }>('autolog', { version: 1, list: [] })
export const WHY: Record<string, string> = {
  rest: '쉬는 시간', bedtime: '잘 시간', mission: '쓰기 미션', repeat: '다시 말하기', hello: '놀러 와 인사', guest: '깜짝 손님', idle: '도와주기', limit: '놀이 시간 끝',
}
function log(e: AutoLog) {
  autoLogStore.set((s) => ({ ...s, list: [e, ...s.list].slice(0, 50) }))
  const w = typeof window !== 'undefined' ? (window as unknown as { __ddQuiet?: AutoLog[] }) : null
  w?.__ddQuiet?.push(e)
}
/* 같은 까닭으로 버린 것은 10초에 한 번만 적음 (기록이 넘치지 않게) */
let lastDrop = ''
let lastDropAt = 0

if (typeof window !== 'undefined') {
  setSoundGate(({ auto, text, press }) => {
    const here = present()
    const vis = document.visibilityState === 'visible'
    /* 19차 1-4: 저절로 나오는 말은 조용한 시간을 먼저 봄 (누르는 순간 쉬는 시간이 되어도 밤엔 그림만). 아이가 누른 카드 소리(auto 아님)는 그대로 */
    if (auto && vis && quietNow()) { log({ at: now(), text, why: auto, played: false, note: '조용한 시간 (그림만)' }); return false }
    if (press && vis) { if (auto) log({ at: now(), text, why: auto, played: true, note: '누르고 바로' }); return true }
    if (!here) {
      const k = (auto ?? '') + text
      if (k !== lastDrop || now() - lastDropAt > 10_000) log({ at: now(), text, why: auto ?? 'other', played: false, note: !vis ? '화면 꺼짐' : needTouch ? '켜진 뒤 아직 안 누름' : !leader ? '다른 곳에서 열림' : '5분 넘게 안 누름' })
      lastDrop = k; lastDropAt = now()
      return false
    }
    if (auto && quietNow()) { log({ at: now(), text, why: auto, played: false, note: '조용한 시간 (그림만)' }); return false }
    if (auto) log({ at: now(), text, why: auto, played: true, note: '' })
    return true
  })
  onPointer(touched)
  /* 사람 손이 닿으면 (installTapGuard 가 없는 곳 — 부모 설정 등 — 도) */
  window.addEventListener('pointerdown', () => touched(), true)
  window.addEventListener('keydown', () => touched(), true)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') needTouch = true
    update()
  })
  window.addEventListener('pagehide', () => { needTouch = true; update() })
  window.addEventListener('storage', (e) => {
    if (e.key !== LEAD_KEY || !e.newValue) return
    const tab = e.newValue.split('|')[0]
    if (tab !== TAB) { leader = false; update() }
  })
  writeLead()
  update()
}

/** 시험용 */
export const _test = { setLast: (t: number) => { lastTouch = t; update() }, setNeed: (v: boolean) => { needTouch = v; update() }, setLeader: (v: boolean) => { leader = v; update() } }
