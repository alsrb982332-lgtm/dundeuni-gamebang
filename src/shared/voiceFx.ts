import { isSpeaking, premadeURL, textKey, trackFx } from './useVoice'
import { settingsStore } from './settings'

/* 16차 (2026-12-08, 부모 요청 「효과음도 음성 AI 로 할 수 있는 건」): 목소리 효과음
   - 큰 축하 때 「와아~!」「야호!」 같은 짧은 환호 (고급 목소리 파일 — npm run voices 가 만듦)
   - 안내 목소리와 따로 울림 (말을 끊지 않음), 조금 작게. 하나가 끝나기 전엔 겹쳐 틀지 않음
   - 파일이 없으면(아직 안 받았거나 오프라인 첫 실행) 조용히 건너뜀 — 만든 효과음(sfx)은 그대로 나옴
   - 부모 설정 「축하 목소리」로 끌 수 있음 (settings.cheerVoice) */
export const VOICE_FX = {
  cheer: ['와아~!', '우와, 최고야!', '야호!', '짝짝짝! 잘했어!', '대단해!', '해냈다!'],
  dingdong: ['딩동댕!'],
} as const
export type VoiceFx = keyof typeof VOICE_FX

/** 고급 목소리로 미리 만들 문장 (scripts/collect-lines.mjs) */
export const voiceFxLines = () => Object.values(VOICE_FX).flat()

const blobs = new Map<string, string>()
let busy = false
let last = ''

export async function voiceFx(kind: VoiceFx, volume = 0.6) {
  if (busy || settingsStore.get().cheerVoice === false) return
  const list = VOICE_FX[kind]
  let text: string = list[Math.floor(Math.random() * list.length)]
  if (text === last && list.length > 1) text = list[(list.indexOf(text as never) + 1) % list.length]
  last = text
  const url = premadeURL(textKey(text, 'ko-KR'))
  if (!url) return
  busy = true
  try {
    let src = blobs.get(url)
    if (!src) { const r = await fetch(url); if (!r.ok) throw 0; src = URL.createObjectURL(await r.blob()); blobs.set(url, src) }
    if (isSpeaking()) return /* 17차: 안내 말과 겹치지 않게 — 말하는 중이면 건너뜀 */
    const a = new Audio(src)
    trackFx(a)
    a.volume = volume
    await new Promise<void>((res) => { a.onended = () => res(); a.onerror = () => res(); setTimeout(res, 3000); a.play().catch(() => res()) })
  } catch { /* 없으면 조용히 */ } finally { busy = false; trackFx(null) }
}
