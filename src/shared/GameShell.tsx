import { useEffect, useState, type ReactNode } from 'react'
import { HomeButton } from './HomeButton'
import { Dundeuni } from './Dundeuni'
import { say, stopVoice } from './useVoice'
import { useSettings } from './settings'
import { sfx } from './sfx'
import { isBabyRoom } from './room'
import { flushStores } from './storage'
import { withAuto } from './audioBus'
import { afterRest, FINISH_MAX_MS, isOver, isRestDue, playTimeStore, REST_LEN_SEC } from '../parent/playtime'
import css from './shell.module.css'

/* 게임 공통 틀 (세로 태블릿 기준)
   - 게임이 화면 전체를 씀. 왼쪽 위에 작은 「집으로 가기」 버튼만 떠 있음 (한 번 누르면 게임방으로)
   - 놀이 시간이 끝나면 onTimeUp (→ 「든든이가 졸려요」 화면)
   - 연속 10분 놀면 30초 쉬는 시간 (부모 설정에서 끌 수 있음) */
type Props = {
  children: ReactNode
  onHome: () => void
  onTimeUp: () => void
  color?: string
  /** 놀이 시간이 끝나도 할 수 있는 놀이 */
  free?: boolean
  /** 쉬는 시간을 놀이가 끝난 뒤로 미룸 (버디 — 말하는 중에 덮지 않음, 버디 만남은 10분에 저절로 끝남) */
  noRest?: boolean
}

export function GameShell({ children, onHome, onTimeUp, color, free, noRest }: Props) {
  const s = useSettings()
  const pt = playTimeStore.use()
  const over = isOver(pt, s.dailyLimitMin)
  const rest = !noRest && isRestDue(pt, s.restReminder)

  /* 17차 E-3: 동생 방 — 하던 판을 마치고(큰 축하 뒤) 잠듦. 놀이 고르기 화면이면 바로, 판이 길어도 3분까지만 */
  useEffect(() => {
    if (!over || free) return
    if (!isBabyRoom()) return onTimeUp()
    let done = false, wait = 0
    const end = () => { if (done) return; done = true; stopVoice(); flushStores(); onTimeUp() }
    const onPraise = (e: Event) => { if ((e as CustomEvent).detail?.big && !wait) wait = window.setTimeout(end, 4000) }
    window.addEventListener('dd:praise', onPraise)
    const t0 = Date.now()
    const t = setInterval(() => { if (document.querySelector('[data-menu]') || Date.now() - t0 > FINISH_MAX_MS) end() }, 1000)
    return () => { done = true; window.removeEventListener('dd:praise', onPraise); clearInterval(t); clearTimeout(wait) }
  }, [over, free]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={css.shell} style={color ? { ['--kc' as string]: color } : undefined}>
      <div className={css.stage}>{children}</div>
      <HomeButton onHome={() => { stopVoice(); onHome() }} />
      {rest && <RestBreak />}
    </div>
  )
}

/* 쉬는 시간: 30초 동안 든든이랑 눈 감기, 끝나면 저절로 다시 놀기 */
function RestBreak() {
  const [left, setLeft] = useState(REST_LEN_SEC)
  useEffect(() => {
    void withAuto('rest', () => say('rest'))
    const end = Date.now() + REST_LEN_SEC * 1000
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(l)
      if (l <= 0) {
        clearInterval(t)
        sfx.ding()
        void withAuto('rest', () => say('rest_done'))
        playTimeStore.set(afterRest)
      }
    }, 250)
    return () => clearInterval(t)
  }, [])
  return (
    <div className={css.cover} role="dialog" aria-label="쉬는 시간">
      <Dundeuni face="sleep" className={css.coverPic} />
      <p className={css.coverText}>눈을 감고 쉬어 볼까?</p>
      <div className={css.restDots} aria-label={`${left}초`}>
        {Array.from({ length: 6 }, (_, i) => <i key={i} className={left <= REST_LEN_SEC - (i + 1) * 5 ? css.on : ''} />)}
      </div>
    </div>
  )
}
