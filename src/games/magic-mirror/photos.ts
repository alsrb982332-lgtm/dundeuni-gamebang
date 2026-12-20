import { useEffect, useState } from 'react'
import { ROOM } from '../../shared/room'
import { createStore } from '../../shared/storage'
import { prunePhotos, PHOTO_MAX, type EffectId } from './logic'

/* 19차 E-2: 매직미러 사진 — 이 기기 IndexedDB 에만, 방마다 따로 (dundeuni-magicmirror-<방>)
   인터넷·저장소·기록 백업 파일 어디에도 들어가지 않음. 최대 30장, 넘으면 오래된 것부터 정리
   사진첩 저장(내려받기)·지우기는 부모 설정(어른 확인 뒤)에서만 */

export type Photo = { id: string; at: number; blob: Blob }
const dbName = (room = ROOM ?? 'hyeong') => 'dundeuni-magicmirror-' + room
const dbs = new Map<string, Promise<IDBDatabase>>()
function db(room?: string) {
  const name = dbName(room as never)
  let p = dbs.get(name)
  if (p) return p
  p = new Promise<IDBDatabase>((res, rej) => {
    try {
      const r = indexedDB.open(name, 1)
      r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }) }
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  p.catch(() => dbs.delete(name))
  dbs.set(name, p)
  return p
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void, room?: string): Promise<T | undefined> {
  const d = await db(room)
  return new Promise((res, rej) => {
    const t = d.transaction('photos', mode)
    const req = fn(t.objectStore('photos'))
    t.oncomplete = () => res(req ? (req.result as T) : undefined)
    t.onerror = () => rej(t.error)
  })
}
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export async function listPhotos(room?: string): Promise<Photo[]> {
  try { return ((await run<Photo[]>('readonly', (s) => s.getAll(), room)) ?? []).sort((a, b) => b.at - a.at) } catch { return [] }
}
/** 사진 넣기 → 30장 넘으면 오래된 것 지움 */
export async function addPhoto(blob: Blob) {
  const p: Photo = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), blob }
  await run('readwrite', (s) => { s.put(p) })
  const { drop } = prunePhotos(await listPhotos(), PHOTO_MAX)
  if (drop.length) await run('readwrite', (s) => { for (const x of drop) s.delete(x.id) })
  emit()
  return p
}
export async function removePhoto(id: string, room?: string) { await run('readwrite', (s) => { s.delete(id) }, room); emit() }
export async function clearPhotos(room?: string) { await run('readwrite', (s) => { s.clear() }, room); emit() }

/** 사진 목록 (화면용 — 미리보기 주소는 화면이 사라질 때 정리) */
export function usePhotos(room?: string) {
  const [list, setList] = useState<{ id: string; at: number; url: string; blob: Blob }[]>([])
  useEffect(() => {
    let urls: string[] = []
    let live = true
    const load = () => void listPhotos(room).then((l) => {
      if (!live) return
      urls.forEach((u) => URL.revokeObjectURL(u))
      const next = l.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) }))
      urls = next.map((x) => x.url)
      setList(next)
    })
    load()
    subs.add(load)
    return () => { live = false; subs.delete(load); urls.forEach((u) => URL.revokeObjectURL(u)) }
  }, [room])
  return list
}

/** 기록 (방마다): 많이 쓴 효과 · 미션 · 찍은 수 — 얼굴 정보는 저장하지 않음 */
type Rec = { version: 1; uses: Partial<Record<EffectId, number>>; missions: number; shots: number; asked: boolean }
export const mirrorStore = createStore<Rec>('magicMirror', { version: 1, uses: {}, missions: 0, shots: 0, asked: false })
