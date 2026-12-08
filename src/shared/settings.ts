import { createStore } from './storage'
import type { Kind } from './art/svg'

/* 게임방 설정 (dundeuni:settings) — 부모 설정에서 바꿈, 이 기기에만 저장
   아이 이름 기본값은 「형」「동생」 (실명은 부모가 기기에서 직접 입력) */

export type Role = 'hyeong' | 'dong'
export type ColorKey = 'sky' | 'lime' | 'pink' | 'yellow' | 'purple' | 'orange'
export type AvatarPick = { kind: Kind; color: ColorKey }

export type Settings = {
  version: 1
  names: Record<Role, string> // 빈 칸이면 기본 이름
  avatars: Record<Role, AvatarPick>
  volume: number // 0 ~ 1
  dailyLimitMin: number // 하루 놀이 시간(분), 0 = 제한 없음
  restReminder: boolean // 연속 10분 놀면 쉬는 시간
  gamesOff: string[] // 메인에서 숨길 게임 id
  pinPromptDone: boolean // 「화면 고정을 설정할까요?」 다시 보지 않기
  voiceName: string // 읽어주기 목소리 이름 (빈 칸 = 자동으로 가장 자연스러운 것)
  voiceRate: number // 읽어주기 빠르기
  enVoiceName: string // 영어 목소리 (알파벳 몬스터, 빈 칸 = 자동으로 원어민 여자 목소리)
  enVoiceRate: number // 영어 빠르기
  numCardEn: boolean // 숫자 친구 카드에서 영어로도 읽기 (따라 쓰기 복사본이 localStorage 에서 직접 읽음)
  /** 16차: 큰 축하 때 「와아~!」 환호 목소리 (src/shared/voiceFx.ts) */
  cheerVoice?: boolean
  fxLevel: 'auto' | 'high' | 'mid' | 'low' // 축하 효과 양 (자동/많이/보통/조금) — src/shared/effects
  writeFirst: boolean // 쓰기 먼저 (src/shared/writing.ts)
  writeGoal: number // 다른 놀이가 열리기까지 쓸 글자 수
  writeEveryMin: number // 다른 놀이를 이만큼(분) 하면 다시 쓰기
}

export const DEFAULT_NAMES: Record<Role, string> = { hyeong: '형', dong: '동생' }

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  names: { hyeong: '', dong: '' },
  avatars: { hyeong: { kind: 'bear', color: 'sky' }, dong: { kind: 'bunny', color: 'lime' } },
  volume: 0.9,
  dailyLimitMin: 0,
  restReminder: true,
  gamesOff: [],
  pinPromptDone: false,
  voiceName: '',
  voiceRate: 0.92,
  enVoiceName: '',
  enVoiceRate: 0.9,
  numCardEn: true,
  fxLevel: 'auto',
  cheerVoice: true,
  writeFirst: false, /* 2026-12-08: 우선 꺼 둠 (부모 설정 맨 위에서 켜기) */
  writeGoal: 5,
  writeEveryMin: 10,
}

export const settingsStore = createStore<Settings>('settings', DEFAULT_SETTINGS)
export const useSettings = settingsStore.use

export const nameOf = (s: Settings, r: Role) => s.names[r]?.trim() || DEFAULT_NAMES[r]
