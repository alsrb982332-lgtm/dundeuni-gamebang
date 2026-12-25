/* 17차 (2026-12-26): 방마다 다른 점을 한 곳에서 — 흩어진 ROOM === 'hyeong' 조건을 두 가지로 나눔
   ① 품질(그림·움직임·소리·화면 틀) = 두 방이 똑같음  ② 놀이 규칙(괴물 연구소·배움·쓰기 미션) = 방마다 다름
   방이 없을 때(방 고르기 화면·시험)는 모두 꺼짐 — 예전과 같음 */
import { ROOM, type RoomId } from './room'

export type Features = {
  /** 점토 그림 + Fluent 그림 */
  clay: boolean
  /** 움직이는 캐릭터(배우) */
  actors: boolean
  /** 목소리 통로 하나·누른 소리 먼저 */
  strictAudio: boolean
  /** 기계 목소리 막기 */
  noTTS: boolean
  /** 큰 화면 틀 (html[data-ui=big]) */
  bigUi: boolean
  /** 끝없이 움직이는 장식은 한 화면 3개까지 */
  calm: boolean
  /** 괴물 연구소: 모두 / 아기 규칙 */
  lab: 'full' | 'baby'
  /** 내 공룡 키우기 */
  myDino: boolean
  /** 배움: 형 방 과정 / 아기 놀이 길 */
  learn: 'full' | 'baby'
  /** 쓰기 미션이 저절로 열림 */
  writeMission: boolean
}
export const FEATURES: Record<RoomId, Features> = {
  hyeong: { clay: true, actors: true, strictAudio: true, noTTS: true, bigUi: true, calm: true, lab: 'full', myDino: true, learn: 'full', writeMission: true },
  dong: { clay: true, actors: true, strictAudio: true, noTTS: true, bigUi: true, calm: true, lab: 'baby', myDino: true, learn: 'baby', writeMission: false },
}
/** 지금 방에서 이 기능이 켜져 있나 (방이 없으면 꺼짐) */
export const has = (f: { [K in keyof Features]: Features[K] extends boolean ? K : never }[keyof Features]): boolean => !!ROOM && FEATURES[ROOM][f]

declare global { interface Window { ddHas?: (f: string) => boolean } }
/* 1단계 복사본(iframe)도 같은 표를 봄 */
if (typeof window !== 'undefined') window.ddHas = (f) => !!ROOM && !!(FEATURES[ROOM] as unknown as Record<string, unknown>)[f]
