import { createStore } from '../../shared/storage'
import { addSticker } from '../../shared/useStickers'
import { nextLevel } from './logic'

/* 알파벳 몬스터 저장 (dundeuni:alpha-monster) */
export const GAME_ID = 'alpha-monster'

type Store = {
  version: 1
  findLevel: number // 찾아 주기 단계 1~3
  streak: number // 첫 번에 맞힌 게 이어진 수
  fed: number // 먹인 음식 수 (모두)
  found: number // 찾은 그림 수 (모두)
  rounds: number // 끝낸 판 수
  talked: number // 같이 놀기에서 대답한 수 (10차)
  settings: { level: number } // 0 = 자동, 1~3 고정
}

export const alphaStore = createStore<Store>('alpha-monster', { version: 1, findLevel: 1, streak: 0, fed: 0, found: 0, rounds: 0, talked: 0, settings: { level: 0 } })

export const findLevelNow = () => {
  const s = alphaStore.get()
  return s.settings.level || s.findLevel
}

export function recordFed() { alphaStore.set((s) => ({ ...s, fed: s.fed + 1 })) }

/** 찾아 주기 한 문제 끝: firstTry = 처음 누른 게 정답 */
export function recordFound(firstTry: boolean) {
  alphaStore.set((s) => {
    const n = nextLevel(s.findLevel, firstTry ? s.streak + 1 : 0)
    return { ...s, found: s.found + 1, findLevel: n.level, streak: n.streak }
  })
}

export function recordTalk() { alphaStore.set((s) => ({ ...s, talked: (s.talked ?? 0) + 1 })) }

export function finishRound() {
  alphaStore.set((s) => ({ ...s, rounds: s.rounds + 1 }))
  addSticker(GAME_ID, { icon: '🍽️' })
}

export const setAlphaLevel = (level: number) => alphaStore.set((s) => ({ ...s, settings: { ...s.settings, level } }))
