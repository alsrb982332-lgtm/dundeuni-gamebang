import { useEffect, useRef, useState, type ReactNode } from 'react'
import { HomeButton } from './HomeButton'
import { Dundeuni } from './Dundeuni'
import { say, stopVoice } from './useVoice'
import { useSettings } from './settings'
import { sfx } from './sfx'
import { isBabyRoom } from './room'
import { flushStores } from './storage'
import { isHeld, overHold, setHeld, withAuto } from './audioBus'
import { dialogOpen } from './oneDialog'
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

/* 집 버튼은 놀이에 들어가고 조금 뒤에 (부모 요청 2027-01-01: 들어오자마자 집을 눌러 나가 버림). 안쪽 놀이를 하다가 집 버튼으로 나온 화면이면 바로 */
let leftAt = 0
function useHomeOn(sec: number) {
  const [on, setOn] = useState(() => sec <= 0 || Date.now() - leftAt < 2000)
  useEffect(() => { if (on) return; const t = setTimeout(() => setOn(true), sec * 1000); return () => clearTimeout(t) }, [on, sec])
  return on
}
export function GameShell({ children, onHome, onTimeUp, color, free, noRest }: Props) {
  const s = useSettings()
  const homeOn = useHomeOn(s.homeSec ?? 20)
  const pt = playTimeStore.use()
  const over = isOver(pt, s.dailyLimitMin)
  /* 다른 창(배움 질문·쓰기 미션)이 떠 있거나 노래가 나오는 중이면 그것이 끝난 뒤에 (1초마다 다시 봄) */
  const due = !noRest && isRestDue(pt, s.restReminder), resting = useRef(false)
  resting.current = due && (resting.current || (!isHeld() && !dialogOpen() && !document.querySelector('[data-norest]')))
  const rest = resting.current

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
      {homeOn && <HomeButton onHome={() => { leftAt = Date.now(); stopVoice(); onHome() }} />}
      {rest && <RestBreak />}
    </div>
  )
}

/* 검사(check:rest)에서만: 바로 쉬는 시간으로 */
if (import.meta.env.MODE === 'check') (window as unknown as { __ddRest?: () => void }).__ddRest = () => playTimeStore.set((p) => ({ ...p, streakSec: 3600 }))
/* 쉬는 시간: 30초 동안 든든이랑 눈 감기, 끝나면 저절로 다시 놀기 */
function RestBreak() {
  const [left, setLeft] = useState(REST_LEN_SEC)
  useEffect(() => {
    setHeld('rest', true) /* 뒤 놀이는 멈추고 말도 쉼 */
    const talk = (k: string) => overHold(() => withAuto('rest', () => say(k)), 'rest')
    void talk('rest')
    let live = true
    const end = Date.now() + REST_LEN_SEC * 1000
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(l)
      if (l <= 0) {
        clearInterval(t)
        overHold(() => sfx.ding(), 'rest')
        /* 「다 쉬었다」를 끝까지 들은 뒤에 창이 걷히고, 하던 질문부터 다시 */
        void Promise.race([talk('rest_done'), new Promise((r) => setTimeout(r, 5000))]).then(() => setTimeout(() => { if (!live) return; setHeld('rest', false); playTimeStore.set(afterRest) }, 300))
      }
    }, 250)
    return () => { live = false; clearInterval(t); setHeld('rest', false, true) }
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
