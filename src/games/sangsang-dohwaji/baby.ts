import { josa } from '../../shared/useVoice'
import { boxesOf, landOf, leastOverlap, ownCount, stickerById, W, type LandId, type Placed, type Rnd, type Scene } from './logic'

/* 17차 D-6 아기 도화지 자료·규칙 (React 없이 — 시험·scripts/collect-lines.mjs 도 불러 씀)
   배경 3장(들판·바다·숲), 스티커는 한 번에 6개씩, 톡 누르면 붙고 붙은 것을 누르면 소리와 움직임. 한 장에 50개까지 (22차 부모 요청) */
export const BABY_MAX = 50
/** 22차: 많이 붙이면 새로 붙는 것이 조금씩 작아져 서로 덜 가림 (이미 붙인 것은 그대로) */
export const babyScale = (n: number) => (n < 12 ? 1 : n < 24 ? 0.8 : n < 36 ? 0.66 : 0.56)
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
  S('car', '자동차', '🚗', 230, { sfx: 'beep' }), S('bus', '버스', '🚌', 260, { sfx: 'beep' }), S('firetruck', '소방차', '🚒', 270, { sfx: 'beep' }), S('train', '기차', '🚂', 270, { sfx: 'whoosh' }),
  S('boat', '배', '⛵', 270, { sfx: 'water' }), S('airplane', '비행기', '🛩️', 240, { sfx: 'whoosh' }),
  S('baby', '아기', '👶', 220, { sfx: 'boing' }), S('mom', '엄마', '👩', 250, { sfx: 'boing' }), S('dad', '아빠', '👨', 250, { sfx: 'boing' }),
  S('tree', '나무', '🌳', 380, { sfx: 'swish' }), S('flower', '꽃', '🌷', 200, { sfx: 'sparkle' }), S('mushroom', '버섯', '🍄', 200, { sfx: 'tong' }),
  S('sun', '해', '🌞', 240, { sfx: 'sparkle' }), S('cloud', '구름', '☁️', 230, { sfx: 'swish' }), S('rainbow', '무지개', '🌈', 300, { sfx: 'sparkle' }),
].map((x) => [x.id, x]))

export type BabyWorld = { land: LandId; name: string; e: string; pages: string[][] }
export const BABY_WORLDS: BabyWorld[] = [
  { land: 'field', name: '들판', e: '🌷', pages: [['dog', 'cow', 'car', 'flower', 'sun', 'baby'], ['cat', 'pig', 'bus', 'tree', 'cloud', 'mom'], ['duck', 'sheep', 'firetruck', 'train', 'airplane', 'dad']] },
  { land: 'sea', name: '바다', e: '🐳', pages: [['fish', 'whale', 'boat', 'sea-crab', 'sun', 'penguin'], ['sea-octopus', 'sea-turtle', 'duck', 'baby', 'cloud', 'rainbow']] },
  { land: 'forest', name: '숲', e: '🌳', pages: [['rabbit', 'lion', 'elephant', 'tree', 'mushroom', 'sun'], ['giraffe', 'monkey', 'bird', 'flower', 'cloud', 'rainbow']] },
]
/** 21차 6-3 오늘의 낱말 2개: 말놀이에서 만난 낱말의 스티커를 첫 쪽 맨 앞에 (다른 나라 것도 데려옴 — 물에 사는 것은 바다에서만) */
export function todayFirst(w: BabyWorld, today: string[]): string[] {
  const all = w.pages.flat()
  const t = Object.values(BABY_ART).filter((a) => today.includes(a.w) && (all.includes(a.id) || w.land === 'sea' || stickerById(a.id)?.place !== 'water')).map((a) => a.id)
  return [...t, ...all.filter((id) => !t.includes(id))]
}
/** 붙일 자리: 어울리는 곳(하늘·물·땅) 안에서 다른 스티커와 가장 덜 겹치는 곳 (22차: 형 방과 같은 방법) */
export function babySpot(id: string, h: number, sc: Scene, rnd: Rnd = Math.random): { x: number; y: number } {
  const land = landOf(sc.world.land)
  const place = id === 'monster' ? 'ground' : stickerById(id)?.place ?? 'ground'
  const sea = land.water?.kind === 'band' ? land.water.top : null
  const [y0, y1] = place === 'sky' ? [h + 30, Math.max(h + 60, land.horizon + 40)]
    : place === 'water' && sea !== null ? [sea + h * 0.7, 980]
      : sea !== null ? [land.horizon + 60, sea + 30] : [Math.max(land.horizon + 60, h + 20), 980]
  return leastOverlap(() => ({ x: Math.round(h / 2 + rnd() * (W - h)), y: Math.round(y0 + rnd() * Math.max(0, y1 - y0)) }), h * 0.9, h, boxesOf(sc, babyH), 40)
}
export const canAdd = (sc: { stickers: Placed[] }) => ownCount(sc) < BABY_MAX

/** 낚시: 톡 누르면 잡힘 — 이모지 그림이 있는 물고기만 (id = 예전 수족관과 같은 이름표) */
export const BABY_FISH: { id: string; w: string; e: string }[] = [
  { id: 'dongle', w: '물고기', e: '🐟' }, { id: 'clownfish', w: '물고기', e: '🐠' }, { id: 'puffer', w: '복어', e: '🐡' }, { id: 'octopus', w: '문어', e: '🐙' }, { id: 'crab', w: '꽃게', e: '🦀' },
  { id: 'turtle', w: '거북이', e: '🐢' }, { id: 'squid', w: '오징어', e: '🦑' }, { id: 'shrimp', w: '새우', e: '🦐' }, { id: 'starfish', w: '별', e: '⭐' }, { id: 'babywhale', w: '고래', e: '🐳' },
]
/* 21차 4-5: 말이 길어지기 (「강아지!」 → 「강아지가 둘!」 → 「강아지가 많다!」) · 하늘·물은 자리까지 · 누르고 있으면 큰 것, 다시 누르면 작은 것 · 한 번만 「강아지 어디 있지?」 */
/** 세 글자부터는 「코끼리 둘!」 — 아기 말은 2초 안 */
export const twoLine = (w: string) => w.length > 2 ? `${w} 둘!` : `${josa(w, '이')} 둘!`
export const manyLine = (w: string) => `${josa(w, '이')} 많다!`
export const placeLine = (id: string): string | null => { const p = stickerById(id)?.place, w = BABY_ART[id]?.w; return !w || id === 'rainbow' ? null : p === 'sky' ? `${josa(w, '이')} 하늘에!` : p === 'water' ? `${josa(w, '이')} 물에!` : null }
export const bigLine = (w: string) => `커다란 ${w}!`
export const smallLine = (w: string) => `작은 ${w}!`
export const whereLine = (w: string) => `${w} 어디 있지?`
/** 붙였을 때 할 말 (n = 같은 것이 몇 개째) */
export const addLine = (id: string, n: number, sea: boolean) => { const w = BABY_ART[id].w; return n >= 3 ? manyLine(w) : n === 2 ? twoLine(w) : (stickerById(id)?.place !== 'water' || sea ? placeLine(id) : null) ?? w + '!' }
export const babyDrawLines = () => [...new Set([...Object.values(BABY_ART).map((x) => x.w), ...BABY_WORLDS.map((x) => x.name), ...BABY_FISH.map((x) => x.w)])].map((w) => ({ text: w + '!', lang: 'ko-KR' }))
  .concat([...new Set(Object.values(BABY_ART).flatMap((x) => [twoLine(x.w), manyLine(x.w), placeLine(x.id) ?? '', bigLine(x.w), smallLine(x.w), whereLine(x.w)])), '다 모였네!'].filter(Boolean).map((text) => ({ text, lang: 'ko-KR' })))
