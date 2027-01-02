import { premadeFiles, loadPremade } from './useVoice'
import { holdAwake } from '../kids-mode/device'
import { isStrictAudio } from './audioBus'
import { dinoOn } from './settings'

/* 고급 목소리 파일 미리 받아 두기 (비행기 모드에서도 모든 소리가 나오게)
   - 부모 설정 「⬇️ 모두 내려받기」(PremadePanel)에서 부모가 눌렀을 때만 */
export const TTS_CACHE = 'dd-tts'

/* 16차: 형 방 괴물 부품 그림도 「모두 받아 두기」에 같이 (약 1.9MB) */
async function cacheMonster(stop?: () => boolean) {
  if (!isStrictAudio()) return
  const [{ allFiles }, { partURL }] = await Promise.all([import('../games/monster-lab/recipe'), import('../games/monster-lab/draw')])
  try {
    const c = await caches.open('dd-monster')
    for (const f of allFiles()) { if (stop?.()) return; const u = partURL(f); if (!(await c.match(u))) { const r = await fetch(u); if (r.ok && !(await c.match(u))) await c.put(u, r) } }
  } catch { /* 캐시를 못 쓰거나 오프라인 — 놀 때 받음 */ }
}
/** 2027-01-02: 같은 이름으로 다시 만든 소리(예전엔 비어 있던 「문!」「집!」 …)는 저장해 둔 옛 파일을 한 번 지움 → 다음에 들을 때 새로 받음 */
export async function dropRedo() {
  if (typeof window === 'undefined' || !('caches' in window)) return
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'audio/tts/redo.txt'), t = r.ok ? (await r.text()).trim() : '', KEY = 'dundeuni:voiceRedo', sig = t.length + ':' + t.slice(0, 16) + t.slice(-16)
    if (!/^[0-9a-f]{16}/.test(t) || localStorage.getItem(KEY) === sig) return
    const c = await caches.open(TTS_CACHE)
    await Promise.all((t.match(/[0-9a-f]{16}/g) ?? []).map((n) => c.delete(import.meta.env.BASE_URL + 'audio/tts/' + n + '.mp3')))
    localStorage.setItem(KEY, sig)
  } catch { /* 오프라인이면 다음에 */ }
}
/** 받을 소리 목록 — 28번: 공룡나라를 숨긴 방은 공룡나라만 쓰는 소리를 뺌 (파일은 지우지 않음) */
export async function voiceList(): Promise<string[]> {
  const list = premadeFiles()
  if (dinoOn()) return list
  try {
    const t = await (await fetch(import.meta.env.BASE_URL + 'audio/tts/names-dino.txt')).text(), skip = new Set(t.match(/[0-9a-f]{16}/g) ?? [])
    return list.filter((u) => !skip.has(u.slice(-20, -4)))
  } catch { return list }
}
/* ---------- 모두 받기 (2027-01-02 부모: 「끊기지 않게, 다시 누르면 이어서」) ----------
   - 이미 받은 것은 시작할 때 한 번에 알아냄 → 막대가 받은 만큼에서 바로 시작, 남은 것만 받음
   - 부모 설정을 나가도 메인에서는 계속, 놀이 중·인터넷 끊김·앱이 가려짐은 잠깐 쉬었다가 저절로 이어 받음 (앱을 껐다 켜도)
   - 받는 동안 화면이 저절로 꺼지지 않게 · 못 받은 파일은 조금 뒤 다시 (네 번까지) · 20초 넘게 답이 없으면 다시 */
export type GetState = { on: boolean; done: number; total: number; fail: number; why: '' | 'play' | 'hidden' | 'offline' | 'cell' | 'full' }
const FLAG = 'dundeuni:voiceGet'
let st: GetState = { on: false, done: 0, total: 0, fail: 0, why: '' }
const subs = new Set<(s: GetState) => void>()
const put = (x: Partial<GetState>) => { st = { ...st, ...x }; subs.forEach((f) => f(st)) }
export const getState = () => st
export function onGet(f: (s: GetState) => void) { subs.add(f); return () => { subs.delete(f) } }
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms))
const inParent = () => location.hash.startsWith('#/parent')
/** 지금 쉬어야 하는 까닭 (없으면 '') */
function pauseWhy(): GetState['why'] {
  if (!navigator.onLine) return 'offline'
  if (document.hidden) return 'hidden'
  if (location.hash.startsWith('#/play/')) return 'play' /* 14차 A-1: 노는 중에는 받지 않음 */
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; type?: string } }).connection
  return !inParent() && (conn?.saveData || conn?.type === 'cellular') ? 'cell' : ''
}
const nameOf = (u: string) => u.slice(u.lastIndexOf('/') + 1)
/** 아직 안 받은 파일 */
export async function missingVoices(c: Cache) {
  const list = await voiceList(), have = new Set((await c.keys()).map((r) => nameOf(r.url)))
  return { total: list.length, left: list.filter((u) => !have.has(nameOf(u))) }
}
/** 하나 받아 저장. 서비스 워커가 한 번 더 저장하지 않게 주소 뒤에 ?get 을 붙임 */
async function getOne(c: Cache, u: string) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000)
  try {
    const r = await fetch(u + '?get', { signal: stop.signal, cache: 'no-store' })
    if (!r.ok) throw new Error(String(r.status))
    const b = await r.blob()
    await c.put(u, new Response(b, { headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(b.size) } }))
  } finally { clearTimeout(t) }
}
let job = 0, running = false /* job: 그만 받기를 누른 뒤 바로 다시 눌러도 예전 일이 섞이지 않게 */
export async function startGet(wait = nap) {
  if (running || typeof window === 'undefined' || !('caches' in window)) return
  running = true
  const me = ++job, live = () => me === job
  try { localStorage.setItem(FLAG, '1') } catch { /* 무시 */ }
  put({ on: true, fail: 0, why: '' })
  let full = false
  try {
    void navigator.storage?.persist?.().catch(() => false) /* 저장 공간이 모자랄 때 태블릿이 먼저 지우지 않게 */
    await loadPremade()
    const c = await caches.open(TTS_CACHE), { total, left } = await missingVoices(c)
    if (!total) { put({ why: 'offline' }); return } /* 목록을 못 받음 — 표시는 남겨 두어 다음에 이어서 */
    put({ total, done: total - left.length })
    void holdAwake('voices', true)
    const tries = new Map<string, number>()
    let wrong = 0 /* 내리 실패한 수 */
    const worker = async (k: number) => {
      while (live() && !full) {
        const why = pauseWhy()
        if (why !== st.why) { put({ why }); void holdAwake('voices', !why) }
        if (why || (k >= 3 && !inParent())) { if (!left.length) return; await wait(1000); continue } /* 부모 설정 밖에서는 3개씩만 */
        const u = left.shift()
        if (!u) return
        try {
          await getOne(c, u); wrong = 0
          st.done++; if (st.done % 20 === 0) put({})
        } catch (e) {
          if ((e as Error)?.name === 'QuotaExceededError') { full = true; left.unshift(u); return }
          const n = pauseWhy() ? 0 : (tries.get(u) ?? 0) + 1
          tries.set(u, n); wrong++
          if (n < 4) left.push(u); else put({ fail: st.fail + 1 })
          await wait(Math.min(15000, 500 * 2 ** Math.min(5, wrong / 4)))
        }
      }
    }
    await Promise.all(Array.from({ length: 8 }, (_, k) => worker(k)))
    if (live() && !full) { await cacheMonster(); if (!st.fail) try { localStorage.removeItem(FLAG) } catch { /* 무시 */ } }
  } catch { /* 다음에 이어서 */ } finally {
    if (live()) { running = false; void holdAwake('voices', false); put({ on: false, why: full ? 'full' : st.why }) }
  }
}
export function stopGet() { job++; running = false; void holdAwake('voices', false); put({ on: false, why: '' }); try { localStorage.removeItem(FLAG) } catch { /* 무시 */ } }
/** 앱을 켤 때: 받다가 만 것이 있으면 이어서 */
export function resumeGet() {
  try { if (localStorage.getItem(FLAG) !== '1') return } catch { return }
  setTimeout(() => void startGet(), 4000)
}
