import DATA from './data/egg-moves.json'
import { areaStage, nextItems, withNewCap, type Cand } from '../../../../shared/learn/engine'
import { createStore, shuffle } from '../../../../shared/storage'
import { apart, dinoGroup } from '../../../../shared/art/dinoGroups'
import { CLAY_DINOS } from '../../../../shared/art/clay'
import { BWORDS } from '../../../baby-play/data'
import { TRAIN_ORDER, trainLetter, WORD_LIST, type Word } from '../../logic'
import { poolFor } from '../../play'
import { availableAt, curL, learned } from '../spelling/spell'
import { TUNE, type Cfg, type EggItem } from './engine'

/* 20번 알 팡팡: 한 판에 낼 알 고르기 (놀이 단계 = 학습 엔진의 영어 단계)
   1 그림(종류가 서로 다름) → 2 그림(같은 종류 + 색 알) → 3 첫소리 글자 → 4 낱말을 글자 차례로 */
export type Move = keyof typeof DATA.moves
export type EggW = EggItem & {
  kind: 'pic' | 'letter' | 'color'
  /** 알에 그리는 그림 (이모지 · who:bear · egg:red) 또는 글자 */
  face: string
  /** 깨진 뒤 움직이는 그림 */
  body: string
  move: Move
  /** 말·카드에 쓰는 낱말 */
  word?: Word
  en: string
  ko: string
  /** 스펠링: 몇 번째 낱말의 몇 번째 글자 */
  sp?: { w: Word; at: number }
}
const MOVE_OF = new Map(Object.entries(DATA.moves).flatMap(([m, l]) => l.map((w) => [w, m as Move] as const)))
export const moveOfWord = (en: string) => MOVE_OF.get(en)
const FACE = DATA.face as Record<string, string>, BODY = DATA.body as Record<string, string>
const groupsOf = (en: string) => DATA.alike.map((g, i) => (g.includes(en) ? 'a' + i : '')).filter(Boolean)
const isClay = (en: string) => DATA.clay.includes(en)
const BY_EN = new Map(WORD_LIST.map((w) => [w.en, w]))

export function picItem(w: Word, o: { ko?: string; pic?: string } = {}): EggW {
  const face = isClay(w.en) ? 'who:' + w.en : FACE[w.en] ?? o.pic ?? w.pic
  return { id: w.id, pic: face, cat: w.category, groups: groupsOf(w.en), kind: 'pic', face, body: isClay(w.en) ? face : BODY[w.en] ?? face, move: moveOfWord(w.en) ?? 'wiggle', word: w, en: w.en, ko: o.ko ?? w.ko }
}
/** 이 놀이에 낼 수 있는 낱말 (움직임이 있는 것만, 색은 따로) */
export const movable = (l: Word[]) => l.filter((w) => MOVE_OF.has(w.en) && w.category !== 'color')
export const allItems = (): EggW[] => movable(WORD_LIST).map((w) => picItem(w))

const COLORS = ['red', 'blue', 'yellow', 'green', 'pink'], COLOR_BODY: Record<string, string> = { red: '🔴', blue: '🔵', yellow: '🟡', green: '🟢', pink: '🌸' }
export const colorItem = (en: string): EggW => ({ id: 'color-' + en, pic: 'egg:' + en, cat: 'color', kind: 'color', face: 'egg:' + en, body: COLOR_BODY[en], move: 'bounce', word: BY_EN.get(en), en, ko: BY_EN.get(en)?.ko ?? '' })

/* 모양이나 소리가 헷갈리는 글자는 같이 내지 않음 */
const LET = ['bdpq', 'mnh', 'ckq', 'csz', 'ilj', 'gj', 'aeiou', 'uvwy', 'ftl', 'nru']
export function letterItem(l: string, body?: Word, sp?: EggW['sp']): EggW {
  const w = body ?? trainLetter(l).words[0], p = picItem(w)
  return { ...p, id: 'l-' + l, pic: 'l-' + l, cat: 'letter', groups: LET.flatMap((g, i) => (g.includes(l) ? ['l' + i] : [])), kind: 'letter', face: l, en: l, sp }
}
/** 첫소리로 낼 수 있는 글자: 대표 낱말(「B… bear」)에 움직임이 있는 것 */
export const eggLetters = () => TRAIN_ORDER.filter((l) => { const w = trainLetter(l).words[0]; return !!w && MOVE_OF.has(w.en) })

/* ---------- 기록 (dundeuni:<방>:eggpop) ---------- */
export type EggState = { version: 1; dinos: number[]; last: number; one: boolean[]; two: boolean; slowOk: number }
export const eggStore = createStore<EggState>('eggpop', { version: 1, dinos: [], last: 0, one: [], two: false, slowOk: 0 })
/** 1단계에서 최근 10개 가운데 8개를 첫 번에 맞히면 2단계로 */
export function noteStep1(ok: boolean) {
  eggStore.set((s) => { const one = [...s.one, ok].slice(-10); return { ...s, one, two: s.two || (one.length >= 10 && one.filter(Boolean).length >= 8) } })
}
/** 대왕 알 공룡: 아직 못 만난 것부터, 바로 앞에 나온 것과 닮지 않게. 맨 처음은 티라노사우루스 */
export function nextDino(s = eggStore.get(), rnd = Math.random): number {
  if (!s.dinos.length) return 50
  const left = CLAY_DINOS.filter((n) => !s.dinos.includes(n)), base = left.length ? left : CLAY_DINOS
  const ok = base.filter((n) => dinoGroup(n) !== dinoGroup(s.last)), l = ok.length ? ok : base
  return apart(l)[Math.floor(rnd() * apart(l).length)]
}
export function sawDino(no: number) { eggStore.set((s) => ({ ...s, dinos: s.dinos.length >= CLAY_DINOS.length ? [no] : [...new Set([...s.dinos, no])], last: no })) }

export type Round = { step: 0 | 1 | 2 | 3 | 4; skill: string; targets: EggW[]; pool: EggW[]; cfg: Cfg; bossFrom?: EggW[]; dino: number }
const CFG: Cfg = { lanes: 3, fall: TUNE.FALL, boss: true, helpAt: 2 }
export function eggStep(): 1 | 2 | 3 | 4 { const s = areaStage('en'); return s >= 3 ? 4 : s === 2 ? 3 : eggStore.get().two ? 2 : 1 }

/** 새 낱말은 하루 한도 안에서. 모자라면 아는 쉬운 낱말로 채움 (적어도 3개) */
function choose(skill: string, items: EggW[], n: number, key: (x: EggW) => string): EggW[] {
  const pool = items.map((x): Cand & { x: EggW } => ({ skill, item: key(x), x }))
  const out = nextItems('en', n, { pool: withNewCap('en', pool), game: 'en-eggpop' }).map((c) => c.x)
  for (const x of items) if (out.length < Math.min(3, n) && !out.some((o) => o.id === x.id)) out.push(x)
  return out
}
export function makeRound(step: 1 | 2 | 3 | 4 = eggStep()): Round {
  const words = movable(poolFor(false)).map((w) => picItem(w)), dino = nextDino()
  const base = words.length >= 12 ? words : allItems()
  if (step === 4) {
    const L = curL(), sp = availableAt(L).map((x) => BY_EN.get(x.w)).filter((w): w is Word => !!w && w.en.length === 3 && MOVE_OF.has(w.en)).map((w) => picItem(w))
    if (sp.length >= 2) {
      const two = choose('en.spell.tiles', sp, 2, (x) => x.en).slice(0, 2), letters = [...learned(L)].map((l) => letterItem(l))
      const targets = two.flatMap((x) => [...x.en].map((l, at): EggW => ({ ...letterItem(l, x.word, { w: x.word!, at }), short: at < 2 })))
      return { step, skill: 'en.spell.tiles', targets, pool: letters, cfg: { ...CFG, ordered: true }, bossFrom: [...two, ...shuffle(base).filter((x) => !two.some((t) => t.id === x.id || t.groups!.some((g) => x.groups!.includes(g))))], dino }
    }
    step = 3
  }
  if (step === 3) {
    const l = eggLetters().map((x) => letterItem(x))
    return { step, skill: 'en.letter.sound', targets: choose('en.letter.sound', l, 5, (x) => x.en), pool: TRAIN_ORDER.map((x) => letterItem(x)), cfg: CFG, dino }
  }
  const targets = choose('en.word.listen', base, 5, (x) => x.en)
  if (step === 2 && targets.length >= 4) targets[2] = colorItem(shuffle(COLORS)[0])
  /* 그림은 이번 판에 쓸 것만 받게: 문제 낱말 + 같은 종류 셋씩 + 다른 종류 몇 개 */
  const near = shuffle(base).filter((x) => !targets.some((t) => t.id === x.id)), cnt: Record<string, number> = {}
  const extra = near.filter((x) => { cnt[x.cat] = (cnt[x.cat] ?? 0) + 1; return cnt[x.cat] <= (targets.some((t) => t.cat === x.cat) ? (step === 2 ? 5 : 1) : 1) })
  return { step, skill: 'en.word.listen', targets, pool: [...targets.filter((t) => t.kind !== 'color'), ...extra, ...(step === 2 ? COLORS.map(colorItem) : [])], cfg: { ...CFG, sameCat: step === 2 }, dino }
}

/* ---------- 동생 방 「알 톡톡」 — 우리말로 묻고 영어는 듣기만 ---------- */
const ONE: Record<string, string> = { grapes: 'grape', shoes: 'shoe', socks: 'sock' }
export const babyItems = (): EggW[] => BWORDS.flatMap((b) => { const en = ONE[b.en] ?? b.en, w = BY_EN.get(en); return w && MOVE_OF.has(en) ? [{ ...picItem(w, { ko: b.w, pic: b.e }), cat: b.theme, en: b.en }] : [] })
export function babyRound(today: string[]): Round {
  const all = babyItems(), mine = all.filter((x) => today.includes(x.ko)), from = mine.length >= 3 ? mine : all
  const targets = nextItems('ko', 3, { pool: from.map((x) => ({ skill: 'ko.baby.word', item: x.ko, x })), game: 'bw-egg' }).map((c) => c.x)
  const pool = shuffle(from).slice(0, 10), have = new Set(targets.map((t) => t.id))
  const fill = [...pool, ...shuffle(all).slice(0, 6)].filter((x) => !have.has(x.id) && !!have.add(x.id))
  return { step: 0, skill: 'ko.baby.word', targets, pool: [...targets, ...fill], cfg: { lanes: 2, fall: eggStore.get().slowOk >= 2 ? 9 : 0, boss: false, helpAt: 1, hatch: 4.4 }, dino: 50 }
}
