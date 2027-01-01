/* 19차 1-2: 문제를 내는 놀이가 있는 기술 (단계 올리기는 이 기술만 셈 — 낼 곳이 없는 기술 때문에 단계가 막히지 않게)
   새 놀이가 기술을 기록하기 시작하면 여기에 넣을 것. issued.test.ts 가 코드에서 기술 이름을 찾아 이 목록과 맞는지 봄 */
import SKILLS from './skills.json'
import { dinoOn } from '../settings'

/** 아직 낼 곳이 없는 기술 (모두 생기면 빈 목록) */
export const NOT_YET: string[] = []

const ALL = (SKILLS.skills as { id: string }[]).map((s) => s.id)
export const ISSUED = new Set(ALL.filter((id) => !NOT_YET.includes(id)))
/** 28번 의뢰서: 공룡나라에서만 (거의) 내던 기술 — 공룡나라를 숨긴 방은 단계 계산에서 뺌 (크기 차례: 알 크기 순서. 습관 놀이의 가끔 나오는 질문만으로는 10번을 채우기 어려움) */
export const DINO_ONLY = ['think.order']
export const issued = (id: string, dino = dinoOn()) => ISSUED.has(id) && (dino || !DINO_ONLY.includes(id))
