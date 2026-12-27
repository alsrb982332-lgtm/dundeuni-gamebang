import D from './data.json'
import OS from './openStory.json'
import { allGaps, waysOf } from './bridge'
import { countWord, NATIVE_COUNT, sino } from '../../shared/numerals'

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
  /** 18차 8번: 맞히면 앞(뒤)에서부터 세기 — 「하나, 둘, 셋! 셋째!」 */
  ordCount: (k: number, back: boolean) => `${back ? '뒤에서 ' : ''}${NATIVE_COUNT.slice(1, k + 1).join(', ')}! ${ORD[k]}!`,
  ordHint: (back: boolean) => back ? '뒤에서부터 같이 세어 볼까?' : '앞에서부터 같이 세어 볼까?',
  vroom: '부릉! 출발!',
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
  /* 18차 6번 다리 놓기 */
  plank: (n: number) => `${countWord(n, '칸')}!`,
  empty: (n: number) => `${countWord(n, '칸')}이 비었네!`,
  bridgeEq: (p: number[]) => { const s = p.reduce((a, b) => a + b, 0); return p.length === 1 ? `${kd(p[0])}! 꼭 맞아!` : `${p.slice(0, -1).map(kd).join(' 더하기 ')} 더하기 ${j(kd(p[p.length - 1]), '은')} ${kd(s)}!` },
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
  add(T.ordHint(false)); add(T.ordHint(true)); add(T.vroom)
  for (let k = 1; k <= 8; k++) { add(T.ordCount(k, false)); if (k <= 5) add(T.ordCount(k, true)) }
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
  for (let n = 2; n <= 10; n++) add(T.gap(n))
  for (let n = 1; n <= 4; n++) add(T.plank(n))
  for (let n = 1; n <= 9; n++) add(T.empty(n))
  for (const g of allGaps()) for (const w of waysOf(g)) add(T.bridgeEq(w))
  for (const o of D.open) { add(o.q); for (const [w] of o.ideas) add(T.idea(w)) }
  /* 18차 3번: 오늘의 생각 이야기 */
  for (const st of OS.stories as unknown as Record<string, { say: string; taps: string[]; more: { q: string; ideas: string[][] } }>[]) for (const s of Object.values(st)) { add(s.say); s.taps.forEach(add); add(s.more.q); for (const [w] of s.more.ideas) add(T.idea(w)) }
  return [...out]
}
/** 18차 3번: 오늘의 생각 영어 낱말 (en-US) */
export const openEnLines = () => [...new Set((OS.stories as unknown as Record<string, { en: string }>[]).flatMap((st) => Object.values(st).map((s) => s.en[0].toUpperCase() + s.en.slice(1) + '!')))]
