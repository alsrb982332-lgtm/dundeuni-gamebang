/* 아이(방)별 설정 한 곳 (형 방 수정의뢰서 2026-12-25 — 「아이별 설정 파일 분리」)
   - 판정 기준·학습 단계처럼 아이마다 달라야 하는 숫자는 여기서만 바꿈
   - 1단계 복사본(따라 쓰기)은 window.ddKidCfg() 로 읽음
   - 동생 방은 아직 예전 동작 그대로 (strict: false) — 동생 방에 맞춘 초안은 `추가 개발 앱/` 의 적용 가이드에 */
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
export type KidConfig = {
  /** 학습 단계 (8장 커리큘럼: 1~4) */
  stage: 1 | 2 | 3 | 4
  trace: { name: NameTraceCfg }
}

export const KID_CONFIG: Record<RoomId, KidConfig> = {
  hyeong: {
    stage: 2,
    trace: { name: { strict: true, startTol: 7, tol: 8, fill: 0.9, look: 3, failDemo: 3, widen: 1.3, layout: 'spec' } },
  },
  dong: {
    stage: 1,
    trace: { name: { strict: false, startTol: 16, tol: 12, fill: 0.8, look: 12, failDemo: 3, widen: 1.3, layout: 'old' } },
  },
}

export const kidConfig = (): KidConfig => KID_CONFIG[ROOM ?? 'hyeong']

declare global { interface Window { ddKidCfg?: () => KidConfig } }
if (typeof window !== 'undefined') window.ddKidCfg = kidConfig
