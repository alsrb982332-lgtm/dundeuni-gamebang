import { cx } from '../cx'
import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { EmotionFace } from '../../../shared/art/Art'
import { say, speakParts, stopVoice } from '../../../shared/useVoice'
import { useAlive } from '../../../shared/useAlive'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useComplete } from '../../../shared/useComplete'
import { EmotionCard } from '../components/Cards'
import { EMO_EN, EMOTIONS, type EmotionId } from '../data/emotions'

/* 23차 (형 방 수정의뢰서 요청 12): 마음놀이 더하기 — 1~3분, 언제든 ◀ 로 그만
   ① 표정 보고 감정 맞히기 (한글 + 영어)  ② 풍선 숨쉬기 (들이쉬기 3초 · 내쉬기 3초, 3번) */
const FACE_IDS: EmotionId[] = ['happy', 'sad', 'angry', 'scared', 'surprised']
const ROUNDS = 5
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

export function FaceQuiz({ onBack }: { onBack: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const order = useMemo(() => shuffle(FACE_IDS).slice(0, ROUNDS), [])
  const [n, setN] = useState(0)
  const [state, setState] = useState<Record<string, 'right' | 'wobble'>>({})
  const [busy, setBusy] = useState(false)
  const target = order[n]
  const opts = useMemo(() => (target ? shuffle([target, ...shuffle(FACE_IDS.filter((x) => x !== target)).slice(0, 2)]) : []), [target])
  useEffect(() => { const t = setTimeout(() => void say('face_hi'), 300); return () => clearTimeout(t) }, [])
  const pick = async (id: EmotionId) => {
    if (busy || !target) return
    if (id !== target) {
      sfx.hmm(); setState({ [id]: 'wobble' }); setTimeout(() => alive() && setState({}), 650)
      void say('face_again'); return
    }
    setBusy(true); sfx.ding(); setState({ [id]: 'right' })
    await say('face_right'); if (!alive()) return
    await speakParts([[EMOTIONS[id].name + ',', 'ko-KR'], [EMO_EN[id] + '!', 'en-US']], 'maeum-nalssi'); if (!alive()) return
    await sleep(300); if (!alive()) return
    if (n + 1 >= order.length) { complete({ big: true }); await say('face_done'); if (alive()) onBack(); return }
    setState({}); setN(n + 1); setBusy(false)
  }
  return (
    <div className={cx('screen extra')}>
      <Tap className={cx('icon extraBack')} aria-label="처음으로" onTap={() => { stopVoice(); onBack() }}>◀</Tap>
      <p className={cx('extraDots')} aria-label={`${n + 1}번째`}>{order.map((_, i) => <i key={i} className={i < n ? cx('on') : ''} />)}</p>
      {target && <div className={cx('faceBig')} key={n}><EmotionFace mood={EMOTIONS[target].mood} /></div>}
      <div className={cx('cards n3')}>
        {opts.map((id) => <EmotionCard key={id} id={id} state={state[id]} onTap={() => void pick(id)} />)}
      </div>
    </div>
  )
}

export function Breathe({ onBack }: { onBack: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const [ph, setPh] = useState<'ready' | 'in' | 'out' | 'done'>('ready')
  const [k, setK] = useState(0)
  const [cnt, setCnt] = useState(0)
  useEffect(() => {
    let gone = false
    void (async () => {
      await sleep(300); if (gone) return
      await say('br_hi'); if (gone) return
      for (let i = 0; i < 3; i++) {
        setK(i)
        for (const p of ['in', 'out'] as const) {
          setPh(p); setCnt(1)
          void say(p === 'in' ? 'br_in' : 'br_out')
          for (let c = 1; c <= 3; c++) { setCnt(c); await sleep(1000); if (gone) return }
        }
      }
      setPh('done'); complete({ big: false })
      await say('br_done'); if (!gone && alive()) onBack()
    })()
    return () => { gone = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={cx('screen extra')}>
      <Tap className={cx('icon extraBack')} aria-label="처음으로" onTap={() => { stopVoice(); onBack() }}>◀</Tap>
      <p className={cx('extraDots')}>{[0, 1, 2].map((i) => <i key={i} className={i < k || ph === 'done' ? cx('on') : ''} />)}</p>
      <div className={cx('balloonBox')}>
        <svg viewBox="0 0 200 260" className={cx('balloon ' + (ph === 'in' ? 'grow' : ph === 'out' ? 'shrink' : ''))} aria-hidden="true">
          <path d="M100 196 q-6 30 4 60" fill="none" stroke="#9A8FB8" strokeWidth="3" />
          <path d="M100 18 C150 18 178 60 178 104 C178 150 140 190 100 196 C60 190 22 150 22 104 C22 60 50 18 100 18Z" fill="#FF9EB5" />
          <path d="M92 196 l8 10 l8 -10Z" fill="#E98AA3" />
          <ellipse cx="72" cy="70" rx="16" ry="26" fill="#fff" opacity=".45" transform="rotate(-20 72 70)" />
        </svg>
      </div>
      <p className={cx('breathText')}>{ph === 'in' ? '들이쉬고~' : ph === 'out' ? '후~' : ph === 'done' ? '잘했어!' : '준비~'} {ph === 'in' || ph === 'out' ? <b>{cnt}</b> : null}</p>
    </div>
  )
}
