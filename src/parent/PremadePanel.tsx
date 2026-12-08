import { useEffect, useState } from 'react'
import { Tap } from '../shared/Tap'
import { premadeFiles, sayText } from '../shared/useVoice'
import { unlockAudio } from '../shared/sfx'

/* 🎙️ 고급 목소리 (구글 클라우드 음성으로 미리 만든 파일, 2026-12-08)
   - 게임 소리는 모두 이 목소리가 먼저 (엄마·아빠 녹음은 지금 쓰지 않음)
   - 파일은 처음 들을 때 받아 이 태블릿에 저장 → 「모두 내려받기」를 한 번 해 두면 비행기 모드에서도 다 나옴
   - 미리 만들지 못한 문장(그때그때 바뀌는 말)은 태블릿 목소리로 나옴 */
const CACHE = 'dd-tts'

export function PremadePanel() {
  const total = premadeFiles().length
  const [have, setHave] = useState<number | null>(null)
  const [busy, setBusy] = useState<{ done: number; fail: number } | null>(null)
  const count = async () => {
    try { const c = await caches.open(CACHE); setHave((await c.keys()).length) } catch { setHave(null) }
  }
  useEffect(() => { void count() }, [])
  const getAll = async () => {
    if (busy) return
    const list = premadeFiles()
    let c: Cache | null = null
    try { c = await caches.open(CACHE) } catch { /* 캐시를 못 쓰는 브라우저 */ }
    const st = { done: 0, fail: 0 }
    setBusy({ ...st })
    const queue = [...list]
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let u = queue.shift(); u; u = queue.shift()) {
        try {
          if (c && (await c.match(u))) { st.done++; continue }
          const r = await fetch(u)
          if (!r.ok) throw new Error(String(r.status))
          if (c && !(await c.match(u))) await c.put(u, r.clone())
          st.done++
        } catch { st.fail++ }
        if ((st.done + st.fail) % 25 === 0) setBusy({ ...st })
      }
    }))
    setBusy(null)
    void count()
  }
  return (
    <>
      <p className="note">
        게임 안내 말은 모두 <b>구글 고급 목소리</b>(한국어 Despina · 영어 Sulafat)로 나와요. 미리 만들어 둔 문장 {total || '…'}개
        {have != null && ` · 이 태블릿에 저장된 것 ${Math.min(have, total)}개`}.
        처음 들을 때 받아 저장하고, 그다음부터는 인터넷 없이도 나와요. 미리 못 만든 문장(그때그때 바뀌는 말)만 아래 태블릿 목소리로 나와요.
      </p>
      <div className="name-row">
        <Tap className="toolbtn" onTap={() => { unlockAudio(); void sayText('안녕! 나는 든든이야. 오늘도 재미있게 놀자!') }}>🔈 고급 목소리 들어 보기</Tap>
        <Tap className="toolbtn" onTap={() => void getAll()}>{busy ? `내려받는 중… ${busy.done + busy.fail}/${total}` : '⬇️ 모두 내려받기 (와이파이에서)'}</Tap>
      </div>
      {busy == null && have != null && have < total && <p className="note">비행기 모드에서도 다 나오게 하려면 와이파이에서 「모두 내려받기」를 한 번 눌러 주세요 (약 40MB).</p>}
    </>
  )
}
