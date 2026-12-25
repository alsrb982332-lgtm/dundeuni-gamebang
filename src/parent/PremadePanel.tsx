import { useEffect, useRef, useState } from 'react'
import { Tap } from '../shared/Tap'
import { loadPremade, premadeFiles, sayText } from '../shared/useVoice'
import { unlockAudio } from '../shared/sfx'
import { cacheAllVoices, TTS_CACHE as CACHE } from '../shared/voiceCache'

/* 🎙️ 고급 목소리 (구글 클라우드 음성으로 미리 만든 파일, 2026-12-08)
   14차 A-1: 노는 중에는 뒤에서 받지 않음 — 「소리 모두 받아 두기」는 여기서만.
   아이가 부모 설정을 나가 놀이로 들어가면 멈추고, 부모 설정에 다시 오면 이어 받음 (이미 받은 것은 건너뜀) */
const RESUME = 'dd-tts-resume'
const inParent = () => typeof location !== 'undefined' && location.hash.startsWith('#/parent')

/* 14차 C-1: 괴물·공룡 목소리 후보 비교 듣기 (「안녕! 나랑 놀자.」) — public/audio/compare (scripts/make-voices.mjs --compare) */
const TONE_NAME: Record<string, string> = { low: '큰 공룡·괴물', mid: '다정한 친구', high: '아기 공룡' }
function VoiceCompare() {
  const [list, setList] = useState<{ tone: string; voice: string; chosen: boolean }[]>([])
  useEffect(() => { fetch(import.meta.env.BASE_URL + 'audio/compare/list.json').then((r) => (r.ok ? r.json() : [])).then(setList).catch(() => {}) }, [])
  if (!list.length) return null
  const play = (v: string) => { unlockAudio(); void new Audio(import.meta.env.BASE_URL + 'audio/compare/' + v + '.mp3').play().catch(() => {}) } /* effects-ok: 부모 설정 비교 듣기 */
  return (
    <>
      <p className="note"><b>목소리 비교 듣기</b> — 괴물·공룡 목소리 후보예요. ✅ 가 지금 쓰는 목소리 (높낮이를 바꾸지 않은 자연스러운 목소리).</p>
      <div className="name-row" style={{ flexWrap: 'wrap' }}>
        {list.map((x) => <Tap key={x.tone + x.voice} className="toolbtn" onTap={() => play(x.voice)}>{x.chosen ? '✅ ' : '🔈 '}{TONE_NAME[x.tone] ?? x.tone} · {x.voice}</Tap>)}
      </div>
    </>
  )
}

export function PremadePanel() {
  const [total, setTotal] = useState(premadeFiles().length)
  const [have, setHave] = useState<number | null>(null)
  const [busy, setBusy] = useState<{ done: number; fail: number } | null>(null)
  const running = useRef(false)
  const count = async () => {
    try { const c = await caches.open(CACHE); setHave((await c.keys()).length) } catch { setHave(null) }
  }
  const getAll = async () => {
    if (running.current) return
    running.current = true
    try { sessionStorage.setItem(RESUME, '1') } catch { /* 무시 */ }
    await loadPremade()
    setTotal(premadeFiles().length)
    const st = await cacheAllVoices((s) => setBusy({ ...s }), 4, () => !inParent() || document.hidden)
    running.current = false
    if (inParent() && st.done + st.fail >= premadeFiles().length) { try { sessionStorage.removeItem(RESUME) } catch { /* 무시 */ } }
    setBusy(null)
    void count()
  }
  useEffect(() => {
    void loadPremade().then(() => setTotal(premadeFiles().length))
    void count()
    let again = false
    try { again = sessionStorage.getItem(RESUME) === '1' } catch { /* 무시 */ }
    if (again) void getAll() /* 지난번에 받다가 멈춘 것 이어 받기 */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pct = busy && total ? Math.round(((busy.done + busy.fail) / total) * 100) : 0
  return (
    <>
      <p className="note">
        게임 안내 말은 모두 <b>구글 고급 목소리</b>로 나와요. 미리 만들어 둔 문장 {total || '…'}개
        {have != null && ` · 이 태블릿에 저장된 것 ${Math.min(have, total)}개`}.
        놀이 중에는 그 놀이에 필요한 소리만 그때그때 받아요. 비행기 모드에서도 다 나오게 하려면 아래 버튼으로 한 번에 받아 두세요.
      </p>
      <div className="name-row">
        <Tap className="toolbtn" onTap={() => { unlockAudio(); void sayText('안녕! 나는 든든이야. 오늘도 재미있게 놀자!') }}>🔈 고급 목소리 들어 보기</Tap>
        <Tap className="toolbtn" onTap={() => void getAll()}>{busy ? `받는 중… ${pct}%` : '⬇️ 소리 모두 받아 두기 (와이파이에서)'}</Tap>
      </div>
      {busy && (
        <div style={{ height: 14, borderRadius: 7, background: '#eee6d8', overflow: 'hidden', margin: '6px 0' }}>
          <div style={{ height: '100%', width: pct + '%', background: '#7bc67e', transition: 'width .3s' }} />
        </div>
      )}
      <VoiceCompare />
      {busy && <p className="note">아이가 놀이로 들어가면 잠깐 멈췄다가, 부모 설정에 다시 오면 이어서 받아요.</p>}
      {busy == null && have != null && have < total && <p className="note">비행기 모드에서도 다 나오게 하려면 와이파이에서 「소리 모두 받아 두기」를 한 번 눌러 주세요 (약 290MB).</p>}
    </>
  )
}
