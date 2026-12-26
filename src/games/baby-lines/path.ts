/* 17차 D-6 쭉쭉 선 긋기 규칙 (화면과 분리 — 시험용). 좌표 1000 × 1000 */
export type Pt = [number, number]
export type Road = { id: string; pts: Pt[] }
const circle = (cx: number, cy: number, r: number, n = 36): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 1.86; return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)] })
export const ROADS: { line: Road[]; circle: Road[] } = {
  line: [{ id: 'side', pts: [[170, 560], [830, 560]] }, { id: 'down', pts: [[500, 190], [500, 830]] }, { id: 'slide', pts: [[190, 260], [810, 780]] }],
  circle: [{ id: 'round', pts: circle(500, 520, 300) }],
}
export const ROAD_W = 190
export const lenOf = (pts: Pt[]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
/** 길 위 t(0~1) 자리 */
export function pointAt(pts: Pt[], t: number): Pt {
  let d = lenOf(pts) * Math.max(0, Math.min(1, t))
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (d <= l || i === pts.length - 1) { const k = l ? Math.min(1, d / l) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
    d -= l
  }
  return pts[0]
}
/** 손가락이 간 만큼 앞으로: 지금 자리에서 조금 앞(ahead)까지만 보고 가장 가까운 자리로. 길에서 벗어나도 이어지고, 뒤로 가지 않음 */
export function advance(pts: Pt[], t: number, p: Pt, ahead = 0.24): number {
  let best = t, bd = Infinity
  for (let i = 0; i <= 24; i++) {
    const k = Math.min(1, t + (ahead * i) / 24), q = pointAt(pts, k), d = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (d < bd - 0.01) { bd = d; best = k }
  }
  return bd > 420 ? t : best
}
/** 톡 누르기만 해도 조금씩 앞으로 (끌기를 못 해도 끝까지) */
export const nudge = (t: number) => Math.min(1, t + 0.22)
export const ARRIVE = 0.96
