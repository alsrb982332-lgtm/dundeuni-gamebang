import { dundunSVG } from '../../shared/art/svg'
import type { EffectId } from './logic'
import type { FaceInfo, P } from './vision'

/* 19차 E-3: 얼굴을 따라다니는 귀·모자·가면 (캔버스에 직접 그림) + 마법 파티클(최대 40개)
   무섭거나 놀라게 하는 그림 없음. 둥글고 부드러운 파스텔 */

const OUT = '#4A3B5C'
let buddyImg: HTMLImageElement | null = null
function buddy() {
  if (!buddyImg) { buddyImg = new Image(); buddyImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160">${dundunSVG('happy', true)}</svg>`); void buddyImg.decode?.().catch(() => undefined) }
  return buddyImg
}

function ellipse(x: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string, line = true, rot = 0) {
  x.beginPath(); x.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), rot, 0, Math.PI * 2); x.fillStyle = fill; x.fill()
  if (line) { x.lineWidth = Math.max(2, rx * 0.08); x.strokeStyle = OUT; x.stroke() }
}
function emoji(x: CanvasRenderingContext2D, ch: string, p: P, size: number, rot = 0) {
  x.save(); x.translate(p.x, p.y); x.rotate(rot); x.font = `${Math.round(size)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 0, 0); x.restore()
}
function spikes(x: CanvasRenderingContext2D, n: number, w: number, h: number, fill: string) {
  x.beginPath(); x.moveTo(-w / 2, 0)
  for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n; x.lineTo((a + b) / 2, -h); x.lineTo(b, 0) }
  x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = Math.max(2, w * 0.02); x.strokeStyle = OUT; x.stroke()
}

/** 효과 하나 그리기. big = 둘이 같이에서 큰 쪽(형) / small = 작은 쪽(동생) */
export function drawEffect(x: CanvasRenderingContext2D, id: EffectId, f: FaceInfo, t: number, opt: { baby?: boolean } = {}) {
  const w = f.w, h = f.h
  /* 머리 위 기준: 이마(top)에서 얼굴 방향으로 */
  x.save()
  x.translate(f.top.x, f.top.y); x.rotate(f.roll)
  const open = f.expr.jawOpen
  switch (id) {
    case 'bunny': {
      const wig = Math.sin(t * 3) * 0.06
      for (const s of [-1, 1]) {
        x.save(); x.translate(s * w * 0.2, -h * 0.05); x.rotate(s * (0.18 + wig))
        ellipse(x, 0, -h * 0.42, w * 0.14, h * 0.42, '#FFFFFF'); ellipse(x, 0, -h * 0.4, w * 0.07, h * 0.3, '#FFC2D4', false)
        x.restore()
      }
      break
    }
    case 'bear':
      for (const s of [-1, 1]) { ellipse(x, s * w * 0.36, -h * 0.02, w * 0.17, w * 0.17, '#C08A5B'); ellipse(x, s * w * 0.36, -h * 0.02, w * 0.09, w * 0.09, '#F2C9A1', false) }
      break
    case 'egg': {
      x.beginPath(); x.moveTo(-w * 0.55, h * 0.06)
      for (let i = 0; i <= 8; i++) x.lineTo(-w * 0.55 + (w * 1.1 * i) / 8, h * 0.06 + (i % 2 ? -h * 0.1 : 0))
      x.lineTo(w * 0.55, h * 0.06); x.bezierCurveTo(w * 0.5, -h * 0.55, -w * 0.5, -h * 0.55, -w * 0.55, h * 0.06)
      x.fillStyle = '#FFFDF2'; x.fill(); x.lineWidth = Math.max(2, w * 0.03); x.strokeStyle = OUT; x.stroke()
      ellipse(x, -w * 0.18, -h * 0.2, w * 0.05, w * 0.04, '#B8E6B0', false); ellipse(x, w * 0.15, -h * 0.28, w * 0.04, w * 0.03, '#B8E6B0', false)
      break
    }
    case 'dinohat':
      x.save(); x.translate(0, h * 0.02); spikes(x, 5, w * 0.8, h * 0.26, '#FFB65C'); x.restore()
      x.beginPath(); x.ellipse(0, h * 0.04, w * 0.6, h * 0.3, 0, Math.PI, 0); x.fillStyle = '#8ED27F'; x.fill(); x.lineWidth = Math.max(2, w * 0.03); x.strokeStyle = OUT; x.stroke()
      ellipse(x, -w * 0.2, -h * 0.12, w * 0.07, w * 0.07, '#FFF'); ellipse(x, w * 0.2, -h * 0.12, w * 0.07, w * 0.07, '#FFF')
      ellipse(x, -w * 0.2, -h * 0.12, w * 0.03, w * 0.03, OUT, false); ellipse(x, w * 0.2, -h * 0.12, w * 0.03, w * 0.03, OUT, false)
      break
    case 'spikes':
      x.save(); x.translate(0, -h * 0.02); spikes(x, 7, w * 1.1, h * 0.3, '#7CC47F'); x.restore()
      break
    case 'crown':
      x.save(); x.translate(0, -h * 0.02)
      x.beginPath(); x.moveTo(-w * 0.32, 0); x.lineTo(-w * 0.36, -h * 0.26); x.lineTo(-w * 0.16, -h * 0.12); x.lineTo(0, -h * 0.32); x.lineTo(w * 0.16, -h * 0.12); x.lineTo(w * 0.36, -h * 0.26); x.lineTo(w * 0.32, 0); x.closePath()
      x.fillStyle = '#FFD34D'; x.fill(); x.lineWidth = Math.max(2, w * 0.03); x.strokeStyle = OUT; x.stroke()
      for (const [px, c] of [[-w * 0.18, '#FF8AB8'], [0, '#7CC9D8'], [w * 0.18, '#9EDB8F']] as [number, string][]) ellipse(x, px, -h * 0.06, w * 0.04, w * 0.04, c, false)
      x.restore(); break
    case 'chef':
      ellipse(x, 0, -h * 0.02, w * 0.4, h * 0.08, '#FFFFFF')
      for (const [px, py, r] of [[-w * 0.22, -h * 0.2, 0.2], [w * 0.22, -h * 0.2, 0.2], [0, -h * 0.3, 0.24]] as [number, number, number][]) ellipse(x, px, py, w * r, w * r, '#FFFFFF')
      break
    case 'pirate':
      x.beginPath(); x.moveTo(-w * 0.62, 0); x.quadraticCurveTo(0, -h * 0.55, w * 0.62, 0); x.quadraticCurveTo(0, -h * 0.12, -w * 0.62, 0)
      x.fillStyle = '#3C3550'; x.fill(); x.lineWidth = Math.max(2, w * 0.02); x.strokeStyle = OUT; x.stroke()
      emoji(x, '☠️', { x: 0, y: -h * 0.18 }, w * 0.2)
      break
    case 'lion':
      x.restore(); x.save()
      x.translate(f.c.x, f.c.y); x.rotate(f.roll)
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ellipse(x, Math.cos(a) * w * 0.62, Math.sin(a) * h * 0.58, w * 0.2, w * 0.2, i % 2 ? '#F2A24B' : '#E8873A') }
      break
    case 'helmet':
      x.restore(); x.save()
      x.beginPath(); x.ellipse(f.c.x, f.c.y, w * 0.85, h * 0.8, f.roll, 0, Math.PI * 2)
      x.fillStyle = 'rgba(200,230,255,.18)'; x.fill(); x.lineWidth = Math.max(4, w * 0.06); x.strokeStyle = '#E6EEF7'; x.stroke()
      x.beginPath(); x.ellipse(f.c.x - w * 0.4, f.c.y - h * 0.4, w * 0.16, h * 0.08, -0.6, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill()
      break
    default: break
  }
  x.restore()
  /* 얼굴 위 (눈·코·입 기준) */
  const rot = f.roll
  switch (id) {
    case 'cat':
      x.save(); x.translate(f.nose.x, f.nose.y); x.rotate(rot); x.strokeStyle = OUT; x.lineWidth = Math.max(2, w * 0.015)
      for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(s * w * 0.1, h * 0.03 + k * h * 0.03); x.lineTo(s * w * 0.42, h * 0.01 + k * h * 0.07); x.stroke() }
      x.beginPath(); x.moveTo(-w * 0.05, -h * 0.01); x.lineTo(w * 0.05, -h * 0.01); x.lineTo(0, h * 0.04); x.closePath(); x.fillStyle = '#FF9AB0'; x.fill()
      x.restore()
      for (const s of [-1, 1]) { x.save(); x.translate(f.top.x, f.top.y); x.rotate(rot); x.beginPath(); x.moveTo(s * w * 0.12, 0); x.lineTo(s * w * 0.36, -h * 0.3); x.lineTo(s * w * 0.46, h * 0.02); x.closePath(); x.fillStyle = '#F7C99B'; x.fill(); x.lineWidth = Math.max(2, w * 0.025); x.strokeStyle = OUT; x.stroke(); x.restore() }
      break
    case 'puppy':
      x.save(); x.translate(f.nose.x, f.nose.y); x.rotate(rot)
      ellipse(x, 0, 0, w * 0.1, h * 0.06, '#3C3550')
      x.restore()
      if (open > 0.3) { x.save(); x.translate(f.mouth.x, f.mouth.y); x.rotate(rot); ellipse(x, 0, h * 0.06, w * 0.08, h * 0.08 + open * h * 0.06, '#FF8FA3'); x.restore() }
      for (const s of [-1, 1]) { x.save(); x.translate(f.top.x, f.top.y); x.rotate(rot); ellipse(x, s * w * 0.5, h * 0.12, w * 0.12, h * 0.26, '#B07A50', true, s * 0.35); x.restore() }
      break
    case 'chick':
      x.save(); x.translate(f.mouth.x, f.mouth.y); x.rotate(rot)
      x.beginPath(); x.moveTo(-w * 0.12, 0); x.lineTo(0, -h * 0.07 - open * h * 0.05); x.lineTo(w * 0.12, 0); x.closePath(); x.fillStyle = '#FFB347'; x.fill(); x.lineWidth = 2; x.strokeStyle = OUT; x.stroke()
      x.beginPath(); x.moveTo(-w * 0.1, h * 0.01); x.lineTo(0, h * 0.06 + open * h * 0.08); x.lineTo(w * 0.1, h * 0.01); x.closePath(); x.fillStyle = '#FF9A2F'; x.fill(); x.stroke()
      x.restore()
      emoji(x, '🌱', { x: f.top.x, y: f.top.y - h * 0.08 }, w * 0.25, rot)
      break
    case 'glasses':
      x.save(); x.lineWidth = Math.max(3, w * 0.03); x.strokeStyle = '#3C3550'
      for (const e of [f.eyeL, f.eyeR]) { x.beginPath(); x.arc(e.x, e.y, w * 0.14, 0, Math.PI * 2); x.fillStyle = 'rgba(180,220,255,.25)'; x.fill(); x.stroke() }
      x.beginPath(); x.moveTo(f.eyeL.x + w * 0.14 * Math.cos(rot), f.eyeL.y + w * 0.14 * Math.sin(rot)); x.lineTo(f.eyeR.x - w * 0.14 * Math.cos(rot), f.eyeR.y - w * 0.14 * Math.sin(rot)); x.stroke()
      x.restore(); break
    case 'mustache':
      x.save(); x.translate((f.nose.x + f.mouth.x) / 2, (f.nose.y + f.mouth.y) / 2); x.rotate(rot)
      for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * w * 0.1, 0, w * 0.12, h * 0.035, s * 0.25, 0, Math.PI * 2); x.fillStyle = '#5B4636'; x.fill() }
      x.restore(); break
    case 'buddy': {
      const img = buddy(); const s = w * 0.9
      const sx = f.chin.x + w * 0.55, sy = f.chin.y - s * 0.15 + Math.sin(t * 2.4) * s * 0.03
      try { if (img.complete) x.drawImage(img, sx - s / 2, sy - s * 0.4, s, s * 0.8) } catch { /* 무시 */ }
      break
    }
    default: break
  }
  void opt
}

/* ---------- 마법 파티클 (최대 40개) ---------- */
type Part = { kind: string; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; rot: number }
const PIC: Record<string, string[]> = {
  star: ['⭐', '✨'], petal: ['🌸', '🌼'], bubble: ['⚪'], rainbow: ['🌈'], heart: ['💖', '💛'], snow: ['❄️'], question: ['❓'], balloon: ['🎈'], note: ['🎵', '🎶'],
}
export const PART_MAX = 40
export class Particles {
  list: Part[] = []
  spawn(kind: string, at: P, n: number, spread = 1) {
    for (let i = 0; i < n && this.list.length < PART_MAX; i++) {
      const a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 90) * spread
      this.list.push({ kind, x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'bubble' || kind === 'balloon' || kind === 'question' ? 90 : 30), life: 0, max: 1.2 + Math.random() * 0.4, size: 26 + Math.random() * 22, rot: (Math.random() - 0.5) * 0.6 })
    }
  }
  /** 눈 오는 밤: 위에서 천천히 */
  snow(cw: number) {
    if (this.list.length < 24 && Math.random() < 0.3) this.list.push({ kind: 'snow', x: Math.random() * cw, y: -20, vx: (Math.random() - 0.5) * 20, vy: 40 + Math.random() * 40, life: 0, max: 8, size: 18 + Math.random() * 14, rot: 0 })
  }
  step(dt: number, ch: number) {
    for (const p of this.list) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind !== 'snow') { p.vx *= 0.98; p.vy = p.vy * 0.98 + (p.kind === 'bubble' || p.kind === 'balloon' ? -10 : 40) * dt } }
    this.list = this.list.filter((p) => p.life < p.max && p.y < ch + 40)
  }
  draw(x: CanvasRenderingContext2D) {
    for (const p of this.list) {
      const a = p.kind === 'snow' ? 1 : Math.max(0, 1 - p.life / p.max)
      x.globalAlpha = a
      emoji(x, PIC[p.kind]?.[Math.floor(p.size) % (PIC[p.kind]?.length || 1)] ?? '✨', p, p.size, p.rot)
    }
    x.globalAlpha = 1
  }
}
