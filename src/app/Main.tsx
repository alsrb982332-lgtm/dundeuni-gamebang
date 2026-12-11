import { useEffect, useState, type CSSProperties } from 'react'
import { GAMES, MAIN_GAMES } from '../games/registry'
import { Card } from '../shared/BigButton'
import { GameArt, StarSticker } from '../shared/art/Art'
import { Dundeuni } from '../shared/Dundeuni'
import { FaceBuddy } from '../shared/FaceBuddy'
import { Tap } from '../shared/Tap'
import { roomTitle, useSettings } from '../shared/settings'
import { ROOM } from '../shared/room'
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

/* 게임방 메인: 게임 그림 카드 — 4차: 깔끔한 머리글 + 카드, 누가 놀까 버튼 없앰
   12차: 2×2 + 맨 아래 넓은 카드 한 줄(상상 놀이, registry 의 wide) */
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
  /* 넓은 카드는 나머지 카드가 짝수일 때만 (홀수면 빈칸이 생겨서 보통 카드로) */
  const narrow = list.filter((g) => !g.wide).length
  const wideOk = !ROOM && narrow % 2 === 0 /* 18차: 방에서는 2열 카드만 (넓은 카드 없음) */
  const five = wideOk && list.some((g) => g.wide)
  /* 18차-C: 방에서는 2×2 한 쪽에 4개씩, 쪽 넘기기 (2×2×2) */
  const PER = 4
  const pages = ROOM ? Math.max(1, Math.ceil(list.length / PER)) : 1
  const [page, setPageRaw] = useState(() => Math.min(+(sessionStorage.getItem('dd:mainPage') || 0) || 0, 9))
  const pg = Math.min(page, pages - 1)
  const setPage = (n: number) => { sfx.pop(); setPageRaw(n); try { sessionStorage.setItem('dd:mainPage', String(n)) } catch { /* 없음 */ } }
  const shown = ROOM ? list.slice(pg * PER, pg * PER + PER) : list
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
          {ROOM ? <FaceBuddy kid={ROOM} className={css.brandPic} /> : <Dundeuni face="joy" className={css.brandPic} />}
          <div><h1 className={css.brandName}>{roomTitle(s, ROOM)}</h1><p className={css.brandSub}>오늘은 뭐 하고 놀까?</p></div>
        </div>
        <div className={css.topRight}>
          <Tap className={css.stickerBtn} aria-label="우리 스티커판" onTap={() => go('/stickers')}>
            <StarSticker /> <span>{total}</span>
          </Tap>
          <Tap className="icon small" aria-label="어른 설정" onTap={() => setGate(true)}>⚙️</Tap>
        </div>
      </header>
      {left > 0 && !over && <WriteBanner left={left} goal={goal} onTap={() => open(WRITE_GAME)} />}
      <main className={css.grid + (five ? ' ' + css.gridWide : shown.length <= 4 ? ' ' + css.grid4 : '')} style={five ? ({ '--rows': narrow / 2 + 1 } as CSSProperties) : undefined}>
        {shown.map((g) => (
          <Card
            key={g.id}
            art={<GameArt id={g.art || g.id} />}
            label={g.name}
            dim={over || locked(g.id)}
            glow={left > 0 && g.id === WRITE_GAME}
            badge={over || locked(g.id) ? '🔒' : undefined}
            className={[busy === g.id && css.picked, five && g.wide && css.wide].filter(Boolean).join(' ') || undefined}
            style={{ '--kc': g.color } as CSSProperties}
            onTap={() => open(g.id)}
          />
        ))}
        {!list.length && <div className={css.empty}><Dundeuni face="surprise" className={css.emptyPic} /><p className="sub">보이는 게임이 없어요. 어른 설정에서 게임을 켜 주세요.</p></div>}
      </main>
      {pages > 1 && (
        <nav className={css.pager} aria-label="쪽 넘기기">
          <Tap className={css.pageBtn} aria-label="앞쪽" disabled={pg === 0} onTap={() => setPage(pg - 1)}>◀</Tap>
          {Array.from({ length: pages }, (_, i) => (
            <Tap key={i} className={css.pageDot} aria-label={i + 1 + '쪽'} aria-current={i === pg} onTap={() => setPage(i)}>
              {list.slice(i * PER, i * PER + PER).map((g) => <GameArt key={g.id} id={g.art || g.id} />)}
            </Tap>
          ))}
          <Tap className={css.pageBtn} aria-label="다음 쪽" disabled={pg >= pages - 1} onTap={() => setPage(pg + 1)}>▶</Tap>
        </nav>
      )}
      {gate && <ParentGate onClose={() => setGate(false)} onPass={() => { setGate(false); unlockParent(); go('/parent') }} />}
    </div>
  )
}
