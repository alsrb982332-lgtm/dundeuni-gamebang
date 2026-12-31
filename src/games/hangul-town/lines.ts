import { BASIC_CONS, BRIDGE, CHAIN, join, josa, POND, ROWS, TRAIN, WORDS, split } from './data'

/* 13번 B 한글 마을: 자료에서 만드는 말 — 화면도 이 함수로 말하고, scripts/collect-lines.mjs 도 allLines() 로 모아 고급 목소리를 만듦
   (문장 기차는 낱말 칸마다 따로 읽음: 「하얀 토끼가」「숲에서」「당근을」「먹어요.」) */
const hasB = (w: string) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return k >= 0 && k <= 11171 && k % 28 > 0 }
const ro = (c: string) => { const j = split(c)?.jong; return j && j !== 'ㄹ' ? '으로' : '로' }
export const T = {
  word: (w: string) => w + '!',
  find: (w: string) => josa(w, '은') + ' 어디 있을까?',
  mim: (m: string) => m + '!',
  /* 24차 (부모 요청): 흉내말만 「폭신폭신!」 하면 무엇을 고르라는지 몰라서 → 한 문장으로 */
  rang: (m: string) => (hasB(m) ? '이랑' : '랑'),
  mimAsk: (m: string) => `${m}! ${m}${T.rang(m)} 어울리는 그림은 뭘까?`,
  sAsk: (s: string) => `${s} 어떤 그림 이야기일까?`,
  adjFind: (adj: string) => josa(adj, '을') + ' 찾아봐!',
  adj: (adj: string) => adj + '!',
  s: (s: string) => s,
  syl: (c: string) => c,
  subj: (w: string) => josa(w, '이'),
  adjWord: (adj: string) => adj,
  subjAdj: (adj: string, w: string) => adj + ' ' + josa(w, '이'),
  obj: (w: string) => josa(w, '을'),
  verb: (v: string) => v + '.',
  place: (p: string) => p,
  why: (w: string) => w,
  then: (t: string) => t + '.',
  link: (why: string, then: string) => why + ' ' + then + '.',
  opp: (a: string) => `${a}! ${a}의 반대말은 뭘까?`,
  chainAsk: (w: string) => w.at(-1)! + ro(w.at(-1)!) + ' 시작하는 말은?',
}

export function allLines(): string[] {
  const out = new Set<string>()
  const add = (t: string) => { if (t) out.add(t) }
  for (const w of WORDS) { add(T.word(w.w)); add(T.find(w.w)); add(T.mim(w.mim)); add(T.mimAsk(w.mim)); add(T.adjFind(w.adj)); add(T.adj(w.adj)); add(T.s(w.s)); add(T.sAsk(w.s)) }
  for (const r of ROWS) for (const c of BASIC_CONS) add(T.syl(join(c, r.v)))
  for (const b of BRIDGE.words) { add(T.word(b.w)); add(T.syl(b.base)) }
  for (const s of TRAIN.subjects) { add(T.subj(s.w)); add(T.subjAdj(s.adj, s.w)); add(T.adjWord(s.adj)) }
  for (const o of TRAIN.objects) add(T.obj(o.w))
  for (const v of [...TRAIN.verbs1, ...TRAIN.verbs2]) add(T.verb(v.w))
  for (const p of TRAIN.places) add(T.place(p.w))
  for (const l of TRAIN.links) { add(T.why(l.why)); add(T.then(l.then)); add(T.link(l.why, l.then)) }
  for (const r of POND.riddles) add(r.q)
  for (const pair of POND.opposites) for (const [a] of pair) { add(T.opp(a)); add(T.word(a)) }
  for (const w of CHAIN) add(T.chainAsk(w.w))
  return [...out]
}
