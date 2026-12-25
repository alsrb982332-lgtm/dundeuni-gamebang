import type { KidConfig } from './kidConfig'

/* 동생 방 설정 「초안」 (형 방 수정의뢰서 9장 — 아직 적용하지 않음)
   - 기능은 형 방과 똑같이 켜고, 시작 난이도는 1단계 · 쓰기 판정은 가장 넉넉하게
   - 적용 방법: kidConfig.ts 의 KID_CONFIG.dong 을 이 값으로 바꾸고, audioConfig.ts 의 strictAudioRooms 에 'dong' 을 더함
     (자세한 순서·되돌리기는 이 PC 의 「추가 개발 앱」 폴더 적용 가이드) */
export const DONG_DRAFT: KidConfig = {
  profile: { call: '동생', color: '#F7A541', avatar: 'bunny', dailyLearnMin: 10 },
  stage: 1,
  trace: { name: { strict: true, startTol: 16, tol: 14, fill: 0.75, look: 12, failDemo: 2, widen: 1.5, layout: 'spec' } },
  coach: { idleMs: 10000, idleMax: 2, removeAt: 1, glowAt: 2 },
  diary: { strict: true, maxSec: 30, silenceMs: 5000, doneAfterMs: 2000, cheerMs: 8000, preMs: 300, tailMs: 500, retakes: 1, lowSpaceGB: 1 },
  dohwaji: { maxItems: 15, mergeInk: true, pauseIdle: true, english: true },
  learn: { newWordsPerDay: 3 },
  heart: { openFeel: true, english: true, extras: true },
  habits: { english: true, count: true, sort: true },
  story: { review: true, tapWords: true },
}
