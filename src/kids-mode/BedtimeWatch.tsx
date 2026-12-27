import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useGo } from './BackGuard'
import { sayText } from '../shared/useVoice'
import { withAuto } from '../shared/audioBus'
import { present } from '../shared/presence'
import { Maeumi } from '../games/maeum-ilgi/Maeumi'
import { BEDTIME } from '../games/maeum-ilgi/logic'
import { ilgiStore } from '../games/maeum-ilgi/store'
import { todayKey } from '../shared/storage'
import css from '../games/maeum-ilgi/ilgi.module.css'

/* 18차-C: 마음일기 취침 시각 (부모 설정 「마음일기」에서 켬)
   웹앱이라 다른 앱 위로 뜨지는 못함 → 게임방을 쓰는 동안만:
   10분 전·3분 전에 마음이가 오른쪽 아래에서 빼꼼 「곧 잘 시간이야~」, 정각에는 화면이 서서히 어두워지고 마음일기로 감 */
const shown = new Set<string>()
const minutesOf = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + (m || 0) }

export function BedtimeWatch() {
  const { pathname } = useLocation()
  const go = useGo()
  const path = useRef(pathname); path.current = pathname
  const [peek, setPeek] = useState('')
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const check = () => {
      const r = ilgiStore.get()
      if (!r.cfg.bedOn || document.visibilityState !== 'visible' || !present()) return /* 18차 12번: 아무도 없으면 알리지 않음 */
      const p = path.current
      if (p.startsWith('/parent') || p.startsWith('/play/maeum-ilgi') || p === '/') return
      const now = new Date()
      const wk = now.getDay() === 0 || now.getDay() === 6
      const diff = minutesOf(wk ? r.cfg.weekend : r.cfg.weekday) - (now.getHours() * 60 + now.getMinutes())
      const day = todayKey(now)
      const once = (id: string) => { const k = day + id; if (shown.has(k)) return false; shown.add(k); return true }
      if (r.days[day]?.sticker) return
      if (diff <= 10 && diff > 3 && once('bt10')) { setPeek(BEDTIME[0].t); void withAuto('bedtime', () => sayText(BEDTIME[0].t)); setTimeout(() => setPeek(''), 7000) }
      else if (diff <= 3 && diff > 0 && once('bt3')) { setPeek(BEDTIME[1].t); void withAuto('bedtime', () => sayText(BEDTIME[1].t)); setTimeout(() => setPeek(''), 7000) }
      else if (diff <= 0 && diff > -90 && once('bt0')) {
        setDark(true); void withAuto('bedtime', () => sayText(BEDTIME[2].t))
        setTimeout(() => { setDark(false); go('/play/maeum-ilgi') }, 5000)
      }
    }
    const t = setInterval(check, 20000)
    const first = setTimeout(check, 3000)
    return () => { clearInterval(t); clearTimeout(first) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (dark) return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 950, background: 'rgba(30,36,80,.0)', animation: 'ddDim 4s ease forwards', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <style>{'@keyframes ddDim{to{background:rgba(30,36,80,.92)}}'}</style>
      <Maeumi pose="talk" style={{ width: 'min(60vw,40vh,380px)', height: 'auto' }} />
      <div className={css.bubble} style={{ position: 'static' }}>{BEDTIME[2].t}</div>
    </div>
  )
  if (!peek) return null
  return (
    <div style={{ position: 'fixed', right: 8, bottom: 8, zIndex: 940, display: 'flex', alignItems: 'flex-end', gap: 8, pointerEvents: 'none' }}>
      <div className={css.bubble} style={{ position: 'static', maxWidth: 300, fontSize: 24 }}>{peek}</div>
      <Maeumi pose="hide" style={{ width: 150, height: 'auto' }} />
    </div>
  )
}
