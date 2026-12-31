import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { nameOf, useSettings } from '../../../../shared/settings'
import { premadeURL, say, textKey } from '../../../../shared/useVoice'
import { useAlive } from '../../../../shared/useAlive'
import { nextTopic, withName, type Answer } from '../../course'
import { englishSettings, finishPlay, kid, noteTalk, type KidId } from '../../progress'
import { word } from '../../logic'
import { hushEnglish, sayEn, sayKo } from '../../voice'
import { Speaker, WordPic } from '../../ui'
import { Pic as FluentPic } from '../../../../shared/art/Pic'
import type { PlayProps } from '../../index'
import { Dots, Pic } from '../common'
import css from '../courses.module.css'

/* 📞 과정 E: 든든이 전화 놀이 (Talk Time)
   따르릉 → 눌러서 받기 → 영어 마을 친구가 묻기 → 대답 카드(그림+영어) 고르기 → 앱이 그 대답을 읽음
   → 「따라 말해 볼까?」 → 친구가 2초 귀 기울임(따라 말해도 되고 안 해도 됨, 화면을 누르면 바로 다음) → 친구 반응 → 4턴이면 통화 끝 → 스티커
   23번 의뢰서 (2026-12-31): 녹음·「내 목소리 다시 듣기」를 뺌 — 마이크를 쓰지 않음 (useMic·SayCheck 파일은 남겨 둠)
   {name} 은 부모 설정의 영어 이름 표기로 읽음. 비어 있으면 그 부분만 한국어 목소리로 이름을 읽음 */

/** 따라 말할 시간 (조용히) */
const LISTEN_MS = 2000

export default function Talk({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const app = useSettings()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const topic = useRef(nextTopic(kid(k).talks)).current
  const friend = word(topic.friend)
  const en = englishSettings.get().enName[k]?.trim()
  const ko = nameOf(app, k)
  const [phase, setPhase] = useState<'ring' | 'q' | 'pick' | 'say' | 'react' | 'bye'>('ring')
  const [t, setT] = useState(0)
  const [bubble, setBubble] = useState('')
  const [chosen, setChosen] = useState<Answer | null>(null)
  const [wob, setWob] = useState('')
  const [listening, setListening] = useState(false)
  /** 몇 번째 「따라 말하기」인가 — 화면을 눌러 넘어갔거나 다시 들으면 앞 차례는 버림 */
  const sayRun = useRef(0)
  const turn = topic.turns[t]
  const answered = useRef(false)

  /** 이름이 들어간 영어 문장: 영어 표기가 있으면 그대로, 없으면 이름만 한국어로 */
  const sayName = async (text: string, key?: string) => {
    if (!text.includes('{name}')) return sayEn(text, { key })
    /* 16차: 이름 앞·뒤는 고급 목소리 조각으로 (「My name is」 …). 이름은 고급 목소리 파일이 있을 때만 (기본 이름 「형」「동생」 등)
       — 실제 이름은 기계 목소리 대신 잠깐 쉼 (아이가 자기 이름을 말할 차례) */
    const [a, b] = text.split('{name}')
    if (a.trim()) await sayEn(a.trim().replace(/,$/, ''))
    if (!alive()) return
    if (en && premadeURL(textKey(en, 'en-US'))) await sayEn(en)
    else if (premadeURL(textKey(ko, 'ko-KR'))) await say('__ko__', { text: ko, lang: 'ko-KR' })
    else await sleep(900)
    if (!alive()) return
    if (b.replace(/[.!?,\s]/g, '')) await sayEn(b.trim())
  }
  const shown = (s: string) => withName(s, en || ko)

  useEffect(() => { const x = setTimeout(() => { sfx.beep(); void sayKo('et_talk_ring') }, 300); return () => clearTimeout(x) }, [])
  const ringing = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (phase !== 'ring') return
    ringing.current = window.setInterval(() => sfx.beep(), 2600)
    return () => clearInterval(ringing.current)
  }, [phase])

  const ask = async (i: number) => {
    const x = topic.turns[i]
    setPhase('q'); setChosen(null); answered.current = false
    setBubble(x.q)
    await sayName(x.q, `ett_${topic.id}_${i}_q`)
    if (!alive()) return
    if (i === 0 && !answered.current) await sayKo('et_talk_pick')
    /* 친구가 말하는 중에 이미 골랐으면 그대로 둠 */
    if (alive()) setPhase((p) => (p === 'q' ? 'pick' : p))
  }
  const pickUp = async () => {
    hushEnglish(); sfx.ding()
    clearInterval(ringing.current)
    setPhase('q')
    await sleep(500)
    if (alive()) await ask(0)
  }
  const answer = async (a: Answer, el: Element | null) => {
    if (phase !== 'pick' && phase !== 'q') return
    if (a.no) { sfx.boing(); setWob(a.t + Date.now()); await sayEn('Hmm… look again!'); return }
    answered.current = true
    hushEnglish()
    sfx.pop()
    celebrate('stars', { origin: el })
    setChosen(a)
    setPhase('say')
    await myTurn(a)
  }
  /** 대답을 읽어 주고 → 「따라 말해 볼까?」 → 2초 조용히 귀 기울임 → 저절로 반응 */
  const myTurn = async (a: Answer) => {
    const run = ++sayRun.current
    const on = () => alive() && sayRun.current === run
    setListening(false)
    await sayName(a.t)
    if (!on()) return
    await sayKo('et_talk_say')
    if (!on()) return
    setListening(true)
    await sleep(LISTEN_MS)
    if (on()) await react()
  }
  const react = async () => {
    sayRun.current++
    setListening(false)
    hushEnglish()
    setPhase('react')
    const r = chosen?.r ?? turn.r
    setBubble(r)
    await sayName(r, chosen?.r ? undefined : `ett_${topic.id}_${t}_r`)
    if (!alive()) return
    await sleep(500)
    if (!alive()) return
    if (t + 1 >= topic.turns.length) {
      setPhase('bye')
      sfx.fanfare()
      await sayKo('et_talk_bye')
      noteTalk(k, topic.id)
      finishPlay(k, 'talk')
      onDone([friend])
      return
    }
    setT(t + 1)
    await ask(t + 1)
  }

  if (phase === 'ring') {
    return (
      <div className={css.page + ' ' + css.talkBg}>
        <p className={css.title}>📞 따르릉!</p>
        <div className={css.ringInfo}>
          <WordPic pic={friend.pic} className={css.ringPic} />
          <p>누가 전화했을까? <b lang="en">{friend.en}</b></p>
          <p className={css.ringTopic}>오늘 이야기: {topic.title}</p>
        </div>
        <Tap className={css.phone} data-anim-scope="" aria-label="전화 받기" onTap={() => void pickUp()}>☎️</Tap>
      </div>
    )
  }
  return (
    <div className={css.page + ' ' + css.talkBg} data-talk={phase} onPointerDown={(e) => { /* click 이면 답을 누른 손가락의 뒤따르는 click 이 여기로 와서 바로 넘어감 */ if (phase === 'say' && !(e.target as Element).closest('button')) void react() }}>
      <Speaker onTap={() => void (phase === 'say' && chosen ? myTurn(chosen) : sayName(turn.q))} />
      <Dots n={topic.turns.length} i={t} />
      <div className={css.caller}>
        <div className={css.screen + (listening ? ' ' + css.leanIn : '')}><WordPic pic={friend.pic} className={css.callerPic} />{listening && <span className={css.ear}><FluentPic e="👂" /></span>}</div>
        {bubble && <p className={css.talkBubble} lang="en" key={bubble + t}>{shown(bubble)}</p>}
      </div>
      {turn.show && (phase === 'q' || phase === 'pick') && <Pic tok={turn.show} className={css.showPic} />}
      {(phase === 'q' || phase === 'pick') && (
        <div className={css.answers} key={t}>
          {turn.a.map((a, j) => (
            <Tap key={j} className={css.answer + (wob.startsWith(a.t) ? ' ' + css.wob : '')} aria-label={shown(a.t)} style={{ animationDelay: j * 150 + 'ms' }}
              onTap={(e) => void answer(a, (e?.currentTarget as Element) ?? null)}>
              <Pic tok={a.pic} kid={k} className={css.answerPic} />
              <span lang="en">{shown(a.t)}</span>
            </Tap>
          ))}
        </div>
      )}
      {phase === 'say' && chosen && (
        <div className={css.sayBox}>
          <p className={css.mine} lang="en">{shown(chosen.t)}</p>
        </div>
      )}
    </div>
  )
}
