import { premadeFiles, loadPremade } from './useVoice'
import { AUDIO } from './audioConfig'
import { isStrictAudio } from './audioBus'
import { dinoOn } from './settings'

/* 고급 목소리 파일 미리 받아 두기 (비행기 모드에서도 모든 소리가 나오게)
   - 부모 설정 「⬇️ 모두 내려받기」(PremadePanel)와 형 방 자동 받기가 같이 씀
   - 형 방(2026-12-25 수정의뢰서 요청 0): 앱이 켜지고 한가할 때 와이파이(데이터 절약 아님)면 조금씩 저절로 받음 */
export const TTS_CACHE = 'dd-tts'

/* 16차: 형 방 괴물 부품 그림도 「모두 받아 두기」에 같이 (약 1.9MB) */
async function cacheMonster(stop?: () => boolean) {
  if (!isStrictAudio()) return
  const [{ allFiles }, { partURL }] = await Promise.all([import('../games/monster-lab/recipe'), import('../games/monster-lab/draw')])
  try {
    const c = await caches.open('dd-monster')
    for (const f of allFiles()) { if (stop?.()) return; const u = partURL(f); if (!(await c.match(u))) { const r = await fetch(u); if (r.ok && !(await c.match(u))) await c.put(u, r) } }
  } catch { /* 캐시를 못 쓰거나 오프라인 — 놀 때 받음 */ }
}
/** 2027-01-02: 같은 이름으로 다시 만든 소리(예전엔 비어 있던 「문!」「집!」 …)는 저장해 둔 옛 파일을 한 번 지움 → 다음에 들을 때 새로 받음 */
export async function dropRedo() {
  if (typeof window === 'undefined' || !('caches' in window)) return
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'audio/tts/redo.txt'), t = r.ok ? (await r.text()).trim() : '', KEY = 'dundeuni:voiceRedo', sig = t.length + ':' + t.slice(0, 16) + t.slice(-16)
    if (!/^[0-9a-f]{16}/.test(t) || localStorage.getItem(KEY) === sig) return
    const c = await caches.open(TTS_CACHE)
    await Promise.all((t.match(/[0-9a-f]{16}/g) ?? []).map((n) => c.delete(import.meta.env.BASE_URL + 'audio/tts/' + n + '.mp3')))
    localStorage.setItem(KEY, sig)
  } catch { /* 오프라인이면 다음에 */ }
}
/** 받을 소리 목록 — 28번: 공룡나라를 숨긴 방은 공룡나라만 쓰는 소리를 뺌 (파일은 지우지 않음) */
export async function voiceList(): Promise<string[]> {
  const list = premadeFiles()
  if (dinoOn()) return list
  try {
    const t = await (await fetch(import.meta.env.BASE_URL + 'audio/tts/names-dino.txt')).text(), skip = new Set(t.match(/[0-9a-f]{16}/g) ?? [])
    return list.filter((u) => !skip.has(u.slice(-20, -4)))
  } catch { return list }
}
export async function cacheAllVoices(onProgress?: (st: { done: number; fail: number }) => void, workers = 6, stop?: () => boolean) {
  const list = await voiceList()
  let c: Cache | null = null
  try { c = await caches.open(TTS_CACHE) } catch { /* 캐시를 못 쓰는 브라우저 */ }
  const st = { done: 0, fail: 0 }
  onProgress?.({ ...st })
  await cacheMonster(stop)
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
