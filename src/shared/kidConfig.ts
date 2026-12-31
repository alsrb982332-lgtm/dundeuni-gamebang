/* 아이(방)별 설정 한 곳 (형 방 수정의뢰서 2026-12-25 — 「아이별 설정 파일 분리」)
   - 판정 기준·학습 단계처럼 아이마다 달라야 하는 숫자는 여기서만 바꿈
   - 1단계 복사본(따라 쓰기)은 window.ddKidCfg() 로 읽음
   - 동생 방은 17차 의뢰서 E-1 값 (만 2세 6개월: 아기 단계 0 · 넉넉한 판정) */
import { ROOM, type RoomId } from './room'

export type NameTraceCfg = {
  /** true = 심화 이름편 판정 (자동으로 그어 주지 않음, 순서·방향 지켜야 다음 획) */
  strict: boolean
  /** 시작점에서 이만큼 안에서 시작해야 인정 (글자 칸 100 기준) */
  startTol: number
  /** 선 벗어남 허용폭 (글자 칸 너비의 %) */
  tol: number
  /** 한 획을 이만큼 채우면 완성 (0~1) */
  fill: number
  /** 한 번에 앞으로 나갈 수 있는 길이 (건너뛰어 긋기 막기, 칸 100 기준) */
  look: number
  /** 같은 획을 이만큼 실패하면 시범을 한 번 보여 줌 */
  failDemo: number
  /** 시범 뒤 허용폭을 이만큼 넓힘 (배) */
  widen: number
  /** 한글 글자꼴 배치: spec = 의뢰서 표(네모 칸 100×100), old = 예전 */
  layout: 'spec' | 'old'
}
/** 틀렸을 때·가만히 있을 때 도와주기 (알파벳 몬스터 등 고르기 놀이) */
export type CoachCfg = {
  /** 이만큼 가만히 있으면 요청을 다시 말함 (ms) */
  idleMs: number
  /** 가만히 있을 때 다시 말하기 최대 횟수 (한 문제에) */
  idleMax: number
  /** 이 횟수만큼 틀리면 보기 하나를 줄임 */
  removeAt: number
  /** 이 횟수만큼 틀리면 정답을 살짝 반짝임 */
  glowAt: number
}
/** 마음일기 녹화 (형 방 수정의뢰서 요청 13) */
export type DiaryCfg = {
  /** true = 단계를 하나씩 확실히 끝내는 녹화 (셋·둘·하나 → 빨간 불 → 다 말했어 버튼) */
  strict: boolean
  /** 질문 하나 최대 녹화 (초) */
  maxSec: number
  /** 말을 시작한 뒤 이만큼 조용하면 끝 (ms) */
  silenceMs: number
  /** 「다 말했어」 버튼이 눌리기까지 (ms) — 실수로 바로 끝내지 않게 */
  doneAfterMs: number
  /** 말을 안 하면 이만큼마다 마음이가 손짓 응원 (ms, 소리 없음) */
  cheerMs: number
  /** 질문이 끝나고 「셋, 둘, 하나」 전 쉼 (ms) */
  preMs: number
  /** 끝난 뒤 녹화를 멈추기 전 여유 (ms) */
  tailMs: number
  /** 「다시 찍을래」 최대 횟수 (한 질문에) */
  retakes: number
  /** 남은 공간이 이것보다 적으면 부모 화면에 알림 (GB) */
  lowSpaceGB: number
}
/** 상상도화지 (요청 11) */
export type DohwajiCfg = {
  /** 도화지에 올릴 수 있는 그림 수 (실기기에서 버벅이지 않는 수로 조정) */
  maxItems: number
  /** 손으로 그린 선을 한 장의 그림으로 합쳐 그리기 */
  mergeInk: boolean
  /** 움직이기 모드가 아닐 때 스티커 자체 움직임 멈춤 */
  pauseIdle: boolean
  /** 영어 배우기 (톡톡 단어·미션·세어 보기·내 그림 이야기·단어 앨범) */
  english: boolean
}
/** 25번 1-3: 누르는 간격 (말이 끝나고 tailMs 뒤, 적어도 minMs, 길어도 maxMs) — shared/pace.ts */
export type PaceCfg = { minMs: number; tailMs: number; maxMs: number }
/** 하루 새 영어 낱말 수 (요청 12 — 여러 놀이에서 다시 나오게) */
export type LearnCfg = { newWordsPerDay: number }
/** 마음 날씨 (요청 12) */
export type HeartCfg = { openFeel: boolean; english: boolean; extras: boolean }
/** 습관 놀이 (요청 12) */
export type HabitsCfg = { english: boolean; count: boolean; sort: boolean }
/** 동화책 (요청 12) */
export type StoryCfg = { review: boolean; tapWords: boolean }
/** 아이 정보 — 실제 이름·사진·성까지 쓴 이름은 여기 쓰지 않음 (부모 설정에서 그 기기에만 저장: settings.names · dundeuni-faces · fullNames · nameWords) */
export type ProfileCfg = {
  /** 이름이 없을 때 부르는 말 (목소리도 늘 이 말 — 실명은 글자로만) */
  call: '형' | '동생'
  /** 방 대표 색 · 아바타 (설정에서 바꾸기 전 기본) */
  color: string
  avatar: string
  /** 「오늘의 학습」 하루 권장 시간 (분, 8장: 10~15분) */
  dailyLearnMin: number
}
export type KidConfig = {
  profile: ProfileCfg
  /** 학습 단계 (8장 커리큘럼: 1~4 · 17차: 0 = 아기 단계) */
  stage: 0 | 1 | 2 | 3 | 4
  trace: { name: NameTraceCfg }
  coach: CoachCfg
  diary: DiaryCfg
  dohwaji: DohwajiCfg
  learn: LearnCfg
  pace: PaceCfg
  heart: HeartCfg
  habits: HabitsCfg
  story: StoryCfg
}

export const KID_CONFIG: Record<RoomId, KidConfig> = {
  hyeong: {
    profile: { call: '형', color: '#4F94E8', avatar: 'bear', dailyLearnMin: 15 },
    stage: 2,
    trace: { name: { strict: true, startTol: 7, tol: 8, fill: 0.9, look: 3, failDemo: 3, widen: 1.3, layout: 'spec' } },
    coach: { idleMs: 8000, idleMax: 2, removeAt: 2, glowAt: 3 },
    diary: { strict: true, maxSec: 60, silenceMs: 4000, doneAfterMs: 2000, cheerMs: 10000, preMs: 300, tailMs: 500, retakes: 2, lowSpaceGB: 1 },
    dohwaji: { maxItems: 50 /* 22차 부모 요청: 최대 50개 */, mergeInk: true, pauseIdle: true, english: true },
    learn: { newWordsPerDay: 4 },
    pace: { minMs: 1500, tailMs: 300, maxMs: 3000 },
    heart: { openFeel: true, english: true, extras: true },
    habits: { english: true, count: true, sort: true },
    story: { review: true, tapWords: true },
  },
  dong: {
    profile: { call: '동생', color: '#F7A541', avatar: 'bunny', dailyLearnMin: 5 },
    stage: 0,
    trace: { name: { strict: false, startTol: 20, tol: 18, fill: 0.7, look: 14, failDemo: 1, widen: 1.5, layout: 'spec' } },
    coach: { idleMs: 6000, idleMax: 2, removeAt: 1, glowAt: 1 },
    diary: { strict: true, maxSec: 20, silenceMs: 5000, doneAfterMs: 1500, cheerMs: 8000, preMs: 300, tailMs: 500, retakes: 1, lowSpaceGB: 1 },
    dohwaji: { maxItems: 50, mergeInk: true, pauseIdle: true, english: true },
    learn: { newWordsPerDay: 2 },
    pace: { minMs: 1500, tailMs: 300, maxMs: 4000 },
    heart: { openFeel: true, english: false, extras: true },
    habits: { english: false, count: false, sort: true },
    story: { review: true, tapWords: true },
  },
}

export const kidConfig = (): KidConfig => KID_CONFIG[ROOM ?? 'hyeong']

declare global { interface Window { ddKidCfg?: () => KidConfig } }
if (typeof window !== 'undefined') window.ddKidCfg = kidConfig
