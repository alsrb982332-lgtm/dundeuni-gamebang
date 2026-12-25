import D from './data.json'
import { countWord, sino } from '../../shared/numerals'

/* 13번 C 수·생각 놀이터: 자료로 만드는 말 — 화면도 이 함수로 말하고 scripts/collect-lines.mjs 가 allLines() 로 고급 목소리를 만듦 */
const b = (w: string) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return k >= 0 && k <= 11171 && k % 28 > 0 }
export const j = (w: string, t: '이' | '은' | '을') => w + (t === '이' ? (b(w) ? '이' : '가') : t === '은' ? (b(w) ? '은' : '는') : b(w) ? '을' : '를')
export const ORD = ['', '첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째']
const kd = (n: number) => sino(n) || '영'

export const T = {
  n: (n: number) => countWord(n, '개') + '!',
  more: (n: number) => `쿠키 ${countWord(n, '개')}에 하나 더 놓으면 몇 개일까?`,
  less: (n: number) => `쿠키 ${countWord(n, '개')}에서 하나 먹으면 몇 개일까?`,
  bus: (seats: number, n: number) => `${countWord(seats, '자리')} 버스에 ${countWord(n, '명')}이 탔어요. 빈자리는 몇 개일까?`,
  ord: (k: number, back: boolean) => `${back ? '뒤' : '앞'}에서 ${ORD[k]} 공룡을 찾아봐!`,
  have: (thing: string, n: number) => `${thing} ${countWord(n, '개')}`,
  give: (giver: string, n: number) => `${giver} ${countWord(n, '개')} 더 줬어.`,
  eat: (n: number, fly: boolean) => `${countWord(n, '개')}${fly ? '가 날아갔어.' : '를 먹었어.'}`,
  all: '모두 몇 개일까?',
  left: '남은 건 몇 개일까?',
  addEq: (a: number, c: number, r: number) => `${kd(a)} 더하기 ${j(kd(c), '은')} ${kd(r)}!`,
  subEq: (a: number, c: number, r: number) => `${kd(a)} 빼기 ${j(kd(c), '은')} ${kd(r)}!`,
  heavier: (w: string) => `${j(w, '이')} 더 무거워!`,
  sortAsk: (w: string) => `${j(w, '은')} 어디에 넣을까?`,
  clue: (a: string, c: string) => `${a}, ${c}.`,
  gap: (n: number) => `강이 ${countWord(n, '칸')}이야.`,
  idea: (w: string) => w + '!',
  pick: (w: string) => w + '.',
}
export const COLOR_CLUE = (c: string) => `${D.dinoColors[c as keyof typeof D.dinoColors][0]}이고`
export const FEAT = { wing1: '날개가 있어', wing0: '날개가 없어', horn1: '뿔이 있어', horn0: '뿔이 없어', both10: '날개가 있고, 뿔이 없어', both01: '날개가 없고, 뿔이 있어' }

export function allLines(): string[] {
  const out = new Set<string>()
  const add = (t: string) => out.add(t)
  for (let n = 0; n <= 20; n++) add(T.n(n))
  for (let n = 1; n <= 9; n++) add(T.more(n))
  for (let n = 2; n <= 10; n++) add(T.less(n))
  for (let n = 1; n <= 4; n++) add(T.bus(5, n))
  for (let n = 1; n <= 9; n++) add(T.bus(10, n))
  for (let k = 1; k <= 8; k++) add(T.ord(k, false))
  for (let k = 1; k <= 5; k++) add(T.ord(k, true))
  for (const t of D.things) for (let n = 1; n <= 10; n++) add(T.have(t.w, n))
  for (const g of D.givers) for (let n = 1; n <= 9; n++) add(T.give(g, n))
  for (let n = 1; n <= 9; n++) { add(T.eat(n, false)); add(T.eat(n, true)) }
  add(T.all); add(T.left)
  for (let a = 0; a <= 10; a++) for (let c = 0; c <= 10; c++) { if (a + c <= 10) add(T.addEq(a, c, a + c)); if (c <= a) add(T.subEq(a, c, a - c)) }
  for (const m of D.measure) if (m.a) add(T.heavier(m.a[0] as string))
  for (const s of D.sortItems) add(T.sortAsk(s.w))
  for (const c of D.cause) { add(c.q); for (const [w] of [...c.ok, ...c.no]) add(T.pick(w)) }
  for (const c of Object.keys(D.dinoColors)) for (const f of ['wing1', 'wing0', 'horn1', 'horn0'] as const) add(T.clue(COLOR_CLUE(c), FEAT[f]))
  add(FEAT.both10 + '.'); add(FEAT.both01 + '.')
  for (let n = 2; n <= 8; n++) add(T.gap(n))
  for (const o of D.open) { add(o.q); for (const [w] of o.ideas) add(T.idea(w)) }
  return [...out]
}
