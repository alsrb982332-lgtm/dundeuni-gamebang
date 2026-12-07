import { useEffect, useRef, useState } from 'react'

/* 꾹 누르고 말하기 → 손을 떼면 내 목소리를 다시 들려줌 (앵무새 따라쟁이와 같은 방식)
   - 녹음은 이 화면 동안 메모리에만 (저장·전송 없음), 화면을 떠나면 마이크를 끄고 모두 버림
   - 마이크가 없거나 거부되면 state = 'off' (그냥 다음으로) */
export function useMic(enabled: boolean, maxMs = 3500) {
  const [state, setState] = useState<'ask' | 'on' | 'off'>(enabled ? 'ask' : 'off')
  const [rec, setRec] = useState(false)
  const stream = useRef<MediaStream | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const urls = useRef<string[]>([])
  const audio = useRef<HTMLAudioElement | null>(null)
  const startAt = useRef(0)
  const onBack = useRef<(ok: boolean) => void>(() => undefined)

  useEffect(() => {
    if (!enabled) return
    let gone = false
    void (async () => {
      try {
        if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) throw new Error('no')
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        if (gone) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        setState('on')
      } catch { if (!gone) setState('off') }
    })()
    return () => {
      gone = true
      try { mr.current?.stop() } catch { /* 무시 */ }
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
      try { audio.current?.pause() } catch { /* 무시 */ }
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      urls.current = []
    }
  }, [enabled])

  const play = (blob: Blob) => new Promise<void>((res) => {
    const url = URL.createObjectURL(blob)
    urls.current.push(url)
    const a = new Audio(url)
    audio.current = a
    a.onended = () => res()
    a.onerror = () => res()
    setTimeout(res, maxMs + 1500)
    a.play().catch(() => res())
  })

  const start = () => {
    if (!stream.current || rec) return
    try {
      const m = new MediaRecorder(stream.current)
      chunks.current = []
      m.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
      m.onstop = () => {
        const blob = new Blob(chunks.current, { type: m.mimeType || 'audio/webm' })
        const ms = Date.now() - startAt.current
        if (ms < 350 || blob.size < 200) { onBack.current(false); return }
        void play(blob).then(() => onBack.current(true))
      }
      mr.current = m
      startAt.current = Date.now()
      m.start()
      setRec(true)
      setTimeout(() => { if (mr.current === m && m.state === 'recording') stop() }, maxMs)
    } catch { setState('off') }
  }
  const stop = () => {
    const m = mr.current
    setRec(false)
    if (m && m.state === 'recording') { try { m.stop() } catch { /* 무시 */ } }
    mr.current = null
  }
  /** 다시 들려준 뒤(ok) 또는 너무 짧았을 때(!ok) 부를 함수 */
  const onPlayed = (f: (ok: boolean) => void) => { onBack.current = f }
  return { state, rec, start, stop, onPlayed }
}
