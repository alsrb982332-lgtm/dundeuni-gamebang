import { ROOM } from './room'
import { todayKey } from './storage'

/* 24차 (2026-12-26, 부모 요청 「이름 쓴 그림을 모아서 점점 나아지는지 보고 싶어」): 이름 쓰기 그림 모음
   - 따라 쓰기 복사본이 이름(낱말) 하나를 다 쓸 때마다 window.parent.ddNamePic({ w, pic, hint, stars }) 를 부름
   - 날마다·낱말마다 「그날 처음 쓴 것」 한 장만 남김 (같은 날 두 번째부터는 저장하지 않음) → 부모 설정 「기록」에서 날짜순으로 봄
   - IndexedDB 'dundeuni-namepics' (이 기기에만, 방마다 따로). 서버·저장소·기록 백업 파일에 들어가지 않음 (아이 글씨라서)
   - 한 방 400장까지 (넘으면 오래된 것부터 지움) */

const DB = 'dundeuni-namepics'
const STORE = 'pics'
const MAX = 400

export type NamePic = { id: string; room: string; day: string; w: string; at: number; pic: string; hint: number; stars: number }

let dbp: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('room', 'room') }
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  dbp.catch(() => { dbp = null })
  return dbp
}

const req = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })

/** 이 방의 이름 그림 모두 (오래된 것부터) */
export async function listNamePics(room = ROOM ?? 'hyeong'): Promise<NamePic[]> {
  try {
    const d = await db()
    const rows = await req(d.transaction(STORE).objectStore(STORE).index('room').getAll(room)) as NamePic[]
    return rows.sort((a, b) => a.at - b.at)
  } catch { return [] }
}

/** 하나 저장 — 그날 그 낱말을 처음 쓴 것만. 저장했으면 true */
export async function saveNamePic(p: { w: string; pic: string; hint?: number; stars?: number }, now = new Date()): Promise<boolean> {
  if (!p || !p.w || !p.pic || !p.pic.startsWith('data:image/')) return false
  const room = ROOM ?? 'hyeong', day = todayKey(now)
  const id = `${room}|${day}|${p.w}`
  try {
    const d = await db()
    const st = d.transaction(STORE, 'readwrite').objectStore(STORE)
    if (await req(st.get(id))) return false
    await req(st.put({ id, room, day, w: p.w, at: now.getTime(), pic: p.pic, hint: p.hint ?? 0, stars: p.stars ?? 0 } satisfies NamePic))
    const all = await listNamePics(room)
    if (all.length > MAX) {
      const t = d.transaction(STORE, 'readwrite').objectStore(STORE)
      for (const x of all.slice(0, all.length - MAX)) t.delete(x.id)
    }
    return true
  } catch { return false }
}

/** 한 장 지우기 (부모 설정에서만) */
export async function deleteNamePic(id: string) {
  try { const d = await db(); await req(d.transaction(STORE, 'readwrite').objectStore(STORE).delete(id)) } catch { /* 없음 */ }
}

declare global { interface Window { ddNamePic?: (p: { w: string; pic: string; hint?: number; stars?: number }) => void } }
if (typeof window !== 'undefined') window.ddNamePic = (p) => { void saveNamePic(p) }
