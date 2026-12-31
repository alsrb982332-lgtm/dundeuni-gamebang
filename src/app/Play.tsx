import { Suspense, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { gameById, hostOf, inRoom } from '../games/registry'
import { LegacyFrame } from '../games/LegacyFrame'
import { GameShell } from '../shared/GameShell'
import { Dundeuni } from '../shared/Dundeuni'
import { useSettings } from '../shared/settings'
import { useGo } from '../kids-mode/BackGuard'
import { ROOM } from '../shared/room'
import { isOver, playTimeStore, timeFree } from '../parent/playtime'
import { useWriteLeft, WriteBadge, WriteCall } from '../shared/WriteFirst'
import { WRITE_GAME } from '../shared/writing'
import { Companion } from '../shared/Companion'
import { goMission, MissionCall, MissionStamps, MissionSuccess, useMissionGate } from '../shared/MissionUI'
import { missionRoom, nameLeft } from '../shared/mission'
import { LearnPop } from '../shared/learn/LearnPop'
import css from './app.module.css'

/** 21차 1-5: 서로 오가는 짝 (괴물 연구소 ↔ 상상도화지) */
const PALS: Record<string, string> = { 'monster-maker': 'sangsang-dohwaji', 'sangsang-dohwaji': 'monster-maker' }
/* 게임 화면: 공통 틀(GameShell) 안에 게임을 띄움 */
export function Play() {
  const { id } = useParams()
  const go = useGo()
  const s = useSettings()
  const game = gameById(id)
  const blocked = !game || s.gamesOff.includes(game.id) || !inRoom(game) || (!!hostOf(game) && s.gamesOff.includes(hostOf(game)!))
  const free = timeFree(game?.id, ROOM)
  /* 동생 방: 들어올 때만 봄 (노는 중에는 GameShell 이 판이 끝난 뒤에 재움) */
  const overAtOpen = useMemo(() => isOver(playTimeStore.get(), s.dailyLimitMin), [id, s.dailyLimitMin])
  const over = !free && (ROOM === 'dong' ? overAtOpen : isOver(playTimeStore.get(), s.dailyLimitMin))
  const { left } = useWriteLeft()
  const isWrite = game?.id === WRITE_GAME
  /* 13차 A-2: 형 방 쓰기 미션 — 따라 쓰기·마음일기는 잠그지 않음 */
  const mission = useMissionGate(game?.id ?? '', !game || isWrite || game.id === 'maeum-ilgi' || game.id === 'today-learn' || (game.id === 'buddy-talk' && nameLeft() === 0) || !missionRoom())
  const [success, setSuccess] = useState<{ kind: 'name' | 'mix'; back?: string } | null>(null)
  useEffect(() => {
    if (!isWrite) return
    const f = (e: Event) => setSuccess((e as CustomEvent).detail)
    window.addEventListener('dd:missionDone', f)
    return () => window.removeEventListener('dd:missionDone', f)
  }, [isWrite])

  useEffect(() => {
    if (blocked) go('/main')
    else if (over) go('/sleep')
  }, [blocked, over]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!game || blocked || over) return null

  /* 다른 게임 안에 들어간 게임은 집 버튼을 누르면 그 게임으로 돌아감 */
  const home = () => { const h = hostOf(game); go(h && gameById(h) ? '/play/' + h : '/main') }
  /* 쓰기 먼저: 쓰기가 남았으면 다른 놀이 대신 「쓰기 시간」 화면 → 따라 쓰기로 (8차) */
  if (left > 0 && !isWrite) return <WriteCall key="call" onGo={() => go('/play/' + WRITE_GAME)} />
  if (mission) return <MissionCall key={'m' + mission} kind={mission} onGo={() => { goMission(mission, '/play/' + game.id); go('/play/' + WRITE_GAME) }} />
  return (
    <GameShell onHome={home} onTimeUp={() => go('/sleep')} free={free} noRest={game.id === 'buddy-talk'} color={game.color}>
      {game.kind === 'legacy' ? (
        <LegacyFrame key={game.id} game={game} onOpen={(g) => go('/play/' + g)} />
      ) : (
        <Suspense fallback={<div className={css.center}><Dundeuni face="cheer" className={css.emptyPic} /></div>}>
          <game.component onExit={home} openGuest={(g) => { const gg = gameById(g); if (gg && inRoom(gg) && (hostOf(gg) === game.id || PALS[game.id] === g) && !s.gamesOff.includes(g)) go('/play/' + g) }} />
        </Suspense>
      )}
      {isWrite && <WriteBadge onHome={home} />}
      {isWrite && missionRoom() && <MissionStamps />}
      {success && <MissionSuccess kind={success.kind} onDone={() => go(success.back ?? '/main')} />}
      <Companion />
      {/* 13차 E: 원래 게임 안 배움 질문 (형 방, 한 판 끝 큰 축하 뒤 · 게임마다 2개까지) */}
      <LearnPop game={game.id} />
    </GameShell>
  )
}
