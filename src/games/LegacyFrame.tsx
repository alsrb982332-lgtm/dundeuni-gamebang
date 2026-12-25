import { useEffect, useRef, useState } from 'react'
import { Dundeuni } from '../shared/Dundeuni'
import { flushStores } from '../shared/storage'
import { guardFrame, hushFrame } from '../kids-mode/frameGuard'
import { GAMES, hostOf, inRoom, type LegacyGame } from './registry'
import css from '../shared/shell.module.css'
import { watchRestyle } from '../shared/art/restyle'
import { installTapGuard } from '../shared/audioBus'
import '../shared/critters' /* 16차: window.ddCry — 공룡나라 복사본의 공룡 울음소리 */

/* 1단계 게임: public/legacy/<id>/index.html 을 게임 화면 안에 그대로 띄움
   (같은 주소라 오프라인 저장·기록이 게임방과 함께 동작) */
export function LegacyFrame({ game, onOpen }: { game: LegacyGame; onOpen?: (id: string) => void }) {
  flushStores() /* 19차: 복사본은 localStorage 를 직접 읽으니 미뤄 둔 저장부터 */
  const ref = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const f = ref.current
    return () => hushFrame(f)
  }, [])

  /* 게임 첫 화면의 입구 버튼 → 이 게임 안에 들어가는 게임 열기 (같은 주소에서 온 부탁만, 이 게임의 손님 게임만) */
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return
      const d = e.data as { type?: string; id?: string } | null
      if (d?.type !== 'dundeuni:open' || !d.id) return
      if (GAMES.some((g) => g.id === d.id && inRoom(g) && hostOf(g) === game.id)) { hushFrame(ref.current); onOpen?.(d.id) }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [game.id, onOpen])

  return (
    <>
      <iframe
        ref={ref}
        className={css.frame}
        src={import.meta.env.BASE_URL + game.src}
        title={game.name}
        allow="autoplay; microphone; fullscreen; screen-wake-lock"
        onLoad={(e) => { guardFrame(e.currentTarget); try { const d = e.currentTarget.contentDocument; if (d) { watchRestyle(d); installTapGuard(d) } } catch { /* 무시 */ } setReady(true); try { e.currentTarget.contentWindow?.focus() } catch { /* 무시 */ } }}
      />
      {!ready && <div className={css.loading}><Dundeuni face="cheer" /></div>}
    </>
  )
}
