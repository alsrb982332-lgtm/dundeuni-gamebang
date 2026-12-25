/* 부모 목소리 녹음 저장소 (IndexedDB, 이 기기에만 저장 — 서버로 보내지 않음, 저장소에도 안 들어감)
   이름표(key)마다 녹음 하나. useVoice 가 녹음이 있으면 기계 목소리 대신 녹음을 틀어 줌 */

const DB = 'dundeuni-voice'
const STORE = 'clips'
let dbp: Promise<IDBDatabase> | null = null

function db(): Promise<IDBDatabase> {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(STORE)
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  dbp.catch(() => { dbp = null })
  return dbp
}

const urls = new Map<string, string>()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

/** 앱을 켤 때 한 번: 저장된 녹음을 모두 불러 둠 */
export async function loadRecordings() {
  try {
    const d = await db()
    await new Promise<void>((res) => {
      const tx = d.transaction(STORE)
      const req = tx.objectStore(STORE).openCursor()
      req.onsuccess = () => {
        const c = req.result
        if (!c) return res()
        const old = urls.get(String(c.key))
        if (old) URL.revokeObjectURL(old)
        urls.set(String(c.key), URL.createObjectURL(c.value as Blob))
        c.continue()
      }
      req.onerror = () => res()
    })
    emit()
  } catch { /* IndexedDB 를 못 쓰는 기기: 기계 목소리만 사용 */ }
}

export async function saveRecording(key: string, blob: Blob | null) {
  const d = await db()
  await new Promise<void>((res, rej) => {
    const tx = d.transaction(STORE, 'readwrite')
    if (blob) tx.objectStore(STORE).put(blob, key)
    else tx.objectStore(STORE).delete(key)
    tx.oncomplete = () => res()
    tx.onerror = () => rej(tx.error)
  })
  const old = urls.get(key)
  if (old) URL.revokeObjectURL(old)
  if (blob) urls.set(key, URL.createObjectURL(blob))
  else urls.delete(key)
  emit()
}

export const recordingURL = (key: string) => urls.get(key)
export const recordedKeys = () => [...urls.keys()]
export const subscribeRecordings = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

/* 2026-12-08: 게임 소리는 모두 구글 고급 목소리(public/audio/tts, npm run voices)로 — 부모 녹음은 쓰지 않음 (지우지는 않음, 녹음 화면 미리 듣기는 그대로)
   다시 쓰려면 true */
export const PARENT_RECORDINGS_ON = false
/** 게임에서 틀 녹음 (꺼져 있으면 없음) */
/* 13번 D: 알파벳 글자 소리(etp_<글자>)만은 부모가 바꿔 녹음할 수 있음 (부모 설정 「글자 소리 26개」) */
export const voiceRecording = (key: string) => (PARENT_RECORDINGS_ON || key.startsWith('etp_') ? urls.get(key) : undefined)
