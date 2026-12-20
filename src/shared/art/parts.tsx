/* 19차 B 3단계 — 새 그림체 공통 부품 (React SVG 용). 기준: design/ART_STYLE.md
   Eye: 크고 둥근 까만 눈 + 하이라이트 2개(큰 것·작은 것) + 위 속눈썹 선
   Cheek: 가장자리가 흐린 분홍 볼 (겹친 타원 — 필터·애니메이션 없음)
   Gloss: 위쪽 젤리 광택 */
export const INK = '#2A2740'

export function Eye({ cx, cy, r, look = 0, lash = true }: { cx: number; cy: number; r: number; look?: number; lash?: boolean }) {
  const rx = r, ry = r * 1.22
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} />
      <ellipse cx={cx} cy={cy + ry * 0.32} rx={rx * 0.62} ry={ry * 0.45} fill="#4B4470" opacity=".75" />
      <circle cx={cx - rx * 0.33 + look} cy={cy - ry * 0.36} r={rx * 0.42} fill="#fff" />
      <circle cx={cx + rx * 0.36 + look} cy={cy + ry * 0.34} r={rx * 0.2} fill="#fff" />
      {lash && <path d={`M${cx - rx * 1.1} ${cy - ry * 0.6}Q${cx} ${cy - ry * 1.4} ${cx + rx * 1.1} ${cy - ry * 0.6}`} fill="none" stroke={INK} strokeWidth={Math.max(1.6, r * 0.28)} strokeLinecap="round" />}
    </g>
  )
}

/** 웃는 감은 눈 (^) — up=false 면 자는 눈 */
export function ArcEye({ cx, cy, r, up = true }: { cx: number; cy: number; r: number; up?: boolean }) {
  return <path d={`M${cx - r} ${cy}Q${cx} ${cy + (up ? -r * 1.1 : r * 0.95)} ${cx + r} ${cy}`} fill="none" stroke={INK} strokeWidth={Math.max(2.4, r * 0.42)} strokeLinecap="round" />
}

export function Cheek({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry?: number }) {
  const y = ry ?? rx * 0.62
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx * 1.25} ry={y * 1.25} fill="#FF9FB0" opacity=".18" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={y} fill="#FF95A8" opacity=".28" />
      <ellipse cx={cx} cy={cy} rx={rx * 0.62} ry={y * 0.62} fill="#FF8FA3" opacity=".35" />
    </g>
  )
}

export function Gloss({ x, y, w, h, rot = -24 }: { x: number; y: number; w: number; h: number; rot?: number }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={w} ry={h} fill="#fff" opacity=".45" />
      <ellipse cx={x - w * 0.45} cy={y - h * 0.1} rx={w * 0.22} ry={h * 0.4} fill="#fff" opacity=".8" />
    </g>
  )
}

/* 문자열 그림용 (svg.ts·복사본) */
export const eyeStr = (cx: number, cy: number, r: number) => {
  const rx = r, ry = r * 1.22
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${cx}" cy="${cy + ry * 0.32}" rx="${rx * 0.62}" ry="${ry * 0.45}" fill="#4B4470" opacity=".75"/>` +
    `<circle cx="${cx - rx * 0.33}" cy="${cy - ry * 0.36}" r="${rx * 0.42}" fill="#fff"/><circle cx="${cx + rx * 0.36}" cy="${cy + ry * 0.34}" r="${rx * 0.2}" fill="#fff"/>` +
    `<path d="M${cx - rx * 1.1} ${cy - ry * 0.6}Q${cx} ${cy - ry * 1.4} ${cx + rx * 1.1} ${cy - ry * 0.6}" fill="none" stroke="${INK}" stroke-width="${Math.max(1.6, r * 0.28)}" stroke-linecap="round"/>`
}
export const cheekStr = (cx: number, cy: number, rx: number, ry = rx * 0.62) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.25}" ry="${ry * 1.25}" fill="#FF9FB0" opacity=".18"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FF95A8" opacity=".28"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.62}" ry="${ry * 0.62}" fill="#FF8FA3" opacity=".35"/>`
