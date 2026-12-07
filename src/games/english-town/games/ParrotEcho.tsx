import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { celebrate } from '../../../shared/fx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { pickWords } from '../logic'
import { finishPlay, seenWord, type KidId } from '../progress'
import { hushEnglish, sayKo, sayWord, sayWordTwice } from '../voice'
import { Parrot, Speaker, WordPic } from '../ui'
import { poolFor, statsOf } from '../play'
import { useMic } from '../courses/talk-time/useMic'
import { SayCheck } from '../SayCheck'
import type { PlayProps } from '../index'
import css from '../english.module.css'

/* 🦜 놀이 5: 앵무새 따라쟁이 (Parrot Echo)
   그림 + 「Elephant!」 → 👂 듣기 → 🎤 꾹 누른 채 따라 말하기(최대 3초) → ✅ 목소리가 잘 들렸는지 확인 (SayCheck)
   → 잘 들렸으면 앵무새가 내 목소리를 조금 높게 따라 하고, 원래 소리를 한 번 더 → 다음 낱말로 저절로 (녹음만 하며 놀지 않게)
   - 안 들렸으면 「조금 더 크게!」 다시 (3번째엔 괜찮아 하고 넘어감 — 벌 없음). 가만히 있으면 따라 하라고 다시 알려 줌
   - 발음 채점은 하지 않음 (소리 크기만 확인). 녹음은 이 판 동안 메모리에만, 판이 끝나면 버림 (저장·전송 없음)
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
  const mic = useMic(!baby, MAX_MS, 1.3)
  const [ask, setAsk] = useState(false) /* 말하기 차례 */
  const [canNext, setCanNext] = useState(false)
  const [count, setCount] = useState(0)
  const [okN, setOkN] = useState(0)
  const w = words[n]

  const present = async (first: boolean) => {
    setCanNext(false); setAsk(false)
    setMood('talk')
    if (first) await sayKo(baby ? 'et_parrot_baby' : 'et_parrot_intro')
    if (!alive()) return
    await sayWordTwice(w, alive)
    if (!alive()) return
    if (baby) { setMood('idle'); setCanNext(true); return }
    if (mic.state === 'off') return echoTogether()
    setMood('listen'); setAsk(true)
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
    if (mic.state === 'ask') return
    const t = setTimeout(() => void present(n === 0), 350)
    return () => clearTimeout(t)
  }, [n, mic.state === 'ask']) // eslint-disable-line react-hooks/exhaustive-deps

  /* 따라 말하기 끝 (잘 들렸든 아니든) → 원래 소리 한 번 더 → 다음 낱말 */
  const said = async (ok: boolean) => {
    setAsk(false)
    if (ok) { seenWord(k, w.id); setOkN((x) => x + 1) }
    setMood('talk')
    await sayWord(w)
    if (!alive()) return
    setMood('joy')
    await sleep(700)
    if (alive()) next()
  }

  const next = () => {
    hushEnglish()
    if (baby || mic.state === 'off') seenWord(k, w.id)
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
      <Speaker onTap={() => void (async () => { setMood('talk'); await sayWordTwice(w, alive); if (alive()) setMood(ask ? 'listen' : 'idle') })()} />
      <div className={css.dots}>{Array.from({ length: TOTAL }, (_, j) => <i key={j} className={j < n ? css.dotOn : ''} />)}</div>
      <Tap className={css.wordCard} aria-label={w.en} key={n} onTap={() => { if (!baby) return void sayWord(w); setMood('talk'); void sayWord(w).then(() => { if (alive()) { setMood('joy'); setCanNext(true) } }) }}>
        <WordPic pic={w.pic} className={css.wordCardPic} />
        <span className={css.en} lang="en">{w.en}</span>
        {w.ko && <span className={css.ko}>{w.ko}</span>}
      </Tap>
      <div className={css.parrotRow}>
        <Parrot mood={mic.rec ? 'listen' : mic.playing ? 'talk' : mood} className={css.parrot} />
        {count > 0 && <span className={css.count}>{count}</span>}
        {!baby && mic.state === 'on' && <span className={css.okCount} aria-label={`잘 따라 한 낱말 ${okN}개`}>🦜 × {okN}</span>}
      </div>
      <div className={css.parrotBtns}>
        {mic.state === 'ask' && <p className={css.micNote}>마이크를 켜는 중…</p>}
        {ask && mic.state === 'on' && <SayCheck key={n} mic={mic} text={w.en} replay={() => sayWord(w)} onDone={(ok) => void said(ok)} />}
        {canNext && <Tap className={css.bigBtn} onTap={next}>{n + 1 >= TOTAL ? '다 했어! 👍' : '다음 ▶'}</Tap>}
      </div>
    </div>
  )
}
