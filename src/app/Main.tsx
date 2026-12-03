import { useEffect, useState, type CSSProperties } from 'react'
import { GAMES, MAIN_GAMES } from '../games/registry'
import { Card } from '../shared/BigButton'
import { GameArt, StarSticker } from '../shared/art/Art'
import { Dundeuni } from '../shared/Dundeuni'
import { Tap } from '../shared/Tap'
import { useSettings } from '../shared/settings'
import { stickerStore, readLegacyStars } from '../shared/useStickers'
import { say } from '../shared/useVoice'
import { sfx } from '../shared/sfx'
import { useAlive } from '../shared/useAlive'
import { useGo } from '../kids-mode/BackGuard'
import { isOver, playTimeStore } from '../parent/playtime'
import { ParentGate } from '../parent/ParentGate'
import { unlockParent } from '../parent/access'
import { kcount, useWriteLeft, WriteBanner } from '../shared/WriteFirst'
import { WRITE_GAME } from '../shared/writing'
import css from './app.module.css'

/* 게임방 메인: 게임 그림 카드 6개 (가로 3×2, 세로 2×3) — 4차: 깔끔한 머리글 + 카드, 누가 놀까 버튼 없앰 */
export function Main() {
  const go = useGo()
  const alive = useAlive()
  const s = useSettings()
  const pt = playTimeStore.use()
  const book = stickerStore.use()
  const [gate, setGate] = useState(false)
  const [busy, setBusy] = useState('')
  const over = isOver(pt, s.dailyLimitMin)
  const { left, goal, again } = useWriteLeft()
  const locked = (id: string) => left > 0 && id !== WRITE_GAME
  const list = MAIN_GAMES.filter((g) => !s.gamesOff.includes(g.id))
  const total = book.list.length + GAMES.reduce((a, g) => a + (g.kind === 'legacy' ? readLegacyStars(g.id) : 0), 0)

  useEffect(() => {
    const t = setTimeout(async () => {
      if (over) return void say('sleepy')
      if (left > 0) return void say(again || left < goal ? 'write_main_left' : 'write_main', { vars: { count: kcount(left) } })
      if (alive()) await say('main')
    }, 400)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (id: string) => {
    if (busy) return
    sfx.pop()
    if (over) return go('/sleep')
    if (locked(id)) { sfx.hmm(); void say('write_locked', { vars: { count: kcount(left) } }); return }
    setBusy(id)
    await say('game_' + id)
    if (alive()) go('/play/' + id)
  }

  return (
    <div className={css.mainWrap}>
      <header className={css.mainTop}>
        <div className={css.brand}>
          <Dundeuni face="joy" className={css.brandPic} />
          <div><h1 className={css.brandName}>든든이 게임방</h1><p className={css.brandSub}>오늘은 뭐 하고 놀까?</p></div>
        </div>
        <div className={css.topRight}>
          <Tap className={css.stickerBtn} aria-label="우리 스티커판" onTap={() => go('/stickers')}>
            <StarSticker /> <span>{total}</span>
          </Tap>
          <Tap className="icon small" aria-label="어른 설정" onTap={() => setGate(true)}>⚙️</Tap>
        </div>
      </header>
      {left > 0 && !over && <WriteBanner left={left} goal={goal} onTap={() => open(WRITE_GAME)} />}
      <main className={css.grid + (list.length <= 4 ? ' ' + css.grid4 : '')}>
        {list.map((g) => (
          <Card
            key={g.id}
            art={<GameArt id={g.art || g.id} />}
            label={g.name}
            dim={over || locked(g.id)}
            glow={left > 0 && g.id === WRITE_GAME}
            badge={over || locked(g.id) ? '🔒' : undefined}
            className={busy === g.id ? css.picked : undefined}
            style={{ '--kc': g.color } as CSSProperties}
            onTap={() => open(g.id)}
          />
        ))}
        {!list.length && <div className={css.empty}><Dundeuni face="surprise" className={css.emptyPic} /><p className="sub">보이는 게임이 없어요. 어른 설정에서 게임을 켜 주세요.</p></div>}
      </main>
      {gate && <ParentGate onClose={() => setGate(false)} onPass={() => { setGate(false); unlockParent(); go('/parent') }} />}
    </div>
  )
}
