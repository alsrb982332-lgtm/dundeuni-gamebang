/* 우리 가족 사진 퍼즐 사진 저장소 (IndexedDB 'dundeuni-puzzle-family', 이 기기에만 저장)
   - 부모 설정에서 태블릿 사진을 골라 넣음. 서버로 보내지 않고, 저장소(GitHub)·기록 백업 파일에도 들어가지 않음
   - 넣을 때 긴 변 1600px JPEG 로 줄여서 저장 (기기 용량 아끼기) */

const DB = 'dundeuni-puzzle-family'
const STORE = 'photos'
export const FAMILY_MAX = 20

export type FamilyPhoto = { id: string; at: number; w: number; h: number; url: string }
type Row = { id: string; at: number; w: number; h: number; blob: Blob }

let dbp: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' })
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  dbp.catch(() => { dbp = null })
  return dbp
}

let list: FamilyPhoto[] = []
let loaded = false
const subs = new Set<() => void>()
const emit = () => { list = [...list]; subs.forEach((f) => f()) }
export const familyPhotos = () => list
export const subscribeFamily = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export async function loadFamily() {
  if (loaded) return list
  try {
    const d = await db()
    const rows = await new Promise<Row[]>((res) => {
      const req = d.transaction(STORE).objectStore(STORE).getAll()
      req.onsuccess = () => res((req.result as Row[]) || [])
      req.onerror = () => res([])
    })
    list.forEach((p) => URL.revokeObjectURL(p.url))
    list = rows.sort((a, b) => a.at - b.at).map((r) => ({ id: r.id, at: r.at, w: r.w, h: r.h, url: URL.createObjectURL(r.blob) }))
    loaded = true
    emit()
  } catch { /* IndexedDB 를 못 쓰는 기기: 가족 사진 퍼즐 없이 */ }
  return list
}

/** 사진 파일 → 긴 변 1600px JPEG 로 줄이기 */
async function shrink(file: Blob): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('사진을 읽지 못했어요')); img.src = url })
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0, w, h)
    const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('사진을 줄이지 못했어요'))), 'image/jpeg', 0.85))
    return { blob, w, h }
  } finally { URL.revokeObjectURL(url) }
}

/** 사진 넣기. 넣은 장 수 */
export async function addFamily(files: FileList | File[]) {
  await loadFamily()
  const d = await db()
  let n = 0
  for (const f of Array.from(files)) {
    if (list.length >= FAMILY_MAX) break
    if (!f.type.startsWith('image/')) continue
    const s = await shrink(f)
    const row: Row = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), w: s.w, h: s.h, blob: s.blob }
    await new Promise<void>((res, rej) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(row); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) })
    list.push({ id: row.id, at: row.at, w: row.w, h: row.h, url: URL.createObjectURL(row.blob) })
    n++
  }
  emit()
  return n
}

export async function removeFamily(id: string) {
  const d = await db()
  await new Promise<void>((res, rej) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(id); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) })
  const p = list.find((x) => x.id === id)
  if (p) URL.revokeObjectURL(p.url)
  list = list.filter((x) => x.id !== id)
  emit()
}
