import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { pickWords } from '../logic'
import { finishPlay, seenWord, type KidId } from '../progress'
import { hushEnglish, sayKo, sayWord, sayWordTwice } from '../voice'
import { Parrot, Speaker, WordPic } from '../ui'
import { poolFor, statsOf } from '../play'
import type { PlayProps } from '../index'
import css from '../english.module.css'

/* 🦜 놀이 5: 앵무새 따라쟁이 (Parrot Echo)
   그림 + 「Elephant!」 → 마이크를 꾹 누른 채 따라 말하기(최대 3초) → 손을 떼면 앵무새가 내 목소리를 조금 높게 따라 함 → 원래 소리를 한 번 더
   - 채점하지 않음 (음성 인식 없음)
   - 녹음은 이 판 동안 메모리에만 두고 판이 끝나면 버림 (저장·전송하지 않음). 마이크는 이 놀이에 들어올 때만 요청
   - 마이크가 없거나 거부되면 「같이 말해 볼까? 하나, 둘, 셋!」 듣고 따라 하기 모드
   - 5단어 → 스티커 · 아기 모드: 그림을 누르면 앵무새가 낱말을 말함 */
const TOTAL = 5
const MAX_MS = 3000
type Mood = 'idle' | 'listen' | 'talk' | 'joy'

export default function ParrotEcho({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const baby = k === 'dong'
  const words = useRef(pickWords(poolFor(baby), statsOf(k), TOTAL)).current
  const [n, setN] = useState(0)
  const [mood, setMood] = useState<Mood>('idle')
  const [mic, setMic] = useState<'ask' | 'on' | 'off'>(baby ? 'off' : 'ask')
  const [rec, setRec] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [count, setCount] = useState(0)
  const stream = useRef<MediaStream | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const startAt = useRef(0)
  const urls = useRef<string[]>([])
  const audio = useRef<HTMLAudioElement | null>(null)
  const w = words[n]

  /* 마이크: 이 놀이에 들어올 때만 요청. 판이 끝나면(화면을 떠나면) 끄고 녹음은 모두 버림 */
  useEffect(() => {
    if (baby) return
    let gone = false
    void (async () => {
      try {
        if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) throw new Error('no')
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        if (gone) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        setMic('on')
      } catch { if (!gone) setMic('off') }
    })()
    return () => {
      gone = true
      try { mr.current?.stop() } catch { /* 무시 */ }
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
      try { audio.current?.pause() } catch { /* 무시 */ }
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      urls.current = []
      chunks.current = []
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const present = async (first: boolean) => {
    setCanNext(false)
    setMood('talk')
    if (first) await sayKo(baby ? 'et_parrot_baby' : 'et_parrot_intro')
    if (!alive()) return
    await sayWordTwice(w, alive)
    if (!alive()) return
    if (baby) { setMood('idle'); setCanNext(true); return }
    if (mic === 'off') return echoTogether()
    setMood('listen')
  }
  /* 마이크 없이: 같이 말해 볼까? 하나 둘 셋 → 앵무새가 한 번 더 */
  const echoTogether = async () => {
    setMood('listen')
    await sayKo('et_parrot_nomic')
    for (let i = 1; i <= 3; i++) { if (!alive()) return; setCount(i); await sleep(1000) }
    setCount(0)
    if (!alive()) return
    setMood('talk')
    await sayWord(w)
    if (!alive()) return
    setMood('joy'); setCanNext(true)
  }
  useEffect(() => {
    if (mic === 'ask') return
    const t = setTimeout(() => void present(n === 0), 350)
    return () => clearTimeout(t)
  }, [n, mic === 'ask']) // eslint-disable-line react-hooks/exhaustive-deps

  const startRec = () => {
    if (!stream.current || rec) return
    hushEnglish()
    try {
      const m = new MediaRecorder(stream.current)
      chunks.current = []
      m.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
      m.onstop = () => void playBack(new Blob(chunks.current, { type: m.mimeType || 'audio/webm' }), Date.now() - startAt.current)
      mr.current = m
      startAt.current = Date.now()
      m.start()
      setRec(true)
      sfx.pop()
      setTimeout(() => { if (mr.current === m && m.state === 'recording') stopRec() }, MAX_MS)
    } catch { setMic('off') }
  }
  const stopRec = () => {
    const m = mr.current
    setRec(false)
    if (m && m.state === 'recording') { try { m.stop() } catch { /* 무시 */ } }
    mr.current = null
  }
  /* 앵무새가 내 목소리를 높게 (재생 빠르기 1.3, 음높이도 같이 올라가게) */
  const playBack = async (blob: Blob, ms: number) => {
    if (!alive()) return
    if (ms < 350 || blob.size < 200) { void sayKo('et_parrot_hold'); return }
    const url = URL.createObjectURL(blob)
    urls.current.push(url)
    setMood('talk')
    await new Promise<void>((res) => {
      const a = new Audio(url)
      audio.current = a
      a.playbackRate = 1.3
      const p = a as HTMLAudioElement & { preservesPitch?: boolean; mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean }
      p.preservesPitch = false; p.mozPreservesPitch = false; p.webkitPreservesPitch = false
      a.onended = () => res()
      a.onerror = () => res()
      setTimeout(res, MAX_MS + 1500)
      a.play().catch(() => res())
    })
    if (!alive()) return
    setMood('joy')
    sfx.sparkle()
    seenWord(k, w.id)
    await sleep(300)
    if (!alive()) return
    setMood('talk')
    await sayWord(w)
    if (!alive()) return
    setMood('joy')
    setCanNext(true)
  }

  const next = () => {
    hushEnglish()
    if (baby || mic === 'off') seenWord(k, w.id)
    if (n + 1 >= TOTAL) {
      celebrate({ big: true })
      finishPlay(k, 'parrot')
      onDone(words)
      return
    }
    setMood('idle')
    setN(n + 1)
  }

  return (
    <div className={css.play + ' ' + css.parrotBg}>
      <Speaker onTap={() => void (async () => { setMood('talk'); await sayWordTwice(w, alive); if (alive()) setMood(baby || mic === 'off' ? 'idle' : 'listen') })()} />
      <div className={css.dots}>{Array.from({ length: TOTAL }, (_, j) => <i key={j} className={j < n ? css.dotOn : ''} />)}</div>
      <Tap className={css.wordCard} aria-label={w.en} key={n} onTap={() => { if (!baby) return void sayWord(w); setMood('talk'); void sayWord(w).then(() => { if (alive()) { setMood('joy'); setCanNext(true) } }) }}>
        <WordPic pic={w.pic} className={css.wordCardPic} />
        <span className={css.en} lang="en">{w.en}</span>
      </Tap>
      <div className={css.parrotRow}>
        <Parrot mood={rec ? 'listen' : mood} className={css.parrot} />
        {count > 0 && <span className={css.count}>{count}</span>}
      </div>
      <div className={css.parrotBtns}>
        {mic === 'on' && (
          <button type="button" className={css.mic + (rec ? ' ' + css.micOn : '')} aria-label="꾹 누르고 말하기"
            onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } startRec() }}
            onPointerUp={stopRec} onPointerCancel={stopRec} onContextMenu={(e) => e.preventDefault()}>
            🎤
          </button>
        )}
        {mic === 'ask' && <p className={css.micNote}>마이크를 켜는 중…</p>}
        {canNext && <Tap className={css.bigBtn} onTap={next}>{n + 1 >= TOTAL ? '다 했어! 👍' : '다음 ▶'}</Tap>}
        {canNext && mic === 'on' && <Tap className={css.bigBtn + ' ' + css.bigBtnAlt} onTap={() => { setCanNext(false); setMood('listen'); void sayKo('et_parrot_hold') }}>🔁 또 말하기</Tap>}
      </div>
    </div>
  )
}
