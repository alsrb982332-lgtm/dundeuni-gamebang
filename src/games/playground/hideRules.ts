import { nextItems } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { alike } from './marchRules'
import { isIn, LAND, SPOTS, WHERE3, WHERE4, whereKo, type Cover, type Say, type Where } from './lines'
import { animal, up } from '../animal-race/lines'
import { bugClash, PG } from '../animal-race/bugs'

/* 28번 4장 · 32번 2-6 살금살금 숨바꼭질 규칙 (React 없이): 동물 3마리가 3곳에 하나씩
   2027-01-02 부모 「어른도 어렵다」: 5곳 → 3곳, 숨은 곳에 이름을 써 둠(대문자·소문자), 말은 「Fox!」 한 낱말, 수 질문은 뺌 */
export const HIDE_N = 3
/** 1·2단계 손전등 · 3·4단계는 처음에 맞힌 것이 이만큼이면 성공 */
export const LIGHTS = 2 /* 34번 */, SCENE_NEED = 2
export type Find = { id: string; at: Cover; say: Say[]; help: Say[]; skill: string; item: string; /** 3·4단계 장면 카드 */ cards?: Where[]; ok?: number }

const TALL = ['giraffe', 'kangaroo']
/** carry = 지난 판에 못 찾은 친구부터 · size = 장면 카드 수 */
export function makeHide(stage: number, { carry = [] as Find[], size = HIDE_N, /** 34번: 곤충 세 마리 (1·2단계) */ bugs = false } = {}): Find[] {
  const pool = (bugs && stage <= 2 ? PG.hide.map(animal) : LAND).map((a) => ({ skill: 'en.word.listen', item: a.en, id: a.id }))
  const ids: string[] = carry.map((c) => c.id)
  for (const c of nextItems('en', pool.length, { pool, game: 'pg-hide', noReview: false })) if (ids.length < HIDE_N && !ids.includes(c.id) && !ids.some((x) => alike(x, c.id) || bugClash(x, c.id))) ids.push(c.id)
  /* 키 큰 친구는 맨 먼저 (머리가 다 보여 웃긴 장면) */
  if (!carry.length) ids.sort((a, b) => Number(TALL.includes(b)) - Number(TALL.includes(a)))
  const at = shuffle(SPOTS.map((s) => s.id)), old = carry.flatMap((c) => (c.cards ? [c.cards[c.ok!]] : [])), mix = (l: Where[]) => [...old, ...shuffle(l.filter((x) => !old.includes(x)))], w3 = mix(WHERE3), w4 = mix(WHERE4)
  return ids.map((id, k): Find => {
    const a = animal(id)
    /* 2단계는 하나도 안 보임 (Seek deep) — 들리는 말은 같음 */
    if (stage <= 2) return { id, at: at[k], say: [nameOf(id)], help: [[a.ko + '!', 'ko']], skill: 'en.word.listen', item: a.en }
    const w = stage === 3 ? w3[k] : w4[k]
    /* 4단계: 크기만 다른 것·위치만 다른 것이 꼭 들어감 */
    const near = (x: Where) => Number(x.obj === w.obj && x.prep === w.prep) * 2 + Number(x.size === w.size)
    const cards = shuffle([w, ...shuffle((stage === 3 ? WHERE3 : WHERE4).filter((x) => x !== w)).sort((x, y) => near(y) - near(x)).slice(0, size - 1)])
    return { id, at: at[k], say: [[isIn(a.en, w), 'en']], help: [[a.ko + '!', 'ko'], [whereKo(w), 'ko']], skill: stage === 3 ? 'en.sent.be' : 'en.sentence', item: `${w.prep}-${w.size ? w.size + '-' : ''}${w.obj}`, cards, ok: cards.indexOf(w) }
  })
}

export const nameOf = (id: string): Say => [up(animal(id).en) + '!', 'en']
