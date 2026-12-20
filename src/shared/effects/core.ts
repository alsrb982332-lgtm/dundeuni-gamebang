/* 공통 이펙트 — 화면과 상관없는 규칙 (Vitest 로 시험)
   앱개선 개발서 A-3 (2026-12-06):
   - 파티클 수 상한: 많이 40 / 보통 24 / 조금 10 (동시에 화면에 있는 총합)
   - 한 번에 1.2초 이내, 움직임은 위치·회전·크기·투명도만 (흐림·그림자 없음 → 미리 그린 그림 조각을 찍기만)
   - 자동 품질: 느린 프레임(평균 25ms 넘음)이 모여 2초가 넘으면 한 단계 낮추고 기기에 저장 */

export type FxType = 'confetti' | 'stars' | 'hearts' | 'bubbles' | 'sparkle' | 'splash' | 'snow' | 'petals' | 'leaves'
export type Quality = 'high' | 'mid' | 'low'
export type FxLevel = 'auto' | Quality

export const CAP: Record<Quality, number> = { high: 40, mid: 24, low: 10 }
export const MAX_LIFE = 1.2 // 초
export const DPR_MAX = 2
export const SLOW_FRAME_MS = 25
export const SLOW_BUDGET_MS = 2000

/** 실제로 쓸 품질: 부모 설정(자동/많이/보통/조금) + 움직임 줄이기 + 기기에 저장된 자동 품질 */
export function qualityOf(level: FxLevel, autoQ: Quality, reducedMotion: boolean): Quality {
  if (reducedMotion) return 'low'
  return level === 'auto' ? autoQ : level
}
/** 한 번에 새로 낼 수: 작은 축하는 상한의 60%, 큰 축하는 상한까지. 이미 화면에 있는 것까지 합쳐 상한을 넘지 않음 */
export function spawnCount(q: Quality, big: boolean, alive: number) {
  const want = big ? CAP[q] : Math.round(CAP[q] * 0.6)
  return Math.max(0, Math.min(want, CAP[q] - alive))
}
export const lower = (q: Quality): Quality => (q === 'high' ? 'mid' : 'low')

/** 자동 품질 조절: 이펙트 한 번의 평균 프레임 간격·길이를 받아 느린 시간을 모음 */
export function judgeRun(state: { slowMs: number; q: Quality }, avgFrameMs: number, runMs: number): { slowMs: number; q: Quality; changed: boolean } {
  if (avgFrameMs > SLOW_FRAME_MS) {
    const slowMs = state.slowMs + runMs
    if (slowMs > SLOW_BUDGET_MS && state.q !== 'low') return { slowMs: 0, q: lower(state.q), changed: true }
    return { slowMs, q: state.q, changed: false }
  }
  return { slowMs: Math.max(0, state.slowMs - runMs / 2), q: state.q, changed: false }
}

export type Sprite = 'rect' | 'star' | 'heart' | 'ring' | 'twinkle' | 'drop' | 'dot' | 'petal' | 'leaf' | 'streamer' | 'coin' | 'orb' | 'flake'
export type P = {
  x: number; y: number; vx: number; vy: number // 픽셀, 픽셀/초
  g: number // 중력 (픽셀/초²)
  drag: number // 1초에 남는 속도 비율
  rot: number; vr: number
  s: number; s1: number // 크기 (배율), 끝날 때 s×s1
  flip: number; vf: number // 팔랑임 (세로 크기 cos)
  wob: number // 좌우 흔들림 세기
  age: number; life: number
  sprite: Sprite; color: number // COLORS 번호
}
export const COLORS = ['#FF6B8A', '#FFB443', '#FFE04D', '#5FD38A', '#4FB3FF', '#9B7BFF', '#FF8FD8']
export const SKY = ['#BFE6FF', '#D9F1FF', '#FFFFFF']

type Rnd = () => number
const R = (rnd: Rnd, a: number, b: number) => a + rnd() * (b - a)
const base = (o: Partial<P> & Pick<P, 'x' | 'y' | 'sprite'>, rnd: Rnd): P => ({
  vx: 0, vy: 0, g: 0, drag: 1, rot: R(rnd, 0, 6.28), vr: 0, s: 1, s1: 1, flip: 0, vf: 0, wob: 0, age: 0,
  life: R(rnd, 0.9, MAX_LIFE), color: Math.floor(rnd() * COLORS.length), ...o,
})

/** 파티클 만들기. W·H = 화면 크기(px), unit = 화면 크기에 맞춘 기준 길이 */
export function makeParticles(type: FxType, n: number, origin: { x: number; y: number }, W: number, H: number, big: boolean, rnd: Rnd = Math.random): P[] {
  const unit = Math.min(W, H) / 800
  const out: P[] = []
  const { x: ox, y: oy } = origin
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2
    switch (type) {
      case 'confetti': {
        if (big) {
          /* 양쪽 아래 모서리에서 색종이 대포 */
          const left = i % 2 === 0
          const ang = ((left ? -64 : -116) + R(rnd, -16, 16)) * (Math.PI / 180)
          const sp = R(rnd, 0.85, 1.25) * H * 1.15
          out.push(base({ x: left ? -10 : W + 10, y: H + 10, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: H * 1.5, drag: 0.35, vr: R(rnd, -6, 6), flip: rnd() * 6, vf: R(rnd, 6, 12), s: unit * R(rnd, 1.1, 1.6), sprite: (['rect', 'streamer', 'coin', 'rect'] as Sprite[])[i % 4] }, rnd))
        } else {
          const sp = R(rnd, 260, 520) * unit
          out.push(base({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 260 * unit, g: 900 * unit, drag: 0.3, vr: R(rnd, -6, 6), flip: rnd() * 6, vf: R(rnd, 6, 12), s: unit * R(rnd, 0.9, 1.3), sprite: (['rect', 'streamer', 'coin', 'rect'] as Sprite[])[i % 4] }, rnd))
        }
        break
      }
      case 'stars': {
        const sp = R(rnd, 180, 380) * unit
        out.push(base({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.15, vr: R(rnd, -2, 2), s: unit * R(rnd, 0.9, 1.5), s1: 0.4, sprite: i % 3 === 2 ? 'twinkle' : 'star', color: [1, 2, 2, 6][i % 4] }, rnd))
        break
      }
      case 'hearts':
        out.push(base({ x: ox + R(rnd, -60, 60) * unit, y: oy + R(rnd, -10, 30) * unit, vx: R(rnd, -50, 50) * unit, vy: R(rnd, -260, -160) * unit, drag: 0.6, wob: 30 * unit, rot: 0, s: unit * R(rnd, 0.8, 1.3), s1: 1.1, sprite: 'heart', color: [0, 6, 0][i % 3] }, rnd))
        break
      case 'bubbles':
        out.push(base({ x: ox + R(rnd, -90, 90) * unit, y: oy + R(rnd, 0, 40) * unit, vy: R(rnd, -240, -140) * unit, wob: 40 * unit, rot: 0, s: unit * R(rnd, 0.6, 1.4), s1: 1.15, sprite: 'ring', color: 4 }, rnd))
        break
      case 'sparkle': {
        const d = R(rnd, 20, 130) * unit
        out.push(base({ x: ox + Math.cos(a) * d, y: oy + Math.sin(a) * d, vr: R(rnd, -1, 1), s: unit * R(rnd, 1.3, 2.1) * (i % 4 === 0 ? 1.3 : 1), sprite: i % 4 === 0 ? 'orb' : 'twinkle', color: [2, 1, 6][i % 3], life: R(rnd, 0.6, 1.0) }, rnd))
        break
      }
      case 'splash': {
        const ang = R(rnd, -2.6, -0.55)
        const sp = R(rnd, 220, 460) * unit
        out.push(base({ x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 1100 * unit, rot: 0, s: unit * R(rnd, 0.7, 1.2), s1: 0.6, sprite: 'drop', color: 4 }, rnd))
        break
      }
      case 'snow':
      case 'petals':
      case 'leaves': {
        const sprite: Sprite = type === 'snow' ? 'flake' : type === 'petals' ? 'petal' : 'leaf'
        out.push(base({ x: R(rnd, 0, W), y: R(rnd, -40, H * 0.25), vx: R(rnd, -30, 30) * unit, vy: R(rnd, 120, 220) * unit, wob: 40 * unit, vr: R(rnd, -2, 2), flip: rnd() * 6, vf: type === 'snow' ? 0 : R(rnd, 3, 6), s: unit * R(rnd, 0.8, 1.3), sprite, color: type === 'leaves' ? [1, 2][i % 2] : type === 'petals' ? 6 : 0 }, rnd))
        break
      }
    }
  }
  return out
}

/** 한 프레임 움직이기 (dt 초). 다 산 것은 false */
export function stepParticle(p: P, dt: number): boolean {
  p.age += dt
  if (p.age >= p.life) return false
  const k = Math.pow(p.drag, dt)
  p.vx *= k; p.vy *= k
  p.vy += p.g * dt
  p.x += p.vx * dt + (p.wob ? Math.sin(p.age * 6 + p.rot) * p.wob * dt : 0)
  p.y += p.vy * dt
  p.rot += p.vr * dt
  p.flip += p.vf * dt
  return true
}
export const alphaOf = (p: P) => Math.max(0, Math.min(1, (p.life - p.age) / 0.35, p.sprite === 'twinkle' || p.sprite === 'orb' ? Math.sin((p.age / p.life) * Math.PI) * 1.4 : 1))
/** 크기: s 에서 s×s1 로 바뀜. 반짝이는 커졌다 작아짐 */
export function scaleOf(p: P) {
  const t = Math.min(1, p.age / p.life)
  const k = p.s * (1 + (p.s1 - 1) * t)
  return p.sprite === 'twinkle' || p.sprite === 'orb' ? k * (0.3 + 0.7 * Math.sin(t * Math.PI)) : k
}
