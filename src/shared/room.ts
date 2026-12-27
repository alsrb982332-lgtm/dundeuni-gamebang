/* 18차 (2026-12-10): 형제별 게임방 — 주소 2개 (추가 개발 앱/11번 의뢰서 A장)
   /dundeuni-gamebang/hyeong/ = 형 방 · /dundeuni-gamebang/dong/ = 동생 방 · /dundeuni-gamebang/ = 방 고르기
   - 입구 HTML(hyeong/index.html · dong/index.html)이 window.__ROOM__ 을 정함 → 방 안에서는 바꿀 수 없음
   - 저장: 방별 기록은 dundeuni:<방>:<이름>, 1단계 복사본 기록은 <방>.dino.* 처럼 앞에 방 이름
     기기 공통(아이 이름·아바타·목소리·소리 크기·축하 효과 …)은 DEVICE_NAMES 에 적은 것만 — 빠뜨리면 방별이 기본
   - 주소·코드에는 실명 없이 hyeong / dong 만 씀 (화면의 방 이름은 부모 설정의 아이 이름으로 채움)
   이 파일은 다른 모듈을 불러오지 않음 (저장소보다 먼저 실행돼야 해서) */
export type RoomId = 'hyeong' | 'dong'

declare global {
  interface Window {
    __ROOM__?: string
    /** 1단계 복사본(iframe)이 방을 읽음 */
    ddRoom?: () => RoomId | null
    /** 1단계 복사본(iframe)이 저장 키를 방 키로 바꿈 */
    ddKey?: (key: string) => string
  }
}

const read = (): RoomId | null => {
  if (typeof window === 'undefined') return null
  const r = window.__ROOM__
  return r === 'hyeong' || r === 'dong' ? r : null
}
/** 지금 방 (방 고르기 화면·시험에서는 null) */
export const ROOM: RoomId | null = read()
/** 이 방의 아이 */
export const roomKid = (): RoomId => ROOM ?? 'hyeong'
export const isBabyRoom = () => ROOM === 'dong'

/** 기기 공통 저장 이름 (dundeuni:<이름> 그대로) — 두 방이 같이 씀 */
export const DEVICE_NAMES = ['settings', 'fx', 'heard', 'fps', 'autolog']
/** 방별로 나누는 1단계 복사본 저장 이름 앞부분 */
const LEGACY = /^(dino|trace|blocks)\./
const SCOPED = /^(hyeong|dong|device|rooms):/

/** localStorage 키 → 지금 방의 키 (방이 없으면 그대로) */
export function scopeKey(key: string, room: RoomId | null = ROOM): string {
  if (!room) return key
  if (LEGACY.test(key)) return room + '.' + key
  if (key.startsWith('dundeuni:')) {
    const rest = key.slice('dundeuni:'.length)
    if (SCOPED.test(rest) || DEVICE_NAMES.includes(rest)) return key
    return `dundeuni:${room}:${rest}`
  }
  return key
}

if (typeof window !== 'undefined') {
  window.ddRoom = () => ROOM
  window.ddKey = (k) => scopeKey(k)
}
