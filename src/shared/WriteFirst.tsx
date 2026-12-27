import { useEffect, useRef, useState } from 'react'
import { Tap } from './Tap'
import { Dundeuni } from './Dundeuni'
import { say } from './useVoice'
import { withAuto } from './audioBus'
import { sfx } from './sfx'
import { useSettings } from './settings'
import { needLeft, writingStore } from './writing'
import css from './writefirst.module.css'

/* 쓰기 먼저 화면 조각 (8차) — src/shared/writing.ts
   - WriteCall: 잠긴 놀이를 열려고 할 때 / 10분이 되어 다시 쓰기 차례일 때 덮는 화면 → 따라 쓰기로
   - WriteBadge: 따라 쓰기 위에서 다 쓰면 「다른 놀이 열림」 카드 (남은 개수는 따라 쓰기 위 메뉴에 window.ddWriteLeft 로)
   - WriteBanner: 메인 화면 머리글 아래 안내 */

/** 남은 개수를 우리말 수로 (TTS 가 「5개」를 「오 개」로 읽지 않게) */
export const kcount = (n: number) => (['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][n] ?? String(n)) + ' 개'

export function useWriteLeft() {
  const s = useSettings()
  const w = writingStore.use()
  return { left: needLeft(w, s), goal: s.writeGoal, again: w.today > 0 }
}

function Dots({ left, goal }: { left: number; goal: number }) {
  return (
    <span className={css.dots} aria-label={`${left}개 남았어요`}>
      {Array.from({ length: goal }, (_, i) => <i key={i} className={i < goal - left ? css.on : ''}>{i < goal - left ? '✏️' : ''}</i>)}
    </span>
  )
}

export function WriteCall({ onGo }: { onGo: () => void }) {
  const { left, goal, again } = useWriteLeft()
  const done = useRef(false)
  const go = () => { if (done.current) return; done.current = true; sfx.pop(); onGo() }
  useEffect(() => {
    let alive = true
    void (async () => {
      sfx.ding()
      await withAuto('mission', () => say(again ? 'write_again' : 'write_first', { vars: { count: kcount(left) } }))
      if (alive) setTimeout(() => alive && go(), 1200)
    })()
    return () => { alive = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.call} role="dialog" aria-label="쓰기 시간">
      <Dundeuni face="cheer" className={css.callPic} />
      <p className={css.callText}>{again ? '이제 다시 쓰기 시간!' : '놀기 전에 쓰기 먼저!'}</p>
      <p className={css.callSub}>{kcount(left)} 쓰면 다른 놀이를 할 수 있어요</p>
      <Dots left={left} goal={goal} />
      <Tap className={'big-btn ' + css.callBtn} onTap={go}>✏️ 쓰러 가기</Tap>
    </div>
  )
}

export function WriteBadge({ onHome }: { onHome: () => void }) {
  const { left } = useWriteLeft()
  const prev = useRef(left)
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    if (prev.current > 0 && left === 0) { setOpened(true); sfx.fanfare() }
    prev.current = left
  }, [left])
  if (opened) return (
    <div className={css.openCard} role="dialog" aria-label="다른 놀이 열림">
      <p className={css.openText}>🎉 다 썼다! 이제 다른 놀이도 할 수 있어요</p>
      <div className={css.openRow}>
        <Tap className="big-btn" onTap={() => { setOpened(false); onHome() }}>🏠 놀이 고르기</Tap>
        <Tap className="big-btn soft" onTap={() => setOpened(false)}>✏️ 더 쓸래</Tap>
      </div>
    </div>
  )
  return null /* 남은 개수는 따라 쓰기 위 메뉴(✏️ N개 남음)에 나옴 */
}

export function WriteBanner({ left, goal, onTap, label, plain }: { left: number; goal: number; onTap: () => void; label?: string; plain?: string }) {
  if (plain) return <Tap className={css.banner} onTap={onTap} aria-label={plain}><span className={css.bannerText}>{plain}</span></Tap>
  return (
    <Tap className={css.banner} onTap={onTap} aria-label={`쓰기 ${left}개 남았어요`}>
      <span className={css.bannerText}>{label ? <>{label} <b>{left}</b></> : <>✏️ 쓰기 먼저! 다른 놀이까지 <b>{left}개</b></>}</span>
      <Dots left={left} goal={goal} />
    </Tap>
  )
}
