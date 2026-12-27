import { cries, playSfx, type CryName } from './sfx'
import { josa, say, TONE_PITCH, type Tone } from './useVoice'
import { isBabyRoom } from './room'
import PARTS from '../games/monster-maker/data/parts.json'

/* 16차 (2026-12-08): 동물·공룡·괴물 울음소리 (게임방 공통)
   울음소리 = 만든 소리(src/shared/sfx.ts cries) → 고급 목소리로 흉내말(「음매~」 · 영어 「Moo!」)
   - 공룡·사자·괴물 흉내말은 캐릭터 목소리(굵게·높게 — useVoice toneOf)로
   - 공룡 진짜 소리는 아무도 몰라요 → 「상상한 소리」라고 알려 줌
   - 쓰는 곳: 누구 소리일까?(src/games/sound-quiz) · 노래방 Old MacDonald · 공룡나라 복사본(window.parent.ddCry) */
export type Critter = {
  id: string; ko: string; en: string; pic: string
  kind: 'animal' | 'dino' | 'monster'
  /** 흉내말 (한국어 · 영어) */
  cry: string; cryEn: string
  tone?: Tone
  /** 만든 소리 */
  synth?: CryName; sfx?: string
  /** 소리 길이(ms) — 이만큼 기다렸다가 흉내말 */
  ms: number
  /** 누구 소리일까 문제로 내도 되나 (그림이 있는 것만) */
  quiz?: boolean
  /** 괴물 머리 id (그림 = 괴물 그림판 머리) */
  head?: string
}

const A = (id: CryName, ko: string, en: string, pic: string, cry: string, cryEn: string, ms = 1000, tone?: Tone): Critter =>
  ({ id, ko, en, pic, kind: 'animal', cry, cryEn, synth: id, ms, quiz: true, tone })
const D = (id: CryName, ko: string, en: string, pic: string, cry: string, cryEn: string, ms: number, tone: Tone, quiz = false): Critter =>
  ({ id, ko, en, pic, kind: 'dino', cry, cryEn, synth: id, ms, quiz, tone })

export const CRITTERS: Critter[] = [
  A('cow', '소', 'cow', '🐄', '음매~', 'Moo!', 1100),
  A('dog', '강아지', 'dog', '🐶', '멍멍!', 'Woof woof!', 600),
  A('cat', '고양이', 'cat', '🐱', '야옹~', 'Meow!', 800),
  A('pig', '돼지', 'pig', '🐷', '꿀꿀!', 'Oink oink!', 600),
  A('duck', '오리', 'duck', '🦆', '꽥꽥!', 'Quack quack!', 500),
  A('chicken', '닭', 'chicken', '🐔', '꼬끼오!', 'Cock-a-doodle-doo!', 1000),
  A('sheep', '양', 'sheep', '🐑', '메에~', 'Baa!', 900),
  A('horse', '말', 'horse', '🐴', '히히힝!', 'Neigh!', 1000),
  A('frog', '개구리', 'frog', '🐸', '개굴개굴!', 'Ribbit!', 600),
  A('bird', '새', 'bird', '🐦', '짹짹!', 'Tweet tweet!', 500),
  A('mouse', '생쥐', 'mouse', '🐭', '찍찍!', 'Squeak!', 400),
  A('owl', '부엉이', 'owl', '🦉', '부엉부엉!', 'Hoot hoot!', 900),
  A('bee', '꿀벌', 'bee', '🐝', '윙윙~', 'Buzz!', 1000),
  A('monkey', '원숭이', 'monkey', '🐵', '우끼끼!', 'Ooh ooh, ah ah!', 800),
  A('elephant', '코끼리', 'elephant', '🐘', '뿌우~', 'Toot!', 900),
  A('lion', '사자', 'lion', '🦁', '어흥!', 'Roar!', 1200, 'low'),
  D('trex', '티라노사우루스', 'T. rex', '🦖', '크아아앙!', 'Roar!', 1500, 'low', true),
  D('longneck', '브라키오사우루스', 'Brachiosaurus', '🦕', '우우웅~', 'Rumble!', 1600, 'low', true),
  D('herbi', '뿔 공룡', 'horned dinosaur', 'dino:71', '뿌우우!', 'Bellow!', 900, 'low'),
  D('raptor', '작은 공룡', 'little dinosaur', 'dino:60', '끼익끼익!', 'Screech!', 500, 'high'),
  D('ptero', '익룡', 'pterosaur', 'dino:98', '끼야아악!', 'Screech!', 700, 'high'),
  D('sea', '바다 파충류', 'sea reptile', 'dino:94', '꾸르르륵~', 'Gurgle!', 1500, 'low'),
  /* 괴물 그림판 머리 4가지 — 목소리·소리는 괴물 그림판과 같게 */
  ...(PARTS.head as { id: string; nick: string; sound?: string; sfx?: string; pitch?: number }[]).map((h): Critter => ({
    id: 'mon-' + h.id, ko: h.nick + ' 괴물', en: 'monster', pic: '👾', kind: 'monster', cry: h.sound ?? '', cryEn: '',
    tone: h.pitch === undefined ? undefined : h.pitch < 0.9 ? 'low' : h.pitch > 1.3 ? 'high' : 'mid', sfx: h.sfx, ms: 500, quiz: true, head: h.id,
  })),
]
export const critter = (id: string) => CRITTERS.find((c) => c.id === id)
export const ANIMALS = CRITTERS.filter((c) => c.kind === 'animal')

/** 아기 방 공룡이 내는 짧은 말 (cast.ts babyRoar 과 같은 문장) */
export const BABY_DINO_CRY: Record<string, string> = { longneck: '쿠오오!', ptero: '끼룩끼룩!', raptor: '끼룩끼룩!' }
const pitchOf = (c: Critter) => (c.tone ? TONE_PITCH[c.tone] : undefined)
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** 소리만 (흉내말 없이) */
export function crySound(c: Critter) {
  if (c.synth) cries[c.synth]()
  else playSfx(c.sfx)
}
/** 흉내말만 */
export const cryWord = (c: Critter, lang: 'ko' | 'en' = 'ko') =>
  lang === 'en' ? say('cry_en_' + c.id, { text: c.cryEn || c.cry, lang: 'en-US' }) : say('cry_' + c.id, { text: c.cry, pitch: pitchOf(c) })
/** 울음소리 + 흉내말 */
export async function cry(c: Critter, o: { voice?: 'ko' | 'en' | false } = {}) {
  /* 17차 B-2: 아기 방의 공룡은 큰 소리 없이 「크앙!」 한마디 */
  if (isBabyRoom() && c.kind === 'dino') { if (o.voice !== false) await say('__actor__', { text: BABY_DINO_CRY[c.id] ?? '크앙!', pitch: pitchOf(c) }); return }
  crySound(c)
  await wait(Math.min(c.ms, 1200))
  if (o.voice !== false) await cryWord(c, o.voice ?? 'ko')
}
/** 영어 한 문장: The cow says moo! */
export const saysEn = (c: Critter) => `The ${c.en} says ${(c.cryEn || '').replace(/!$/, '').toLowerCase()}!`
/** 맞혔을 때 한국어: 소가 음매~ 하고 울어! */
export const saysKo = (c: Critter) => `${josa(c.ko, '이')} ${c.cry} 하고 울어!`

/** 고급 목소리로 미리 만들 문장 (scripts/collect-lines.mjs) */
export function critterLines(): { text: string; lang: string; tone?: Tone }[] {
  const out: { text: string; lang: string; tone?: Tone }[] = []
  for (const c of CRITTERS) {
    if (c.cry) out.push({ text: c.cry, lang: 'ko-KR', tone: c.tone })
    if (c.cryEn) out.push({ text: c.cryEn, lang: 'en-US' }, { text: saysEn(c), lang: 'en-US' })
  }
  return out
}

/* ---------- 공룡나라 복사본(iframe)이 부르는 울음소리 ----------
   window.parent.ddCry(몸 모양) — 공룡나라 몸 모양 틀(tpl)마다 상상한 울음소리 */
const TPL_CRY: Record<string, string> = {
  big: 'trex', sail: 'trex', sauro: 'longneck', cera: 'herbi', ankylo: 'herbi', stego: 'herbi', pachy: 'herbi', orni: 'herbi',
  small: 'raptor', tiny: 'raptor', ptero: 'ptero', plesio: 'sea', mosa: 'sea', ichthy: 'sea', croc: 'sea', turtle: 'sea',
}
declare global { interface Window { ddCry?: (tplOrId: string, voice?: boolean) => Promise<void> } }
if (typeof window !== 'undefined') {
  window.ddCry = (k, voice = true) => { const c = critter(TPL_CRY[k] ?? k); return c ? cry(c, { voice: voice ? 'ko' : false }) : Promise.resolve() }
}
