import { filesOf, PARTS, SLOTS, type Owned, type Slot } from './recipe'

/* 비행기 모드: 이 태블릿에 받아 둔 부품 그림만으로 놀기 (16번 완료 기준)
   인터넷이 없으면 서비스 워커 캐시(dd-monster)를 보고 쓸 수 있는 부품·색만 골라 둠 → store.ts 의 owned() 가 이것과 겹치는 것만 줌 */
const only = (s: Slot, id: string, color: string) => {
  const base = { body: 'ball', color }
  return s === 'body' ? filesOf({ body: id, color }) : filesOf({ ...base, [s]: id })
}
/** 받아 둔 파일 이름들 → 쓸 수 있는 부품 (한 마리를 바꿔 가며 놀 만큼이 안 되면 null) */
export function limitOf(have: Set<string>): Owned | null {
  const parts = SLOTS.filter((s) => s !== 'color')
  const by = PARTS.color.map((c) => {
    const o = Object.fromEntries(parts.map((s) => [s, PARTS[s].filter((p) => only(s, p.id, c.id).every((f) => have.has(f))).map((p) => p.id)])) as Owned
    return { c: c.id, o, n: parts.reduce((a, s) => a + o[s].length, 0), ok: parts.every((s) => o[s].length >= 2) }
  }).filter((x) => x.ok).sort((a, b) => b.n - a.n)
  if (!by.length) return null
  const o: Owned = { ...by[0].o, color: [by[0].c] }
  /* 다른 색은 지금까지의 부품을 거의 다(9/10) 그릴 수 있을 때만 */
  for (const x of by.slice(1)) {
    const both = Object.fromEntries(parts.map((s) => [s, o[s].filter((id) => x.o[s].includes(id))])) as Owned
    if (parts.every((s) => both[s].length >= 2) && parts.reduce((a, s) => a + both[s].length, 0) >= by[0].n * 0.9) { Object.assign(o, both); o.color.push(x.c) }
  }
  return o
}
let limit: Owned | null = null
let state: 'on' | 'off' | 'empty' = 'on'
export const nowLimit = () => limit
export const labNet = () => state
let failed = false
/** 그림을 못 받았을 때 draw.ts 가 부름 (와이파이는 있는데 인터넷이 안 되는 경우) */
export const noteFail = () => { failed = true }
/** 와이파이만 켜져 있고 인터넷은 안 되는 때도 있어서 아주 작은 것을 하나 물어봄 (2.5초까지) */
const reach = async () => {
  try { await Promise.race([fetch(import.meta.env.BASE_URL + 'robots.txt?n=' + Date.now(), { method: 'HEAD', cache: 'no-store' }), new Promise((_, no) => setTimeout(no, 2500))]); return true } catch { return false }
}
export async function checkNet(): Promise<void> {
  if (typeof navigator === 'undefined' || (navigator.onLine && !failed && await reach())) { limit = null; state = 'on'; return }
  try {
    const keys = await (await caches.open('dd-monster')).keys()
    limit = limitOf(new Set(keys.map((k) => decodeURIComponent(k.url.split('/').pop()!.split('?')[0]))))
    state = limit ? 'off' : 'empty'
  } catch { limit = null; state = 'on' }
}
if (typeof window !== 'undefined') window.addEventListener('online', () => { failed = false; void checkNet() })
