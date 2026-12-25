import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Tap } from '../../shared/Tap'
import { stopVoice } from '../../shared/useVoice'
import { recordedKeys, saveRecording, subscribeRecordings } from '../../shared/recordings'
import { sayPhonics } from './voice'
import PH from './data/phonics.json'

/* 13번 D: 부모 설정 「글자 소리 26개」 — 만들어 둔 소리(public/audio/en/phonics, scripts/make-phonics.mjs)를 하나씩 들어 보고,
   이상하면 그 글자만 엄마·아빠가 녹음해서 바꿈 (이 기기 IndexedDB 에만, 이름표 etp_<글자>) — 스펠링 가게·소리 합치기·알파벳 기차가 같이 씀 */
const LETTERS = (PH as { order: string[] }).order.slice().sort()
const SAY: Record<string, string> = { a: '애', b: '브', c: '크', d: '드', e: '에', f: '프', g: '그', h: '흐', i: '이', j: '즈', k: '크', l: '르', m: '므', n: '느', o: '아', p: '프', q: '크위', r: '어r', s: '스', t: '트', u: '어', v: '브(v)', w: '워', x: '억스', y: '여', z: '즈(z)' }
const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

export default function ParentPhonics() {
  const set = useSyncExternalStore(subscribeRecordings, () => recordedKeys().join(','))
  const has = (l: string) => set.split(',').includes('etp_' + l)
  const [rec, setRec] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const mr = useRef<MediaRecorder | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { stop(); stopVoice() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  async function start(l: string) {
    setErr(''); stopVoice()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const chunks: Blob[] = []
      const m = new MediaRecorder(stream)
      m.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      m.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); setRec(null)
        if (chunks.length) { try { await saveRecording('etp_' + l, new Blob(chunks, { type: m.mimeType || 'audio/webm' })) } catch { setErr('녹음을 저장하지 못했어요.') } }
      }
      mr.current = m; m.start(); setRec(l)
      timer.current = setTimeout(stop, 3000)
    } catch { setErr('마이크를 쓸 수 없어요. 브라우저에서 마이크 허용을 눌러 주세요.') }
  }
  function stop() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (mr.current && mr.current.state !== 'inactive') mr.current.stop()
    mr.current = null
  }
  return (
    <div>
      <p className="note">
        글자 <b>이름</b>(에이·비)이 아니라 글자 <b>소리</b>예요. 🔈 로 들어 보고 이상한 글자만 🔴 로 녹음하면 그 글자는 엄마·아빠 목소리로 바뀌어요 (3초 안쪽, 이 기기에만 저장).
        자음은 「브」「스」처럼 짧게, 모음은 apple 의 「애」처럼.
      </p>
      {err && <p className="note">{err}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
        {LETTERS.map((l) => (
          <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', borderRadius: 14, padding: '6px 8px', boxShadow: 'var(--sh-1)' }}>
            <b style={{ fontSize: 30, width: 30, textAlign: 'center' }}>{l}</b>
            <small style={{ flex: 1, color: '#8a84a0' }}>{has(l) ? '🎙️ 녹음' : SAY[l]}</small>
            <Tap className="toolbtn" disabled={!!rec} aria-label={l + ' 소리 듣기'} onTap={() => void sayPhonics(l)}>🔈</Tap>
            {canRecord() && (rec === l ? <Tap className="toolbtn" onTap={stop}>⏹</Tap> : <Tap className="toolbtn" disabled={!!rec} aria-label={l + ' 녹음'} onTap={() => void start(l)}>🔴</Tap>)}
            {has(l) && <Tap className="toolbtn" disabled={!!rec} aria-label={l + ' 녹음 지우기'} onTap={() => void saveRecording('etp_' + l, null)}>↩️</Tap>}
          </div>
        ))}
      </div>
    </div>
  )
}
