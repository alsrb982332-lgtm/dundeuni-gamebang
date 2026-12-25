/* 14차 C-2: 형 방은 기계 목소리(speechSynthesis)를 쓰지 않음
   게임방 창과 1단계 복사본(iframe — 머리 스크립트가 parent.ddNoTTS 로 바꿔 끼움) 모두 소리 없는 대역으로.
   말은 고급 목소리 파일로만 나오고, 파일이 없는 말은 조용히 건너뛰며 「놀이 중에 들은 문장」에 남김 (useVoice).
   대역의 speak() 는 소리 없이 곧바로 끝 신호(onend)를 보내서, 기다리는 코드가 멈추지 않게 함 */
type U = { onstart?: (() => void) | null; onend?: (() => void) | null }
export const silentSpeech = {
  speaking: false,
  pending: false,
  paused: false,
  onvoiceschanged: null,
  speak(u: U) { setTimeout(() => { try { u.onend?.() } catch { /* 무시 */ } }, 0) },
  cancel() { /* 소리 없음 */ },
  pause() { /* 소리 없음 */ },
  resume() { /* 소리 없음 */ },
  getVoices() { return [] },
  addEventListener() { /* 소리 없음 */ },
  removeEventListener() { /* 소리 없음 */ },
}
export function installNoTTS() {
  if (typeof window === 'undefined') return
  ;(window as unknown as { ddNoTTS?: unknown }).ddNoTTS = silentSpeech
  try { Object.defineProperty(window, 'speechSynthesis', { value: silentSpeech, configurable: true }) } catch { /* 못 바꾸는 브라우저 */ }
}
