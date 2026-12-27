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
import { withAuto } from '../shared/audioBus'
import { AmbientSky } from '../shared/AmbientSky'
import { nameLeft, startName } from '../shared/mission'
import css from './app.module.css'



/* 시작 화면: 든든이 + 「놀러 가기」 */
export function Start() {
  const go = useGo()
  const s = useSettings()
  const TITLE = roomTitle(s, ROOM) /* 18차: 방 이름 */
  /* 18차-B: 들어가기 전에 내 얼굴 친구가 「○○아, 반가워! 우리 놀이하자!」 (이름은 글자로만, 목소리는 이름 없이) */
  const hello = () => void withAuto('hello', () => say('hello_room'))
  useEffect(() => { if (ROOM) { const t = window.setTimeout(hello, 500); return () => window.clearTimeout(t) } }, [])
  return (
    <main className={css.start}>
      <AmbientSky className={css.deco} />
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
        /* 13차 A-2: 그날 처음엔 메인을 거치지 않고 내 이름 쓰기로 (형 방 쓰기 미션) */
        if (nameLeft() > 0) { startName(); go('/play/trace') } else go('/main')
      }}>🎈 놀러 가기</BigButton>
      <FirstRunPrompt />
    </main>
  )
}
