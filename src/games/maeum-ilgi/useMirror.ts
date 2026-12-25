import { useEffect, useRef, useState } from 'react'

/* 요술 거울 = 앞 카메라 + 마이크
   - 녹화는 기기 안에서만 (MediaRecorder → Blob → IndexedDB). 소리 크기(RMS)로 말하는지만 봄 (받아쓰기·전송 없음)
   - 480p · 영상 약 600kbps + 소리 64kbps → 하루 2~3개 짧은 클립
   - 카메라를 못 쓰면 소리만, 그것도 안 되면 녹화 없이 대화만 (state='off') */
export type MirrorState = 'ask' | 'video' | 'audio' | 'off'
export const VOICE_RMS = 0.03

function pickMime(video: boolean) {
  const list = video ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
  for (const m of list) { try { if (MediaRecorder.isTypeSupported(m)) return m } catch { /* 없음 */ } }
  return ''
}

export function useMirror(wantVideo: boolean) {
  const [state, setState] = useState<MirrorState>('ask')
  const stream = useRef<MediaStream | null>(null)
  const video = useRef<HTMLVideoElement | null>(null)
  const an = useRef<AnalyserNode | null>(null)
  const ac = useRef<AudioContext | null>(null)
  const buf = useRef<Float32Array | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const t0 = useRef(0)
  /** 23차: 녹화 중에 화면을 나가 버렸을 때 그때까지 찍은 것을 받을 곳 */
  const lost = useRef<((r: { blob: Blob; ms: number; mime: string }) => void) | null>(null)

  useEffect(() => {
    let gone = false
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('no')
        let s: MediaStream
        let v = wantVideo
        try {
          s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: v ? { facingMode: 'user', width: { ideal: 640, max: 1280 }, height: { ideal: 480, max: 720 } } : false })
        } catch {
          v = false
          s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        }
        if (gone) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        try {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
          ac.current = new AC()
          const src = ac.current.createMediaStreamSource(s)
          an.current = ac.current.createAnalyser(); an.current.fftSize = 1024
          buf.current = new Float32Array(an.current.fftSize)
          src.connect(an.current)
        } catch { /* 소리 크기를 못 재는 기기 */ }
        setState(v ? 'video' : 'audio')
        if (v && video.current) { video.current.srcObject = s; void video.current.play().catch(() => undefined) }
      } catch { if (!gone) setState('off') }
    })()
    return () => {
      gone = true
      const rec = mr.current
      if (rec && rec.state !== 'inactive') {
        /* 23차: 나가도 그때까지의 영상은 저장 (lost 로 넘김) */
        rec.onstop = () => { const mime = rec.mimeType || 'video/webm'; const blob = new Blob(chunks.current, { type: mime }); if (blob.size) lost.current?.({ blob, ms: performance.now() - t0.current, mime }) }
        try { rec.stop() } catch { /* 없음 */ }
      }
      mr.current = null
      stream.current?.getTracks().forEach((t) => t.stop())
      void ac.current?.close().catch(() => undefined)
    }
  }, [wantVideo])

  /** 비디오 태그를 붙일 때 (거울 화면) */
  const attach = (el: HTMLVideoElement | null) => {
    video.current = el
    if (el && stream.current && state === 'video' && el.srcObject !== stream.current) { el.srcObject = stream.current; void el.play().catch(() => undefined) }
  }
  /** 지금 소리 크기 (0~) */
  const level = () => {
    const a = an.current, b = buf.current
    if (!a || !b) return 0
    a.getFloatTimeDomainData(b as Float32Array<ArrayBuffer>)
    let s = 0
    for (let i = 0; i < b.length; i++) s += b[i] * b[i]
    return Math.sqrt(s / b.length)
  }
  const canRecord = () => !!stream.current && state !== 'off'
  const start = () => {
    const s = stream.current
    if (!s || state === 'off') return false
    const mime = pickMime(state === 'video')
    try {
      const rec = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 600_000, audioBitsPerSecond: 64_000 })
      chunks.current = []
      rec.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
      rec.start(500)
      mr.current = rec
      t0.current = performance.now()
      return true
    } catch { return false }
  }
  const stop = () => new Promise<{ blob: Blob; ms: number; mime: string } | null>((res) => {
    const rec = mr.current
    if (!rec || rec.state === 'inactive') return res(null)
    rec.onstop = () => { const mime = rec.mimeType || 'video/webm'; res({ blob: new Blob(chunks.current, { type: mime }), ms: performance.now() - t0.current, mime }); mr.current = null }
    try { rec.stop() } catch { res(null) }
  })
  /** 23차: 카메라·마이크 준비 완료 (미리보기가 실제로 보일 때까지, 최대 6초) */
  const ready = async () => {
    for (let i = 0; i < 60; i++) {
      if (state === 'off' || state === 'audio') return state !== 'off'
      if (state === 'video' && stream.current && (video.current?.videoWidth ?? 0) > 0) return true
      await new Promise((r) => setTimeout(r, 100))
    }
    return !!stream.current
  }
  /** 23차: 녹화가 「실제로」 시작된 뒤에 풀림 (onstart). 못 하면 false */
  const startAsync = () => new Promise<boolean>((res) => {
    const s = stream.current
    if (!s || state === 'off') return res(false)
    const mime = pickMime(state === 'video')
    try {
      const rec = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 900_000, audioBitsPerSecond: 64_000 })
      chunks.current = []
      rec.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
      let done = false
      const fin = (ok: boolean) => { if (!done) { done = true; res(ok) } }
      rec.onstart = () => { t0.current = performance.now(); fin(true) }
      rec.onerror = () => fin(false)
      mr.current = rec
      rec.start(500) /* 0.5초마다 조각 — 중간에 끊겨도 그때까지는 남음 */
      setTimeout(() => fin(rec.state === 'recording'), 2000)
    } catch { res(false) }
  })
  const recording = () => mr.current?.state === 'recording'
  /** 거울 화면 한 장 → 작은 JPEG (달력 썸네일) */
  const snapshot = () => new Promise<Blob | null>((res) => {
    const v = video.current
    if (!v || !v.videoWidth) return res(null)
    const c = document.createElement('canvas')
    const k = 160 / Math.min(v.videoWidth, v.videoHeight)
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
    const g = c.getContext('2d')!
    g.translate(c.width, 0); g.scale(-1, 1)
    g.drawImage(v, 0, 0, c.width, c.height)
    c.toBlob((b) => res(b), 'image/jpeg', 0.7)
  })
  return { state, attach, level, start, stop, snapshot, canRecord, ready, startAsync, recording, lost }
}
