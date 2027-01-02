import D from './data.json'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { drawWords, FIRST_KO, isPal, type FirstWord } from '../../shared/learn/firstWords'
import { shuffle, todayKey } from '../../shared/storage'
import type { BallColor, BotId } from '../../shared/art/characters/snackbots/snackbots.js'

import { hardEn, hardNum, listenQ, whoQ } from '../animal-race/easy'
import { bugPass } from '../animal-race/bugs'
import type { Q } from '../animal-race/quiz'
import { botStore, COLORS, metToday, missionKo, numChoices, rescueMission, ROLL, type Item, type Mission, type Phase, type Play, type Say, type Stage } from './rounds'
import { BABY, N, up } from './lines'

/* 31번 로봇 슛 대결의 공 문제 (로봇과 상관없이)
   2027-01-02 부모 요청 + 33번 2-1: 한 판 6문제 → 4문제 (영어 2 · 수 2 를 번갈아, 지난 판에 빠진 것 먼저). 질문은 우리말, 영어는 낱말 하나 */
export type Kind = 'pins' | 'fill' | 'sweep' | 'order' | 'pass' | 'color' | 'sized' | 'thing'
export const NUMS: Kind[] = ['pins', 'fill', 'sweep', 'order'], WORDS: Kind[] = ['pass', 'color', 'sized', 'thing']
/** play = 어느 놀이의 끌기·움직임을 쓰나 (dragOf) · first = 처음 낱말 20개 가운데 답 */
export type Task = { kind: Kind; play: Play; mission: Mission; first?: string }
/** 문제 4개 + 거꾸로 세기 = 10점 만점 (아이에게 숫자로 보여 주지 않음) */
export const TASKS = 4, BOT_FULL = TASKS * 2 + 2
export const WIN_AT = D.shoot.winAt
export const ALL_BOTS = D.bots.map((b) => b.id as BotId)
export function pickKinds(last: string[] = []): Kind[] {
  const two = (l: Kind[]) => shuffle(shuffle(l).sort((a, b) => Number(last.includes(a)) - Number(last.includes(b))).slice(0, TASKS / 2))
  const [a, b] = shuffle([two(NUMS), two(WORDS)])
  return a.flatMap((x, i) => [x, b[i]])
}
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const stages = (): { num: Stage; en: Stage } => ({ num: (hardNum() ? areaStage('num') : 1) as Stage, en: (hardEn() ? areaStage('en') : 1) as Stage })
const LISTEN: Say = [FIRST_KO.listen, 'ko'], YES: Say = [FIRST_KO.yes, 'ko'], SUB = '잘 듣고 골라 봐!'
const PASS_COLORS: BallColor[] = ['red', 'blue', 'yellow', 'green', 'purple', 'pink']
const mk = (l: Omit<Item, 'k'>[]): Item[] => l.map((x, k) => ({ ...x, k }))
const look = (q: Q, k: number): Item['look'] => { const l = q.opts[k].look; return l.t === 'pal' ? { t: 'pal', id: l.id } : { t: 'pic', e: l.t === 'pic' ? l.e : '⭐' } }
/** 쉬운 문제(easy.ts) → 골대에 슛 */
const shoot = (kind: Kind, q: Q): Task => ({ kind, play: 'goal', first: q.more ? q.first : undefined, mission: { phases: [{ title: q.ask.t === 'name' || q.ask.t === 'text' ? q.ask.s : '', sub: SUB, ask: q.say, items: q.opts.map((o, k) => ({ k, v: o.v, say: o.say, look: look(q, k) })), steps: [q.opts[q.ok].v], rec: q.skill ? { skill: q.skill, item: q.item } : undefined, first: q.first, bug: q.bug, after: [...q.yes, ...(q.more ?? [])] }] } })
export function makeTask(kind: Kind, st = stages(), word?: FirstWord): Task {
  switch (kind) {
    case 'pins': { /* 5개까지, 커튼 없이 */
      const total = rnd(3, 5), down = rnd(1, total - 1), left = total - down
      const q: Phase = { title: '몇 개 서 있지?', sub: '핀을 누르면 같이 세어 줄게', ask: [['몇 개 서 있지?', 'ko']], help: '몇 개 서 있지?', items: numChoices(left, 4, 1, 5), steps: [String(left)], rec: { skill: 'num.sub10', item: `bot${total}-${down}` }, after: [YES, [N[left] + '!', 'en']] }
      return { kind, play: 'bowling', mission: { panel: { pins: { total, down } }, phases: [{ ...ROLL, ask: [[ROLL.sub, 'ko']] }, q] } }
    }
    case 'fill': { /* 5 만들기 */
      const T = st.num >= 3 ? 10 : 5, from = T === 5 ? [1, 2, 3, 4] : [5, 6, 7, 8, 9]
      const { k, skill, item } = nextItems('num', 1, { pool: from.map((k) => ({ skill: T === 5 ? 'num.split' : 'num.make10', item: `bot${T}-${k}`, k })), game: 'bot-basket', noReview: true })[0] ?? { k: rnd(1, 4), skill: 'num.split', item: 'bot5' }
      const c = COLORS[rnd(0, 6)], c2 = COLORS.find((x) => x !== c && x !== 'pink' && x !== 'orange')!
      return { kind, play: 'basket', mission: { panel: { frame: T, have: k, c }, phases: [
        { title: '몇 개 더?', sub: '몇 개 더 넣으면 될까?', ask: [['몇 개 더 넣으면 될까?', 'ko']], items: numChoices(T - k, 4, 1, T === 5 ? 5 : 10), steps: [String(T - k)], rec: { skill, item } },
        { title: '공을 담아 줘!', sub: '바구니에 공을 담아 줘!', ask: [['바구니에 공을 담아 줘!', 'ko']], items: mk(Array.from({ length: T - k }, () => ({ v: c2, say: up(c2) + '!', look: { t: 'ball', c: c2 } }))), steps: Array(T - k).fill('*'), count: k, fill: true },
      ] } }
    }
    case 'sweep': { /* 5개까지 */
      const total = rnd(3, 5), k = rnd(1, 2), left = total - k, say = k === 1 ? BABY.sweep1 : BABY.sweep2
      return { kind, play: 'rescue', mission: { phases: [
        { title: say, sub: say, ask: [[say, 'ko']], help: missionKo('mint'), items: mk(Array.from({ length: total }, (_, i) => ({ v: 'b', say: up(COLORS[i % 7]) + '!', look: { t: 'ball', c: COLORS[i % 7] } }))), steps: Array(k).fill('*'), count: 0 },
        { title: '몇 개 남았지?', sub: '이제 몇 개 남았지?', ask: [['이제 몇 개 남았지?', 'ko']], hold: true, items: numChoices(left, 4, 1, 5), steps: [String(left)], rec: { skill: 'num.count10', item: `bot${total}-${k}` }, after: [YES, [N[left] + '!', 'en']] },
      ] } }
    }
    case 'order': { /* 1~10 안에서 4개 */
      const lo = rnd(1, 7), a = [0, 1, 2, 3].map((i) => lo + i), ko = missionKo('mango')
      return { kind, play: 'rescue', mission: { phases: [{ title: `${lo} 부터!`, sub: ko, ask: [[ko, 'ko'], [N[lo] + '!', 'en']], help: ko, items: mk(shuffle(a).map((x) => ({ v: String(x), say: N[x] + '!', look: { t: 'ball', c: COLORS[x % 7], text: String(x) } }))), steps: a.map(String), ordered: true, rec: { skill: 'num.read10', item: 'bot-order' + lo }, after: [YES] }] } }
    }
    case 'color': {
      const l = shuffle(PASS_COLORS).slice(0, 4), c = l[0], t = up(c) + '!'
      return { kind, play: 'rescue', mission: { phases: [{ title: t, sub: SUB, ask: [LISTEN, [t, 'en']], items: mk(shuffle(l).map((x) => ({ v: x, say: up(x) + '!', word: x, look: { t: 'ball', c: x } }))), steps: [c], rec: { skill: 'en.word.listen', item: c }, after: [YES, [t, 'en']] }] } }
    }
    case 'sized': {
      const m = rescueMission('melon', 1), p = m.phases[0], v = p.steps[0], t = up(v) + '!'
      return { kind, play: 'rescue', mission: { phases: [{ ...p, title: t, sub: SUB, ask: [LISTEN, [t, 'en']], help: undefined, after: [YES, [t, 'en']] }] } }
    }
    case 'thing': return shoot(kind, listenQ(word ?? drawWords(1, (w) => !isPal(w))[0]))
    case 'pass': if (!word && Math.random() < 1 / 3) return shoot(kind, bugPass()) /* 34번: 셋에 한 번은 곤충 */
      return Math.random() < 0.5 ? shoot(kind, listenQ(word ?? drawWords(1, isPal)[0])) : shoot(kind, whoQ(drawWords(4, isPal)))
  }
}
/** 한 판의 문제 넷 */
export function makeTasks(): Task[] { const kinds = pickKinds(botStore.get().kinds), st = stages(); botStore.set((s) => ({ ...s, kinds })); return kinds.map((k) => makeTask(k, st)) }

/* ---------- 로봇 ---------- */
/** 고를 로봇 3대 (오늘 안 만난 로봇 먼저) */
export const threeBots = (): BotId[] => { const met = metToday(); return shuffle(ALL_BOTS).sort((a, b) => Number(met.includes(a)) - Number(met.includes(b))).slice(0, 3) }
export const foeOf = (id: BotId): BotId => shuffle(ALL_BOTS.filter((x) => x !== id))[0]
const add = (l: BotId[] = [], id: BotId) => (l.includes(id) ? l : [...l, id])
export function metBot(id: BotId) { const day = todayKey(); botStore.set((s) => ({ ...s, day, today: add(s.day === day ? s.today : [], id), last: s.day === day ? s.last : [], ever: add(s.ever, id) })) }
/** 변신에 성공한 로봇 · 황금 변신 */
export const wonBot = (id: BotId, gold: boolean) => botStore.set((s) => ({ ...s, won: add(s.won, id), gold: gold ? add(s.gold, id) : s.gold }))
