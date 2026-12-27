import { useEffect, useState, type ReactNode } from 'react'
import { Tap } from '../Tap'
import { Pic } from '../art/Pic'
import { SceneBg, type Scene } from '../SceneBg'
import { say, stopVoice } from '../useVoice'
import { sfx } from '../sfx'
import { TitleFriend } from '../actor/Live'
import type { Who } from '../actor/moves'
import css from './baby.module.css'

/* 17차 C: 아기 방 「놀이 고르기」 화면 하나 — 큰 카드 한 번에 최대 4장(2×2), 더 있으면 화살표로 넘김
   놀이 이름은 읽지 않고 바로 첫 문제로 (B-3: 말은 한 번에 한 문장) */
export type MenuItem = { id: string; name: string; art: ReactNode; badge?: ReactNode }
const PER = 4
export function BabyMenu({ title, items, onOpen, scene = 'field', who, intro = 'main', corner }: {
  title: string; items: MenuItem[]; onOpen: (id: string) => void; scene?: Scene; who?: Who; intro?: string; corner?: ReactNode
}) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / PER))
  const list = items.slice(page * PER, page * PER + PER)
  useEffect(() => { const t = setTimeout(() => void say(intro), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const turn = (d: number) => { sfx.pop(); setPage((p) => (p + d + pages) % pages) }
  return (
    <div className={css.menu}>
      <SceneBg scene={scene} />
      <h1 className={css.title}><TitleFriend who={who} />{title}</h1>
      {corner && <div className={css.corner}>{corner}</div>}
      <main className={css.cards} data-n={list.length} data-corner={corner ? '' : undefined}>
        {list.map((m) => (
          <Tap key={m.id} className={css.card} aria-label={m.name} data-menu="" onTap={() => { sfx.pop(); stopVoice(); onOpen(m.id) }}>
            <span className={css.cardArt}>{m.art}</span>
            <span className={css.cardName}>{m.name}</span>
            {m.badge && <span className={css.badge}>{m.badge}</span>}
          </Tap>
        ))}
      </main>
      {pages > 1 && (
        <nav className={css.pager}>
          <Tap className={css.arrow} aria-label="앞 놀이" onTap={() => turn(-1)}><Pic e="⬅️" className={css.arrowPic} /></Tap>
          <Tap className={css.arrow} aria-label="다음 놀이" onTap={() => turn(1)}><Pic e="➡️" className={css.arrowPic} /></Tap>
        </nav>
      )}
    </div>
  )
}
/** 집 버튼 옆 「뒤로」 (100px, 집 버튼과 겹치지 않게 나란히) */
export function BackButton({ onTap, label = '뒤로' }: { onTap: () => void; label?: string }) {
  return <Tap className="dd-back" aria-label={label} data-back="" onTap={() => { sfx.pop(); stopVoice(); onTap() }}><Pic e="⬅️" className="dd-back-pic" /></Tap>
}
/** 카드 그림: 이모지 1~2개를 크게 */
export function CardPics({ e }: { e: string[] }) {
  return <span className={css.pics} data-n={e.length}>{e.map((x) => <Pic key={x} e={x} className={css.pic} />)}</span>
}
