import { tickPlayed } from '../shared/playedToday'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { ROOM } from '../shared/room'
import { playTimeStore, tick, timeFree } from '../parent/playtime'
import { flushUse, noteOpen, tickUse } from '../parent/usage'
import { gameById } from '../games/registry'
import { keepAwake } from './device'
import { onPresence, present, timeScale } from '../shared/presence'

/* 게임 화면에 있는 동안 놀이 시간을 세고, 화면이 꺼지지 않게 함
   12차: 게임마다 연 횟수·논 시간도 셈 (부모 설정 맨 위 「놀이 기록」 — src/parent/usage.ts) */
export function PlayClock() {
  const { pathname } = useLocation()
  const inGame = pathname.startsWith('/play/')
  const gameId = inGame ? decodeURIComponent(pathname.slice(6).split('/')[0]) : null
  const ref = useRef(inGame)
  ref.current = inGame
  const idRef = useRef(gameId)
  idRef.current = gameId
  const prev = useRef<string | null>(null)

  /* 18차 12번: 화면 꺼짐 방지는 게임 화면 + 자리에 있을 때만 (5분 안 누르면 풀어서 태블릿이 스스로 꺼지게) */
  useEffect(() => {
    void keepAwake(inGame && present())
    return onPresence((on) => void keepAwake(ref.current && on))
  }, [inGame])

  /* 연 횟수: 다른 게임으로 들어갈 때 1번. 안에 들어간 게임(host)에서 그 게임으로 돌아올 때는 세지 않음 */
  useEffect(() => {
    const p = prev.current
    prev.current = gameId
    if (!gameId || gameId === p || !gameById(gameId)) return
    if (p && gameById(p)?.host === gameId) return
    noteOpen(gameId)
  }, [gameId])

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      const p = playTimeStore.get()
      /* 18차 12번: 논 시간만 — 자리에 없으면 시계가 멈추고 연속 시간은 0 (화면이 꺼져도 0) */
      if (!present()) { if (p.streakSec > 0) playTimeStore.set({ ...p, streakSec: 0 }); return }
      const n = tick(p, new Date(), ref.current && !timeFree(idRef.current, ROOM), timeScale())
      if (n !== p) playTimeStore.set(n)
      tickUse(idRef.current)
      tickPlayed(idRef.current, timeScale()) /* 18차 7번 */
    }, 1000)
    const hide = () => {
      if (document.visibilityState === 'visible') return
      flushUse()
      const p = playTimeStore.get()
      if (p.streakSec > 0) playTimeStore.set({ ...p, streakSec: 0 })
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', flushUse)
    return () => { clearInterval(t); flushUse(); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', flushUse) }
  }, [])
  return null
}
