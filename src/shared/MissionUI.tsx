import { useEffect, useRef, useState } from 'react'
import { Tap } from './Tap'
import { Dundeuni } from './Dundeuni'
import { say, stopVoice } from './useVoice'
import { overHold, voiceActive, withAuto } from './audioBus'
import { sfx } from './sfx'
import { celebrate } from './fx'
import { flushStores } from './storage'
import { missionDue, missionStore, nameLeft, startMix, startName, today, WAIT_MAX_MS } from './mission'
import css from './mission.module.css'

/* 13번 A-2: 쓰기 미션 화면 조각 — 규칙은 src/shared/mission.ts
   - MissionCall: 봉투 「똑똑! 쓰기 미션이 왔어!」 (누르면 따라 쓰기로) / 이름 쓰기가 남았을 때 「먼저 내 이름을 써 보자!」
   - MissionSuccess: 미션을 다 마치면 「미션 성공!」 → 하던 놀이로 (이름 쓰기는 메인으로)
   - useMissionGate: 놀이 화면에서 지금 미션 봉투를 띄울지 (하던 판이 끝날 때까지 기다림) */

function Stamps({ n, done }: { n: number; done: number }) {
  return (
    <span className={css.stamps} aria-label={`${n}개 중 ${done}개`}>
      {Array.from({ length: n }, (_, i) => <i key={i} className={i < done ? css.on : ''}>{i < done ? '✔' : ''}</i>)}
    </span>
  )
}

export function MissionCall({ kind, onGo }: { kind: 'name' | 'mix' | 'resume'; onGo: () => void }) {
  const [open, setOpen] = useState(false)
  const done = useRef(false)
  const go = () => {
    if (done.current) return
    done.current = true
    sfx.pop(); setOpen(true); overHold(stopVoice)
    setTimeout(onGo, 650)
  }
  useEffect(() => {
    sfx.ding()
    const t = setTimeout(() => void overHold(() => withAuto('mission', () => say(kind === 'name' ? 'ms_name' : kind === 'resume' ? 'ms_resume' : 'ms_knock'))), 250)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.call} role="dialog" aria-label="쓰기 미션">
      <Tap className={css.letter + (open ? ' ' + css.opened : '')} aria-label="봉투 열기" onTap={go}>
        <svg viewBox="0 0 200 140" className={css.env} aria-hidden>
          <rect x="6" y="20" width="188" height="114" rx="16" fill="#FFF4D6" stroke="#E8B84A" strokeWidth="5" />
          <path className={css.flap} d="M10 26 L100 88 L190 26" fill="#FFE7A8" stroke="#E8B84A" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="100" cy="86" r="17" fill="#F28B82" stroke="#D9655B" strokeWidth="4" />
          <path d="M92 86 l6 6 l11 -12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className={css.pencil} aria-hidden>✏️</span>
      </Tap>
      <p className={css.callText}>{kind === 'name' ? '먼저 내 이름을 써 보자!' : kind === 'resume' ? '쓰기 미션을 마저 하자!' : '똑똑! 쓰기 미션이 왔어!'}</p>
      <Tap className={'big-btn ' + css.callBtn} onTap={go}>✉️ 열어 보기</Tap>
    </div>
  )
}

/** 미션을 다 마침 → 「미션 성공!」 → 말이 끝나면 onDone (길어도 7초) */
export function MissionSuccess({ kind, onDone }: { kind: 'name' | 'mix'; onDone: () => void }) {
  useEffect(() => {
    celebrate('confetti', { big: true, sound: 'clap' })
    let on = true
    const end = () => { if (on) { on = false; onDone() } }
    const a = setTimeout(() => void Promise.all([overHold(() => say(kind === 'name' ? 'ms_ok_main' : 'ms_ok_back')), new Promise((r) => setTimeout(r, 2600))]).then(() => setTimeout(end, 300)), 300)
    const b = setTimeout(end, 7000)
    return () => { on = false; clearTimeout(a); clearTimeout(b) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.success} role="dialog" aria-label="미션 성공">
      <Dundeuni face="cheer" className={css.successPic} />
      <p className={css.successText}>미션 성공!</p>
      <p className={css.successSub}>{kind === 'name' ? '이제 놀러 가자!' : '하던 놀이로 돌아가자!'}</p>
    </div>
  )
}

/** 따라 쓰기 위 도장 줄 (미션 중일 때만) */
export function MissionStamps() {
  const m = missionStore.use()
  const c = m.cur
  /* 14차 F-9 (13번 오류): 도장 띠가 글자 칸을 가리지 않게 — 띠가 있는 동안 놀이 화면을 띠 아래로 내림 */
  useEffect(() => {
    if (!c) return
    document.documentElement.classList.add('dd-mission-bar')
    return () => document.documentElement.classList.remove('dd-mission-bar')
  }, [c])
  if (!c) return null
  return (
    <div className={css.bar} aria-label="쓰기 미션">
      <span className={css.barText}>{c.kind === 'name' ? '📛 내 이름 쓰기' : '✉️ 쓰기 미션'}</span>
      <Stamps n={c.items.length} done={c.done} />
    </div>
  )
}

/** 놀이 화면: 지금 미션을 띄울지 — 'name'(이름 쓰기 먼저) · 'resume'(하던 미션) · 'mix'(새 미션) · null
 *  새 미션은 하던 판이 끝날 때(큰 축하) 또는 차례가 되고 5분이 지나면 (그때는 저장하고 엶) */
export function useMissionGate(gameId: string, exempt: boolean) {
  const m = missionStore.use()
  const [ready, setReady] = useState(false)
  const opened = useRef(Date.now())
  useEffect(() => {
    if (exempt) return
    /* 한 판을 마친 말(「Finish!」·칭찬)이 끝난 뒤에 봉투가 옴 (길어도 9초) */
    let w = 0
    const soon = () => { if (w) return; const t0 = Date.now(); let quiet = 0; w = window.setInterval(() => { quiet = voiceActive() ? 0 : quiet + 1; const t = Date.now() - t0; if ((t > 2500 && quiet >= 4) || t > 9000) { clearInterval(w); w = 0; if (missionDue()) setReady(true) } }, 200) }
    const onPraise = (e: Event) => { if ((e as CustomEvent).detail?.big && missionDue()) soon() }
    window.addEventListener('dd:praise', onPraise)
    const t = setInterval(() => { if (missionDue() === 'late') { flushStores(); setReady(true) } }, 2000)
    return () => { window.removeEventListener('dd:praise', onPraise); clearInterval(t); clearInterval(w) }
  }, [exempt, gameId])
  /* 놀이를 닫지 않고 미션을 하므로, 끝난 뒤엔 다음 차례를 새로 기다림 */
  useEffect(() => { if (!m.dueAt) setReady(false) }, [m.dueAt])
  if (exempt) return null
  if (nameLeft() > 0) return 'name' as const
  if (m.cur) return 'resume' as const
  /* 차례가 된 뒤에 연 놀이면 바로 (하던 판이 없음) */
  if (m.dueAt && (ready || m.dueAt < opened.current - 1000 || Date.now() - m.dueAt >= WAIT_MAX_MS) && missionDue()) return 'mix' as const
  return null
}
export const goMission = (kind: 'name' | 'mix' | 'resume', back: string) => {
  if (kind === 'name') startName()
  else if (kind === 'mix') startMix(back)
  else if (!today().cur) startMix(back)
}
