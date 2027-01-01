import { nextItems } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { alike } from './marchRules'
import { isIn, LAND, SPOTS, WHERE3, WHERE4, whereKo, type Cover, type Say, type Where } from './lines'
import { up } from '../animal-race/lines'

/* 28번 4장 · 32번 2-6 살금살금 숨바꼭질 규칙 (React 없이): 동물 5마리가 5곳에 하나씩 */
/** 1·2단계 손전등 · 3·4단계는 처음에 맞힌 것이 이만큼이면 성공 */
export const LIGHTS = 3, SCENE_NEED = 3
export type Find = { id: string; at: Cover; say: Say[]; help: Say[]; skill: string; item: string; /** 3·4단계 장면 카드 */ cards?: Where[]; ok?: number }
export type Count = { ask: 'found' | 'left'; ans: number; opts: number[]; skill: string; item: string; show: string }
const TALL = ['giraffe', 'kangaroo']
/** carry = 지난 판에 못 찾은 친구부터 · size 3 = 두 판 이어 진 뒤 (장면 카드 3장) */
export function makeHide(stage: number, { carry = [] as Find[], size = 4 } = {}): Find[] {
  const pool = LAND.map((a) => ({ skill: 'en.word.listen', item: a.en, id: a.id }))
  const ids: string[] = carry.map((c) => c.id)
  for (const c of nextItems('en', pool.length, { pool, game: 'pg-hide', noReview: false })) if (ids.length < 5 && !ids.includes(c.id) && !ids.some((x) => alike(x, c.id))) ids.push(c.id)
  /* 키 큰 친구는 맨 먼저 (머리가 다 보여 웃긴 장면) */
  if (!carry.length) ids.sort((a, b) => Number(TALL.includes(b)) - Number(TALL.includes(a)))
  const at = shuffle(SPOTS.map((s) => s.id)), old = carry.flatMap((c) => (c.cards ? [c.cards[c.ok!]] : [])), mix = (l: Where[]) => [...old, ...shuffle(l.filter((x) => !old.includes(x)))], w3 = mix(WHERE3), w4 = mix(WHERE4)
  return ids.map((id, k): Find => {
    const a = LAND.find((x) => x.id === id)!
    /* 2단계는 하나도 안 보임 (Seek deep) — 들리는 말은 같음 */
    if (stage <= 2) return { id, at: at[k], say: [[`Find the ${a.en}!`, 'en']], help: [[a.ko + '!', 'ko']], skill: 'en.word.listen', item: a.en }
    const w = stage === 3 ? w3[k] : w4[k]
    /* 4단계: 크기만 다른 것·위치만 다른 것이 꼭 들어감 */
    const near = (x: Where) => Number(x.obj === w.obj && x.prep === w.prep) * 2 + Number(x.size === w.size)
    const cards = shuffle([w, ...shuffle((stage === 3 ? WHERE3 : WHERE4).filter((x) => x !== w)).sort((x, y) => near(y) - near(x)).slice(0, size - 1)])
    return { id, at: at[k], say: [[isIn(a.en, w), 'en']], help: [[a.ko + '!', 'ko'], [whereKo(w), 'ko']], skill: stage === 3 ? 'en.sent.be' : 'en.sentence', item: `${w.prep}-${w.size ? w.size + '-' : ''}${w.obj}`, cards, ok: cards.indexOf(w) }
  })
}
/** 세 마리를 찾은 뒤 한 번 */
export function countQ(stage: number): Count {
  const ans = stage <= 1 ? 3 : 2
  return { ask: stage <= 1 ? 'found' : 'left', ans, opts: shuffle([1, 2, 3, 4]), skill: stage <= 2 ? 'num.count5' : stage === 3 ? 'num.split' : 'num.sub10', item: 'pg-hide5', show: stage <= 2 ? '' : stage === 3 ? '5는 3과 2' : '5 - 3 = 2' }
}
export const nameOf = (id: string): Say => [up(LAND.find((a) => a.id === id)!.en) + '!', 'en']
