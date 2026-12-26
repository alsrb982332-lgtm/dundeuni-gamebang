import { dinoURL, dunURL, eggURL, friendURL, type ClayFriend, type ClayMood, type ClayPose } from '../../shared/art/clay'
import { loadPics, picURL } from '../../shared/art/pics'

/* 24차 (2026-12-26, 부모 요청 「쏙쏙 퍼즐 그림을 새 그림체로」): 퍼즐 그림 = 점토 캐릭터 + Fluent 3D 소품을 캔버스 한 장에 찍은 그림
   - 코드로 캐릭터를 그리지 않음 (도형 이어 붙이기 금지). 캐릭터·소품은 이미 있는 그림 파일만: 점토(public/art/clay) · Fluent 3D(MIT, public/art/fluent)
   - 배경만 칠함: 하늘 그라데이션 · 먼 언덕 · 가까운 땅 (놀이 장면 배경 SceneBg 와 같은 방식, 테두리 없음) — 조각이 헷갈리지 않게 단순하게
   - 주인공은 크게(그림 높이의 55~70%), 소품은 네 귀퉁이·가장자리에 흩어서 조각마다 알아볼 것이 하나씩 있게
   - 크기는 자유 (형 방 1600×1000, 동생 방 1200×900) — 위치·크기는 0~1 비율로 적음 */

export type Who =
  | { dun: ClayPose }
  | { friend: ClayFriend; mood?: ClayMood }
  | { dino: number; face?: '' | 'happy' | 'sleep' }
  | { egg: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' }
  | { e: string }
/** x = 가운데(0~1), y = 발 끝(0~1), h = 높이(그림 높이 비율). flip = 좌우 뒤집기, shadow = 발밑 그림자 */
export type Layer = Who & { x: number; y: number; h: number; flip?: boolean; shadow?: boolean; tilt?: number; /** 먼 곳: 먼 언덕과 가까운 땅 사이에 그림 (산·화산 아랫부분이 땅에 가려짐) */ far?: boolean }
export type Bg = 'meadow' | 'spring' | 'mountain' | 'sunset' | 'pond' | 'sea' | 'under' | 'beach' | 'autumn' | 'snow' | 'volcano'
export type ClayScene = { bg: Bg; layers: Layer[] }

const urlOf = (l: Who): string | null =>
  'dun' in l ? dunURL(l.dun) : 'friend' in l ? friendURL(l.friend, l.mood ?? 'joy') : 'dino' in l ? dinoURL(l.dino, l.face ?? 'happy') : 'egg' in l ? eggURL(l.egg) : picURL(l.e)

/* 배경 색 (위 하늘 → 지평선 하늘, 먼 언덕, 가까운 땅 위 → 아래) */
type Pal = { sky: [string, string]; far: [string, string]; near: [string, string]; hz: number; water?: [string, string]; pond?: [string, string] }
const PAL: Record<Bg, Pal> = {
  meadow: { sky: ['#8FD3FF', '#E4F6FF'], far: ['#B9E39A', '#9ED487'], near: ['#8ED07A', '#6DBA5F'], hz: 0.56 },
  spring: { sky: ['#9AD8FF', '#F3FAFF'], far: ['#CDEBA8', '#B2DF92'], near: ['#A6DC86', '#82C56E'], hz: 0.58 },
  mountain: { sky: ['#86CCF7', '#E8F7FF'], far: ['#A9DBA0', '#8FCB8A'], near: ['#9CD47E', '#76BC66'], hz: 0.62 },
  sunset: { sky: ['#FFB98A', '#FFE9BF'], far: ['#E8C98A', '#D9B577'], near: ['#E3C47E', '#CFA865'], hz: 0.6 },
  pond: { sky: ['#8FD3FF', '#E8F7FF'], far: ['#B5E19A', '#9AD487'], near: ['#93D27C', '#70BB61'], hz: 0.5, pond: ['#9EDCFF', '#5FB6EA'] },
  sea: { sky: ['#7FCBFF', '#E6F6FF'], far: ['#7CC8F2', '#4FA9DF'], near: ['#F6DFA6', '#EACB86'], hz: 0.5, water: ['#86D0F7', '#3D9AD6'] },
  under: { sky: ['#7FD0F5', '#3C9AD6'], far: ['#3C9AD6', '#2F86C4'], near: ['#F1DCA4', '#E0C285'], hz: 0.0 },
  beach: { sky: ['#7FCBFF', '#E9F7FF'], far: ['#7CCBF4', '#4FA9DF'], near: ['#FBE6B0', '#EFD08E'], hz: 0.46, water: ['#8AD3F8', '#45A3DC'] },
  autumn: { sky: ['#9CCFF2', '#FFF3DD'], far: ['#E9C27A', '#DDAA5E'], near: ['#E2B266', '#C9924A'], hz: 0.58 },
  snow: { sky: ['#B7DDF7', '#F2F9FF'], far: ['#E6F2FB', '#D3E6F5'], near: ['#F7FBFF', '#DDEBF7'], hz: 0.56 },
  volcano: { sky: ['#FFD3A1', '#FFF1D8'], far: ['#B8D98F', '#9CC879'], near: ['#9FD07F', '#7AB966'], hz: 0.6 },
}

/** 부드러운 언덕 선 (사인 두 개를 겹친 곡선) */
function hill(x: CanvasRenderingContext2D, W: number, H: number, y0: number, amp: number, ph: number, c: [string, string]) {
  x.beginPath()
  x.moveTo(0, H)
  for (let i = 0; i <= 64; i++) {
    const t = i / 64
    x.lineTo(t * W, y0 + Math.sin(t * Math.PI * 2 * 0.9 + ph) * amp + Math.sin(t * Math.PI * 2 * 2.1 + ph * 1.7) * amp * 0.35)
  }
  x.lineTo(W, H)
  x.closePath()
  const g = x.createLinearGradient(0, y0 - amp, 0, H)
  g.addColorStop(0, c[0]); g.addColorStop(1, c[1])
  x.fillStyle = g
  x.fill()
  /* 위쪽 가장자리에 빛 한 줄 (입체감) */
  x.save(); x.clip()
  const l = x.createLinearGradient(0, y0 - amp, 0, y0 + amp * 1.6)
  l.addColorStop(0, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = l; x.fillRect(0, y0 - amp * 1.5, W, amp * 4)
  x.restore()
}

function paintBg(x: CanvasRenderingContext2D, W: number, H: number, bg: Bg, farLayer: () => void) {
  const p = PAL[bg]
  const hz = H * p.hz
  const sky = x.createLinearGradient(0, 0, 0, Math.max(hz, H * 0.4))
  sky.addColorStop(0, p.sky[0]); sky.addColorStop(1, p.sky[1])
  x.fillStyle = sky; x.fillRect(0, 0, W, H)
  if (bg === 'under') {
    /* 물속: 위에서 비치는 빛줄기 + 모래 바닥 */
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.12 + i * 0.2)
      const g = x.createLinearGradient(cx, 0, cx + W * 0.08, H * 0.8)
      g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.beginPath(); x.moveTo(cx - W * 0.03, 0); x.lineTo(cx + W * 0.03, 0); x.lineTo(cx + W * 0.12, H * 0.85); x.lineTo(cx + W * 0.02, H * 0.85); x.closePath(); x.fill()
    }
    farLayer()
    hill(x, W, H, H * 0.84, H * 0.03, 0.6, p.near)
    return
  }
  if (p.water) {
    const w = x.createLinearGradient(0, hz, 0, H)
    w.addColorStop(0, p.water[0]); w.addColorStop(1, p.water[1])
    x.fillStyle = w; x.fillRect(0, hz, W, H - hz)
    /* 물 위 반짝 줄 */
    x.fillStyle = 'rgba(255,255,255,.35)'
    for (let i = 0; i < 9; i++) { const yy = hz + (H - hz) * (0.12 + ((i * 37) % 80) / 100); const xx = W * (((i * 53) % 90) / 100); x.beginPath(); x.ellipse(xx, yy, W * 0.05, H * 0.006, 0, 0, Math.PI * 2); x.fill() }
    farLayer()
    /* 모래밭 (아래 앞쪽) */
    hill(x, W, H, bg === 'beach' ? H * 0.74 : H * 0.86, H * 0.025, 1.2, p.near)
    return
  }
  hill(x, W, H, hz, H * 0.035, 0.4, p.far)
  farLayer()
  hill(x, W, H, hz + H * 0.12, H * 0.025, 2.2, p.near)
  if (p.pond) {
    const cx = W * 0.5, cy = H * 0.8, rx = W * 0.36, ry = H * 0.12
    const g = x.createRadialGradient(cx, cy - ry * 0.3, ry * 0.2, cx, cy, rx)
    g.addColorStop(0, p.pond[0]); g.addColorStop(1, p.pond[1])
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill()
    x.fillStyle = 'rgba(255,255,255,.4)'
    for (const [dx, dy, s] of [[-0.18, -0.03, 0.06], [0.12, 0.02, 0.05], [0.2, -0.05, 0.035]]) { x.beginPath(); x.ellipse(cx + W * dx, cy + H * dy, W * s, H * 0.006, 0, 0, Math.PI * 2); x.fill() }
  }
}

const imgs = new Map<string, Promise<HTMLImageElement | null>>()
function load(u: string) {
  let p = imgs.get(u)
  if (!p) {
    p = new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u })
    imgs.set(u, p)
  }
  return p
}

/** 그림 한 장을 그려서 이미지 주소(blob)로 — 그림 파일을 하나라도 못 받으면 null (반쪽 그림을 보여 주지 않음) */
export async function paintScene(sc: ClayScene, W: number, H: number): Promise<string | null> {
  await loadPics()
  const urls = sc.layers.map(urlOf)
  if (urls.some((u) => !u)) return null
  const ims = await Promise.all(urls.map((u) => load(u!)))
  if (ims.some((im) => !im)) return null
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  const draw = (l: Layer, i: number) => {
    const im = ims[i]!
    const h = l.h * H, w = (im.naturalWidth / im.naturalHeight) * h
    const cx = l.x * W, by = l.y * H
    if (l.shadow !== false && !l.far && sc.bg !== 'under' && l.y > 0.5) {
      const g = x.createRadialGradient(cx, by, 0, cx, by, w * 0.42)
      g.addColorStop(0, 'rgba(40,60,30,.28)'); g.addColorStop(1, 'rgba(40,60,30,0)')
      x.save(); x.translate(cx, by); x.scale(1, 0.22); x.translate(-cx, -by)
      x.fillStyle = g; x.beginPath(); x.arc(cx, by, w * 0.42, 0, Math.PI * 2); x.fill(); x.restore()
    }
    x.save()
    x.translate(cx, by)
    if (l.tilt) x.rotate((l.tilt * Math.PI) / 180)
    if (l.flip) x.scale(-1, 1)
    x.drawImage(im, -w / 2, -h, w, h)
    x.restore()
  }
  paintBg(x, W, H, sc.bg, () => sc.layers.forEach((l, i) => { if (l.far) draw(l, i) }))
  sc.layers.forEach((l, i) => { if (!l.far) draw(l, i) })
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/webp', 0.9))
  return blob ? URL.createObjectURL(blob) : c.toDataURL('image/png')
}
