import MAP from './motion-map.json'

/* 15차 B: 동작 표 (그림은 그리지 않음 — public/art/clay/motion 의 칸을 몇 번째부터 얼마나 보여 줄지만)
   시간·칸 순서는 「15_동작예시.html」 을 그대로 옮김
   칸: 공룡 0 기본 1 눈 감기 2 말하기 3 포효 4 활짝 5 울기 6·7 걷기(날개·지느러미)
       든든이·친구·마음이 0 기본 1 눈 감기 2 말하기 3 놀람 4 만세 5 울기 6 손 흔들기 7 반대 손 / 든든이만 8 가리키기 9 가리키며 말하기 10·11 손뼉 */
export type FriendWho = 'dundun' | 'bear' | 'rabbit' | 'chick' | 'monster' | 'maeumi'
export type Who = FriendWho | `dino:${number}`
export const FRIENDS: FriendWho[] = ['dundun', 'bear', 'rabbit', 'chick', 'monster', 'maeumi']

export type SheetInfo = { w: number; h: number; n: number; b: number[] }
const SHEETS = MAP as Record<string, SheetInfo>
export const dinoNo = (who: Who) => (who.startsWith('dino:') ? Number(who.slice(5)) : 0)
export const sheetKey = (who: Who) => (who === 'dundun' ? 'dundun' : who.startsWith('dino:') ? 'dino/' + String(dinoNo(who)).padStart(3, '0') : 'friends/' + who)
export const sheetOf = (who: Who): SheetInfo | undefined => SHEETS[sheetKey(who)]
/** 기본 자세의 가로 ÷ 세로 (자리를 그림 모양대로 잡을 때) */
export const aspectOf = (who: Who) => { const s = sheetOf(who); return s ? (s.w * (s.b[2] - s.b[0])) / (s.h * (s.b[3] - s.b[1])) : 1 }
export const ALL_WHO: Who[] = Object.keys(SHEETS).map((k) => (k === 'dundun' ? 'dundun' : k.startsWith('dino/') ? (`dino:${Number(k.slice(5))}` as Who) : (k.slice(8) as Who)))

export type Act = 'blink' | 'talk' | 'roar' | 'surprise' | 'laugh' | 'cry' | 'eat' | 'no' | 'tilt' | 'nod' | 'walk' | 'wave' | 'flap' | 'swim' | 'point' | 'clap' | 'smile' | 'call' | 'cheer' | 'pass'
/** [칸, 보여 주는 시간(ms)] */
export type Frame = [number, number]
export type MoveName = 'hop' | 'bounce' | 'roar' | 'sob' | 'no' | 'tilt' | 'nod' | 'chew' | 'fly' | 'swim'
export type Move = { f: Frame[]; move?: { k: MoveName; ms: number; n?: number } }

const rep = (a: Frame[], n: number): Frame[] => Array.from({ length: n }, () => a).flat()
export const TALK: Frame[] = [[2, 120], [0, 90], [2, 160], [0, 70]]
export const POINT_TALK: Frame[] = [[9, 150], [8, 110]]

const COMMON: Partial<Record<Act, Move>> = {
  blink: { f: [[1, 110]] },
  talk: { f: rep(TALK, 3) },
  laugh: { f: rep([[4, 500]], 2), move: { k: 'bounce', ms: 520, n: 2 } },
  smile: { f: [[4, 900]] },
  cry: { f: [[5, 1300]], move: { k: 'sob', ms: 430, n: 3 } },
  eat: { f: rep([[2, 130], [0, 130]], 4), move: { k: 'chew', ms: 260, n: 4 } },
  no: { f: [[0, 250], [1, 300], [0, 200]], move: { k: 'no', ms: 700 } },
  tilt: { f: [[0, 600]], move: { k: 'tilt', ms: 600 } },
  nod: { f: [[0, 500]], move: { k: 'nod', ms: 500 } },
  call: { f: [[2, 260], [0, 120], [2, 260], [0, 60]], move: { k: 'hop', ms: 600 } },
}
const DINO: Partial<Record<Act, Move>> = {
  roar: { f: [[0, 120], [3, 980]], move: { k: 'roar', ms: 1100 } },
  surprise: { f: [[2, 700]], move: { k: 'hop', ms: 600 } },
  walk: { f: rep([[0, 130], [6, 130], [7, 130], [6, 130]], 3) },
  flap: { f: rep([[0, 110], [6, 90], [7, 110], [6, 90]], 4), move: { k: 'fly', ms: 1600 } },
  swim: { f: rep([[0, 130], [6, 130], [7, 130], [6, 130]], 3), move: { k: 'swim', ms: 1560 } },
  wave: { f: [[4, 700]], move: { k: 'hop', ms: 600 } },
  clap: { f: rep([[4, 500]], 2), move: { k: 'bounce', ms: 520, n: 2 } },
  cheer: { f: [[4, 1000]], move: { k: 'hop', ms: 600 } },
  /* 깜짝 손님이 지나가는 동안 (guest.ts) */
  pass: { f: rep([[0, 120], [6, 110], [7, 120], [6, 110]], 13) },
}
const FRIEND: Partial<Record<Act, Move>> = {
  roar: { f: [[0, 120], [3, 980]], move: { k: 'roar', ms: 1100 } },
  surprise: { f: [[3, 700]], move: { k: 'hop', ms: 600 } },
  wave: { f: rep([[6, 190], [0, 170]], 3) },
  walk: { f: rep([[6, 170], [0, 130], [7, 170], [0, 130]], 3), move: { k: 'chew', ms: 300, n: 6 } },
  clap: { f: rep([[4, 260], [0, 140]], 3) },
  cheer: { f: [[4, 1000]], move: { k: 'hop', ms: 600 } },
}
const DUNDUN: Partial<Record<Act, Move>> = {
  point: { f: rep([[9, 150], [8, 110]], 4) },
  clap: { f: rep([[11, 120], [10, 140]], 5) },
}
/** 이 캐릭터의 동작 (없으면 undefined — 부르면 아무 일도 안 함) */
export function moveOf(who: Who, act: Act): Move | undefined {
  if (who.startsWith('dino:')) return DINO[act] ?? COMMON[act]
  return (who === 'dundun' ? DUNDUN[act] : undefined) ?? FRIEND[act] ?? COMMON[act]
}
export const actsOf = (who: Who): Act[] =>
  (['blink', 'talk', 'roar', 'surprise', 'laugh', 'cry', 'eat', 'no', 'tilt', 'nod', 'walk', 'wave', 'flap', 'swim', 'point', 'clap', 'smile', 'call', 'cheer'] as Act[]).filter((a) => {
    if (a === 'roar') return !FRIENDS.includes(who as FriendWho)
    if (a === 'flap') return habitat(who) === 'sky'
    if (a === 'swim') return habitat(who) === 'sea'
    return !!moveOf(who, a)
  })
export const lengthOf = (m: Move) => m.f.reduce((a, [, ms]) => a + ms, 0)
/** 한 화면에 동시에 2개까지만 하는 큰 동작 */
export const BIG_ACTS: Act[] = ['roar', 'laugh', 'cry', 'walk', 'flap', 'swim']

/* ---------- 몸 움직임 (transform 만, 발끝 기준) ---------- */
export const KEYFRAMES: Record<MoveName, Keyframe[]> = {
  hop: [{ transform: 'none' }, { transform: 'scale(1.06,.92)', offset: 0.15 }, { transform: 'translateY(-13%) scale(.97,1.04)', offset: 0.45 }, { transform: 'scale(1.05,.94)', offset: 0.75 }, { transform: 'none' }],
  bounce: [{ transform: 'none' }, { transform: 'translateY(-6%) rotate(-3deg)', offset: 0.25 }, { transform: 'scale(1.04,.95)', offset: 0.5 }, { transform: 'translateY(-6%) rotate(3deg)', offset: 0.75 }, { transform: 'none' }],
  roar: [
    { transform: 'scale(1.05,.92)' }, { transform: 'scale(1.12) rotate(-4deg)', offset: 0.18 },
    ...[0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((o, i) => ({ transform: `scale(1.12) rotate(-4deg) translateX(${i % 2 ? -1.2 : 1.2}%)`, offset: o })),
    { transform: 'none' },
  ],
  sob: [{ transform: 'none' }, { transform: 'scale(1.02,.96)', offset: 0.25 }, { transform: 'translateY(-1.5%)', offset: 0.5 }, { transform: 'scale(1.02,.96)', offset: 0.75 }, { transform: 'none' }],
  no: [{ transform: 'none' }, { transform: 'translateX(-4%) rotate(-2deg)', offset: 0.2 }, { transform: 'translateX(4%) rotate(2deg)', offset: 0.4 }, { transform: 'translateX(-4%) rotate(-2deg)', offset: 0.6 }, { transform: 'translateX(4%) rotate(2deg)', offset: 0.8 }, { transform: 'none' }],
  tilt: [{ transform: 'none' }, { transform: 'rotate(6deg)', offset: 0.35 }, { transform: 'rotate(6deg)', offset: 0.65 }, { transform: 'none' }],
  nod: [{ transform: 'none' }, { transform: 'scale(1.02,.96)', offset: 0.3 }, { transform: 'scale(.99,1.01)', offset: 0.6 }, { transform: 'none' }],
  chew: [{ transform: 'none' }, { transform: 'scale(1.02,.97)', offset: 0.5 }, { transform: 'none' }],
  fly: [
    { transform: 'none' }, { transform: 'translate(20%,-26%)', offset: 0.3 }, { transform: 'translate(30%,-16%)', offset: 0.5 },
    { transform: 'translate(30%,-16%) scaleX(-1)', offset: 0.51 }, { transform: 'translate(0,-10%) scaleX(-1)', offset: 0.93 }, { transform: 'translate(0,-6%)', offset: 0.94 }, { transform: 'none' },
  ],
  swim: [
    { transform: 'none' }, { transform: 'translate(26%,-5%) rotate(-3deg)', offset: 0.45 }, { transform: 'translate(26%,-5%) scaleX(-1)', offset: 0.46 },
    { transform: 'translate(0,2%) scaleX(-1)', offset: 0.93 }, { transform: 'translate(0,2%)', offset: 0.94 }, { transform: 'none' },
  ],
}
export const QUAKE: Keyframe[] = [{ transform: 'none' }, { transform: 'translate(-5px,3px)', offset: 0.2 }, { transform: 'translate(5px,-3px)', offset: 0.4 }, { transform: 'translate(-5px,3px)', offset: 0.6 }, { transform: 'translate(5px,-3px)', offset: 0.8 }, { transform: 'none' }]
export const BREATH: Keyframe[] = [{ transform: 'none' }, { transform: 'scale(1.01,1.02)', offset: 0.5 }, { transform: 'none' }]

/* ---------- 공룡 나누기 (15번 의뢰서 C-3) ---------- */
export type Habitat = 'meat' | 'plant' | 'sky' | 'sea' | 'friend'
const MEAT = [50, 57, 56, 23, 2, 14, 60, 3]
const SKY = [98, 42]
const SEA = [44, 9, 46, 94, 92]
export function habitat(who: Who): Habitat {
  const n = dinoNo(who)
  if (!n) return 'friend'
  return MEAT.includes(n) ? 'meat' : SKY.includes(n) ? 'sky' : SEA.includes(n) ? 'sea' : 'plant'
}
export type ActorTone = 'low' | 'mid' | 'high'
const LOW = [50, 57, 56, 23, 26, 31, 101]
const HIGH = [60, 3, 67, 98, 42]
const HONK = [82, 85, 103]
const TONE_FRIEND: Record<Exclude<FriendWho, 'dundun'>, ActorTone> = { bear: 'mid', rabbit: 'high', chick: 'high', monster: 'low', maeumi: 'high' }
/** 목소리 높낮이 (든든이 = 안내 목소리 → undefined) */
export function toneFor(who: Who): ActorTone | undefined {
  const n = dinoNo(who)
  if (n) return LOW.includes(n) ? 'low' : HIGH.includes(n) ? 'high' : 'mid'
  return who === 'dundun' ? undefined : TONE_FRIEND[who as Exclude<FriendWho, 'dundun'>]
}
/** 포효 — 만든 소리(sfx cries) + 흉내말 (바다 친구는 소리만) */
export function roarOf(who: Who): { cry: 'trex' | 'longneck' | 'herbi' | 'raptor' | 'ptero' | 'sea'; word?: string } | null {
  const n = dinoNo(who)
  if (!n) return null
  if ([50, 57, 56, 23].includes(n)) return { cry: 'trex', word: '크아앙!' }
  if ([26, 31, 101].includes(n)) return { cry: 'longneck', word: '쿠오오!' }
  if (HONK.includes(n)) return { cry: 'herbi', word: '뿌우!' }
  if ([60, 3, 67].includes(n)) return { cry: 'raptor', word: '끼룩끼룩!' }
  if (SKY.includes(n)) return { cry: 'ptero', word: '끼룩끼룩!' }
  if (SEA.includes(n)) return { cry: 'sea' }
  return { cry: 'herbi', word: '크르릉!' }
}
