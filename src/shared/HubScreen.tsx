import { useEffect, useState } from 'react'
import { Card } from './BigButton'
import { GameArt } from './art/Art'
import { goThenSay, say, stopVoice } from './useVoice'
import { sfx } from './sfx'
import { useAlive } from './useAlive'
import { useSettings } from './settings'
import { guestsOf } from '../games/registry'
import { isBabyRoom } from './room'
import { TitleFriend } from './actor/Live'
import { BabyMenu } from './baby/BabyMenu'
import css from './hub.module.css'

/* 18차: 묶음 카드 공통 화면 (11번 의뢰서 B-1 HubScreen)
   - 이 게임 안에 들어가는 게임(registry 의 host/roomHost, 지금 방)을 2열 카드로 — 최대 6개
   - 카드를 누르면 이름을 읽고 openGuest */
export function HubScreen({ hostId, title, intro, openGuest }: { hostId: string; title: string; intro: string; onExit?: () => void; openGuest?: (id: string) => void }) {
  const alive = useAlive()
  const s = useSettings()
  const [busy, setBusy] = useState('')
  const list = guestsOf(hostId).filter((g) => !s.gamesOff.includes(g.id)).slice(0, 6)
  useEffect(() => { const t = setTimeout(() => void say(intro), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const open = async (id: string) => {
    if (busy) return
    sfx.pop(); setBusy(id)
    stopVoice() /* 23차: 들어가는 누름 — 앞 안내 정리 */
    await goThenSay(() => { if (alive()) openGuest?.(id) }, 'game_' + id)
    setBusy('')
  }
  /* 17차: 아기 방은 공통 큰 카드 화면 (한 번에 4장까지) */
  if (isBabyRoom()) return <BabyMenu title={title} intro={intro} scene={hostId === 'heart-hub' ? 'room' : 'field'} who={hostId === 'heart-hub' ? 'maeumi' : undefined}
    items={list.map((g) => ({ id: g.id, name: g.name, art: <GameArt id={g.art || g.id} /> }))} onOpen={(id) => void open(id)} />
  return (
    <div className={css.hub}>
      <h1 className={css.title}>{hostId === 'heart-hub' && <TitleFriend who="maeumi" />}{title}</h1>
      <main className={css.grid} style={{ ['--rows' as string]: Math.max(1, Math.ceil(list.length / 2)), ['--lcols' as string]: Math.max(1, Math.min(3, list.length)), ['--lrows' as string]: Math.max(1, Math.ceil(list.length / 3)) }}>
        {list.map((g) => (
          <Card key={g.id} art={<GameArt id={g.art || g.id} />} label={g.name} glow={busy === g.id}
            style={{ ['--kc' as string]: g.color }} onTap={() => void open(g.id)} />
        ))}
      </main>
    </div>
  )
}
