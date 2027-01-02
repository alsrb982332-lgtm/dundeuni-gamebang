import P from './pops.json'
import { WORDS, josa } from '../../games/hangul-town/data'
import { T as NT } from '../../games/num-think/lines'
import ND from '../../games/num-think/data.json'

/* 13번 E: 원래 게임 안에 넣는 배움 질문 (한 판에 2개까지 — LearnPop.tsx 가 큰 축하 뒤에 띄움)
   질문은 모두 자료에서 만들고, 말은 popLines() 로 미리 고급 목소리를 만듦 (scripts/collect-lines.mjs)
   - 그림은 이모지, 보기 글자는 보조. 틀려도 벌 없음 (Quiz 와 같은 규칙) */
export type PopOpt = { id: string; pic?: string; label?: string }
export type PopQ = { kind: string; skill: string; item: string; top?: string; topRow?: string[]; grid?: { thing: string; at: string }; ask: string[]; opts: PopOpt[]; ans: string | string[]; after?: string[]; cols?: number; noRecord?: boolean }

const pick = <T,>(a: readonly T[], rnd: () => number) => a[Math.floor(rnd() * a.length)]
const shuffle = <T,>(a: readonly T[], rnd: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** 겹치지 않게 k 개 (key 가 같으면 하나만) */
const distinct = <T,>(a: T[], key: (x: T) => string, k: number, not: string[] = []) => { const seen = new Set(not); const out: T[] = []; for (const x of a) { const kk = key(x); if (!seen.has(kk)) { seen.add(kk); out.push(x) } if (out.length >= k) break } return out }
const ANIMAL_THEMES = new Set(['animal', 'sea', 'dino', 'ride'])
const animals = () => WORDS.filter((w) => ANIMAL_THEMES.has(w.theme) && w.mim)
/** 문장 앞 「○○가 」 를 떼고 남은 말 (문장 사다리) */
const predOf = (w: { w: string; s: string }) => { const h = josa(w.w, '이') + ' '; return w.s.startsWith(h) ? w.s.slice(h.length) : null }
const ladderWords = () => WORDS.filter((w) => predOf(w))
const KOR_N = ['', '하나', '둘', '셋']
const SEQ_ASK = ['먼저 할 일은 뭘까?', '그다음에 할 일은 뭘까?', '마지막에 할 일은 뭘까?']
const BIG = ['더 큰 공룡은 어느 쪽일까?', '더 작은 공룡은 어느 쪽일까?']

export const MAKERS: Record<string, (rnd: () => number) => PopQ> = {
  /* 공룡나라: 서수 · 셋이 나누기 · 크다/작다 */
  ordinal: (rnd) => {
    const row = shuffle(P.dinos, rnd).slice(0, 5), k = 1 + Math.floor(rnd() * 5)
    return { kind: 'ordinal', skill: 'num.ordinal', item: 'pop-ord' + k, topRow: ['🚩', ...row], ask: [NT.ord(k, false)], opts: row.map((e, i) => ({ id: String(i), pic: e })), ans: String(k - 1), cols: 5 }
  },
  share3: (rnd) => {
    const each = 1 + Math.floor(rnd() * 3), all = each * 3
    return { kind: 'share3', skill: 'num.split', item: 'pop-share' + all, top: '🍪'.repeat(all) + '\ndino:50dino:26dino:71', ask: [`쿠키 ${['', '', '', '세', '', '', '여섯', '', '', '아홉'][all]} 개를 공룡 세 마리가 똑같이 나누면?`, '한 마리에 몇 개일까?'], opts: [1, 2, 3].map((n) => ({ id: String(n), pic: '🍪'.repeat(n), label: String(n) })), ans: String(each), after: [NT.n(each)] }
  },
  bigSmall: (rnd) => {
    const big = rnd() < 0.5, e = pick(P.dinos, rnd)
    return { kind: 'bigSmall', skill: 'ko.adj', item: big ? 'pop-big' : 'pop-small', ask: [BIG[big ? 0 : 1]], opts: [{ id: 'b', pic: e, label: '' }, { id: 's', pic: e, label: '' }], ans: big ? 'b' : 's', cols: 2 }
  },
  /* 상상도화지: 문장 사다리 (누가 → 무엇을 해요) — 그럴듯하면 모두 맞음 */
  ladder: (rnd) => {
    const L = ladderWords(), w = pick(L, rnd)
    const others = distinct(shuffle(L, rnd), (x) => predOf(x)!, 3, [predOf(w)!])
    const opts = shuffle([w, ...others], rnd).map((x) => ({ id: predOf(x)!, label: predOf(x)!.replace(/[.!]$/, ''), pic: x.e }))
    return { kind: 'ladder', skill: 'ko.sentence.3', item: 'pop-ladder:' + w.w, top: w.e, ask: [josa(w.w, '이') + ' 무엇을 할까?'], opts, ans: opts.map((o) => o.id), after: [josa(w.w, '이') + ','], noRecord: true }
  },
  /* 퍼즐: 자리 (위·아래·왼쪽·오른쪽) */
  position: (rnd) => {
    const [name, e] = pick(P.placeThings, rnd), [at] = pick(P.places, rnd)
    return { kind: 'position', skill: 'think.space', item: 'pop-pos:' + at, grid: { thing: e, at }, ask: [`${josa(name, '은')} 상자의 어디에 있을까?`], opts: P.places.map(([p, a]) => ({ id: p, pic: a, label: p })), ans: at, after: [at + '!'], cols: 4 }
  },
  /* 괴물 그림판: 꾸미는 말 */
  adj: (rnd) => {
    const w = pick(WORDS.filter((x) => x.adj), rnd)
    const others = distinct(shuffle(WORDS.filter((x) => x.adj && x.theme !== w.theme && x.adj !== w.adj), rnd), (x) => x.w, 3, [w.w])
    return { kind: 'adj', skill: 'ko.adj', item: 'pop-adj:' + w.w, top: w.e, ask: [`${josa(w.w, '은')} 어떨까?`], opts: shuffle([w, ...others], rnd).map((x) => ({ id: x.w, label: x.adj })), ans: w.w, after: [w.adj + '!'], cols: 1 }
  },
  /* 누구 소리일까: 흉내 말 짝 */
  mim: (rnd) => {
    const A = animals(), w = pick(A, rnd)
    const others = distinct(shuffle(A.filter((x) => x.mim !== w.mim), rnd), (x) => x.mim, 3, [w.mim])
    return { kind: 'mim', skill: 'ko.onomat', item: 'pop-mim:' + w.w, ask: [`${w.mim}! 누구일까?`], opts: shuffle([w, ...others], rnd).map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: w.w, after: [`${w.mim}, ${w.w}!`] }
  },
  /* 댄스파티: 왼쪽·오른쪽 · 셋에 박수 */
  leftRight: (rnd) => {
    const r = rnd() < 0.5
    return { kind: 'leftRight', skill: 'think.space', item: r ? 'pop-right' : 'pop-left', top: '🕺', ask: [r ? '오른쪽으로 쿵! 어느 쪽일까?' : '왼쪽으로 쿵! 어느 쪽일까?'], opts: [{ id: 'l', pic: '⬅️' }, { id: 'r', pic: '➡️' }], ans: r ? 'r' : 'l', cols: 2 }
  },
  clap3: () => ({ kind: 'clap3', skill: 'num.ordinal', item: 'pop-clap3', top: '👏', ask: ['하나, 둘, 셋! 셋에 박수를 쳐 볼까?', '박수는 몇에 칠까?'], opts: [1, 2, 3, 4].map((n) => ({ id: String(n), pic: '●'.repeat(n), label: KOR_N[n] })), ans: '3', after: ['셋에 짝!'], cols: 2 }),
  /* 마음 날씨: 「~해서 ~해요」 (기분 12가지) */
  feelCause: (rnd) => {
    const [c, e, f] = pick(P.causes, rnd)
    /* 18차 9번: 보기 4개 — 헷갈리지 않게 다른 쪽 기분에서 (슬퍼요 ↔ 걱정돼요 같은 것이 같이 나오면 정답이 둘) */
    const pos = (x: string) => FEEL_POS.includes(x)
    const others = shuffle(P.feelings.filter(([x]) => x !== f && pos(x) !== pos(f)), rnd).slice(0, 3)
    return { kind: 'feelCause', skill: 'ko.sentence.2', item: 'pop-feel:' + f, top: e, ask: [`${c} 기분이 어떨까?`], opts: shuffle([P.feelings.find(([x]) => x === f)!, ...others], rnd).map(([x, fe]) => ({ id: x, pic: fe, label: x })), ans: f, after: [`${c} ${f}.`] }
  },
  /* 습관 놀이: 먼저 · 다음 · 마지막 */
  sequence: (rnd) => {
    const s = pick(P.sequences, rnd), k = Math.floor(rnd() * 3)
    return { kind: 'sequence', skill: 'think.order', item: 'pop-seq:' + s.name + k, ask: [s.name + '!', SEQ_ASK[k]], opts: shuffle(s.steps, rnd).map(([t, e]) => ({ id: t, pic: e, label: t.replace(/[.!]$/, '') })), ans: s.steps[k][0], after: [s.steps[k][0]] }
  },
  /* 동화책: 왜 그럴까 · 첫 글자 */
  why: (rnd) => {
    const c = pick(ND.cause, rnd), ok = shuffle(c.ok, rnd).slice(0, 2), no = shuffle(c.no, rnd).slice(0, 1), all = shuffle([...ok, ...no], rnd)
    return { kind: 'why', skill: 'think.cause', item: 'pop-why:' + c.q, top: c.scene, ask: [c.q, ...all.map(([w]) => w + '.')] /* 보기도 읽어 줌 */, opts: all.map(([w, e]) => ({ id: w, pic: e, label: w })), ans: ok.map(([w]) => w), after: ['그럴 수도 있겠다!'] }
  },
  firstSyl: (rnd) => {
    const w = pick(WORDS.filter((x) => x.w.length >= 2), rnd)
    const others = shuffle([...new Set(WORDS.map((x) => x.w[0]))].filter((s) => s !== w.w[0]), rnd).slice(0, 3)
    return { kind: 'firstSyl', skill: 'ko.word.whole', item: 'pop-syl:' + w.w, top: w.e, ask: [`${josa(w.w, '은')} 어떤 글자로 시작할까?`], opts: shuffle([w.w[0], ...others], rnd).map((s) => ({ id: s, label: s })), ans: w.w[0], after: [w.w + '!'], cols: 2 }
  },
}
/** 18차 9번: 기분 고르기 보기 — 좋은 기분 쪽 (나머지는 힘든 기분·졸려요·심심해요) */
const FEEL_POS = ['기뻐요', '신나요', '뿌듯해요', '고마워요', '놀라워요']
/** 게임마다 낼 수 있는 질문 (번갈아) */
export const POP_KINDS: Record<string, string[]> = {
  dino: ['ordinal', 'share3', 'bigSmall'],
  /* 상상도화지: 21차부터 질문 창 없음 — 배움은 든든이 부탁·이야기 만들기로 (그리는 중에 창을 띄우지 않음) */
  puzzle: ['position'],
  'sound-quiz': ['mim'],
  'dance-party': ['leftRight', 'clap3'],
  'maeum-nalssi': ['feelCause'],
  'banjjak-habits': ['sequence'],
  storybook: ['why', 'firstSyl'],
}

/** 미리 만들 말 (collect-lines) */
export function popLines(): string[] {
  const out = new Set<string>()
  const add = (t: string) => out.add(t)
  for (let k = 1; k <= 5; k++) add(NT.ord(k, false))
  for (const n of [1, 2, 3]) { add(`쿠키 ${['', '', '', '세', '', '', '여섯', '', '', '아홉'][n * 3]} 개를 공룡 세 마리가 똑같이 나누면?`); add(NT.n(n)) }
  add('한 마리에 몇 개일까?'); BIG.forEach(add)
  for (const w of ladderWords()) { add(josa(w.w, '이') + ' 무엇을 할까?'); add(josa(w.w, '이') + ','); add(predOf(w)!) }
  for (const [name] of P.placeThings) add(`${josa(name, '은')} 상자의 어디에 있을까?`)
  for (const [p] of P.places) add(p + '!')
  for (const w of WORDS) if (w.adj) { add(`${josa(w.w, '은')} 어떨까?`); add(w.adj + '!') }
  for (const w of animals()) { add(`${w.mim}! 누구일까?`); add(`${w.mim}, ${w.w}!`) }
  for (const t of ['오른쪽으로 쿵! 어느 쪽일까?', '왼쪽으로 쿵! 어느 쪽일까?', '하나, 둘, 셋! 셋에 박수를 쳐 볼까?', '박수는 몇에 칠까?', '셋에 짝!', '그럴 수도 있겠다!']) add(t)
  for (const [c, , f] of P.causes) { add(`${c} 기분이 어떨까?`); add(`${c} ${f}.`) }
  for (const s of P.sequences) { add(s.name + '!'); for (const [t] of s.steps) add(t) }
  SEQ_ASK.forEach(add)
  for (const c of ND.cause) { add(c.q); for (const [w] of [...c.ok, ...c.no]) add(w + '.') }
  for (const w of WORDS) if (w.w.length >= 2) { add(`${josa(w.w, '은')} 어떤 글자로 시작할까?`); add(w.w + '!') }
  return [...out]
}
