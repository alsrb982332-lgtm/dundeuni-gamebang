import { useEffect, useState } from 'react'

/* 22차 2-3: 칸 안의 한글을 「눈으로 봐서」 가운데로.
   글꼴(Jua)은 글자마다 그려지는 자리가 달라서 (가 는 위로, ㅡ 는 가운데, ㅗ 는 아래로) 실제로 그려진 크기를 재어 옮김.
   fill = 그려진 모양의 긴 쪽이 글자 크기의 몇 배가 되게 키울지 (자모 블록 — ㅏ 처럼 좁은 것도 크게) */
type Ink = { dx: number; dy: number; big: number; mid: number }
const memo = new Map<string, Ink>()
let cx: CanvasRenderingContext2D | null | undefined
function ink(t: string): Ink | null {
  const hit = memo.get(t)
  if (hit) return hit
  cx ??= typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (!cx?.measureText || !document.fonts?.check?.('100px Jua', t)) return null
  cx.font = '100px Jua'
  const m = cx.measureText(t)
  if (m.fontBoundingBoxAscent === undefined) return null
  const v = {
    dx: (m.width - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 200,
    dy: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent - m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 200,
    mid: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 200,
    big: Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 100,
  }
  memo.set(t, v)
  return v
}
/** SVG 안 글자(글꼴 크기 100)의 그려진 모양이 x=50 가운데로 오는 시작 자리. 글꼴이 늦게 오면 다시 그림 (22차 받침 다리) */
export function useGlyphX(t: string): number {
  const [, again] = useState(0)
  const v = ink(t)
  useEffect(() => { if (v || !document.fonts) return; let on = true; void document.fonts.load('100px Jua', t).then(() => on && again((n) => n + 1)).catch(() => {}); return () => { on = false } }, [t, v])
  return 50 - (v ? v.mid * 100 : 46)
}
export function KGlyph({ t, fill }: { t: string; fill?: number }) {
  const [, again] = useState(0)
  const v = t ? ink(t) : null
  useEffect(() => { if (!t || v || !document.fonts) return; let on = true; void document.fonts.load('100px Jua', t).then(() => on && again((n) => n + 1)).catch(() => {}); return () => { on = false } }, [t, v])
  const k = fill && v ? Math.min(1.7, fill / v.big) : 1
  return <span data-kglyph="" className="kglyph" style={v ? { top: `${v.dy.toFixed(3)}em`, left: `${v.dx.toFixed(3)}em`, ...(k !== 1 ? { fontSize: `${k.toFixed(3)}em` } : {}) } : undefined}>{t}</span>
}
