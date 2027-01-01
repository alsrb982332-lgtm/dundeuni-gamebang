import { nextItems } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { alike } from './marchRules'
import { isIn, LAND, SPOTS, spot, WHERE3, WHERE4, whereKo, type Cover, type Say, type Where } from './lines'
import { up } from '../animal-race/lines'

/* 28번 4장 꼭꼭 숨어라 규칙 (React 없이): 동물 5마리가 5곳에 하나씩. 말한 곳과 숨은 곳은 같은 표에서 나와 늘 같음 */
export type Find = { id: string; at: Cover; say: Say[]; help: Say[]; skill: string; item: string; /** 3·4단계 장면 카드 */ cards?: Where[]; ok?: number }
export type Count = { ask: 'found' | 'left'; ans: number; opts: number[]; skill: string; item: string; show: string }
const TALL = ['giraffe', 'kangaroo']
export function makeHide(stage: number): Find[] {
  const pool = LAND.map((a) => ({ skill: 'en.word.listen', item: a.en, id: a.id }))
  const ids: string[] = []
  for (const c of nextItems('en', pool.length, { pool, game: 'pg-hide', noReview: false })) if (ids.length < 5 && !ids.some((x) => alike(x, c.id))) ids.push(c.id)
  /* 키 큰 친구는 맨 먼저 (머리가 다 보여 웃긴 장면) */
  ids.sort((a, b) => Number(TALL.includes(b)) - Number(TALL.includes(a)))
  const at = shuffle(SPOTS.map((s) => s.id)), w3 = shuffle(WHERE3), w4 = shuffle(WHERE4)
  return ids.map((id, k): Find => {
    const a = LAND.find((x) => x.id === id)!
    if (stage <= 1) return { id, at: at[k], say: [[`Find the ${a.en}!`, 'en']], help: [[a.ko + '!', 'ko']], skill: 'en.word.listen', item: a.en }
    if (stage === 2) return { id, at: at[k], say: [[spot(at[k]).en, 'en']], help: [[spot(at[k]).ko, 'ko']], skill: 'think.space', item: 'hide-' + at[k] }
    const w = stage === 3 ? w3[k] : w4[k]
    /* 4단계: 크기만 다른 것·위치만 다른 것이 꼭 들어감 */
    const near = (x: Where) => Number(x.obj === w.obj && x.prep === w.prep) * 2 + Number(x.size === w.size)
    const cards = shuffle([w, ...shuffle((stage === 3 ? WHERE3 : WHERE4).filter((x) => x !== w)).sort((x, y) => near(y) - near(x)).slice(0, 3)])
    return { id, at: at[k], say: [[isIn(a.en, w), 'en']], help: [[a.ko + '!', 'ko'], [whereKo(w), 'ko']], skill: stage === 3 ? 'en.sent.be' : 'en.sentence', item: `${w.prep}-${w.size ? w.size + '-' : ''}${w.obj}`, cards, ok: cards.indexOf(w) }
  })
}
/** 세 마리를 찾은 뒤 한 번 */
export function countQ(stage: number): Count {
  const ans = stage <= 1 ? 3 : 2
  return { ask: stage <= 1 ? 'found' : 'left', ans, opts: shuffle([1, 2, 3, 4]), skill: stage <= 2 ? 'num.count5' : stage === 3 ? 'num.split' : 'num.sub10', item: 'pg-hide5', show: stage <= 2 ? '' : stage === 3 ? '5는 3과 2' : '5 - 3 = 2' }
}
export const nameOf = (id: string): Say => [up(LAND.find((a) => a.id === id)!.en) + '!', 'en']
