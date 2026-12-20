/* 19차 E: 매직미러 규칙 (화면·카메라 없이 시험할 수 있는 것만)
   - 효과 목록 · 표정 마법 판정(문턱값, 올라가는 순간만) · 사진 30장 정리 · 느린 태블릿 판단
   - 얼굴 특징(점 좌표·표정 값)은 그리는 데만 쓰고 저장하지 않음 (이 파일에도 저장 코드 없음) */

export type Group = 'animal' | 'dino' | 'friend' | 'warp' | 'color'
export type EffectId =
  | 'bunny' | 'bear' | 'cat' | 'puppy' | 'lion' | 'chick'
  | 'dinohat' | 'spikes' | 'egg'
  | 'crown' | 'helmet' | 'pirate' | 'chef' | 'glasses' | 'mustache' | 'buddy'
  | 'bulge' | 'pinch' | 'tall' | 'wave' | 'flip'
  | 'comic' | 'crayon' | 'rainbow' | 'sea' | 'snow'
export type Effect = { id: EffectId; group: Group; pic: string; name: string; line: string; sound?: string; cry?: string }

export const GROUPS: { id: Group; pic: string; name: string }[] = [
  { id: 'animal', pic: '🐰', name: '동물 변신' },
  { id: 'dino', pic: '🦖', name: '공룡 변신' },
  { id: 'friend', pic: '👑', name: '든든이 친구' },
  { id: 'warp', pic: '🔮', name: '요술 거울' },
  { id: 'color', pic: '🎨', name: '색깔 마법' },
]

export const EFFECTS: Effect[] = [
  { id: 'bunny', group: 'animal', pic: '🐰', name: '토끼 귀', line: '우와, 토끼가 됐다! 입을 벌려 봐!', sound: '깡총깡총!' },
  { id: 'bear', group: 'animal', pic: '🐻', name: '곰 귀', line: '곰돌이가 됐네! 입을 벌려 봐!', sound: '크앙~!' },
  { id: 'cat', group: 'animal', pic: '🐱', name: '고양이 수염', line: '야옹이가 됐다! 입을 벌려 봐!', cry: 'cat' },
  { id: 'puppy', group: 'animal', pic: '🐶', name: '강아지 코', line: '멍멍이가 됐다! 입을 벌려 봐!', cry: 'dog' },
  { id: 'lion', group: 'animal', pic: '🦁', name: '사자 갈기', line: '멋진 사자다! 입을 벌려 봐!', cry: 'lion' },
  { id: 'chick', group: 'animal', pic: '🐥', name: '병아리 부리', line: '삐약삐약 병아리! 입을 벌려 봐!', sound: '삐약삐약!' },
  { id: 'dinohat', group: 'dino', pic: '🦖', name: '공룡 모자', line: '공룡이 됐다! 입을 크게 벌려 봐!', cry: 'trex' },
  { id: 'spikes', group: 'dino', pic: '🦕', name: '공룡 등 뿔', line: '뾰족뾰족 공룡 뿔! 입을 크게 벌려 봐!', cry: 'trex' },
  { id: 'egg', group: 'dino', pic: '🥚', name: '알껍질 모자', line: '아기 공룡이 알에서 나왔어! 입을 벌려 봐!', cry: 'raptor' },
  { id: 'crown', group: 'friend', pic: '👑', name: '왕관', line: '반짝반짝 왕관! 웃어 봐!' },
  { id: 'helmet', group: 'friend', pic: '🚀', name: '우주 헬멧', line: '우주 비행사 출발! 웃어 봐!' },
  { id: 'pirate', group: 'friend', pic: '🏴', name: '해적 모자', line: '용감한 해적이다! 웃어 봐!' },
  { id: 'chef', group: 'friend', pic: '🍳', name: '요리사 모자', line: '맛있는 요리사! 웃어 봐!' },
  { id: 'glasses', group: 'friend', pic: '👓', name: '안경', line: '똑똑한 안경! 눈을 깜빡여 봐!' },
  { id: 'mustache', group: 'friend', pic: '🧔', name: '콧수염', line: '멋쟁이 콧수염! 웃어 봐!' },
  { id: 'buddy', group: 'friend', pic: '💚', name: '든든이 친구', line: '든든이가 어깨에 앉았어! 웃어 봐!' },
  { id: 'bulge', group: 'warp', pic: '🎈', name: '볼록 거울', line: '얼굴이 빵빵해졌다!' },
  { id: 'pinch', group: 'warp', pic: '🍐', name: '오목 거울', line: '얼굴이 쏙 들어갔다!' },
  { id: 'tall', group: 'warp', pic: '🦒', name: '길쭉 거울', line: '기린처럼 길쭉해졌다!' },
  { id: 'wave', group: 'warp', pic: '🌊', name: '물결 거울', line: '고개를 좌우로 흔들어 봐!' },
  { id: 'flip', group: 'warp', pic: '🙃', name: '거꾸로 거울', line: '어? 거꾸로 됐다!' },
  { id: 'comic', group: 'color', pic: '💥', name: '만화책', line: '만화책 주인공이 됐다!' },
  { id: 'crayon', group: 'color', pic: '🖍️', name: '크레파스', line: '크레파스 그림이 됐다!' },
  { id: 'rainbow', group: 'color', pic: '🌈', name: '무지개', line: '무지개 색깔 마법!' },
  { id: 'sea', group: 'color', pic: '🐠', name: '바닷속', line: '바닷속에 들어왔어!' },
  { id: 'snow', group: 'color', pic: '❄️', name: '눈 오는 밤', line: '하얀 눈이 내려요!' },
]
export const effect = (id: EffectId) => EFFECTS.find((e) => e.id === id)!
/** 아기 매직미러: 동물 가면 6개 (토끼·곰·강아지·고양이·병아리·아기 공룡) */
export const BABY_EFFECTS: EffectId[] = ['bunny', 'bear', 'puppy', 'cat', 'chick', 'egg']
/** 셰이더 모드 번호 (0 = 그대로) */
export const SHADER_MODE: Partial<Record<EffectId, number>> = { bulge: 1, pinch: 2, tall: 3, wave: 4, flip: 5, comic: 6, crayon: 7, rainbow: 8, sea: 9, snow: 10 }

/* ---------- 표정 → 마법 (MediaPipe 표정 값 0~1) ---------- */
export type Expr = { jawOpen: number; smile: number; blink: number; cheekPuff: number; browUp: number }
export const TH = { mouth: 0.42, bigMouth: 0.6, smile: 0.55, blink: 0.55, puff: 0.45, brow: 0.55 }
export type Magic = 'mouth' | 'bigMouth' | 'smile' | 'blink' | 'puff' | 'brow'
const valOf = (e: Expr, m: Magic) => (m === 'mouth' || m === 'bigMouth' ? e.jawOpen : m === 'smile' ? e.smile : m === 'blink' ? e.blink : m === 'puff' ? e.cheekPuff : e.browUp)
/** 올라가는 순간만 마법 (계속 입을 벌리고 있어도 한 번) — 내려갈 때는 문턱의 70% 아래로 */
export function magicEdges(prev: Record<Magic, boolean>, e: Expr): { now: Record<Magic, boolean>; fired: Magic[] } {
  const now = { ...prev }, fired: Magic[] = []
  for (const m of Object.keys(TH) as Magic[]) {
    const v = valOf(e, m), th = TH[m]
    if (!prev[m] && v >= th) { now[m] = true; fired.push(m) }
    else if (prev[m] && v < th * 0.7) now[m] = false
  }
  return { now, fired }
}
export const NO_MAGIC: Record<Magic, boolean> = { mouth: false, bigMouth: false, smile: false, blink: false, puff: false, brow: false }

/* ---------- 표정 마법사 미션 (형 방) — 마음 날씨와 같은 감정 낱말 ---------- */
export type Mission = { id: string; ask: string; magic: Magic; praise: string }
export const MISSIONS: Mission[] = [
  { id: 'happy', ask: '기쁜 얼굴 해 볼까? 활짝 웃어 봐!', magic: 'smile', praise: '와, 기뻐요! 정말 환한 웃음이다!' },
  { id: 'surprise', ask: '깜짝 놀란 얼굴! 놀라요!', magic: 'bigMouth', praise: '우와, 깜짝 놀랐구나!' },
  { id: 'ah', ask: '입을 아~ 크게!', magic: 'mouth', praise: '아~ 최고야!' },
  { id: 'blink', ask: '눈을 깜빡깜빡 해 볼까?', magic: 'blink', praise: '깜빡깜빡, 별이 반짝!' },
  { id: 'puff', ask: '볼에 바람을 빵빵 넣어 봐!', magic: 'puff', praise: '풍선처럼 빵빵!' },
]
export const MISSION_WAIT_MS = 5000 /* 못 해도 5초 뒤 「멋진 얼굴이다!」 하고 넘어감 */

/* ---------- 사진첩: 방마다 최대 30장, 넘으면 오래된 것부터 ---------- */
export const PHOTO_MAX = 30
export function prunePhotos<T extends { id: string; at: number }>(list: T[], max = PHOTO_MAX): { keep: T[]; drop: T[] } {
  const sorted = [...list].sort((a, b) => b.at - a.at)
  return { keep: sorted.slice(0, max), drop: sorted.slice(max) }
}

/* ---------- 느린 태블릿: 얼굴 인식이 10fps 미만이면 가면 고정 모드 ---------- */
export const SLOW_FPS = 10
export function detectMode(samples: number[], minSamples = 8): 'track' | 'fixed' | 'measuring' {
  if (samples.length < minSamples) return 'measuring'
  const ms = samples.slice(-minSamples).reduce((a, b) => a + b, 0) / minSamples
  return 1000 / ms < SLOW_FPS ? 'fixed' : 'track'
}

/** 많이 쓴 효과가 앞으로 (같으면 원래 순서) */
export function sortByUse(ids: EffectId[], uses: Partial<Record<EffectId, number>>) {
  return [...ids].sort((a, b) => (uses[b] ?? 0) - (uses[a] ?? 0) || ids.indexOf(a) - ids.indexOf(b))
}

/** 카메라를 쓸 수 없을 때 (권한 거부·카메라 없음·지원 안 함) → 종이 거울 */
export function cameraFallback(err: unknown): 'paper' {
  void err
  return 'paper'
}
export const cameraErrorKind = (err: unknown): 'denied' | 'nocamera' | 'other' => {
  const n = (err as { name?: string } | null)?.name ?? ''
  return n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nocamera' : 'other'
}
