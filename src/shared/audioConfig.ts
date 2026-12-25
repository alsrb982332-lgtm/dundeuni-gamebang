/* 소리 관리자 숫자 모음 (형 방 수정의뢰서 2026-12-25, 요청 0)
   소리 관련 기준 숫자는 모두 여기서만 바꿈. 지금은 형 방만 「엄격한 소리 규칙」을 씀 — strictAudioRooms */
import type { RoomId } from './room'

export const AUDIO = {
  /** 엄격한 소리 규칙을 쓰는 방 (동생 방은 아직 예전 그대로) */
  strictAudioRooms: ['hyeong'] as RoomId[],
  /** 목소리와 목소리 사이 쉼 (ms) — 0.2~0.3초 */
  GAP_MS: 250,
  /** 끝 신호가 안 올 때: 파일 길이 + 이만큼 뒤 다음으로 (ms) */
  FALLBACK_EXTRA_MS: 1000,
  /** 파일 길이를 모를 때 최대 기다림 (ms) */
  FALLBACK_MAX_MS: 20000,
  /** 같은 버튼 연타는 이 시간 안에 한 번만 (ms) */
  DEBOUNCE_MS: 300,
  /** 손가락을 대고 이 시간 안에 나온 말은 「누른 음성」 (그 밖은 「안내 음성」) (ms) */
  PRESS_WINDOW_MS: 450,
  /** 화면을 나갈 때 소리 줄이며 끄기 (ms) */
  FADE_MS: 50, /* 14차 B: 0.15 → 0.05초, 완전히 멈춘 뒤 다음 소리 */
  /** 목소리가 나오는 동안 배경 소리(음악) 크기 비율 */
  DUCK: 0.2,
  /** 효과음이 끝날 때까지 목소리가 기다리는 최대 시간 (ms) */
  SFX_MAX_WAIT_MS: 900,
  /** 형 방: 와이파이에서 한가할 때 고급 목소리 파일을 미리 모두 받아 둠 (비행기 모드 대비) */
  AUTO_CACHE_VOICES: false, /* 14차 A-1: 끔 — 노는 중에 뒤에서 받지 않음 */
  /** 앱이 켜지고 이만큼 지나서 미리 받기 시작 (ms) */
  AUTO_CACHE_DELAY_MS: 20000,
} as const
