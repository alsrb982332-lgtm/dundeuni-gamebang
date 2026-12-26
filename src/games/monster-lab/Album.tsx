import { useEffect, useState, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { Pic } from '../../shared/art/Pic'
import { sfx } from '../../shared/sfx'
import { say } from '../../shared/useVoice'
import { thumb } from './draw'
import { Show } from './Show'
import { labStore, sendMonster, toggleHeart, type Mon } from './store'
import type { Recipe } from './recipe'
import { isBabyRoom } from '../../shared/room'
import { PicBtn } from './BabyLab'
import css from './lab.module.css'

/* 내 괴물들 = 앨범 (F-3): 최근 60마리 + 하트 + 옮겨 온 괴물. 칸 채우기 도감이 아님 */
export function Thumb({ r, className, size = 240 }: { r: Recipe; className?: string; size?: number }) {
  const [u, setU] = useState('')
  useEffect(() => { let on = true; void thumb(r, size).then((x) => { if (on) setU(x) }); return () => { on = false } }, [r, size])
  return u ? <img src={u} alt="" draggable={false} className={className} /> : <span className={className} />
}
export function Album({ back, onMake, canSend }: { back: ReactNode; onMake: () => void; canSend: boolean }) {
  const baby = isBabyRoom()
  const list = [...labStore.use().album].reverse()
  const [open, setOpen] = useState<Mon | null>(null)
  const [sent, setSent] = useState('')
  useEffect(() => { const t = setTimeout(() => void say(list.length ? 'ml_album_hi' : 'ml_album_none'), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (open) return (
    <Show key={open.id} recipe={open.r} name={open.name} back={back}>
      {baby ? <>{canSend && <PicBtn e={sent === open.id ? '✅' : '🖼️'} label="도화지로" dim={sent === open.id} onTap={() => { if (sent === open.id) return; sendMonster(open); setSent(open.id); sfx.sparkle(); void say('ml_sent') }} />}<PicBtn e="📖" label="앨범" onTap={() => { sfx.pop(); setOpen(null) }} /></> : <>
      {canSend && <Tap className="big-btn soft" disabled={sent === open.id} onTap={() => { sendMonster(open); setSent(open.id); sfx.sparkle(); void say('ml_sent') }}>{sent === open.id ? '✔ 보냈어' : '🖼️ 도화지로'}</Tap>}
      <Tap className="big-btn" onTap={() => { sfx.pop(); setOpen(null) }}>📖 앨범</Tap></>}
    </Show>
  )
  return (
    <div className={css.album}>
      {back}
      <h2 className={css.albumTitle}>내 괴물들</h2>
      {list.length ? (
        <div className={css.albumGrid} data-scroll>
          {list.map((m) => (
            <div key={m.id} className={css.albumCell}>
              <Tap className={css.albumCard} aria-label={m.name} onTap={() => { sfx.pop(); setOpen(m) }}><Thumb r={m.r} className={css.albumPic} /><span>{m.name}</span></Tap>
              <Tap className={css.heart + (m.heart ? ' ' + css.heartOn : '')} aria-label={m.heart ? '하트 빼기' : '하트'} aria-pressed={!!m.heart} onTap={() => { sfx.click(); toggleHeart(m.id) }}><Pic e="❤️" /></Tap>
            </div>
          ))}
        </div>
      ) : <div className={css.albumNone}><Tap className="big-btn" onTap={onMake}>🧪 만들러 가기</Tap></div>}
    </div>
  )
}
