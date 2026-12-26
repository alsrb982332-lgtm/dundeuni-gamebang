import { PARTS, SLOTS, adjOf, type Owned, type Recipe, type Slot } from './recipe'

/* 17차 D-5 아기 괴물 연구소 규칙 (동생 방) — 바꾸는 곳 4개(몸·색·눈·머리), 나머지는 귀여운 것으로 저절로.
   색은 섞지 않고 다섯 가지를 바로. 이빨이 많은 입·눈 넷/다섯은 처음에 안 나옴 */
export const BABY_SLOTS: Slot[] = ['body', 'color', 'eye', 'head']
const START: Owned = {
  body: ['ball', 'square', 'star', 'heart'], color: ['red', 'yellow', 'blue', 'green', 'pink'], eye: ['two', 'one', 'three', 'smile'], head: ['bunny', 'horn2', 'bear', 'flower', 'horn1'],
  mouth: ['smile', 'tongue', 'o', 'cat'], arm: ['stub', 'up', 'mitt'], foot: ['two', 'duck', 'boot'], back: ['angel', 'fly', 'dinotail', 'foxtail'], deco: ['belly', 'dot3', 'heart', 'star'],
}
/** 아기 방에서 가진 부품: 처음 것 + 선물 (부모가 「모두 열기」를 켜면 전부) */
export function babyOwned(got: Partial<Record<Slot, string[]>>, all: boolean): Owned {
  return Object.fromEntries(SLOTS.map((s) => [s, BABY_SLOTS.includes(s) ? (all && s !== 'color' ? PARTS[s].map((p) => p.id) : s === 'color' ? START.color : [...new Set([...START[s], ...(got[s] ?? [])])]) : START[s]])) as Owned
}
/** 만드는 화면에서 누른 곳 → 바꾸는 네 곳 */
export const babySlot = (s: Slot): Slot => (BABY_SLOTS.includes(s) ? s : s === 'mouth' ? 'eye' : 'body')

/** 손님 부탁 (한 가지만): 「빨간 괴물!」 「토끼 귀!」 「눈 하나!」 */
export type Wish = { slot: Slot; id: string; say: string }
const EYES: Record<string, string> = { one: '눈 하나', two: '눈 둘', three: '눈 셋' }
const HEADS: Record<string, string> = { bunny: '토끼 귀', bear: '곰 귀', flower: '꽃', horn1: '뿔 하나' }
const colorSay = (id: string) => adjOf('color', id) + ' 괴물'
export const wishName = (slot: Slot, id: string) => (slot === 'color' ? colorSay(id) : slot === 'eye' ? EYES[id] : HEADS[id]) ?? ''
const any = <T,>(a: T[], rnd: () => number) => a[Math.floor(rnd() * a.length)]
/** 부탁 3개 (색·머리·눈 하나씩) — 지금 모습에 없는 것으로. bad = 같이 보여 줄 다른 카드 */
export function babyWishes(start: Recipe, rnd: () => number = Math.random): { good: Wish; bad: string }[] {
  const mk = (slot: Slot, ids: string[]) => {
    const good = any(ids.filter((x) => x !== start[slot]), rnd)
    return { good: { slot, id: good, say: wishName(slot, good) + '!' }, bad: any(ids.filter((x) => x !== good), rnd) }
  }
  const l = [mk('color', START.color), mk('head', Object.keys(HEADS)), mk('eye', Object.keys(EYES))]
  return l.map((x) => ({ x, k: rnd() })).sort((a, b) => a.k - b.k).map((o) => o.x)
}
/** 자기소개 두 마디 (형 방은 세 마디) */
export const babyIntro = (r: Recipe) => [`나는 ${adjOf('color', r.color)}`, `${adjOf('body', r.body)} 괴물이야!`]
export const babyLabLines = () => [...START.color.map(colorSay), ...Object.values(EYES), ...Object.values(HEADS)].map((t) => t + '!')
