import { forwardRef, memo, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode, type RefObject, type SVGProps } from 'react'
import { addPoint, depthSort, eraseAt, H, SIZES, specialOf, stickerById, W, type Ink, type Placed, type Scene } from './logic'
import { AmbientFx, Background, SpecialFx, WeatherFx, WorldDefs } from './WorldArt'
import { StickerArt, type ArtCtx } from './StickerArt'
import { BABY_ART } from './baby'
import { BabySticker } from './BabySticker'
import { monsterLabel } from '../monster-lab/talk'
import { kidConfig } from '../../shared/kidConfig'
import { enOf } from './words'
import css from './dohwaji.module.css'

/* 도화지: 1600 × 1000 논리 좌표를 화면 크기에 맞춰 확대·축소 (기기가 달라도 그림이 같게 보임)
   레이어: ① 하늘 → ② 땅 → ③ 크레용 선 → ④ 스티커(아래쪽이 앞) → ⑤ 날씨 → (⑥ 선택 버튼은 화면 쪽 HTML) */

export const STAMPS: Record<string, string> = {
  star: 'M0 -26 L8 -8 L27 -8 L12 4 L17 23 L0 12 L-17 23 L-12 4 L-27 -8 L-8 -8Z',
  heart: 'M0 22 C-30 2 -26 -22 -12 -22 C-4 -22 0 -14 0 -10 C0 -14 4 -22 12 -22 C26 -22 30 2 0 22Z',
  flower: 'M0 -10 a10 10 0 1 1 10 10 a10 10 0 1 1 -10 10 a10 10 0 1 1 -10 -10 a10 10 0 1 1 10 -10Z',
  paw: 'M-12 6 a12 10 0 1 0 24 0 a12 10 0 1 0 -24 0 M-20 -10 a6 7 0 1 0 0.1 0 M-7 -20 a6 7 0 1 0 0.1 0 M7 -20 a6 7 0 1 0 0.1 0 M20 -10 a6 7 0 1 0 0.1 0',
  drop: 'M0 -26 C10 -10 18 0 18 8 A18 18 0 0 1 -18 8 C-18 0 -10 -10 0 -26Z',
}
export const INK_W = { 1: 14, 2: 28 } as const

const linePath = (p: number[]) => {
  if (p.length < 2) return ''
  let d = `M${p[0]} ${p[1]}`
  if (p.length === 2) return d + ` l0.1 0`
  for (let i = 2; i < p.length; i += 2) d += ` L${p[i]} ${p[i + 1]}`
  return d
}

/* 23차 (형 방 요청 11): 손으로 그린 선을 한 장의 그림(PNG)으로 합쳐서 그림 — 선이 많아져도 도화지가 무거워지지 않게
   (지우개·되돌리기는 선 데이터 그대로 쓰고, 화면에만 한 장으로 그림. 그리는 동안의 선은 따로 SVG) */
const RAINBOW = ['#F26B6B', '#F7A541', '#F2D43C', '#5FC46B', '#4F94E8', '#9A6AE0']
const inkCache = new WeakMap<Ink[], string>()
function rasterLines(ink: Ink[]): string {
  const hit = inkCache.get(ink)
  if (hit !== undefined) return hit
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  if (!g) return ''
  g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.92
  const rb = g.createLinearGradient(0, 0, W, 0)
  RAINBOW.forEach((col, i) => rb.addColorStop(i / (RAINBOW.length - 1), col))
  for (const k of ink) {
    if (k.t !== 'line' || k.p.length < 2) continue
    g.strokeStyle = k.c === 'rainbow' ? rb : k.c
    g.lineWidth = INK_W[k.w]
    g.beginPath(); g.moveTo(k.p[0], k.p[1])
    if (k.p.length === 2) g.lineTo(k.p[0] + 0.1, k.p[1])
    for (let i = 2; i < k.p.length; i += 2) g.lineTo(k.p[i], k.p[i + 1])
    g.stroke()
  }
  const url = cv.toDataURL('image/png')
  inkCache.set(ink, url)
  return url
}
export const InkLayer = memo(function InkLayer({ ink }: { ink: Ink[] }) {
  const merge = kidConfig().dohwaji.mergeInk && ink.some((k) => k.t === 'line')
  const [img, setImg] = useState<{ ink: Ink[]; url: string } | null>(null)
  useEffect(() => {
    if (!merge) return
    const id = requestAnimationFrame(() => setImg({ ink, url: rasterLines(ink) }))
    return () => cancelAnimationFrame(id)
  }, [ink, merge])
  const ready = merge && img?.ink === ink && !!img.url
  return (
    <g>
      {ready && <image href={img.url} x="0" y="0" width={W} height={H} />}
      {ink.map((k, i) => k.t === 'line'
        ? (ready ? null : <path key={i} d={linePath(k.p)} fill="none" stroke={k.c === 'rainbow' ? 'url(#dhRainbow)' : k.c} strokeWidth={INK_W[k.w]} strokeLinecap="round" strokeLinejoin="round" opacity=".92" />)
        : <path key={i} d={STAMPS[k.k] ?? STAMPS.star} transform={`translate(${k.x} ${k.y}) scale(1.6)`} fill={k.c === 'rainbow' ? '#F7A541' : k.c} stroke="#3B3651" strokeWidth="2.5" strokeLinejoin="round" />)}
    </g>
  )
})

/** 스티커 하나. 위치 g(transform) → 움직임 g(CSS) → 크기·방향 g(transform) 로 나눠서 CSS 움직임이 위치를 덮어쓰지 않게 */
function PlacedSticker({ p, ctx, moving, sel, hl, names, act }: { p: Placed; ctx: ArtCtx; moving: boolean; sel: boolean; hl: boolean; act?: string; names?: Record<string, string> }) {
  const def = stickerById(p.m ? 'monster' : p.id) ?? stickerById(p.id)
  const h = (p.b ? (p.m ? 330 : BABY_ART[p.id]?.h ?? 230) : def?.h ?? 150) * (p.k ?? 1)
  const k = (h / 200) * SIZES[p.s]
  const dir = p.f ? -1 : 1
  const motion = def?.motion ?? 'none'
  const far = motion === 'fly' ? 560 : motion === 'drive' ? 380 : motion === 'swim' ? 160 : motion === 'walk' ? 110 : motion === 'wander' ? 90 : 0
  /* 25번: 끝에 놓인 것이 도화지 밖으로 나가지 않게 (적어도 60은 움직임) */
  const dist = far && Math.min(far, Math.max(60, dir > 0 ? W - 60 - p.x : p.x - 60))
  const style = { '--d': dir * dist + 'px' } as CSSProperties
  return (
    <g data-u={p.u} transform={`translate(${p.x} ${p.y})`}><g className={hl ? css.hl : undefined}>
      <g className={act ? css['act_' + act] : moving ? css['mv_' + motion] : undefined} style={style}>
        <g transform={`scale(${k * dir} ${k}) translate(-100 -200)`}>
          {p.b && !p.m ? <BabySticker id={p.id} /> : <StickerArt id={p.m ? 'monster' : p.id} ctx={p.m ? { ...ctx, monster: p.m } : ctx} names={names} />}
        </g>
      </g>
      {p.t && <g className={css.nameTag}><rect x={-22 - p.t.length * 22} y={6} width={44 + p.t.length * 44} height={62} rx={24} fill="#fff" stroke="#FFCB2F" strokeWidth={6} /><text x={0} y={51} textAnchor="middle" fontSize={42} fontFamily="Jua, sans-serif" fill="#3B3651">{p.t}</text></g>}
      {sel && <rect x={-110 * k} y={-210 * k} width={220 * k} height={220 * k} rx={18} fill="none" stroke="#FFCB2F" strokeWidth="8" strokeDasharray="20 14" className={css.selBox} />}
    </g></g>
  )
}

export const StickerLayer = memo(function StickerLayer({ list, ctx, moving, sel, hl, names, acts }: { acts?: Record<number, string>; list: Placed[]; ctx: ArtCtx; moving: boolean; sel?: number | null; hl?: number[]; names?: Record<string, string> }) {
  return <g>{depthSort(list).map((p) => <PlacedSticker key={p.u} p={p} ctx={ctx} moving={moving} sel={sel === p.u} hl={!!hl?.includes(p.u)} names={names} act={acts?.[p.u]} />)}</g>
})

/* ---------- 25번 1-4: 스티커 발밑의 영어 이름표 ----------
   모두 달면 글자끼리 겹치므로 최근에 붙이거나 누른 20개만. 글자는 화면에서 21px 가 되게 (도화지가 작으면 그만큼 크게) */
export const LABEL_MAX = 20
export type Labels = { us: number[]; fs: number }
let pen: CanvasRenderingContext2D | null | undefined
function textW(t: string, fs: number) {
  pen ??= typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (!pen) return t.length * fs * 0.55
  pen.font = '100px Jua, sans-serif'
  return (pen.measureText(t).width * fs) / 100
}
/** 이 상자 안의 도화지에서 21px 로 보이는 글자 크기 */
export function useLabelFs(box: RefObject<HTMLElement | null>) {
  const [fs, setFs] = useState(44)
  useEffect(() => {
    const e = box.current
    if (!e || typeof ResizeObserver !== 'function') return
    const fit = () => { const w = e.querySelector('svg')?.getBoundingClientRect().width; if (w) setFs(Math.max(36, Math.round((21.5 * W) / w))) }
    const ro = new ResizeObserver(fit); ro.observe(e); fit()
    return () => ro.disconnect()
  }, [box])
  return fs
}
/** 최근 순서: 새로 붙인 것과 누른 것이 뒤로 */
export function useRecent(list: Placed[]) {
  const [seen, setSeen] = useState<number[]>([])
  const mark = (u: number) => setSeen((l) => [...l.filter((x) => x !== u), u])
  const key = (u: number) => { const i = seen.indexOf(u); return i < 0 ? -1 : i }
  const top = seen.length ? Math.max(...seen) : -1
  /* 누른 것보다 나중에 붙인 것(u 가 더 큼)은 그 뒤 */
  const us = list.filter((p) => labelText(p)).sort((a, b) => { const x = a.u > top ? 1e6 + a.u : key(a.u), y = b.u > top ? 1e6 + b.u : key(b.u); return x - y || a.u - b.u }).slice(-LABEL_MAX).map((p) => p.u)
  return { us, mark }
}
export const labelText = (p: Placed) => (p.m ? monsterLabel(p.m.id) : stickerById(p.id)?.hidden || p.id === 'pond' ? '' : enOf(p.id))
const LabelLayer = memo(function LabelLayer({ list, us, fs }: { list: Placed[]; us: number[]; fs: number }) {
  const hh = Math.round(fs * 1.25)
  return <g data-labels="" fontFamily="Jua, sans-serif" fontSize={fs} textAnchor="middle" fill="#2E3350" pointerEvents="none">
    {list.filter((p) => us.includes(p.u)).map((p) => {
      const t = labelText(p), w = Math.round(textW(t, fs) + fs * 0.8)
      const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, p.x)), y = Math.min(p.y + 6 + (p.t ? 70 : 0), H - hh - 6)
      return <g key={p.u} data-l={p.u} transform={`translate(${x} ${y})`}><rect x={-w / 2} width={w} height={hh} rx={hh / 2} fill="#fff" fillOpacity=".93" stroke="#CFC8E6" strokeWidth="3" /><text y={fs * 0.97}>{t}</text></g>
    })}
  </g>
})

/** 장면 그림 (갤러리·액자·점검 페이지에서도 씀) */
export const SceneView = forwardRef<SVGSVGElement, {
  scene: Scene; ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>; moving?: boolean; sel?: number | null; hl?: number[]; live?: ReactNode; /** 21차: 스티커 하나만 움직이기 (이야기) · 맨 위 덧그림 (놓을 곳 반짝) */ acts?: Record<number, string>; over?: ReactNode; /** 25번 1-4: 영어 이름표 */ labels?: Labels | null
  className?: string; names?: Record<string, string>
} & Omit<SVGProps<SVGSVGElement>, 'ref'>>(function SceneView({ scene, ctx, moving = false, sel, hl, live, className, names, acts, over, labels, ...rest }, ref) {
  const w = scene.world
  const full: ArtCtx = { ...ctx, season: w.season, night: w.sky === 'night', rain: scene.weather === 'rain' }
  const sp = specialOf(w)
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className={[css.scene, moving && css.moving, scene.weather === 'wind' && css.windy, className].filter(Boolean).join(' ')} xmlns="http://www.w3.org/2000/svg" {...rest}>
      <WorldDefs />
      <Background w={w} />
      <SpecialFx fx={sp?.fx ?? null} w={w} />
      <AmbientFx w={w} special={sp?.fx ?? null} weather={scene.weather} layer="back" />
      <InkLayer ink={scene.ink} />
      {live}
      <g data-anim-scope={moving || acts ? '' : undefined} className={!moving && !acts && kidConfig().dohwaji.pauseIdle ? css.still : undefined}><StickerLayer list={scene.stickers} ctx={full} moving={moving} sel={sel} hl={hl} names={names} acts={acts} /></g>
      <AmbientFx w={w} special={sp?.fx ?? null} weather={scene.weather} layer="front" />
      {labels && !moving && <LabelLayer list={scene.stickers} us={labels.us} fs={labels.fs} />}
      <WeatherFx weather={scene.weather} w={w} />
      {over}
    </svg>
  )
})

/* ---------- 손으로 하는 도화지 ---------- */
export type Tool = 'hand' | 'crayon' | 'stamp' | 'eraser'
type BoardProps = {
  scene: Scene
  ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>
  names?: Record<string, string>
  tool: Tool; color: string; width: 1 | 2; stamp: string
  canDrag: boolean
  moving: boolean
  sel: number | null
  hl?: number[]
  onSel: (u: number | null) => void
  onTapSticker?: (u: number) => void // 움직여라 · 찾기 놀이 중 누르기
  onCommit: (next: Scene) => void // 되돌리기 기록과 함께 장면 바꾸기
  onDropSticker?: (u: number, x: number, y: number) => void
  className?: string
  over?: ReactNode
  labels?: Labels | null
  /** 25번 2장: 앞 도장의 말이 끝날 때까지는 안 찍힘 */
  canStamp?: () => boolean
}

export function Board({ labels, canStamp, over, scene, ctx, names, tool, color, width, stamp, canDrag, moving, sel, hl, onSel, onTapSticker, onCommit, onDropSticker, className }: BoardProps) {
  const svg = useRef<SVGSVGElement>(null)
  const [line, setLine] = useState<number[] | null>(null)
  const act = useRef<{ kind: 'line' | 'erase' | 'drag'; pid: number; u?: number; dx?: number; dy?: number; x0?: number; y0?: number; nx?: number; ny?: number; moved?: boolean; ink?: Ink[] } | null>(null)
  const lineRef = useRef<number[]>([])

  const pt = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }
  const hitU = (t: EventTarget | null) => {
    const el = (t as Element | null)?.closest?.('[data-u]')
    return el ? Number(el.getAttribute('data-u')) : null
  }

  const down = (e: RPE<SVGSVGElement>) => {
    if (act.current) return
    const p = pt(e)
    const u = hitU(e.target)
    if (moving || onTapSticker) { if (u != null) onTapSticker?.(u); return }
    try { svg.current?.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    if (tool === 'hand') {
      if (u == null) return onSel(null)
      onSel(u)
      if (!canDrag) return
      const s = scene.stickers.find((x) => x.u === u)!
      act.current = { kind: 'drag', pid: e.pointerId, u, dx: s.x - p.x, dy: s.y - p.y, x0: s.x, y0: s.y, moved: false }
      return
    }
    if (tool === 'stamp') {
      if (canStamp && !canStamp()) return
      onCommit({ ...scene, ink: [...scene.ink, { t: 'stamp', k: stamp, c: color, x: Math.round(p.x), y: Math.round(p.y) }] })
      return
    }
    if (tool === 'eraser') {
      act.current = { kind: 'erase', pid: e.pointerId, ink: eraseAt(scene.ink, p.x, p.y) }
      return
    }
    lineRef.current = addPoint([], p.x, p.y)
    act.current = { kind: 'line', pid: e.pointerId }
    setLine([...lineRef.current])
  }
  const move = (e: RPE<SVGSVGElement>) => {
    const a = act.current
    if (!a || a.pid !== e.pointerId) return
    const p = pt(e)
    if (a.kind === 'line') {
      const n = lineRef.current.length
      addPoint(lineRef.current, p.x, p.y)
      if (lineRef.current.length !== n) setLine([...lineRef.current])
    } else if (a.kind === 'erase') {
      a.ink = eraseAt(a.ink!, p.x, p.y)
    } else if (a.kind === 'drag') {
      const nx = Math.max(0, Math.min(W, p.x + a.dx!)), ny = Math.max(40, Math.min(H, p.y + a.dy!))
      if (!a.moved && Math.hypot(nx - a.x0!, ny - a.y0!) < 8) return
      a.moved = true
      a.nx = nx
      a.ny = ny
      const el = svg.current?.querySelector(`[data-u="${a.u}"]`)
      el?.setAttribute('transform', `translate(${nx} ${ny})`)
      svg.current?.querySelector(`[data-l="${a.u}"]`)?.setAttribute('transform', `translate(${nx} ${Math.min(ny + 6, H - 60)})`)
    }
  }
  const up = (e: RPE<SVGSVGElement>) => {
    const a = act.current
    if (!a || a.pid !== e.pointerId) return
    act.current = null
    if (a.kind === 'line') {
      const p = lineRef.current
      setLine(null)
      if (p.length >= 2) onCommit({ ...scene, ink: [...scene.ink, { t: 'line', c: color, w: width, p: [...p] }] })
    } else if (a.kind === 'erase') {
      if (a.ink!.length !== scene.ink.length) onCommit({ ...scene, ink: a.ink! })
    } else if (a.kind === 'drag' && a.moved) {
      onDropSticker?.(a.u!, Math.round(a.nx!), Math.round(a.ny!))
    }
  }

  return (
    <SceneView
      ref={svg} scene={scene} ctx={ctx} names={names} moving={moving} sel={moving ? null : sel} hl={hl} over={over} labels={labels}
      className={[css.board, css['tool_' + tool], className].filter(Boolean).join(' ')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      live={line && <path d={linePath(line)} fill="none" stroke={color === 'rainbow' ? 'url(#dhRainbow)' : color} strokeWidth={INK_W[width]} strokeLinecap="round" strokeLinejoin="round" opacity=".92" />}
    />
  )
}
