import D from './data.json'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { shuffle, todayKey } from '../../shared/storage'
import type { BotId } from '../../shared/art/characters/snackbots/snackbots.js'
import { sumSay } from '../animal-race/lines'
import { passQ } from '../animal-race/quiz'
import { botStore, COLORS, goalRound, metToday, missionKo, numChoices, rescueMission, ROLL, sized, type Mission, type Phase, type Play, type Stage } from './rounds'
import { N } from './lines'

/* 31번 의뢰서 3-4: 로봇 슛 대결의 공 문제 8가지 (로봇과 상관없이). 한 판에 6가지 — 수 3 · 영어·생각 3 을 번갈아, 겹치지 않게, 지난 판에 빠진 것 먼저 */
export type Kind = 'pins' | 'fill' | 'sweep' | 'order' | 'pass' | 'letter' | 'mix' | 'sized'
export const NUMS: Kind[] = ['pins', 'fill', 'sweep', 'order'], WORDS: Kind[] = ['pass', 'letter', 'mix', 'sized']
/** play = 어느 놀이의 끌기·움직임을 쓰나 (dragOf) */
export type Task = { kind: Kind; play: Play; mission: Mission }
export const WIN_AT = D.shoot.winAt
export const ALL_BOTS = D.bots.map((b) => b.id as BotId)
export function pickKinds(last: string[] = []): Kind[] {
  const three = (l: Kind[]) => shuffle(shuffle(l).sort((a, b) => Number(last.includes(a)) - Number(last.includes(b))).slice(0, 3))
  const [a, b] = shuffle([three(NUMS), three(WORDS)])
  return a.flatMap((x, i) => [x, b[i]])
}
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const stages = (): { num: Stage; en: Stage } => ({ num: (areaStage('num') || 1) as Stage, en: (areaStage('en') || 1) as Stage })
export function makeTask(kind: Kind, st = stages()): Task {
  switch (kind) {
    case 'pins': {
      const total = rnd(6, 9), down = rnd(2, Math.min(5, total - 2)), up = total - down, L = sumSay('-', total, down), ko = '커튼 뒤에 몇 개 서 있을까?'
      const q: Phase = { title: `${total} − ${down} = ?`, sub: ko, ask: [[ko, 'ko'], [L.en, 'en']], help: L.ko, items: numChoices(up, 4, 1, 9), steps: [String(up)], rec: { skill: 'num.sub10', item: `bot${total}-${down}` }, eq: `${total} − ${down} = ${up}`, after: [[L.yes, 'en']] }
      return { kind, play: 'bowling', mission: { panel: { pins: { total, down, curtain: true } }, phases: [ROLL, q] } }
    }
    case 'fill': {
      const T = st.num <= 2 && Math.random() < 0.5 ? 5 : 10, from = T === 5 ? [1, 2, 3, 4] : [5, 6, 7, 8, 9]
      const { k, skill, item } = nextItems('num', 1, { pool: from.map((k) => ({ skill: T === 5 ? 'num.split' : 'num.make10', item: `bot${T}-${k}`, k })), game: 'bot-basket', noReview: true })[0]
      const c = COLORS[rnd(0, 6)], c2 = COLORS.find((x) => x !== c && x !== 'pink' && x !== 'orange')!
      return { kind, play: 'basket', mission: { panel: { frame: T, have: k, c }, phases: [
        { title: '몇 개 더?', sub: '몇 개 더 넣으면 될까?', ask: [['몇 개 더 넣으면 될까?', 'ko']], items: numChoices(T - k, 4, 1, T === 5 ? 5 : 10), steps: [String(T - k)], rec: { skill, item } },
        { title: N[T] + ' balls!', sub: '바구니에 공을 담아 줘!', ask: [['바구니에 공을 담아 줘!', 'ko']], items: Array.from({ length: T - k }, (_, i) => ({ k: i, v: c2, say: c2[0].toUpperCase() + c2.slice(1) + '!', look: { t: 'ball', c: c2 } })), steps: Array(T - k).fill('*'), count: k, fill: true, after: [[N[T] + ' balls!', 'en']] },
      ] } }
    }
    case 'sweep': return { kind, play: 'rescue', mission: rescueMission('mint', st.num >= 4 ? 4 : 3) }
    case 'order': return { kind, play: 'rescue', mission: rescueMission('mango', st.num >= 4 ? 4 : 3) }
    case 'letter': return { kind, play: 'goal', mission: goalRound(st.en >= 3 ? 3 : 2)[0] }
    case 'mix': return { kind, play: 'rescue', mission: rescueMission('cookie', st.en) }
    case 'sized': return { kind, play: 'rescue', mission: sized(st.en, missionKo('melon')) }
    case 'pass': {
      const q = passQ(), title = q.ask.t === 'text' ? q.ask.s : ''
      return { kind, play: 'goal', mission: { phases: [{ title, sub: q.help[0], ask: q.say, help: q.help[0], items: q.opts.map((o, k) => ({ k, v: o.v, say: o.say, word: k === q.ok ? q.heard ?? q.word : undefined, look: { t: 'pal', id: o.v } })), steps: [q.opts[q.ok].v], rec: q.skill ? { skill: q.skill, item: q.item } : undefined, after: q.yes }] } }
    }
  }
}
/** 한 판의 문제 여섯 */
export function makeTasks(): Task[] { const kinds = pickKinds(botStore.get().kinds), st = stages(); botStore.set((s) => ({ ...s, kinds })); return kinds.map((k) => makeTask(k, st)) }

/* ---------- 로봇 ---------- */
/** 고를 로봇 3대 (오늘 안 만난 로봇 먼저) */
export const threeBots = (): BotId[] => { const met = metToday(); return shuffle(ALL_BOTS).sort((a, b) => Number(met.includes(a)) - Number(met.includes(b))).slice(0, 3) }
export const foeOf = (id: BotId): BotId => shuffle(ALL_BOTS.filter((x) => x !== id))[0]
const add = (l: BotId[] = [], id: BotId) => (l.includes(id) ? l : [...l, id])
export function metBot(id: BotId) { const day = todayKey(); botStore.set((s) => ({ ...s, day, today: add(s.day === day ? s.today : [], id), last: s.day === day ? s.last : [], ever: add(s.ever, id) })) }
/** 변신에 성공한 로봇 · 황금 변신 */
export const wonBot = (id: BotId, gold: boolean) => botStore.set((s) => ({ ...s, won: add(s.won, id), gold: gold ? add(s.gold, id) : s.gold }))
