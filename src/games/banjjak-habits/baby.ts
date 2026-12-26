import type { Act } from '../../shared/actor/moves'
import { HABITS, stepsFor, type Habit } from './data/habits'

/* 17차 D-7 아기 습관 놀이 (React 없이): 단계는 2~3개, 말은 단계 이름 두 낱말 */
export const pic = (e: string) => (e === 'svg:toothbrush' ? '🪥' : e.startsWith('svg:') ? '⭐' : e)
export const ACTS: Record<string, Act> = { walk: 'cheer', put: 'clap', say: 'wave', pour: 'surprise', bubbles: 'laugh', scrub: 'laugh', wear: 'cheer', eat: 'eat', sit: 'nod', squeeze: 'clap', sleep: 'nod' }
export const babySteps = (h: Habit) => stepsFor(h, 'dong', false).slice(0, 3).map((s) => ({ id: s.id, e: pic(s.icon), word: s.label + '!', sfx: s.sfx, act: s.act ?? 'say' }))
/** 정리 놀이: 통 2개 (인형 · 자동차) */
export const BINS = [{ id: 'toy', w: '인형', e: '🧸', items: ['🧸', '🐰', '🐻'] }, { id: 'car', w: '자동차', e: '🚗', items: ['🚗', '🚌', '🚒'] }]
export const babyHabitLines = () => [...new Set([...HABITS.flatMap((h) => babySteps(h).map((s) => s.word)), ...BINS.map((b) => b.w + '!')])].map((text) => ({ text, lang: 'ko-KR' }))
