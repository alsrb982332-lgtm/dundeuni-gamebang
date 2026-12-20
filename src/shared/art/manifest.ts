import { useEffect, useState } from 'react'

/* 19차 B: 그림 바꿔 끼우기 — public/art/art-manifest.json
   id 마다 "img" 에 파일 이름(public/art/ 안, WebP·배경 투명)을 적으면 코드 수정 없이 그 그림이 SVG 대신 나옴.
   비어 있으면(null) 앱 안 SVG. 목록·크기·프롬프트는 design/ART_REQUEST.md */
type Item = { img?: string | null }
let items: Record<string, Item> | null = null
let loading: Promise<void> | null = null
const subs = new Set<() => void>()

export function loadArtManifest(): Promise<void> {
  if (items || typeof fetch === 'undefined') return Promise.resolve()
  loading ??= fetch(import.meta.env.BASE_URL + 'art/art-manifest.json')
    .then((r) => (r.ok ? r.json() : { items: {} }))
    .then((j: { items?: Record<string, Item> }) => { items = j.items ?? {} })
    .catch(() => { items = {} })
    .finally(() => subs.forEach((f) => f()))
  return loading
}

/** 그 id 에 넣어 둔 그림 파일 주소 (없으면 null) */
export function artImage(id: string): string | null {
  const img = items?.[id]?.img
  return img ? import.meta.env.BASE_URL + 'art/' + img : null
}

export function useArtImage(id: string): string | null {
  const [, tick] = useState(0)
  useEffect(() => {
    if (items) return
    const f = () => tick((n) => n + 1)
    subs.add(f); void loadArtManifest()
    return () => { subs.delete(f) }
  }, [])
  return artImage(id)
}
