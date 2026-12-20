import { useEffect, useRef, useState } from 'react'

/* 꾹 누르고 말하기 → 손을 떼면 목소리가 잘 들렸는지 확인 → 잘 들렸으면 내 목소리를 다시 들려줌
   - 확인: 녹음하는 동안 소리 크기(RMS)를 재서, 말소리 크기 이상이 0.2초 넘게 있으면 'ok' (뜻·발음 채점은 하지 않음)
     너무 짧으면 'short', 조용하면 'quiet' → 다시 해 보자고 부드럽게 (벌 없음)
   - 녹음은 이 화면 동안 메모리에만 (저장·전송 없음), 화면을 떠나면 마이크를 끄고 모두 버림
   - 마이크가 없거나 거부되면 state = 'off' (그냥 다음으로). 소리 크기를 못 재는 기기면 모두 'ok' 로 봄
   - rate: 다시 들려줄 빠르기 (앵무새는 1.3 = 조금 높은 목소리) */
export type MicResult = 'ok' | 'quiet' | 'short'
const VOICE_RMS = 0.025
const VOICE_MS = 200

export function useMic(enabled: boolean, maxMs = 3500, rate = 1) {
  const [state, setState] = useState<'ask' | 'on' | 'off'>(enabled ? 'ask' : 'off')
  const [rec, setRec] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [level, setLevel] = useState(0)
  const stream = useRef<MediaStream | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const urls = useRef<string[]>([])
  const audio = useRef<HTMLAudioElement | null>(null)
  const startAt = useRef(0)
  const ac = useRef<AudioContext | null>(null)
  const an = useRef<AnalyserNode | null>(null)
  const voiced = useRef(0)
  const meter = useRef<number | undefined>(undefined)
  const onBack = useRef<(r: MicResult) => void>(() => undefined)

  useEffect(() => {
    if (!enabled) return
    let gone = false
    void (async () => {
      try {
        if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) throw new Error('no')
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        if (gone) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        try {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
          const c = new AC()
          const a = c.createAnalyser()
          a.fftSize = 1024
          c.createMediaStreamSource(s).connect(a)
          ac.current = c; an.current = a
        } catch { an.current = null }
        setState('on')
      } catch { if (!gone) setState('off') }
    })()
    return () => {
      gone = true
      clearInterval(meter.current)
      try { mr.current?.stop() } catch { /* 무시 */ }
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
      try { void ac.current?.close() } catch { /* 무시 */ }
      ac.current = null; an.current = null
      try { audio.current?.pause() } catch { /* 무시 */ }
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      urls.current = []
    }
  }, [enabled])

  const play = (blob: Blob) => new Promise<void>((res) => {
    const url = URL.createObjectURL(blob)
    urls.current.push(url)
    const a = new Audio(url) /* effects-ok: 아이 목소리 다시 듣기 파일 재생 */
    audio.current = a
    if (rate !== 1) {
      a.playbackRate = rate
      const p = a as HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean }
      p.preservesPitch = false; p.webkitPreservesPitch = false
    }
    let done = false
    const fin = () => { if (done) return; done = true; setPlaying(false); res() }
    a.onended = fin
    a.onerror = fin
    setTimeout(fin, maxMs + 1500)
    setPlaying(true)
    a.play().catch(fin)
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
        if (ms < 350 || blob.size < 200) { onBack.current('short'); return }
        if (an.current && voiced.current < VOICE_MS) { onBack.current('quiet'); return }
        void play(blob).then(() => onBack.current('ok'))
      }
      mr.current = m
      startAt.current = Date.now()
      voiced.current = 0
      void ac.current?.resume().catch(() => undefined)
      const a = an.current
      if (a) {
        const buf = new Float32Array(a.fftSize)
        let last = performance.now()
        clearInterval(meter.current)
        meter.current = window.setInterval(() => {
          a.getFloatTimeDomainData(buf)
          let s = 0
          for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]
          const rms = Math.sqrt(s / buf.length)
          const now = performance.now()
          if (rms > VOICE_RMS) voiced.current += now - last
          last = now
          setLevel(Math.min(1, rms * 9))
        }, 60)
      }
      m.start()
      setRec(true)
      setTimeout(() => { if (mr.current === m && m.state === 'recording') stop() }, maxMs)
    } catch { setState('off') }
  }
  const stop = () => {
    const m = mr.current
    clearInterval(meter.current)
    setLevel(0)
    setRec(false)
    if (m && m.state === 'recording') { try { m.stop() } catch { /* 무시 */ } }
    mr.current = null
  }
  /** 손을 뗀 뒤 결과: 'ok' = 잘 들려서 다시 들려주기까지 끝남 / 'quiet' · 'short' = 다시 해 보기 */
  const onPlayed = (f: (r: MicResult) => void) => { onBack.current = f }
  return { state, rec, playing, level, start, stop, onPlayed }
}
export type Mic = ReturnType<typeof useMic>
