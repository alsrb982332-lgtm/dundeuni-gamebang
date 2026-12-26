import type { ClayScene, Layer } from './clayScene'

/* 24차: 형 방 그림 퍼즐 새 그림 (id 는 예전 그림과 같게 — 아이들 별 기록이 그대로 이어짐)
   사자는 Fluent 3D 에 얼굴 그림만 있어서 빼고 「아기 공룡」(pic-dino)으로 바꿈 — 예전 pic-lion 기록은 지우지 않음 */
export const CLAY_PICTURES: Record<string, ClayScene> = {
  'pic-spring': {
    bg: 'spring',
    layers: [
      { e: '☁️', x: 0.17, y: 0.25, h: 0.16, shadow: false },
      { e: '☀️', x: 0.86, y: 0.3, h: 0.22, shadow: false },
      { e: '🌳', x: 0.1, y: 0.74, h: 0.4 },
      { e: '🌳', x: 0.92, y: 0.7, h: 0.3 },
      { e: '🦋', x: 0.7, y: 0.4, h: 0.13, shadow: false, tilt: -10 },
      { e: '🐝', x: 0.3, y: 0.42, h: 0.1, shadow: false },
      { friend: 'rabbit', mood: 'joy', x: 0.5, y: 0.93, h: 0.66 },
      { e: '🌷', x: 0.24, y: 0.97, h: 0.2 },
      { e: '🌼', x: 0.77, y: 0.97, h: 0.17 },
      { e: '🌸', x: 0.92, y: 0.98, h: 0.14 },
      { e: '🌷', x: 0.06, y: 0.99, h: 0.15 },
    ],
  },
  'pic-elephant': {
    bg: 'mountain',
    layers: [
      { e: '☁️', x: 0.5, y: 0.2, h: 0.14, shadow: false },
      { e: '🏔️', x: 0.2, y: 0.89, h: 0.56, far: true },
      { e: '🏔️', x: 0.8, y: 0.87, h: 0.44, far: true },
      { e: '🐦', x: 0.78, y: 0.26, h: 0.12, shadow: false, flip: true },
      { e: '🌳', x: 0.93, y: 0.86, h: 0.34 },
      { e: '🐘', x: 0.47, y: 0.95, h: 0.56 },
      { friend: 'chick', mood: 'joy', x: 0.14, y: 0.97, h: 0.26 },
      { e: '🌼', x: 0.75, y: 0.98, h: 0.12 },
    ],
  },
  'pic-giraffe': {
    bg: 'sunset',
    layers: [
      { e: '☁️', x: 0.2, y: 0.22, h: 0.13, shadow: false },
      { e: '🐦', x: 0.85, y: 0.24, h: 0.11, shadow: false, flip: true },
      { e: '🌳', x: 0.88, y: 0.8, h: 0.44, far: true },
      { e: '🦒', x: 0.52, y: 0.95, h: 0.72 },
      { e: '🦓', x: 0.17, y: 0.96, h: 0.34 },
      { e: '🌼', x: 0.82, y: 0.98, h: 0.13 },
    ],
  },
  'pic-duck': {
    bg: 'pond',
    layers: [
      { e: '☁️', x: 0.2, y: 0.2, h: 0.14, shadow: false },
      { e: '☀️', x: 0.86, y: 0.28, h: 0.2, shadow: false },
      { e: '🌳', x: 0.88, y: 0.66, h: 0.34, far: true },
      { e: '🌳', x: 0.08, y: 0.64, h: 0.28, far: true },
      { e: '🦆', x: 0.5, y: 0.88, h: 0.44, shadow: false },
      { friend: 'chick', mood: 'joy', x: 0.13, y: 0.98, h: 0.3 },
      { e: '🐸', x: 0.76, y: 0.9, h: 0.11, shadow: false },
      { e: '🌷', x: 0.9, y: 0.99, h: 0.17 },
    ],
  },
  'pic-fish': {
    bg: 'under',
    layers: [
      { e: '🐳', x: 0.2, y: 0.42, h: 0.28, shadow: false },
      { e: '🐟', x: 0.8, y: 0.38, h: 0.2, shadow: false, flip: true },
      { e: '🐠', x: 0.5, y: 0.78, h: 0.44, shadow: false },
      { e: '🐙', x: 0.85, y: 0.97, h: 0.26, shadow: false },
      { e: '🐚', x: 0.15, y: 0.97, h: 0.14, shadow: false },
      { e: '🦀', x: 0.32, y: 0.99, h: 0.12, shadow: false },
    ],
  },
  'pic-summer': {
    bg: 'beach',
    layers: [
      { e: '☀️', x: 0.87, y: 0.24, h: 0.2, shadow: false },
      { e: '☁️', x: 0.4, y: 0.18, h: 0.13, shadow: false },
      { e: '⛵', x: 0.8, y: 0.66, h: 0.24, shadow: false },
      { e: '⛱️', x: 0.17, y: 0.97, h: 0.5 },
      { dun: 'cheer', x: 0.52, y: 0.97, h: 0.6 },
      { e: '🐚', x: 0.8, y: 0.98, h: 0.11 },
      { e: '🦀', x: 0.92, y: 0.97, h: 0.12 },
    ],
  },
  'pic-autumn': {
    bg: 'autumn',
    layers: [
      { e: '☁️', x: 0.5, y: 0.18, h: 0.12, shadow: false },
      { e: '🍁', x: 0.27, y: 0.3, h: 0.1, shadow: false, tilt: -20 },
      { e: '🍁', x: 0.74, y: 0.22, h: 0.08, shadow: false, tilt: 25 },
      { e: '🍂', x: 0.88, y: 0.42, h: 0.09, shadow: false, tilt: 10 },
      { e: '🌳', x: 0.1, y: 0.78, h: 0.44, far: true },
      { friend: 'bear', mood: 'cheer', x: 0.5, y: 0.96, h: 0.62 },
      { e: '🐿️', x: 0.82, y: 0.96, h: 0.28 },
      { e: '🍄', x: 0.2, y: 0.98, h: 0.16 },
      { e: '🍂', x: 0.65, y: 0.99, h: 0.09 },
    ],
  },
  'pic-winter': {
    bg: 'snow',
    layers: [
      { e: '❄️', x: 0.22, y: 0.28, h: 0.1, shadow: false },
      { e: '❄️', x: 0.7, y: 0.18, h: 0.08, shadow: false },
      { e: '☁️', x: 0.88, y: 0.24, h: 0.13, shadow: false },
      { e: '🌲', x: 0.9, y: 0.76, h: 0.36, far: true },
      { e: '⛄', x: 0.48, y: 0.95, h: 0.62 },
      { friend: 'chick', mood: 'joy', x: 0.15, y: 0.97, h: 0.3 },
      { e: '🐧', x: 0.8, y: 0.97, h: 0.3 },
    ],
  },
  'pic-train': {
    bg: 'meadow',
    layers: [
      { e: '☀️', x: 0.86, y: 0.26, h: 0.2, shadow: false },
      { e: '☁️', x: 0.45, y: 0.2, h: 0.14, shadow: false },
      { e: '🎈', x: 0.12, y: 0.52, h: 0.26, shadow: false, tilt: -8 },
      { e: '🌳', x: 0.9, y: 0.74, h: 0.32, far: true },
      { e: '🚃', x: 0.74, y: 0.9, h: 0.34 },
      { e: '🚂', x: 0.42, y: 0.92, h: 0.42 },
      { dun: 'wave', x: 0.12, y: 0.98, h: 0.34 },
      { e: '🌼', x: 0.92, y: 0.99, h: 0.12 },
    ],
  },
  'pic-dino': {
    bg: 'volcano',
    layers: [
      { e: '☁️', x: 0.33, y: 0.2, h: 0.13, shadow: false },
      { e: '🌋', x: 0.82, y: 0.79, h: 0.46, far: true },
      { e: '🌴', x: 0.09, y: 0.8, h: 0.5 },
      { dino: 50, face: 'happy', x: 0.46, y: 0.95, h: 0.62 },
      { egg: 'yellow', x: 0.84, y: 0.97, h: 0.22, tilt: 8 },
      { egg: 'green', x: 0.93, y: 0.98, h: 0.17, tilt: -10 },
      { e: '🌿', x: 0.22, y: 0.99, h: 0.12 },
    ],
  },
}

/* 동생 방 아기 퍼즐 (4:3, 2~5조각) — 주인공 하나를 아주 크게 + 귀퉁이 소품 2~3개 (id 는 예전과 같게) */
const sunny = (e: string): Layer[] => [{ e: '☀️', x: 0.85, y: 0.3, h: 0.22, shadow: false }, { e: '☁️', x: 0.17, y: 0.24, h: 0.15, shadow: false }, { e, x: 0.87, y: 0.98, h: 0.18 }]
export const BABY_SCENES: Record<string, ClayScene> = {
  'bp-dun': { bg: 'beach', layers: [{ e: '☀️', x: 0.85, y: 0.26, h: 0.22, shadow: false }, { e: '⛱️', x: 0.13, y: 0.97, h: 0.46 }, { dun: 'hooray', x: 0.52, y: 0.97, h: 0.76 }, { e: '🐚', x: 0.88, y: 0.98, h: 0.13 }] },
  'bp-bear': { bg: 'meadow', layers: [...sunny('🌼'), { e: '🌳', x: 0.12, y: 0.82, h: 0.42 }, { friend: 'bear', mood: 'joy', x: 0.52, y: 0.95, h: 0.74 }] },
  'bp-rabbit': { bg: 'spring', layers: [...sunny('🌷'), { e: '🦋', x: 0.2, y: 0.55, h: 0.13, shadow: false }, { friend: 'rabbit', mood: 'joy', x: 0.5, y: 0.95, h: 0.76 }] },
  'bp-chick': { bg: 'meadow', layers: [...sunny('🌼'), { e: '🥚', x: 0.15, y: 0.97, h: 0.2 }, { friend: 'chick', mood: 'joy', x: 0.52, y: 0.95, h: 0.66 }] },
  'bp-trex': { bg: 'volcano', layers: [{ e: '☁️', x: 0.2, y: 0.22, h: 0.14, shadow: false }, { e: '🌋', x: 0.88, y: 0.8, h: 0.34, far: true }, { dino: 50, face: 'happy', x: 0.42, y: 0.96, h: 0.6 }, { egg: 'yellow', x: 0.87, y: 0.98, h: 0.2 }] },
  'bp-brachio': { bg: 'meadow', layers: [{ e: '☀️', x: 0.86, y: 0.26, h: 0.2, shadow: false }, { e: '🌴', x: 0.1, y: 0.86, h: 0.56 }, { dino: 26, face: 'happy', x: 0.55, y: 0.96, h: 0.7 }, { egg: 'green', x: 0.88, y: 0.98, h: 0.18 }] },
  'bp-tricera': { bg: 'spring', layers: [{ e: '☁️', x: 0.8, y: 0.24, h: 0.15, shadow: false }, { e: '🌳', x: 0.12, y: 0.78, h: 0.36, far: true }, { dino: 71, face: 'happy', x: 0.5, y: 0.96, h: 0.58 }, { e: '🌷', x: 0.88, y: 0.98, h: 0.17 }] },
  'bp-dog': { bg: 'meadow', layers: [...sunny('⚽'), { e: '🏠', x: 0.15, y: 0.76, h: 0.36, far: true }, { e: '🐕', x: 0.5, y: 0.95, h: 0.62 }] },
  'bp-cat': { bg: 'spring', layers: [...sunny('🧶'), { e: '🌳', x: 0.12, y: 0.8, h: 0.38, far: true }, { e: '🐈', x: 0.5, y: 0.95, h: 0.62 }] },
  'bp-lion': { bg: 'sunset', layers: [{ e: '☀️', x: 0.85, y: 0.28, h: 0.22, shadow: false }, { e: '🌳', x: 0.12, y: 0.78, h: 0.4, far: true }, { e: '🦁', x: 0.5, y: 0.9, h: 0.62 }, { e: '🌿', x: 0.36, y: 1.0, h: 0.2 }, { e: '🌿', x: 0.64, y: 1.0, h: 0.2, flip: true }, { e: '🌼', x: 0.88, y: 0.99, h: 0.15 }] },
  'bp-elephant': { bg: 'mountain', layers: [{ e: '☁️', x: 0.18, y: 0.22, h: 0.15, shadow: false }, { e: '🏔️', x: 0.82, y: 0.91, h: 0.5, far: true }, { e: '🐘', x: 0.48, y: 0.96, h: 0.62 }, { e: '🌼', x: 0.88, y: 0.99, h: 0.14 }] },
  'bp-fish': { bg: 'under', layers: [{ e: '🐟', x: 0.18, y: 0.34, h: 0.2, shadow: false }, { e: '🐠', x: 0.52, y: 0.8, h: 0.56, shadow: false }, { e: '🐚', x: 0.15, y: 0.98, h: 0.16, shadow: false }, { e: '🐙', x: 0.86, y: 0.98, h: 0.24, shadow: false }] },
}
