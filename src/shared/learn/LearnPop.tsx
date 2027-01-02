import { ListenButton } from '../ListenButton'
import { overHold, setHeld } from '../audioBus'
import { useEffect, useRef, useState } from 'react'
import { Choices, retryKey } from './Quiz'
import { easyKo, recordAnswer } from './engine'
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
import { dialogOpen, popSkipped, skipPopToday } from '../oneDialog'
import css from './pop.module.css'

/* 13번 E: 원래 게임 안 배움 질문 — 형 방, 큰 축하(한 판 끝) 2번에 한 번, 게임을 열 때마다 2개까지
   쓰기 미션이 기다리면 미션이 먼저 (이 질문은 건너뜀). 「나중에」로 닫을 수 있음. 틀려도 벌 없음 */
export const popOn = (game: string) => ROOM === 'hyeong' && game in POP_KINDS
const MAX = 2

export function LearnPop({ game }: { game: string }) {
  /* 18차 5번: 창 번호를 정해 둠 — 예전엔 그릴 때마다 무작위 key 라서, 게임 화면이 다시 그려질 때(쓰기 미션 시계가 1초마다)
     창이 새로 뜨며 질문을 또 읽음 → 「창이 하나 더 겹쳐 뜨고 말이 반복」 */
  const [q, setQ] = useState<{ q: PopQ; n: number } | null>(null)
  const n = useRef({ praise: 0, shown: 0, kind: 0 })
  useEffect(() => {
    if (!popOn(game)) return
    n.current = { praise: 0, shown: 0, kind: Math.floor(Math.random() * 3) }
    let t: ReturnType<typeof setTimeout> | undefined
    const onPraise = (e: Event) => {
      if (!(e as CustomEvent).detail?.big) return
      const c = n.current
      c.praise++
      if (c.shown >= MAX || c.praise % 2 === 1 || missionDue() || popSkipped(game)) return
      clearTimeout(t)
      t = setTimeout(() => {
        if (missionDue() || dialogOpen() || popSkipped(game) || document.visibilityState !== 'visible') return /* 다른 창이 떠 있으면 버림 */
        /* 쉬운 단계: 글자를 읽어야 하는 질문(꾸미는 말 글자·첫 글자)은 내지 않음 */
        const kinds = POP_KINDS[game].filter((x) => !easyKo() || !['firstSyl', 'adj', 'position'].includes(x))
        if (!kinds.length) return
        const kind = kinds[c.kind++ % kinds.length]
        c.shown++
        setQ((old) => old ?? { q: MAKERS[kind](Math.random), n: c.shown })
      }, 2800)
    }
    window.addEventListener('dd:praise', onPraise)
    return () => { window.removeEventListener('dd:praise', onPraise); clearTimeout(t) }
  }, [game])
  if (!q) return null
  return <PopCard key={q.n} q={q.q} game={game} onClose={(later) => { over(stopVoice); setHeld('pop', false); setQ(null); if (later) skipPopToday(game) }} />
}

/** 이 창이 하는 말 (뒤 놀이의 말은 창이 닫힐 때까지 기다림) */
const over = <T,>(f: () => T) => overHold(f, 'pop')
const sayAll = async (ts: string[], alive: () => boolean) => { for (const t of ts) { if (!alive()) return; await over(() => sayText(t)) } }

function PopCard({ q, game, onClose }: { q: PopQ; game: string; onClose: (later?: boolean) => void }) {
  const alive = useAlive()
  const [dim, setDim] = useState<Set<string>>(new Set())
  const [glow, setGlow] = useState<string>()
  const [right, setRight] = useState<string>()
  const miss = useRef(0)
  const busy = useRef(false)
  useEffect(() => { setHeld('pop', true); return () => setHeld('pop', false, true) }, [])
  const ok = (id: string) => (Array.isArray(q.ans) ? q.ans.includes(id) : q.ans === id)
  useEffect(() => { const w = window as unknown as { __ddPopMount?: number }; if (w.__ddPopMount !== undefined) w.__ddPopMount++ /* check:quiet — 창이 몇 번 새로 떴나 */
    noteUse(game, 'learn-pop', '배움 질문'); const t = setTimeout(() => void sayAll(q.ask, alive), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (id: string, el: HTMLElement | null) => {
    if (busy.current || dim.has(id)) return
    if (!ok(id)) {
      miss.current++; sfx.boing(); setDim((d) => new Set(d).add(id))
      if (miss.current >= kidConfig().coach.glowAt) setGlow(Array.isArray(q.ans) ? q.ans[0] : q.ans)
      void over(() => say(retryKey())); return
    }
    busy.current = true; setRight(id); sfx.ding(); over(stopVoice)
    if (!q.noRecord) recordAnswer({ skill: q.skill, item: q.item, firstTry: miss.current === 0, game })
    celebrate('sparkle', { origin: el, big: false, sound: false })
    if (q.kind === 'ladder') await over(() => speakParts([[q.after![0], 'ko-KR'], [id, 'ko-KR']], game))
    else if (q.after) await sayAll(q.after, alive)
    else await over(() => say('lq_ok1'))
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
          <Tap className={css.later} fire="down" onTap={() => onClose(true)}>나중에</Tap>
        </div>
        {top && <div className={css.topBox}>{top}</div>}
        <Choices opts={opts} onPick={(id, el) => void pick(id, el)} dim={dim} glow={glow} done={right} cols={q.cols} />
      </div>
    </div>
  )
}
