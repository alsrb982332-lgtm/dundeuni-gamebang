/* 쏙쏙 퍼즐 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/07_퍼즐맞추기_앱제작의뢰서.md + 이번 요청 「5~10조각」
   그림판 가로 = 1000 (BW). 세로는 그림 비율에 맞춤. 조각은 한 장의 그림을 clipPath 로 잘라 보여 줌 (그림을 쪼개 저장하지 않음) */

export const BW = 1000
export const COUNTS = [5, 6, 8, 9, 10] as const
export type Count = (typeof COUNTS)[number]
/** 줄마다 조각 수 (위에서 아래로) */
export const LAYOUTS: Record<Count, number[]> = { 5: [2, 3], 6: [3, 3], 8: [4, 4], 9: [3, 3, 3], 10: [5, 5] }

/** 그림 비율 (가로/세로): 세로 사진은 정사각형으로, 아주 넓은 그림은 16:10 까지 */
export const clampAspect = (a: number) => Math.max(1, Math.min(1.6, a))

/* 같은 퍼즐은 늘 같은 모양이 나오게 — 퍼즐 id 로 정한 난수 */
export function seeded(key: string) {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) }
  let s = h >>> 0 || 1
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000 }
}

export type Piece = {
  i: number; row: number; col: number
  x: number; y: number; w: number; h: number // 그림판 위 제자리 (네모 칸)
  d: string // 조각 윤곽 (그림판 좌표)
  pad: { t: number; r: number; b: number; l: number } // 꼭지가 튀어나온 만큼
}

/** 한 변: A→B 를 따라가며, 바깥쪽(n)으로 꼭지 s(+1 볼록, -1 오목, 0 평평) */
function edge(ax: number, ay: number, bx: number, by: number, nx: number, ny: number, s: number, tab: number) {
  if (!s) return ` L${r(bx)} ${r(by)}`
  const P = (u: number, v: number) => `${r(ax + (bx - ax) * u + nx * v * tab * s)} ${r(ay + (by - ay) * u + ny * v * tab * s)}`
  return ` L${P(0.37, 0)} C${P(0.41, 0)} ${P(0.29, 1)} ${P(0.5, 1)} C${P(0.71, 1)} ${P(0.59, 0)} ${P(0.63, 0)} L${r(bx)} ${r(by)}`
}
const r = (v: number) => Math.round(v * 10) / 10

/** 조각 나누기. jigsaw = 둥근 볼록·오목 꼭지 (진짜 퍼즐 모양)
    10차 (2026-12-06): 줄마다 조각 수가 달라도(5조각 = 2+3) 꼭지를 넣음 — 위아래 줄 경계를 두 줄의 세로 금이 만나는 곳마다 나눠
    짧은 토막(한 칸 너비의 60% 미만)은 평평하게 둠 (꼭지가 너무 작아지지 않게) */
export function makePieces(count: Count, bh: number, opts: { jigsaw: boolean; seed: string }): Piece[] {
  const rows = LAYOUTS[count]
  const jig = opts.jigsaw
  const rnd = seeded(opts.seed + ':' + count)
  const rh = bh / rows.length
  /* 가로 이음: hz[row][col] = 그 칸 오른쪽 변 (+1 = 오른쪽으로 볼록) */
  const hz = rows.map((n) => Array.from({ length: n }, () => (rnd() < 0.5 ? 1 : -1)))
  /* 세로 이음: seams[row] = row 와 row+1 사이 경계 토막들 (s +1 = 아래로 볼록) */
  type Seg = { a: number; b: number; s: number; tab: number }
  const seams: Seg[][] = rows.slice(0, -1).map((n, row) => {
    const m = rows[row + 1]
    const xs = [...new Set([...Array.from({ length: n + 1 }, (_, k) => r((BW / n) * k)), ...Array.from({ length: m + 1 }, (_, k) => r((BW / m) * k))])].sort((x, y) => x - y)
    const minW = Math.min(BW / n, BW / m)
    return xs.slice(0, -1).map((a, k) => {
      const b = xs[k + 1], len = b - a
      const s = rnd() < 0.5 ? 1 : -1
      return { a, b, s: jig && len >= minW * 0.6 ? s : 0, tab: Math.min(len, rh) * 0.2 }
    })
  })
  const out: Piece[] = []
  let i = 0
  rows.forEach((n, row) => {
    const cw = BW / n
    for (let col = 0; col < n; col++) {
      const x = col * cw, y = row * rh, w = cw, h = rh
      const tab = Math.min(w, h) * 0.2
      const inSpan = (g: Seg) => g.a >= r(x) - 0.5 && g.b <= r(x + w) + 0.5
      const topSegs = row > 0 ? seams[row - 1].filter(inSpan) : []
      const botSegs = row < rows.length - 1 ? seams[row].filter(inSpan) : []
      const left = jig && col > 0 ? -hz[row][col - 1] : 0
      const right = jig && col < n - 1 ? hz[row][col] : 0
      let d = `M${r(x)} ${r(y)}`
      if (topSegs.length) for (const g of topSegs) d += edge(g.a, y, g.b, y, 0, -1, -g.s, g.tab) // 위 칸이 아래로 볼록 → 이 칸은 오목
      else d += edge(x, y, x + w, y, 0, -1, 0, tab)
      d += edge(x + w, y, x + w, y + h, 1, 0, right, tab)
      if (botSegs.length) for (const g of [...botSegs].reverse()) d += edge(g.b, y + h, g.a, y + h, 0, 1, g.s, g.tab)
      else d += edge(x + w, y + h, x, y + h, 0, 1, 0, tab)
      d += edge(x, y + h, x, y, -1, 0, left, tab)
      d += 'Z'
      const maxTab = (gs: Seg[], sign: number) => Math.max(0, ...gs.filter((g) => g.s * sign > 0).map((g) => g.tab))
      const pad = { t: maxTab(topSegs, -1), r: right > 0 ? tab : 0, b: maxTab(botSegs, 1), l: left > 0 ? tab : 0 }
      out.push({ i: i++, row, col, x, y, w, h, d, pad })
    }
  })
  return out
}

/* ---------- 조각 놓는 곳 (그림판 아래) ---------- */
export const GAP = 40
export const trayHeight = (bh: number) => Math.round(bh * 0.95)

/** 21차: 가로 화면에서는 조각 칸을 그림판 오른쪽에 (너비) */
export const SIDE_W = Math.round(BW * 0.56)

export type Spot = { cx: number; cy: number; s: number } // 가운데 + 크기(그림판 크기 대비)
/** 조각을 그림판 아래 칸에 겹치지 않게 흩어 놓기 (작게, 집으면 원래 크기). near = 동생 모드: 제 칸 아래쪽 근처
    side = 가로 화면: 그림판 오른쪽 칸에 */
export function trayLayout(pieces: Piece[], bh: number, rnd: () => number, near = false, side = false): Spot[] {
  const n = pieces.length
  const tw = side ? SIDE_W : BW
  const th = side ? bh : trayHeight(bh)
  const cols = side ? Math.max(1, Math.round(Math.sqrt((n * tw) / th))) : Math.ceil(Math.sqrt(n * 1.6))
  const rows = Math.ceil(n / cols)
  const top = side ? 0 : bh + GAP
  const left = side ? BW + GAP : 0
  const cw = tw / cols, ch = th / rows
  let order = pieces.map((p) => p.i)
  if (near) order.sort((a, b) => side ? pieces[a].y + pieces[a].h / 2 - (pieces[b].y + pieces[b].h / 2) : pieces[a].x + pieces[a].w / 2 - (pieces[b].x + pieces[b].w / 2))
  else order = shuffleWith(order, rnd)
  const spots: Spot[] = new Array(n)
  order.forEach((pi, k) => {
    const p = pieces[pi]
    const c = k % cols, rw = Math.floor(k / cols)
    const s = Math.min(0.82, (0.86 * cw) / (p.w + p.pad.l + p.pad.r), (0.86 * ch) / (p.h + p.pad.t + p.pad.b))
    const jx = (rnd() - 0.5) * cw * 0.08, jy = (rnd() - 0.5) * ch * 0.08
    spots[pi] = { cx: left + c * cw + cw / 2 + jx, cy: top + rw * ch + ch / 2 + jy, s }
  })
  return spots
}
function shuffleWith<T>(a: T[], rnd: () => number) {
  const o = [...a]
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] }
  return o
}

/** 넉넉한 판정: 조각 가운데가 제자리 가운데에서 (조각 크기 × 0.4) 안이면 쏙 */
export function snaps(p: Piece, cx: number, cy: number, ratio = 0.4) {
  const hx = p.x + p.w / 2, hy = p.y + p.h / 2
  return Math.hypot(cx - hx, cy - hy) < Math.min(p.w, p.h) * ratio
}

/* ---------- 난이도 ---------- */
export type Mode = 'dong' | 'hyeong'
/** 형 레벨별 조각 수·그림자 (동생은 5조각·진한 그림자·탭→탭). 10차: 모양은 모두 진짜 퍼즐(물결 꼭지) */
export function rulesOf(mode: Mode, level: number) {
  if (mode === 'dong') return { count: 5 as Count, jigsaw: true, shadow: 0.42, tapTap: true, near: true, peek: false }
  const L = Math.max(1, Math.min(5, level))
  const count: Count = ([5, 6, 6, 8, 9] as const)[L - 1]
  return { count, jigsaw: true, shadow: [0.32, 0.28, 0.2, 0.14, 0][L - 1], tapTap: false, near: false, peek: L >= 5 }
}

/** 레벨 오르내리기: 도와줘 없이 3번 완성하면 한 단계 위, 도와줘를 3번 이상 누른 판이 2번 이어지면 한 단계 아래 */
export type LevelRec = { level: number; clean: number; hard: number }
export function nextLevel(rec: LevelRec, helpsThisGame: number): LevelRec {
  if (helpsThisGame === 0) {
    const clean = rec.clean + 1
    return clean >= 3 ? { level: Math.min(5, rec.level + 1), clean: 0, hard: 0 } : { ...rec, clean, hard: 0 }
  }
  if (helpsThisGame >= 3) {
    const hard = rec.hard + 1
    return hard >= 2 ? { level: Math.max(1, rec.level - 1), clean: 0, hard: 0 } : { ...rec, clean: 0, hard }
  }
  return { ...rec, clean: 0, hard: 0 }
}
