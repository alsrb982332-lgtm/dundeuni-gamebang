import { useEffect, useRef, useState } from 'react'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import type { Mic } from './courses/talk-time/useMic'
import { hushEnglish, sayKo } from './voice'
import css from './english.module.css'

/* 🎤 따라 말하기 확인 (앵무새 따라쟁이 · 전화 놀이 공통)
   ① 👂 듣기 → ② 🎤 꾹 누르고 말하기 (목소리 막대가 움직임) → ③ ✅ 목소리가 잘 들렸는지 확인
   - 잘 들렸으면: 내 목소리를 다시 들려주고 ✅ → onDone(true) (다음으로 저절로 넘어감 — 녹음만 계속 놀지 않게)
   - 안 들렸으면/너무 짧으면: 「조금 더 크게!」 + 낱말 다시 들려줌. 3번째에도 안 되면 「괜찮아!」 → onDone(false) (벌 없음)
   - 가만히 있으면 9초마다 「따라 말해 볼까?」 + 낱말 다시 (최대 3번) */
type St = 'wait' | 'rec' | 'check' | 'ok' | 'again'
const TRIES = 3

export function SayCheck({ mic, text, replay, onDone }: { mic: Mic; text: string; replay: () => Promise<void>; onDone: (ok: boolean) => void }) {
  const alive = useAlive()
  const [st, setSt] = useState<St>('wait')
  const [fails, setFails] = useState(0)
  const finished = useRef(false)
  const nudges = useRef(0)

  useEffect(() => {
    if (st !== 'wait' && st !== 'again') return
    const t = window.setInterval(() => {
      if (finished.current || mic.rec || nudges.current >= 3) return
      nudges.current++
      void (async () => { await sayKo('et_say_remind'); if (alive() && !finished.current) await replay() })()
    }, 9000)
    return () => clearInterval(t)
  }, [st]) // eslint-disable-line react-hooks/exhaustive-deps

  mic.onPlayed((r) => void (async () => {
    if (finished.current || !alive()) return
    if (r === 'ok') {
      finished.current = true
      setSt('ok'); sfx.sparkle()
      celebrate('stars', { big: false, sound: false })
      await sayKo('et_say_ok')
      if (alive()) onDone(true)
      return
    }
    const n = fails + 1
    setFails(n); setSt('again'); sfx.hmm()
    if (n >= TRIES) {
      finished.current = true
      await sayKo('et_say_skip')
      if (alive()) onDone(false)
      return
    }
    await sayKo(r === 'short' ? 'et_parrot_hold' : 'et_say_quiet')
    if (alive()) await replay()
  })())

  const step = st === 'wait' || st === 'again' ? 1 : st === 'rec' ? 1 : st === 'check' ? 2 : 3
  const msg: Record<St, string> = {
    wait: '🎤를 꾹 누르고 따라 말해요',
    rec: '듣고 있어요… 다 말하면 손을 떼요',
    check: mic.playing ? '🔈 내 목소리 들어 봐요!' : '확인하는 중…',
    ok: '✅ 목소리가 잘 들렸어요!',
    again: fails >= TRIES ? '괜찮아요! 다음에 또 해요' : '🔈 조금 더 크게, 한 번 더!',
  }
  return (
    <div className={css.sayCheck}>
      <ol className={css.steps} aria-label="따라 말하기 순서">
        {['👂 듣기', '🎤 말하기', '✅ 확인'].map((s, i) => <li key={s} className={i < step ? css.stepDone : i === step ? css.stepNow : ''}>{s}</li>)}
      </ol>
      <p className={css.sayTarget} lang="en">{text}</p>
      <div className={css.micRow}>
        <button type="button" className={css.mic + (mic.rec ? ' ' + css.micOn : '') + (st === 'ok' ? ' ' + css.micOk : '')} aria-label="꾹 누르고 말하기" disabled={finished.current}
          onPointerDown={(e) => { if (finished.current) return; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } hushEnglish(); setSt('rec'); mic.start() }}
          onPointerUp={() => { if (!mic.rec) return; mic.stop(); setSt('check') }} onPointerCancel={() => { mic.stop(); setSt('check') }} onContextMenu={(e) => e.preventDefault()}>
          {st === 'ok' ? '✅' : '🎤'}
        </button>
        <div className={css.meter} aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <i key={i} className={mic.level * 7 > i ? css.meterOn : ''} style={{ height: 22 + i * 12 }} />)}
        </div>
      </div>
      <p className={css.sayMsg + (st === 'ok' ? ' ' + css.sayOk : '')}>{msg[st]}</p>
      {fails > 0 && st !== 'ok' && <div className={css.tries} aria-label={`해 본 횟수 ${fails}`}>{Array.from({ length: TRIES }, (_, i) => <i key={i} className={i < fails ? css.tryOn : ''} />)}</div>}
    </div>
  )
}
