import { createStore, todayKey } from '../../shared/storage'

/* 13번 F 오늘의 학습 기록 (dundeuni:<방>:todayLearn) — 오늘 어디까지 했는지만 (연속 기록 없음) */
export type StepId = 'ko' | 'mt' | 'en' | 'play'
export const STEPS: StepId[] = ['ko', 'mt', 'en', 'play']
export type TLState = { version: 1; day: string; step: StepId; started: boolean; done: boolean }
export const tlStore = createStore<TLState>('todayLearn', { version: 1, day: '', step: 'ko', started: false, done: false })
/** 오늘 상태 (날이 바뀌면 처음부터) */
export const todayState = (s = tlStore.get(), now = new Date()): TLState => (s.day === todayKey(now) ? s : { version: 1, day: todayKey(now), step: 'ko', started: false, done: false })
export const todayDone = (now = new Date()) => todayState(tlStore.get(), now).done
