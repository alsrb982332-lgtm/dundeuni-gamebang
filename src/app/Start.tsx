import { Dundeuni } from '../shared/Dundeuni'
import { BigButton } from '../shared/BigButton'
import { unlockAudio, sfx } from '../shared/sfx'
import { requestAppFullscreen } from '../kids-mode/device'
import { useGo } from '../kids-mode/BackGuard'
import { FirstRunPrompt } from '../parent/FirstRunPrompt'
import { useEffect } from 'react'
import { callName, nameOf, roomTitle, useSettings } from '../shared/settings'
import { ROOM } from '../shared/room'
import { FaceBuddy } from '../shared/FaceBuddy'
import { Tap } from '../shared/Tap'
import { say } from '../shared/useVoice'
import css from './app.module.css'

const DECO = ['⭐', '🦕', '☀️', '🧱', '✏️', '🌈', '🐻', '🐰', '✨', '🎈']


/* 시작 화면: 든든이 + 「놀러 가기」 */
export function Start() {
  const go = useGo()
  const s = useSettings()
  const TITLE = roomTitle(s, ROOM) /* 18차: 방 이름 */
  /* 18차-B: 들어가기 전에 내 얼굴 친구가 「○○아, 반가워! 우리 놀이하자!」 (이름은 글자로만, 목소리는 이름 없이) */
  const hello = () => void say('hello_room')
  useEffect(() => { if (ROOM) { const t = window.setTimeout(hello, 500); return () => window.clearTimeout(t) } }, [])
  return (
    <main className={css.start}>
      <div className={css.deco} aria-hidden="true">
        {DECO.map((e, i) => (
          <span key={i} style={{ left: `${(i * 37) % 92}%`, top: `${(i * 53) % 86}%`, ['--fs' as string]: `${28 + (i % 3) * 10}px`, ['--dur' as string]: `${4 + (i % 4)}s`, ['--dl' as string]: `${-i * 0.7}s`, ['--rot' as string]: `${(i % 2 ? 1 : -1) * 8}deg` }}>{e}</span>
        ))}
      </div>
      <h1 className={css.title} aria-label={TITLE}>
        {[...TITLE].map((c, i) => (c === ' ' ? <span key={i} className={css.sp} /> : <span key={i} style={{ ['--i' as string]: i }}>{c}</span>))}
      </h1>
      {ROOM ? (
        <Tap className={css.greet} aria-label="인사" onTap={() => { unlockAudio(); hello() }}>
          <span className={css.greetBubble}>{callName(nameOf(s, ROOM))}, 반가워!<br />우리 놀이하자!</span>
          <FaceBuddy kid={ROOM} mood="cheer" className={css.greetBuddy} />
        </Tap>
      ) : <Dundeuni face="cheer" className={css.hero} />}
      <BigButton bounce label="놀러 가기" onTap={() => {
        unlockAudio()
        requestAppFullscreen()
        sfx.pop()
        go('/main')
      }}>🎈 놀러 가기</BigButton>
      <FirstRunPrompt />
    </main>
  )
}
