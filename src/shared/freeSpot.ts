/* 19차 1-3: 화면에서 아무것도 없는 빈 자리 찾기 (칭찬 친구 말풍선이 답 카드·숫자·그림을 가리지 않게)
   - 누를 것(버튼·카드)·그림·글자의 상자를 모아서, 후보 자리와 겹치는지 봄 (같은 출처의 iframe — 1단계 복사본 — 안도 봄)
   - 화면 절반이 넘는 큰 상자(배경·판)는 뺌 */
type R = { l: number; t: number; r: number; b: number }
const SEL = 'button,[role=button],[data-opt],img,svg,canvas,video,h1,h2,h3,p,label,b,strong,.tnum,.num,.choice,.eq>*'
function boxes(doc: Document, dx = 0, dy = 0, out: R[] = [], skip?: Element | null): R[] {
  const W = innerWidth, H = innerHeight
  doc.querySelectorAll(SEL).forEach((e) => {
    if (skip && skip.contains(e)) return
    const r = e.getBoundingClientRect()
    if (r.width < 8 || r.height < 8) return
    if (r.width * r.height > W * H * 0.4) return
    const cs = (e.ownerDocument.defaultView ?? window).getComputedStyle(e)
    if (cs.visibility === 'hidden' || +cs.opacity < 0.05) return
    out.push({ l: r.left + dx, t: r.top + dy, r: r.right + dx, b: r.bottom + dy })
  })
  doc.querySelectorAll('iframe').forEach((f) => {
    try { const r = f.getBoundingClientRect(); if (f.contentDocument) boxes(f.contentDocument, dx + r.left, dy + r.top, out) } catch { /* 다른 출처 */ }
  })
  return out
}
const hit = (a: R, b: R, pad = 4) => a.l < b.r - pad && b.l < a.r - pad && a.t < b.b - pad && b.t < a.b - pad
/** 후보 자리들 중 처음으로 비어 있는 것 (없으면 null) */
export function freeSpot(cands: R[], skip?: Element | null): R | null {
  if (typeof document === 'undefined') return cands[0] ?? null
  const bs = boxes(document, 0, 0, [], skip)
  return cands.find((c) => c.l >= 0 && c.t >= 0 && c.r <= innerWidth && c.b <= innerHeight && !bs.some((b) => hit(c, b))) ?? null
}
/** 듣기 버튼 바로 아래 (없으면 오른쪽 위 140px 자리 아래) */
export function underListen(w: number, h: number): R {
  const el = document.querySelector('[data-listen]')
  const r = el?.getBoundingClientRect()
  const top = r && r.bottom > 0 && r.bottom < innerHeight / 2 ? r.bottom + 10 : 160
  return { l: innerWidth - 10 - w, t: top, r: innerWidth - 10, b: top + h }
}
