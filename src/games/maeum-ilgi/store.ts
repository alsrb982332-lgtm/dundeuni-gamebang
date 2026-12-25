import { createStore, todayKey } from '../../shared/storage'
import { ROOM, roomKid } from '../../shared/room'
import type { MoodId, Used, WxData } from './logic'

/* 마음일기 — 기록 (방마다: dundeuni:<방>:maeumIlgi) + 영상 (IndexedDB 'dundeuni-diary', 이 기기에만)
   영상은 인터넷·저장소(GitHub)·기록 백업 파일 어디에도 들어가지 않음. 월 단위로 부모 설정에서 내려받기·정리 */
export type DayRec = { mood?: MoodId; clips: string[]; qs: { id: string; t: string; clip?: string }[]; sticker?: boolean; memo?: string; at: number }
export type IlgiCfg = { bedOn: boolean; weekday: string; weekend: string; place: string; video: boolean; maxSec?: number }
export type IlgiRec = { version: 1; met: boolean; days: Record<string, DayRec>; used: Used; wx: WxData | null; snowYear?: number; cfg: IlgiCfg }
export const ilgiStore = createStore<IlgiRec>('maeumIlgi', {
  version: 1, met: false, days: {}, used: {}, wx: null,
  cfg: { bedOn: false, weekday: '20:30', weekend: '21:00', place: '', video: true },
})
export const kid = () => roomKid()
export const today = () => todayKey()
export const maxSec = () => ilgiStore.get().cfg.maxSec ?? (kid() === 'dong' ? 10 : 15)
export function markUsed(ids: string[]) { const d = today(); ilgiStore.set((v) => ({ ...v, used: { ...v.used, ...Object.fromEntries(ids.map((i) => [i, d])) } })) }
export function patchDay(day: string, p: Partial<DayRec>) {
  ilgiStore.set((v) => ({ ...v, days: { ...v.days, [day]: { ...({ clips: [], qs: [], at: Date.now() } as DayRec), ...v.days[day], ...p } } }))
}
/** 오늘까지 연속으로 이야기한 날 수 */
export function streak(days: Record<string, DayRec>, from = new Date()) {
  let n = 0
  const d = new Date(from)
  while (days[todayKey(d)]?.sticker) { n++; d.setDate(d.getDate() - 1) }
  return n
}

/* ---------- 영상 (IndexedDB) ---------- */
const DB = 'dundeuni-diary'
export type Clip = { id: string; room: string; day: string; q: string; blob: Blob; ms: number; at: number; mime: string }
export type Thumb = { key: string; blob: Blob }
let dbp: Promise<IDBDatabase> | null = null
function db() {
  if (dbp) return dbp
  dbp = new Promise<IDBDatabase>((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => { const d = r.result; const s = d.createObjectStore('clips', { keyPath: 'id' }); s.createIndex('day', ['room', 'day']); d.createObjectStore('thumbs', { keyPath: 'key' }) }
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  dbp.catch(() => { dbp = null })
  return dbp
}
const tx = async <T,>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> => {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode)
    const req = fn(t.objectStore(store))
    t.oncomplete = () => res(req ? (req.result as T) : undefined)
    t.onerror = () => rej(t.error)
  })
}
const room = () => ROOM ?? 'hyeong'
let persistAsked = false
/** 23차: 영상이 브라우저 정리로 지워지지 않게 「오래 보관」을 한 번 요청 (앱은 영상을 저절로 지우지 않음) */
const askPersist = () => { if (persistAsked) return; persistAsked = true; void navigator.storage?.persist?.().catch(() => undefined) }
export async function saveClip(c: Omit<Clip, 'room'>) { askPersist(); await tx('clips', 'readwrite', (s) => { s.put({ ...c, room: room() }) }) }
export async function clipsOf(day: string): Promise<Clip[]> {
  try { return ((await tx<Clip[]>('clips', 'readonly', (s) => s.index('day').getAll([room(), day]))) ?? []).sort((a, b) => a.at - b.at) } catch { return [] }
}
export async function allClips(): Promise<Omit<Clip, 'blob'>[]> {
  try { return ((await tx<Clip[]>('clips', 'readonly', (s) => s.getAll())) ?? []).filter((c) => c.room === room()).map(({ blob, ...rest }) => ({ ...rest, size: blob.size } as Omit<Clip, 'blob'> & { size: number })) } catch { return [] }
}
export async function getClip(id: string) { try { return await tx<Clip>('clips', 'readonly', (s) => s.get(id)) } catch { return undefined } }
export async function deleteClip(id: string) { await tx('clips', 'readwrite', (s) => { s.delete(id) }) }
export async function saveThumb(day: string, blob: Blob) { await tx('thumbs', 'readwrite', (s) => { s.put({ key: room() + '|' + day, blob }) }) }
export async function thumbOf(day: string) { try { return (await tx<Thumb>('thumbs', 'readonly', (s) => s.get(room() + '|' + day)))?.blob } catch { return undefined } }
