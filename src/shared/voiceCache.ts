import { premadeFiles, loadPremade } from './useVoice'
import { AUDIO } from './audioConfig'
import { isStrictAudio } from './audioBus'

/* 고급 목소리 파일 미리 받아 두기 (비행기 모드에서도 모든 소리가 나오게)
   - 부모 설정 「⬇️ 모두 내려받기」(PremadePanel)와 형 방 자동 받기가 같이 씀
   - 형 방(2026-12-25 수정의뢰서 요청 0): 앱이 켜지고 한가할 때 와이파이(데이터 절약 아님)면 조금씩 저절로 받음 */
export const TTS_CACHE = 'dd-tts'

export async function cacheAllVoices(onProgress?: (st: { done: number; fail: number }) => void, workers = 6, stop?: () => boolean) {
  const list = premadeFiles()
  let c: Cache | null = null
  try { c = await caches.open(TTS_CACHE) } catch { /* 캐시를 못 쓰는 브라우저 */ }
  const st = { done: 0, fail: 0 }
  onProgress?.({ ...st })
  const queue = [...list]
  await Promise.all(Array.from({ length: workers }, async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      if (stop?.()) return
      try {
        if (c && (await c.match(u))) { st.done++; continue }
        const r = await fetch(u)
        if (!r.ok) throw new Error(String(r.status))
        if (c && !(await c.match(u))) await c.put(u, r.clone())
        st.done++
      } catch { st.fail++ }
      if ((st.done + st.fail) % 25 === 0) onProgress?.({ ...st })
    }
  }))
  onProgress?.({ ...st })
  return st
}

/** 형 방: 저절로 받기 (한 번에 2개씩, 화면이 꺼지거나 오프라인이면 멈춤) */
export function autoCacheVoices() {
  if (!isStrictAudio() || !AUDIO.AUTO_CACHE_VOICES || typeof window === 'undefined' || !('caches' in window)) return
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; type?: string } }).connection
  if (conn?.saveData || conn?.type === 'cellular') return
  setTimeout(async () => {
    await loadPremade()
    void cacheAllVoices(undefined, 2, () => document.hidden || !navigator.onLine)
  }, AUDIO.AUTO_CACHE_DELAY_MS)
}
