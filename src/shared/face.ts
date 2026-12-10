import { useEffect, useSyncExternalStore } from 'react'
import type { Role } from './settings'

/* 18차-B (2026-12-11, 부모 요청 「자기 얼굴을 올려서 그 캐릭터가 같이 놀게」): 내 얼굴 친구 사진
   - IndexedDB 'dundeuni-faces' (이 기기에만). 서버·저장소(GitHub)·기록 백업 파일에 들어가지 않음
   - 아이(hyeong·dong)마다 한 장. 부모 설정에서 고르고 동그랗게 잘라 320px JPEG 로 줄여 저장 */

const DB = 'dundeuni-faces'
const STORE = 'faces'
export const FACE_PX = 320

type Row = { kid: Role; at: number; blob: Blob }

let dbp: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'kid' })
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    } catch (e) { rej(e) }
  })
  dbp.catch(() => { dbp = null })
  return dbp
}

const urls: Partial<Record<Role, string | null>> = {}
let loading: Promise<void> | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

function load() {
  if (loading) return loading
  loading = (async () => {
    try {
      const d = await db()
      const rows = await new Promise<Row[]>((res) => {
        const req = d.transaction(STORE).objectStore(STORE).getAll()
        req.onsuccess = () => res((req.result as Row[]) || [])
        req.onerror = () => res([])
      })
      for (const r of rows) urls[r.kid] = URL.createObjectURL(r.blob)
    } catch { /* IndexedDB 를 못 쓰는 기기: 얼굴 없이 아바타로 */ }
    for (const k of ['hyeong', 'dong'] as Role[]) if (!(k in urls)) urls[k] = null
    emit()
  })()
  return loading
}

export const faceURL = (kid: Role) => urls[kid] ?? null

/** 아이 얼굴 사진 주소 (없으면 null) */
export function useFace(kid: Role): string | null {
  useEffect(() => { void load() }, [])
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => faceURL(kid))
}

/** 잘라 낸 사진(캔버스) 저장 */
export async function saveFace(kid: Role, canvas: HTMLCanvasElement) {
  await load()
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('사진을 저장하지 못했어요'))), 'image/jpeg', 0.88))
  const d = await db()
  await new Promise<void>((res, rej) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put({ kid, at: Date.now(), blob } satisfies Row); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) })
  const old = urls[kid]; if (old) URL.revokeObjectURL(old)
  urls[kid] = URL.createObjectURL(blob)
  emit()
}

export async function removeFace(kid: Role) {
  await load()
  const d = await db()
  await new Promise<void>((res, rej) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(kid); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) })
  const old = urls[kid]; if (old) URL.revokeObjectURL(old)
  urls[kid] = null
  emit()
}

/** 사진 파일 → Image */
export async function readImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('사진을 읽지 못했어요')); img.src = url })
  return img
}

/** 동그라미 자르기: 사진 중심 기준 (dx,dy 는 짧은 변 대비 비율), zoom 1 = 짧은 변이 꽉 참 */
export function cropFace(img: HTMLImageElement, zoom: number, dx: number, dy: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = FACE_PX
  const g = c.getContext('2d')!
  const side = Math.min(img.naturalWidth, img.naturalHeight) / zoom
  const cx = img.naturalWidth / 2 - dx * side, cy = img.naturalHeight / 2 - dy * side
  g.fillStyle = '#fff'; g.fillRect(0, 0, FACE_PX, FACE_PX)
  g.drawImage(img, cx - side / 2, cy - side / 2, side, side, 0, 0, FACE_PX, FACE_PX)
  return c
}

/* 1단계 복사본(iframe)도 같은 얼굴을 쓰게 */
declare global { interface Window { ddFace?: (kid: string) => string | null } }
if (typeof window !== 'undefined') {
  window.ddFace = (kid) => faceURL(kid as Role)
  void load()
}
