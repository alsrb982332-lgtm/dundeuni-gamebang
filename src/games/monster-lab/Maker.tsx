/* effects-ok-file: 화면만 넘김 — 축하는 Show 의 useComplete 가 함 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { Pic } from '../../shared/art/Pic'
import { sfx } from '../../shared/sfx'
import { say, sayPieces, stopVoice } from '../../shared/useVoice'
import { useAlive } from '../../shared/useAlive'
import { MonsterView, type MonsterHandle } from './MonsterView'
import { PartPic } from './Cards'
import { loadLook, loadPart } from './draw'
import { filesOfColor, mixOf, nameSay, PAINTS, partOf, randomRecipe, SLOTS, SLOT_NAME, type Recipe, type Slot } from './recipe'
import { allFit, answers, fits, orderText, slotsOf, solve, type Order } from './orders'
import { gain, labStore, owned } from './store'
import { nowLimit } from './offline'
import { isBabyRoom } from '../../shared/room'
import { BABY_SLOTS, babySlot } from './baby'
import css from './lab.module.css'

/* C: 만드는 화면 — 처음부터 다 된 괴물이 서 있고, 몸을 직접 누르거나 아래 그림 버튼으로 부위를 골라 바꿈
   카드는 한 번에 4장 · 누르면 바로 바뀌고 이름을 읽어 줌 · 색은 물감 섞기 · 뒤죽박죽 1초 안 · 합체!
   order 를 주면 손님 주문(D-1): 맞은 조건마다 별이 켜지고, 8초 동안 못 찾으면 그 부위가 통통 → 한 번 더 지나면 카드 2장만 */
const PAINT_PIC: Record<string, string> = { red: '🔴', yellow: '🟡', blue: '🔵', white: '⚪' }
const MIX = '__mix'
type Props = {
  start: Recipe
  order?: Order
  /** 듣기 버튼·처음 안내 */
  ask: () => unknown
  onDone: (r: Recipe, miss: boolean[]) => void
  children?: ReactNode
}
export function Maker({ start, order, ask, onDone, children }: Props) {
  const alive = useAlive()
  labStore.use()
  const own = owned()
  const baby = isBabyRoom(), SL = baby ? BABY_SLOTS : SLOTS, PER = baby ? 3 : 4 /* 17차 D-5 */
  const [r, setR] = useState(start)
  const [slot, setSlot] = useState<Slot>(order ? 'mouth' : 'body')
  const [page, setPage] = useState(0)
  const [mix, setMix] = useState<string[] | null>(null)
  const [bump, setBump] = useState<Slot | null>(null)
  const [few, setFew] = useState<string[] | null>(null)
  const [wig, setWig] = useState(false)
  const [busy, setBusy] = useState(false)
  const view = useRef<MonsterHandle>(null)
  const idle = useRef({ t: Date.now(), n: 0 })
  const miss = useRef<boolean[]>(order?.conds.map(() => false) ?? [])
  const told = useRef(false)
  const now = useRef(r)
  now.current = r
  const lit = order?.conds.map((c) => fits(r, c)) ?? []
  const ok = !order || allFit(r, order)

  const touch = () => { idle.current = { t: Date.now(), n: 0 }; setWig(false) }
  useEffect(() => { const t = setTimeout(() => void ask(), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 점검용: 지금 주문의 답 하나 (npm run check:monster 가 이대로 눌러 봄) */
  useEffect(() => { if (order) (window as unknown as { __mlOrder?: unknown }).__mlOrder = { text: orderText(order), level: order.level, start, solve: solve(start, order, owned()) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 가만히 있으면: 5초 듣기 버튼 흔들 · 8초 부위 통통 · 16초 카드 2장 */
  useEffect(() => {
    const t = setInterval(() => {
      if (busy || document.hidden) return
      const ms = Date.now() - idle.current.t
      if (ms > 5000) setWig(true)
      if (!order || allFit(now.current, order)) return
      const c = order.conds.find((x) => !fits(now.current, x))!
      const s = slotsOf(c).find((x) => answers(now.current, c, x, owned()).length) ?? slotsOf(c)[0]
      if (ms > 8000 && idle.current.n === 0) { idle.current.n = 1; setBump(s); view.current?.nudge(); setTimeout(() => alive() && setBump(null), 900) }
      if (ms > 16000 && idle.current.n === 1) {
        idle.current.n = 2
        const good = answers(now.current, c, s, owned()), bad = owned()[s].filter((x) => !good.includes(x) && x !== now.current[s])
        if (good.length && bad.length) {
          const two = [good[Math.floor(Math.random() * good.length)], bad[Math.floor(Math.random() * bad.length)]]
          setSlot(s); setMix(null); setPage(0); setFew(Math.random() < 0.5 ? two : [two[1], two[0]]); void say('ml_look')
        }
      }
    }, 500)
    return () => clearInterval(t)
  }, [busy]) // eslint-disable-line react-hooks/exhaustive-deps

  /* 놀다가 손을 쉬면 고른 색의 나머지 부품을 하나씩 (누르면 멈춤, 데이터 절약이면 안 함) */
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conn?.saveData) return
    const list = filesOfColor(r.color)
    let i = 0, on = true, t = 0
    const next = () => {
      if (!on || i >= list.length || document.hidden) return
      if (Date.now() - idle.current.t < 2500) { t = window.setTimeout(next, 1200); return }
      void loadPart(list[i++]).p.then(() => { t = window.setTimeout(next, 60) })
    }
    t = window.setTimeout(next, 3000)
    return () => { on = false; clearTimeout(t) }
  }, [r.color])

  const put = (s: Slot, id: string, quiet = false) => {
    const was = now.current, nx = { ...was, [s]: id } as Recipe
    setR(nx); view.current?.pop(); sfx.pop()
    if (order) {
      let on = false
      order.conds.forEach((c, i) => {
        if (!slotsOf(c).includes(s)) return
        const a = fits(was, c), b = fits(nx, c)
        if (b && !a) on = true
        /* 더하기 주문은 눈과 뿔을 둘 다 봐야 하니, 한쪽만 바꾼 것은 틀린 것으로 보지 않음 */
        if (!b && c.k !== 'sum') miss.current[i] = true
      })
      if (on) { sfx.ding(); setFew(null) }
    }
    if (quiet) return
    const said = sayPieces([nameSay(s, id)])
    if (order && allFit(nx, order) && !told.current) { told.current = true; void said.then(() => { if (alive() && allFit(now.current, order)) void say('ml_ready') }) }
  }
  const choose = (s: Slot) => {
    if (busy) return
    touch(); sfx.click()
    if (s !== slot) { setFew(null); setPage(Math.floor(Math.max(0, own[s].indexOf(r[s] ?? '')) / PER)) }
    setSlot(s); setMix(null)
  }
  const mixIn = (p: string) => {
    touch(); sfx.pop()
    const a = [...(mix ?? []), p]
    if (a.length < 2) { setMix(a); return }
    setMix(a); setBusy(true)
    const c = mixOf(a[0], a[1])
    setTimeout(() => {
      if (!alive()) return
      setBusy(false)
      if (!c) { sfx.boing(); setMix([]); void say('ml_mix_no'); return }
      gain('color', c); sfx.sparkle(); setMix(null)
      setPage(Math.floor(Math.max(0, owned().color.indexOf(c)) / 4))
      put('color', c)
    }, 750)
  }
  const shuffle = () => {
    if (busy) return
    touch(); setBusy(true); setMix(null); void say('ml_shuffle')
    const list = Array.from({ length: 6 }, () => randomRecipe(own))
    list.forEach((x) => void loadLook(x))
    list.forEach((x, i) => setTimeout(() => { if (!alive()) return; setR(x); view.current?.pop(); sfx.click(); if (i === 5) setBusy(false) }, 60 + i * 160))
  }
  const merge = () => {
    if (busy) return
    if (!ok) { /* 아직이면 주문을 다시 듣고, 안 맞은 부위가 통통 */
      touch()
      const s = slotsOf(order!.conds.find((x) => !fits(r, x))!)[0]
      setBump(s); setTimeout(() => alive() && setBump(null), 900); void ask(); return
    }
    setBusy(true); stopVoice(); onDone(r, miss.current)
  }

  const cards = few && !mix ? few : [...own[slot], ...(slot === 'color' && !baby && !nowLimit() && own.color.length < 8 ? [MIX] : [])]
  const pages = Math.ceil(cards.length / PER), pg = Math.min(page, pages - 1)
  return (
    <div className={css.make}>
      <SceneBg scene="field" />
      {children}
      {order && <div className={css.wish} aria-label="주문">{lit.map((on, i) => <span key={i} className={css.wishDot + (on ? ' ' + css.wishOn : '')}><Pic e="⭐" /></span>)}</div>}
      <ListenButton wiggle={wig} onTap={() => { touch(); void ask() }} />
      <div className={css.stage}>
        <MonsterView ref={view} recipe={r} onSlot={(s) => choose(baby ? babySlot(s) : s)} className={css.mon} label="만드는 괴물" />
      </div>
      <div className={css.panel}>
        <div className={css.slots}>
          {SL.map((s) => (
            <Tap key={s} className={css.slot + (s === slot ? ' ' + css.slotOn : '') + (bump === s ? ' ' + css.bump : '')} aria-label={SLOT_NAME[s]} onTap={() => choose(s)}>
              {s === 'color' ? <Pic e="🎨" className={css.slotPic} /> : <PartPic slot={s} id={r[s] ?? partOf(s, own[s][0])!.id} color={r.color} className={css.slotPic} px={150} />}
            </Tap>
          ))}
        </div>
        {mix ? (
          <div className={css.mixRow}>
            <Tap className={css.arrow} aria-label="색 고르기로" onTap={() => { touch(); setMix(null) }}><Pic e="⬅️" /></Tap>
            {PAINTS.map((p) => <Tap key={p} className={css.paint} aria-label={p === 'white' ? '하양' : partOf('color', p)!.ko} disabled={busy} onTap={() => mixIn(p)}><Pic e={PAINT_PIC[p]} /></Tap>)}
            <div className={css.bowl + (mix.length === 2 ? ' ' + css.stir : '')}>{[0, 1].map((i) => <span key={i} className={css.drop}>{mix[i] && <Pic e={PAINT_PIC[mix[i]]} />}</span>)}</div>
          </div>
        ) : (
          <div className={css.cardRow}>
            {/* 아기 방: 화살표 하나로 빙글빙글 넘김 (버튼을 크게) */}
            {!baby && <Tap className={css.arrow} aria-label="앞 부품" disabled={pg <= 0} onTap={() => { touch(); sfx.click(); setPage(pg - 1) }}><Pic e="⬅️" /></Tap>}
            <div className={css.cards + (few && !mix ? ' ' + css.cardsFew : '')}>
              {cards.slice(pg * PER, pg * PER + PER).map((id) => id === MIX
                ? <Tap key={id} className={css.card + ' ' + css.mixCard} aria-label="물감 섞기" onTap={() => { if (busy) return; touch(); sfx.pop(); setMix([]); void say('ml_mix') }}><Pic e="🔴" /><Pic e="🟡" /></Tap>
                : <Tap key={slot + id} className={css.card + (r[slot] === id ? ' ' + css.cardOn : '')} aria-label={partOf(slot, id)!.ko} onTap={() => { if (busy) return; touch(); put(slot, id) }}>
                    <PartPic slot={slot} id={id} color={slot === 'color' ? id : r.color} className={css.cardPic} />
                  </Tap>)}
            </div>
            <Tap className={css.arrow} aria-label="다음 부품" disabled={baby ? pages < 2 : pg >= pages - 1} onTap={() => { touch(); sfx.click(); setPage((pg + 1) % pages) }}><Pic e="➡️" /></Tap>
          </div>
        )}
        <div className={css.acts}>
          <Tap className={css.dice} aria-label="뒤죽박죽" disabled={busy} onTap={shuffle}><Pic e="🎲" /></Tap>
          <Tap className={'big-btn ' + css.merge + (ok ? '' : ' ' + css.mergeOff)} disabled={busy} aria-label="합체" onTap={merge}><Pic e="✨" className={css.mergePic} />{!baby && '합체!'}</Tap>
        </div>
      </div>
    </div>
  )
}
