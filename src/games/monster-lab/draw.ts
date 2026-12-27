import { CLAY } from '../../shared/art/clay'
import { noteFail } from './offline'
import { fileOf, filesOf, layers, partOf, recipeId, SPRITES, UNIT, VIEW, type Recipe, type Slot } from './recipe'

/* 괴물 그리기 — 캔버스 하나에 부품 그림을 겹쳐 찍기만 함 (16_조합예시.html 의 draw 를 옮김. 필터·부품마다 DOM 없음)
   그림은 처음 쓸 때 받고(서비스 워커 캐시 dd-monster), 풀어 둔 것은 150장을 넘으면 20초 넘게 안 쓴 것부터 버림 */
const DIR = CLAY + 'monster-parts/'
export const partURL = (file: string) => DIR + file
type Img = { im: HTMLImageElement; ok: boolean; at: number; p: Promise<boolean> }
const imgs = new Map<string, Img>()
export function loadPart(file: string): Img {
  const had = imgs.get(file)
  if (had) { imgs.delete(file); imgs.set(file, had); had.at = Date.now(); return had }
  const im = new Image()
  im.decoding = 'async'
  const e: Img = { im, ok: false, at: Date.now(), p: Promise.resolve(false) }
  e.p = new Promise<boolean>((res) => {
    im.onload = () => { const ok = () => { e.ok = true; res(true) }; if (typeof im.decode === 'function') im.decode().then(ok, ok); else ok() }
    im.onerror = () => { imgs.delete(file); noteFail(); res(false) }
  })
  im.src = partURL(file)
  imgs.set(file, e)
  if (imgs.size > 150) for (const [f, v] of imgs) { if (imgs.size <= 150) break; if (Date.now() - v.at > 20000) imgs.delete(f) }
  return e
}
export const isReady = (r: Look) => filesOf(r).every((f) => imgs.get(f)?.ok)
export const loadLook = (r: Look) => Promise.all(filesOf(r).map((f) => loadPart(f).p)).then((a) => a.every(Boolean))

/** 카드용: 몸·색만 꼭 있고 나머지는 비어도 됨 */
export type Look = Partial<Recipe> & { body: string; color: string }
export type Pose = { blink?: boolean; talk?: boolean; wave?: number; dy?: number; sx?: number; sy?: number; crop?: readonly [number, number, number] }
const RED = ['red', 'pink', 'orange']
/** size = 캔버스 실제 픽셀 */
export function drawLook(ctx: CanvasRenderingContext2D, size: number, m: Look, o: Pose = {}) {
  const k = size / 800
  ctx.setTransform(k, 0, 0, k, 0, 0)
  ctx.clearRect(0, 0, 800, 800)
  ctx.save()
  if (o.crop) { const c = 800 / o.crop[2]; ctx.scale(c, c); ctx.translate(-o.crop[0], -o.crop[1]) }
  else { ctx.translate(400, 410); ctx.scale(VIEW, VIEW); ctx.translate(-400, -410) }
  ctx.translate(400, 700); ctx.scale(o.sx ?? 1, o.sy ?? 1); ctx.translate(-400, -700 + (o.dy ?? 0))
  const w = o.wave ?? 0
  for (const l of layers(m, o.blink)) {
    const X = 400 + l.x * UNIT, Y = 410 - l.z * UNIT
    if (l.cheek) {
      const c = RED.includes(m.color) ? '226,60,96' : '255,120,150'
      for (const sx of [-1, 1]) {
        const cx = 400 + sx * l.x * UNIT, g = ctx.createRadialGradient(cx, Y, 2, cx, Y, 32)
        g.addColorStop(0, `rgba(${c},.5)`); g.addColorStop(1, `rgba(${c},0)`)
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, Y, 32, 23, 0, 0, 7); ctx.fill()
      }
      continue
    }
    const s = SPRITES[l.n], e = imgs.get(fileOf(l.n, m.color))
    if (!s || !e?.ok) continue
    e.at = Date.now() /* 지금 보이는 그림은 버리지 않음 */
    let a = l.a
    if (w) { if (l.t === 'ar') a -= 14 * w; if (l.t === 'wl') a += 9 * w; if (l.t === 'wr' || l.t === 'tail') a -= 9 * w }
    ctx.save(); ctx.translate(X, Y); if (a) ctx.rotate((a * Math.PI) / 180)
    ctx.scale(l.s, l.s * (l.t === 'mouth' && o.talk ? 1.22 : 1))
    ctx.drawImage(e.im, -s.px, -s.py, s.w, s.h); ctx.restore()
  }
  ctx.restore()
}

/* ---------- 부품 카드 ---------- */
export const CROP: Record<Slot, readonly [number, number, number]> = {
  body: [90, 90, 620], color: [90, 90, 620], eye: [230, 190, 340], mouth: [250, 280, 300], head: [150, 0, 500], arm: [60, 130, 680], foot: [190, 430, 420], back: [0, 20, 800], deco: [230, 330, 340],
}
export function cardLook(slot: Slot, id: string, color: string): Look {
  return { v: 2, body: 'ball', color, eye: 'two', mouth: 'smile', [slot]: id }
}

/* ---------- 작은 그림 (앨범·상상도화지·댄스파티): 한 번 그려 저장해 두고 씀 ---------- */
const thumbs = new Map<string, Promise<string>>()
const done = new Map<string, string>()
/** 벌써 만들어 둔 작은 그림 (없으면 빈 글자) */
export const thumbNow = (r: Recipe, size = 240) => done.get(recipeId(r) + '@' + size) ?? ''
/* 21차: 눈이 바뀌어서 작은 그림을 모두 새로 (옛 저장본은 비움 — 그림일 뿐, 괴물 기록은 따로) */
const STORE = 'dd-monster-thumb2'
if (typeof caches !== 'undefined') void caches.delete('dd-monster-thumb').catch(() => {})
const keyURL = (k: string) => new URL('__monster/' + encodeURIComponent(k) + '.png', location.href.split('#')[0]).href
const asURL = (b: Blob) => new Promise<string>((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result as string); f.onerror = rej; f.readAsDataURL(b) })
/** 괴물 그림 하나 (data: 주소 — 그림 내보내기에도 그대로 들어가게) */
export function thumb(r: Recipe, size = 240): Promise<string> {
  const k = recipeId(r) + '@' + size
  const had = thumbs.get(k)
  if (had) return had
  const p = (async () => {
    let c: Cache | null = null
    try { c = await caches.open(STORE); const m = await c.match(keyURL(k)); if (m) return await asURL(await m.blob()) } catch { /* 캐시를 못 쓰는 브라우저 */ }
    if (!(await loadLook(r))) { thumbs.delete(k) } /* 못 받은 그림이 있으면 저장하지 않고 다음에 다시 */
    const cv = document.createElement('canvas')
    cv.width = cv.height = size
    drawLook(cv.getContext('2d')!, size, r)
    if (thumbs.has(k) && c) cv.toBlob((b) => { if (b) void c!.put(keyURL(k), new Response(b)).catch(() => {}) })
    return cv.toDataURL('image/png')
  })()
  thumbs.set(k, p)
  void p.then((u) => { if (thumbs.get(k) === p) done.set(k, u) })
  if (thumbs.size > 90) { const o = thumbs.keys().next().value as string; thumbs.delete(o); done.delete(o) }
  return p
}
export const blinkOf = (id: string) => partOf('eye', id)?.blink
