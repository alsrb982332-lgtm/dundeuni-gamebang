/* 19차 1-2: 문제를 내는 놀이가 있는 기술 (단계 올리기는 이 기술만 셈 — 낼 곳이 없는 기술 때문에 단계가 막히지 않게)
   새 놀이가 기술을 기록하기 시작하면 여기에 넣을 것. issued.test.ts 가 코드에서 기술 이름을 찾아 이 목록과 맞는지 봄 */
import SKILLS from './skills.json'

/** 아직 낼 곳이 없는 기술 (모두 생기면 빈 목록) */
export const NOT_YET: string[] = []

const ALL = (SKILLS.skills as { id: string }[]).map((s) => s.id)
export const ISSUED = new Set(ALL.filter((id) => !NOT_YET.includes(id)))
export const issued = (id: string) => ISSUED.has(id)
