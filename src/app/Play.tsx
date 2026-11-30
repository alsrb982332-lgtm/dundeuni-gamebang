import { Suspense, useEffect } from 'react'
import { useParams } from 'react-router'
import { gameById } from '../games/registry'
import { LegacyFrame } from '../games/LegacyFrame'
import { GameShell } from '../shared/GameShell'
import { Dundeuni } from '../shared/Dundeuni'
import { useSettings } from '../shared/settings'
import { useGo } from '../kids-mode/BackGuard'
import { isOver, playTimeStore } from '../parent/playtime'
import css from './app.module.css'

/* 게임 화면: 공통 틀(GameShell) 안에 게임을 띄움 */
export function Play() {
  const { id } = useParams()
  const go = useGo()
  const s = useSettings()
  const game = gameById(id)
  const blocked = !game || s.gamesOff.includes(game.id) || (!!game.host && s.gamesOff.includes(game.host))
  const over = isOver(playTimeStore.get(), s.dailyLimitMin)

  useEffect(() => {
    if (blocked) go('/main')
    else if (over) go('/sleep')
  }, [blocked, over]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!game || blocked || over) return null

  /* 다른 게임 안에 들어간 게임은 집 버튼을 누르면 그 게임으로 돌아감 */
  const home = () => go(game.host ? '/play/' + game.host : '/main')
  return (
    <GameShell onHome={home} onTimeUp={() => go('/sleep')} color={game.color}>
      {game.kind === 'legacy' ? (
        <LegacyFrame key={game.id} game={game} onOpen={(g) => go('/play/' + g)} />
      ) : (
        <Suspense fallback={<div className={css.center}><Dundeuni face="cheer" className={css.emptyPic} /></div>}>
          <game.component onExit={home} openGuest={(g) => { if (gameById(g)?.host === game.id && !s.gamesOff.includes(g)) go('/play/' + g) }} />
        </Suspense>
      )}
    </GameShell>
  )
}
