import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import type { Expr } from './logic'

/* 19차 E-7: 얼굴 인식 (MediaPipe Face Landmarker) — 태블릿 안에서만 동작, 인터넷 전송 없음
   엔진(wasm)·모델은 앱 안 파일(/mediapipe · /models)을 매직미러를 처음 열 때 받아 저장 → 그 뒤엔 비행기 모드에서도
   얼굴 점·표정 값은 그 프레임 그림에만 쓰고 바로 버림 (저장하지 않음) */

let lm: Promise<FaceLandmarker> | null = null
export function loadLandmarker(): Promise<FaceLandmarker> {
  if (lm) return lm
  lm = (async () => {
    const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision')
    const base = import.meta.env.BASE_URL
    const files = await FilesetResolver.forVisionTasks(base + 'mediapipe')
    const opts = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath: base + 'models/face_landmarker.task', delegate },
      runningMode: 'VIDEO' as const, numFaces: 2, outputFaceBlendshapes: true,
    })
    try { return await FaceLandmarker.createFromOptions(files, opts('GPU')) } catch { return FaceLandmarker.createFromOptions(files, opts('CPU')) }
  })()
  lm.catch(() => { lm = null })
  return lm
}

export type P = { x: number; y: number }
/** 화면(캔버스 픽셀)에 맞춘 얼굴 정보 — 이 프레임에만 씀 */
export type FaceInfo = { c: P; w: number; h: number; roll: number; top: P; chin: P; eyeL: P; eyeR: P; nose: P; mouth: P; mouthW: number; cheekL: P; cheekR: P; expr: Expr }

/** 영상 좌표(0~1) → 캔버스 픽셀: 거울처럼 좌우 반전 + 화면을 꽉 채우게 잘라 냄(cover) */
export function mapper(vw: number, vh: number, cw: number, ch: number) {
  const va = vw / vh, ca = cw / ch
  const kx = ca > va ? 1 : ca / va, ky = ca > va ? va / ca : 1
  return { kx, ky, to: (p: { x: number; y: number }): P => ({ x: (0.5 + (1 - p.x - 0.5) / kx) * cw, y: (0.5 + (p.y - 0.5) / ky) * ch }) }
}

const bs = (cats: { categoryName: string; score: number }[] | undefined, n: string) => cats?.find((c) => c.categoryName === n)?.score ?? 0

export function faceInfo(lms: { x: number; y: number }[], cats: { categoryName: string; score: number }[] | undefined, to: (p: P) => P): FaceInfo {
  const at = (i: number) => to(lms[i])
  const cheekR = at(234), cheekL = at(454), top = at(10), chin = at(152)
  const eyeR = at(33), eyeL = at(263), nose = at(1), up = at(13), lo = at(14), mL = at(61), mR = at(291)
  const w = Math.hypot(cheekL.x - cheekR.x, cheekL.y - cheekR.y)
  const h = Math.hypot(chin.x - top.x, chin.y - top.y)
  /* 거울이라 왼쪽·오른쪽이 바뀜 → 기울기는 화면 기준 */
  const a = eyeL.x < eyeR.x ? [eyeL, eyeR] : [eyeR, eyeL]
  const roll = Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x)
  return {
    c: { x: (top.x + chin.x) / 2, y: (top.y + chin.y) / 2 }, w, h, roll, top, chin, eyeL: a[0], eyeR: a[1], nose,
    mouth: { x: (up.x + lo.x) / 2, y: (up.y + lo.y) / 2 }, mouthW: Math.hypot(mL.x - mR.x, mL.y - mR.y),
    cheekL: cheekR.x < cheekL.x ? cheekR : cheekL, cheekR: cheekR.x < cheekL.x ? cheekL : cheekR,
    expr: {
      jawOpen: bs(cats, 'jawOpen'),
      smile: (bs(cats, 'mouthSmileLeft') + bs(cats, 'mouthSmileRight')) / 2,
      blink: Math.min(bs(cats, 'eyeBlinkLeft'), bs(cats, 'eyeBlinkRight')),
      cheekPuff: bs(cats, 'cheekPuff'),
      browUp: bs(cats, 'browInnerUp'),
    },
  }
}

/** 부드럽게 따라가기 (덜덜 떨리지 않게) */
export function smooth(prev: FaceInfo | undefined, next: FaceInfo, k = 0.45): FaceInfo {
  if (!prev) return next
  const L = (a: number, b: number) => a + (b - a) * k
  const LP = (a: P, b: P): P => ({ x: L(a.x, b.x), y: L(a.y, b.y) })
  return {
    ...next, c: LP(prev.c, next.c), w: L(prev.w, next.w), h: L(prev.h, next.h), roll: L(prev.roll, next.roll), top: LP(prev.top, next.top),
    chin: LP(prev.chin, next.chin), eyeL: LP(prev.eyeL, next.eyeL), eyeR: LP(prev.eyeR, next.eyeR), nose: LP(prev.nose, next.nose),
    mouth: LP(prev.mouth, next.mouth), mouthW: L(prev.mouthW, next.mouthW), cheekL: LP(prev.cheekL, next.cheekL), cheekR: LP(prev.cheekR, next.cheekR),
  }
}

/** 느린 태블릿(가면 고정 모드)·종이 거울용 가짜 얼굴: 화면 한가운데(또는 손가락으로 옮긴 곳) */
export function fixedFace(cw: number, ch: number, at?: P): FaceInfo {
  const w = Math.min(cw, ch) * 0.42, h = w * 1.25
  const c = at ?? { x: cw / 2, y: ch * 0.46 }
  const p = (dx: number, dy: number): P => ({ x: c.x + dx * w, y: c.y + dy * h })
  return {
    c, w, h, roll: 0, top: p(0, -0.5), chin: p(0, 0.5), eyeL: p(-0.2, -0.08), eyeR: p(0.2, -0.08), nose: p(0, 0.08), mouth: p(0, 0.24), mouthW: w * 0.36,
    cheekL: p(-0.5, 0.05), cheekR: p(0.5, 0.05), expr: { jawOpen: 0, smile: 0, blink: 0, cheekPuff: 0, browUp: 0 },
  }
}
