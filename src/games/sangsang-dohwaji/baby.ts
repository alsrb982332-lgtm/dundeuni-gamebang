import { josa } from '../../shared/useVoice'
import { anySpot, boxesOf, isNew, landOf, ownCount, spread, stickerById, type LandId, type Placed, type Rnd, type Scene } from './logic'

/* 17차 D-6 아기 도화지 자료·규칙 (React 없이 — 시험·scripts/collect-lines.mjs 도 불러 씀)
   배경 3장(들판·바다·숲), 스티커는 한 번에 6개씩, 톡 누르면 붙고 붙은 것을 누르면 소리와 움직임. 한 장에 60개까지 (25번) */
export const BABY_MAX = 60
/** 22차: 많이 붙이면 새로 붙는 것이 조금씩 작아져 서로 덜 가림 (이미 붙인 것은 그대로) */
export const babyScale = (n: number) => (n < 6 ? 1 : n < 12 ? 0.8 : n < 20 ? 0.65 : n < 30 ? 0.52 : 0.42)
export const babyH = (p: Placed) => (p.m ? 330 : BABY_ART[p.id]?.h ?? 230) * (p.k ?? 1)
export type BabySticker = { id: string; w: string; e: string; h: number; cry?: string; sfx?: string }
const S = (id: string, w: string, e: string, h: number, o: { cry?: string; sfx?: string } = {}): BabySticker => ({ id, w, e, h, ...o })
export const BABY_ART: Record<string, BabySticker> = Object.fromEntries([
  S('dog', '강아지', '🐕', 250, { cry: 'dog' }), S('cat', '고양이', '🐱', 220, { cry: 'cat' }), S('rabbit', '토끼', '🐇', 230, { sfx: 'boing' }),
  S('cow', '소', '🐄', 280, { cry: 'cow' }), S('pig', '돼지', '🐷', 230, { cry: 'pig' }), S('sheep', '양', '🐑', 250, { cry: 'sheep' }),
  S('duck', '오리', '🦆', 230, { cry: 'duck' }), S('bird', '새', '🐦', 200, { cry: 'bird' }), S('lion', '사자', '🦁', 260, { cry: 'lion' }),
  S('elephant', '코끼리', '🐘', 330, { cry: 'elephant' }), S('giraffe', '기린', '🦒', 360, { sfx: 'boing' }), S('monkey', '원숭이', '🐵', 230, { cry: 'monkey' }),
  S('penguin', '펭귄', '🐧', 240, { sfx: 'boing' }), S('fish', '물고기', '🐟', 210, { sfx: 'bubble' }), S('whale', '고래', '🐳', 320, { sfx: 'water' }),
  S('sea-octopus', '문어', '🐙', 230, { sfx: 'bubble' }), S('sea-crab', '꽃게', '🦀', 200, { sfx: 'click' }), S('sea-turtle', '거북이', '🐢', 230, { sfx: 'bubble' }),
  /* 25번 1-6: 새 동물 (동물원 · 들판 · 바다 · 숲) */
  S('zebra', '얼룩말', '🦓', 260, { sfx: 'boing' }), S('panda', '판다', '🐼', 240, { sfx: 'boing' }), S('polarbear', '북극곰', '🐻‍❄️', 240, { sfx: 'boing' }),
  S('tiger', '호랑이', '🐅', 250, { sfx: 'boing' }), S('bear', '곰', '🐻', 240, { sfx: 'boing' }), S('hippo', '하마', '🦛', 270, { sfx: 'boing' }), S('rhino', '코뿔소', '🦏', 270, { sfx: 'boing' }),
  S('kangaroo', '캥거루', '🦘', 260, { sfx: 'boing' }), S('koala', '코알라', '🐨', 220, { sfx: 'boing' }), S('camel', '낙타', '🐫', 280, { sfx: 'boing' }), S('leopard', '표범', '🐆', 240, { sfx: 'boing' }),
  S('gorilla', '고릴라', '🦍', 270, { sfx: 'boing' }), S('deer', '사슴', '🦌', 260, { sfx: 'boing' }), S('llama', '라마', '🦙', 260, { sfx: 'boing' }), S('sloth', '나무늘보', '🦥', 230, { sfx: 'boing' }), S('snake', '뱀', '🐍', 220, { sfx: 'boing' }),
  S('horse', '말', '🐎', 270, { cry: 'horse' }), S('goat', '염소', '🐐', 230, { sfx: 'boing' }), S('mouse', '생쥐', '🐁', 180, { cry: 'mouse' }), S('chick', '병아리', '🐥', 180, { sfx: 'boing' }), S('bee', '꿀벌', '🐝', 180, { cry: 'bee' }), S('butterfly', '나비', '🦋', 180, { sfx: 'swish' }),
  S('crocodile', '악어', '🐊', 240, { sfx: 'boing' }), S('frog', '개구리', '🐸', 200, { cry: 'frog' }), S('seal', '물개', '🦭', 230, { sfx: 'water' }), S('dolphin', '돌고래', '🐬', 250, { sfx: 'water' }), S('shark', '상어', '🦈', 260, { sfx: 'water' }), S('otter', '수달', '🦦', 230, { sfx: 'water' }),
  S('fox', '여우', '🦊', 220, { sfx: 'boing' }), S('squirrel', '다람쥐', '🐿️', 200, { sfx: 'boing' }), S('hedgehog', '고슴도치', '🦔', 200, { sfx: 'boing' }), S('owl', '부엉이', '🦉', 220, { cry: 'owl' }), S('ladybug', '무당벌레', '🐞', 180, { sfx: 'boing' }), S('snail', '달팽이', '🐌', 180, { sfx: 'boing' }),
  S('car', '자동차', '🚗', 230, { sfx: 'beep' }), S('bus', '버스', '🚌', 260, { sfx: 'beep' }), S('firetruck', '소방차', '🚒', 270, { sfx: 'beep' }), S('train', '기차', '🚂', 270, { sfx: 'whoosh' }),
  S('boat', '배', '⛵', 270, { sfx: 'water' }), S('airplane', '비행기', '🛩️', 240, { sfx: 'whoosh' }),
  S('baby', '아기', '👶', 220, { sfx: 'boing' }), S('mom', '엄마', '👩', 250, { sfx: 'boing' }), S('dad', '아빠', '👨', 250, { sfx: 'boing' }),
  S('tree', '나무', '🌳', 380, { sfx: 'swish' }), S('flower', '꽃', '🌷', 200, { sfx: 'sparkle' }), S('mushroom', '버섯', '🍄', 200, { sfx: 'tong' }),
  S('sun', '해', '🌞', 240, { sfx: 'sparkle' }), S('cloud', '구름', '☁️', 230, { sfx: 'swish' }), S('rainbow', '무지개', '🌈', 300, { sfx: 'sparkle' }),
].map((x) => [x.id, x]))

export type BabyWorld = { id: string; en: string; land: LandId; name: string; e: string; pages: string[][] }
export const BABY_WORLDS: BabyWorld[] = [
  { id: 'field', en: 'Field', land: 'field', name: '들판', e: '🌷', pages: [['dog', 'cow', 'car', 'flower', 'sun', 'baby'], ['cat', 'pig', 'bus', 'tree', 'cloud', 'mom'], ['duck', 'sheep', 'firetruck', 'train', 'airplane', 'dad'], ['horse', 'goat', 'mouse', 'chick', 'bee', 'butterfly']] },
  { id: 'zoo', en: 'Zoo', land: 'field', name: '동물원', e: '🦁', pages: [['lion', 'elephant', 'giraffe', 'monkey', 'tiger', 'bear'], ['zebra', 'panda', 'penguin', 'polarbear', 'hippo', 'rhino'], ['kangaroo', 'koala', 'camel', 'leopard', 'gorilla', 'deer'], ['llama', 'sloth', 'snake', 'tree', 'flower', 'sun']] },
  { id: 'sea', en: 'Sea', land: 'sea', name: '바다', e: '🐳', pages: [['fish', 'whale', 'boat', 'sea-crab', 'sun', 'penguin'], ['sea-octopus', 'sea-turtle', 'duck', 'baby', 'cloud', 'rainbow'], ['dolphin', 'shark', 'seal', 'otter', 'crocodile', 'frog']] },
  { id: 'forest', en: 'Forest', land: 'forest', name: '숲', e: '🌳', pages: [['rabbit', 'lion', 'elephant', 'tree', 'mushroom', 'sun'], ['giraffe', 'monkey', 'bird', 'flower', 'cloud', 'rainbow'], ['fox', 'squirrel', 'hedgehog', 'owl', 'ladybug', 'snail']] },
]
/** 21차 6-3 오늘의 낱말 2개: 말놀이에서 만난 낱말의 스티커를 첫 쪽 맨 앞에 (다른 나라 것도 데려옴 — 물에 사는 것은 바다에서만) */
export function todayFirst(w: BabyWorld, today: string[]): string[] {
  const all = w.pages.flat()
  const t = Object.values(BABY_ART).filter((a) => today.includes(a.w) && (all.includes(a.id) || w.land === 'sea' || stickerById(a.id)?.place !== 'water')).map((a) => a.id)
  return [...t, ...all.filter((id) => !t.includes(id))]
}
/** 붙일 자리: 어울리는 곳(하늘·물·땅) 안에서 덜 겹치면서 넓게 퍼지게 (25번: 형 방과 같은 방법) */
export function babySpot(id: string, h: number, sc: Scene, rnd: Rnd = Math.random): { x: number; y: number } {
  const p = id === 'monster' ? 'ground' : stickerById(id)?.place ?? 'ground'
  /* 연못이 없는 나라에서는 물에 사는 것도 땅에 */
  const place = p === 'sky' ? 'sky' : p === 'water' && landOf(sc.world.land).water ? 'water' : 'ground'
  const s = spread((wide) => { const a = anySpot(place, sc.world, h, rnd, wide); return { x: a.x, y: Math.max(h + 20, a.y) } }, h * 0.9, h, boxesOf(sc, babyH))
  return { x: Math.round(s.x), y: Math.round(s.y) }
}
export const canAdd = (sc: { stickers: Placed[] }) => ownCount(sc) < BABY_MAX

/** 카드 아래 글자 (25번 1-4) */
export const babyWorld = (sc: Scene) => BABY_WORLDS.find((w) => w.id === sc.bw) ?? BABY_WORLDS.find((w) => w.land === sc.world.land) ?? BABY_WORLDS[0]
/** 낚시: 톡 누르면 잡힘 — 이모지 그림이 있는 물고기만 (id = 예전 수족관과 같은 이름표) */
export const BABY_FISH: { id: string; w: string; e: string }[] = [
  { id: 'dongle', w: '물고기', e: '🐟' }, { id: 'clownfish', w: '물고기', e: '🐠' }, { id: 'puffer', w: '복어', e: '🐡' }, { id: 'octopus', w: '문어', e: '🐙' }, { id: 'crab', w: '꽃게', e: '🦀' },
  { id: 'turtle', w: '거북이', e: '🐢' }, { id: 'squid', w: '오징어', e: '🦑' }, { id: 'shrimp', w: '새우', e: '🦐' }, { id: 'starfish', w: '별', e: '⭐' }, { id: 'babywhale', w: '고래', e: '🐳' },
]
/* 21차 4-5: 말이 길어지기 (「강아지!」 → 「강아지가 둘!」 → 「강아지가 많다!」) · 하늘·물은 자리까지 · 누르고 있으면 큰 것, 다시 누르면 작은 것 · 한 번만 「강아지 어디 있지?」 */
/** 세 글자부터는 「코끼리 둘!」 — 아기 말은 2초 안 */
/* 25번: 이 둘은 이름만 말함 — 목소리를 만들 글자 수(의뢰서 한도 25,000자)를 지키려고 */
const NAME_ONLY = ['캥거루', '코알라']
export const twoLine = (w: string) => ['코알라', '얼룩말', '판다', '라마'].includes(w) ? w + '!' /* 2초 안 */ : w.length > 2 ? `${w} 둘!` : `${josa(w, '이')} 둘!`
export const manyLine = (w: string) => NAME_ONLY.includes(w) ? w + '!' : `${josa(w, '이')} 많다!`
export const placeLine = (id: string): string | null => { const p = stickerById(id)?.place, w = BABY_ART[id]?.w; return !w || id === 'rainbow' || w === '나비' ? null : p === 'sky' ? `${josa(w, '이')} 하늘에!` : p === 'water' ? `${josa(w, '이')} 물에!` : null }
export const bigLine = (w: string) => NAME_ONLY.includes(w) ? w + '!' : `커다란 ${w}!`
export const smallLine = (id: string) => (isNew(stickerById(id)) ? '' : '작은 ') + BABY_ART[id].w + '!'
export const whereLine = (w: string) => `${w} 어디 있지?`
/** 붙였을 때 할 말 (n = 같은 것이 몇 개째) */
export const addLine = (id: string, n: number, sea: boolean) => { const w = BABY_ART[id].w; return n >= 3 ? manyLine(w) : n === 2 ? twoLine(w) : (stickerById(id)?.place !== 'water' || sea ? placeLine(id) : null) ?? w + '!' }
export const babyDrawLines = () => [...new Set([...Object.values(BABY_ART).map((x) => x.w), ...BABY_WORLDS.map((x) => x.name), ...BABY_FISH.map((x) => x.w)])].map((w) => ({ text: w + '!', lang: 'ko-KR' }))
  .concat([...new Set(Object.values(BABY_ART).flatMap((x) => [twoLine(x.w), manyLine(x.w), placeLine(x.id) ?? '', bigLine(x.w), smallLine(x.id), whereLine(x.w)])), '다 모였네!'].filter(Boolean).map((text) => ({ text, lang: 'ko-KR' })))
