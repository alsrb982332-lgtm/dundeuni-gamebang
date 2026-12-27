import { useEffect, useRef, useState } from 'react'
import { FaceBuddy } from './FaceBuddy'
import { callName, nameOf, settingsStore, useSettings } from './settings'
import { roomKid } from './room'
import css from './faceBuddy.module.css'
import { freeSpot, underListen } from './freeSpot'

/* 18차-B (부모 요청 「예전 카봇 친구처럼 칭찬해 주기」): 놀이 중 칭찬 친구
   - 축하(celebrate → 'dd:praise' 이벤트)가 나오면 오른쪽 아래에서 내 얼굴 친구가 쏙 올라와 말풍선으로 칭찬
   - 큰 축하는 늘, 작은 축하는 20초에 한 번만 (자극 줄이기). 2.6초 뒤 내려감
   - 말은 글자 말풍선만 (환호 목소리는 voiceFx 가 따로) — 아이 이름은 소리로 읽지 않음
   - 부모 설정 「놀이 중 칭찬 친구」로 끌 수 있음 (settings.buddyOn) */
export const PRAISE = ['최고야!', '잘했어!', '멋지다!', '대단해!', '우와, 해냈다!', '같이 하니까 신나!', '짝짝짝!']

export function Companion() {
  const s = useSettings()
  const [say, setSay] = useState('')
  const [on, setOn] = useState(false)
  const [pos, setPos] = useState<{ top: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const last = useRef({ at: 0, i: -1 })
  const kid = roomKid()
  const name = callName(nameOf(s, kid))

  useEffect(() => {
    let t = 0
    const handle = (e: Event) => {
      if (settingsStore.get().buddyOn === false) return
      const big = !!(e as CustomEvent<{ big?: boolean }>).detail?.big
      const now = Date.now()
      if (!big && now - last.current.at < 20000) return
      let i = Math.floor(Math.random() * PRAISE.length)
      if (i === last.current.i) i = (i + 1) % PRAISE.length
      /* 19차 1-3: 답 카드가 있는 화면이면 듣기 버튼 아래 빈 하늘에 · 오른쪽 아래가 비었으면 거기 · 자리가 없으면 나오지 않음 */
      const W = 350, Hh = 150
      const top = underListen(W, Hh), low = { l: innerWidth - 10 - W, t: innerHeight - 10 - Hh, r: innerWidth - 10, b: innerHeight - 10 }
      const spot = freeSpot(document.querySelector('[data-opt]') ? [top, low] : [low, top], box.current)
      if (!spot) { setOn(false); return } /* 자리가 없으면 앞의 칭찬도 내림 */
      setPos(spot === low ? null : { top: spot.t })
      last.current = { at: now, i }
      setSay((i % 3 === 0 ? `${name}, ` : '') + PRAISE[i]); setOn(true)
      clearTimeout(t)
      t = window.setTimeout(() => setOn(false), 2600)
    }
    window.addEventListener('dd:praise', handle)
    return () => { window.removeEventListener('dd:praise', handle); clearTimeout(t) }
  }, [name])

  /* 21차: 칭찬하는 사이에 새 카드가 그 자리에 나오면 바로 내림 */
  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => {
      const r = box.current?.getBoundingClientRect()
      if (r && r.width && !freeSpot([{ l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(innerWidth, r.right), b: Math.min(innerHeight, r.bottom) }], box.current)) setOn(false)
    }, 150)
    return () => clearInterval(t)
  }, [on, say])

  if (s.buddyOn === false) return null
  return (
    <div ref={box} className={[css.comp, on ? css.on : '', pos ? css.top : ''].join(' ')} style={pos ? { top: pos.top, bottom: 'auto' } : undefined} aria-live="polite">
      {say && <div className={css.bubble}>{say}</div>}
      {say && <FaceBuddy key={say} kid={kid} mood={on ? 'cheer' : 'happy'} className={css.compBody} />}
    </div>
  )
}
