import D from './data.json'

/* 29번 의뢰서 (2027-01-01): 공룡 마을의 말 — 모두 data.json 의 pairs [영어, 우리말]. 화면도 목소리 만들기(collect-lines)도 이 표만 씀 (React 없이) */
export type PairId = keyof typeof D.pairs
export const P = D.pairs as unknown as Record<PairId, [en: string, ko: string]>
export const has = (id: string): id is PairId => id in D.pairs
/** 문장인가 (글자를 조금 작게: 영어 40·우리말 28) */
export const isLong = (id: PairId) => P[id][0].length > 13 || P[id][1].length > 11
/** 공룡이 하는 말 — 영어·우리말 모두 밝은 아이 목소리(Leda) */
const DINO_SAYS = /^(h\.|f\.(me|i\.)|thanks$|better$|hello$|w\.(start|mom)$|m\.(happy|sad|angry|scared|surprised|s\.))/
export const toneOfPair = (id: PairId): 'high' | undefined => (DINO_SAYS.test(id) ? 'high' : undefined)
/** 공룡 이름 (우리말만 — 1-1의 예외) */
export const nameLine = (name: string) => name + '!'
/** 만들 목소리: [문장, 말, 높낮이] */
export function dvLines(): [string, string, ('high' | undefined)][] {
  const out: [string, string, ('high' | undefined)][] = []
  for (const id of Object.keys(P) as PairId[]) { const t = toneOfPair(id); out.push([P[id][0], 'en-US', t], [P[id][1], 'ko-KR', t]) }
  for (const d of D.footprints.dinos) out.push([nameLine(d.name), 'ko-KR', undefined])
  return out
}
