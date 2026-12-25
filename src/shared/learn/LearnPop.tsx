import { ListenButton } from '../ListenButton'
import { useEffect, useRef, useState } from 'react'
import { Choices } from './Quiz'
import { recordAnswer } from './engine'
import { MAKERS, POP_KINDS, type PopQ } from './pops'
import { Tap } from '../Tap'
import { say, sayText, speakParts, stopVoice } from '../useVoice'
import { sfx } from '../sfx'
import { celebrate } from '../fx'
import { kidConfig } from '../kidConfig'
import { useAlive } from '../useAlive'
import { ROOM } from '../room'
import { missionDue } from '../mission'
import { noteUse } from '../../parent/usage'
import css from './pop.module.css'

/* 13번 E: 원래 게임 안 배움 질문 — 형 방, 큰 축하(한 판 끝) 2번에 한 번, 게임을 열 때마다 2개까지
   쓰기 미션이 기다리면 미션이 먼저 (이 질문은 건너뜀). 「나중에」로 닫을 수 있음. 틀려도 벌 없음 */
export const popOn = (game: string) => ROOM === 'hyeong' && game in POP_KINDS
const MAX = 2

export function LearnPop({ game }: { game: string }) {
  const [q, setQ] = useState<PopQ | null>(null)
  const n = useRef({ praise: 0, shown: 0, kind: 0 })
  useEffect(() => {
    if (!popOn(game)) return
    n.current = { praise: 0, shown: 0, kind: Math.floor(Math.random() * 3) }
    let t: ReturnType<typeof setTimeout> | undefined
    const onPraise = (e: Event) => {
      if (!(e as CustomEvent).detail?.big) return
      const c = n.current
      c.praise++
      if (c.shown >= MAX || c.praise % 2 === 1 || missionDue()) return
      clearTimeout(t)
      t = setTimeout(() => {
        if (missionDue()) return
        const kinds = POP_KINDS[game]
        const kind = kinds[c.kind++ % kinds.length]
        c.shown++
        setQ(MAKERS[kind](Math.random))
      }, 2800)
    }
    window.addEventListener('dd:praise', onPraise)
    return () => { window.removeEventListener('dd:praise', onPraise); clearTimeout(t) }
  }, [game])
  if (!q) return null
  return <PopCard key={q.item + Math.random()} q={q} game={game} onClose={() => { stopVoice(); setQ(null) }} />
}

const sayAll = async (ts: string[], alive: () => boolean) => { for (const t of ts) { if (!alive()) return; await sayText(t) } }

function PopCard({ q, game, onClose }: { q: PopQ; game: string; onClose: () => void }) {
  const alive = useAlive()
  const [dim, setDim] = useState<Set<string>>(new Set())
  const [glow, setGlow] = useState<string>()
  const [right, setRight] = useState<string>()
  const miss = useRef(0)
  const busy = useRef(false)
  const ok = (id: string) => (Array.isArray(q.ans) ? q.ans.includes(id) : q.ans === id)
  useEffect(() => { noteUse(game, 'learn-pop', '배움 질문'); const t = setTimeout(() => void sayAll(q.ask, alive), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (id: string, el: HTMLElement | null) => {
    if (busy.current || dim.has(id)) return
    if (!ok(id)) {
      miss.current++; sfx.boing(); setDim((d) => new Set(d).add(id))
      if (miss.current >= kidConfig().coach.glowAt) setGlow(Array.isArray(q.ans) ? q.ans[0] : q.ans)
      void say('lq_again'); return
    }
    busy.current = true; setRight(id); sfx.ding(); stopVoice()
    if (!q.noRecord) recordAnswer({ skill: q.skill, item: q.item, firstTry: miss.current === 0, game })
    celebrate('sparkle', { origin: el, big: false, sound: false })
    if (q.kind === 'ladder') await speakParts([[q.after![0], 'ko-KR'], [id, 'ko-KR']], game)
    else if (q.after) await sayAll(q.after, alive)
    else await say('lq_ok1')
    if (!alive()) return
    setTimeout(() => alive() && onClose(), 900)
  }
  const top = q.grid ? (
    <span className={css.grid} aria-label="상자 둘레">
      {['', '위', '', '왼쪽', 'box', '오른쪽', '', '아래', ''].map((c, i) => <i key={i}>{c === 'box' ? '📦' : c === q.grid!.at ? q.grid!.thing : ''}</i>)}
    </span>
  ) : q.topRow ? <span className={css.row}>{q.topRow.map((e, i) => <i key={i}>{e}</i>)}</span> : q.top ? <span className={css.top}>{q.top.split('\n').map((l, i) => <span key={i}>{l}</span>)}</span> : null
  const opts = q.kind === 'bigSmall' ? q.opts.map((o) => ({ id: o.id, pic: <span style={{ fontSize: o.id === 'b' ? '1.5em' : '.6em' }}>{o.pic}</span> })) : q.opts.map((o) => ({ id: o.id, pic: o.pic, label: o.label }))
  return (
    <div className={css.veil} role="dialog" aria-label="배움 질문">
      <div className={css.card}>
        <div className={css.head}>
          <span className={css.badge}>💡</span>
          <ListenButton onTap={() => void sayAll(q.ask, alive)} />
          <Tap className={css.later} onTap={onClose}>나중에</Tap>
        </div>
        {top && <div className={css.topBox}>{top}</div>}
        <Choices opts={opts} onPick={(id, el) => void pick(id, el)} dim={dim} glow={glow} done={right} cols={q.cols} />
      </div>
    </div>
  )
}
