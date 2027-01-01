import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useGo } from './BackGuard'
import { sayText } from '../shared/useVoice'
import { overHold, setHeld, withAuto } from '../shared/audioBus'
import { present } from '../shared/presence'
import { firstToday } from '../shared/onceToday'
import { ilgiOn } from '../shared/settings'
import { Maeumi } from '../games/maeum-ilgi/Maeumi'
import { ilgiStore } from '../games/maeum-ilgi/store'
import { sleep, todayKey } from '../shared/storage'
import { BED_DARK_MS, bedStep, bedText, setBedDark } from './bedtime'
import css from '../games/maeum-ilgi/ilgi.module.css'

/* 18차-C: 잘 시간 (부모 설정 「놀이별 › 잘 시간」에서 켬)
   웹앱이라 다른 앱 위로 뜨지는 못함 → 게임방을 쓰는 동안만:
   10분 전·3분 전에 마음이가 오른쪽 아래에서 빼꼼 「곧 잘 시간이야~」, 정각에는 화면이 서서히 어두워짐
   23번 의뢰서 (2026-12-31): 마음일기가 쉬는 동안에는 마음일기로 가지 않고, 졸린 마음이가 「잘 자」 하고 30초 뒤 메인.
   그날은 앱을 껐다 켜도 다시 어두워지지 않음 (억지로 막지 않음) */
export function BedtimeWatch() {
  const { pathname } = useLocation()
  const go = useGo()
  const path = useRef(pathname); path.current = pathname
  const [peek, setPeek] = useState('')
  const [dark, setDark] = useState('')
  useEffect(() => {
    let live = true
    const night = async () => {
      const ilgi = ilgiOn()
      const text = bedText('bt0', ilgi)
      setDark(text)
      setHeld('bed', true) /* 하던 놀이의 말·소리는 멈춤 */
      if (ilgi) {
        void overHold(() => withAuto('bedtime', () => sayText(text)), 'bed')
        await sleep(5000)
        setHeld('bed', false, true)
        if (live) { setDark(''); go('/play/maeum-ilgi') }
        return
      }
      setBedDark(true)
      const t0 = Date.now()
      await Promise.all([overHold(() => withAuto('bedtime', () => sayText(text)), 'bed'), sleep(5000)])
      setHeld('bed', false, true)
      /* 다 어두워진 뒤 뒤에서 메인으로 — 하던 놀이가 어두운 화면 뒤에서 계속 말하지 않게 */
      if (live && !path.current.startsWith('/parent')) go('/main')
      await sleep(Math.max(0, BED_DARK_MS - (Date.now() - t0)))
      if (!live) return
      setDark('')
      window.addEventListener('pointerdown', () => setBedDark(false), { once: true, capture: true })
    }
    const check = () => {
      const r = ilgiStore.get()
      if (!r.cfg.bedOn || document.visibilityState !== 'visible' || !present()) return /* 18차 12번: 아무도 없으면 알리지 않음 */
      const p = path.current
      if (p.startsWith('/parent') || p.startsWith('/play/maeum-ilgi') || p === '/') return
      const now = new Date()
      const step = bedStep(now, r.cfg)
      if (!step || (ilgiOn() && r.days[todayKey(now)]?.sticker) || !firstToday('bed:' + step)) return
      if (step === 'bt0') { void night(); return }
      const text = bedText(step, ilgiOn())
      setPeek(text); void withAuto('bedtime', () => sayText(text)); setTimeout(() => setPeek(''), 7000)
    }
    const t = setInterval(check, 20000)
    const first = setTimeout(check, 3000)
    return () => { live = false; setHeld('bed', false, true); setBedDark(false); clearInterval(t); clearTimeout(first) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (dark) return (
    <div role="dialog" aria-label="잘 시간" style={{ position: 'fixed', inset: 0, zIndex: 950, background: 'rgba(30,36,80,.0)', animation: 'ddDim 4s ease forwards', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 }}>
      <style>{'@keyframes ddDim{to{background:rgba(30,36,80,.96)}}'}</style>
      <Maeumi pose={ilgiOn() ? 'talk' : 'sleep'} style={{ width: 'min(60vw,30vh,380px)', height: 'auto' }} />
      <div className={css.bubble} style={{ position: 'static' }}>{dark}</div>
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
