import { picURL } from '../../shared/art/pics'
import { BABY_ART } from './baby'

/* 17차: 아기 도화지 스티커 (상자 200, 기준점 (100,200)) — 그림 파일. 퍼즐처럼 그림을 통째로 이미지로 바꿀 때는 warmBaby 로 data: 주소를 미리 준비 */
const data = new Map<string, string>()
export function BabySticker({ id }: { id: string }) {
  const u = data.get(id) ?? picURL(BABY_ART[id]?.e ?? '⭐')
  return u ? <image href={u} x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMax meet" /> : null
}
export const warmBaby = (ids: string[]) => Promise.all([...new Set(ids)].filter((id) => !data.has(id)).map(async (id) => {
  const u = picURL(BABY_ART[id]?.e ?? '⭐')
  if (!u) return
  const b = await (await fetch(u)).blob()
  data.set(id, await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b) }))
}).map((p) => p.catch(() => undefined)))
