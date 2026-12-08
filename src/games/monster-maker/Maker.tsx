import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react'
import { Tap } from '../../shared/Tap'
import { say } from '../../shared/useVoice'
import { playSfx, sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { canMerge, fillEmpty, judgeCopy, optionsFor, partOf, PARTS, randomPick, SLOTS, SLOT_NAME, type Full, type Mode, type Part, type Pick, type Slot } from './logic'
import { Monster, PartIcon } from './MonsterArt'
import type { MonsterSettings } from './progress'
import css from './monster.module.css'

/* 만들기 화면 (세로 태블릿): 위 = 괴물 틀, 가운데 = 부위 탭 6개(머리·몸통·다리·팔·날개·뿔), 아래 = 부품 카드 줄, 맨 아래 = 🎲 + 「합체!」
   copy 가 있으면 따라 만들기: 오른쪽 위에 견본, 견본과 같게 미리 붙여 둔 부위는 잠금 */
export type CopyTask = { target: Full; color?: string; slots: Slot[]; two?: boolean }

export function Maker({ mode, level, settings, copy, onMerge }: {
  mode: Mode; level: number; settings: MonsterSettings; copy?: CopyTask
  onMerge: (pick: Full, color?: string) => void
}) {
  const locked = useMemo(() => (copy ? SLOTS.filter((s) => !copy.slots.includes(s)) : []), [copy])
  const [pick, setPick] = useState<Pick>(() => (copy ? Object.fromEntries(locked.map((s) => [s, copy.target[s]])) : {}))
  const open = SLOTS.filter((s) => !locked.includes(s))
  const [slot, setSlot] = useState<Slot>(open[0])
  const [color, setColor] = useState<string | undefined>(copy?.color)
  const [kick, setKick] = useState<{ slot: Slot; id: string; n: number } | null>(null)
  const [hint, setHint] = useState<Slot | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const readySaid = useRef(false)

  const choices = useMemo(() => {
    const base = Object.fromEntries(SLOTS.map((s) => [s, optionsFor(s, mode, level, settings.off)])) as Record<Slot, Part[]>
    if (copy?.two) {
      /* 동생 따라 만들기: 견본 부품 + 다른 것 하나 (2개 중 고르기) */
      for (const s of SLOTS) {
        const right = partOf(s, copy.target[s])!
        const other = shuffle(PARTS[s].filter((p) => p.id !== right.id))[0]
        base[s] = shuffle(other ? [right, other] : [right])
      }
    }
    return base
  }, [mode, level, settings.off, copy])

  const paints = mode === 'hyeong' && !copy /* 16차: 처음부터 색칠 (앱 다 열어 둠) */
  const dragOn = mode === 'hyeong' && settings.drag && !copy?.two
  const ready = canMerge(pick, mode, level) && !spinning

  useEffect(() => {
    const t = setTimeout(() => void say(copy ? 'mon_copy' : 'mon_' + open[0]), 300)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (s: Slot) => {
    if (locked.includes(s) || spinning) return
    sfx.pop()
    setSlot(s)
    void say('mon_' + s)
  }

  const put = (s: Slot, id: string) => {
    const p = partOf(s, id)!
    if (pick[s] && pick[s] !== id) { setKick({ slot: s, id: pick[s]!, n: Date.now() }); sfx.tong() } else sfx.boing()
    const next = { ...pick, [s]: id }
    setPick(next)
    if (hint === s) setHint(null)
    setTimeout(() => {
      playSfx(p.sfx)
      if (s === 'head') void say('mon_sound', { text: p.sound ?? '', pitch: p.pitch, rate: p.rate })
    }, 160)
    const nextEmpty = open.find((x) => !next[x])
    if (nextEmpty) setTimeout(() => { setSlot(nextEmpty) }, 350)
    else if (!readySaid.current) { readySaid.current = true; setTimeout(() => void say('mon_ready'), 900) }
  }

  const dice = () => {
    if (spinning) return
    setSpinning(true)
    void say('mon_dice')
    let n = 0
    const t = setInterval(() => {
      const r = randomPick(choices)
      setPick((p) => ({ ...p, ...Object.fromEntries(open.map((s) => [s, r[s]])) }))
      sfx.click()
      if (++n >= 10) {
        clearInterval(t)
        setSpinning(false)
        sfx.ding()
        readySaid.current = true
        setTimeout(() => void say('mon_ready'), 300)
      }
    }, 110)
  }

  const merge = () => {
    if (!ready) return
    if (copy) {
      if (!SLOTS.every((s) => pick[s])) { const m = SLOTS.find((s) => !pick[s])!; setSlot(m); void say('mon_' + m); return }
      const j = judgeCopy(copy.target, pick)
      if (!j.all && j.miss) {
        sfx.hmm()
        setHint(j.miss)
        setSlot(j.miss)
        void say('mon_hint_' + j.miss)
        return
      }
      return onMerge(pick as Full, color)
    }
    const empty = SLOTS.filter((s) => !pick[s])
    const full = fillEmpty(pick, choices)
    if (empty.length) {
      setPick(full)
      void say('mon_autofill')
      setTimeout(() => onMerge(full, color), 1400)
    } else onMerge(full, color)
  }

  /* 카드: 탭 = 붙이기, (형 모드) 끌어서 틀 근처에 놓기 = 붙이기 */
  const start = useRef<{ x: number; y: number; id: string; pid: number; moved: boolean } | null>(null)
  const down = (e: RPE<HTMLButtonElement>, id: string) => {
    if (spinning) return
    start.current = { x: e.clientX, y: e.clientY, id, pid: e.pointerId, moved: false }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    e.currentTarget.classList.add('pressing')
  }
  const move = (e: RPE<HTMLButtonElement>) => {
    const st = start.current
    if (!st || st.pid !== e.pointerId || !dragOn) return
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 14) st.moved = true
    if (st.moved) setDrag({ id: st.id, x: e.clientX, y: e.clientY })
  }
  const up = (e: RPE<HTMLButtonElement>) => {
    const st = start.current
    e.currentTarget.classList.remove('pressing')
    if (!st || st.pid !== e.pointerId) return
    start.current = null
    setDrag(null)
    if (!st.moved) return put(slot, st.id)
    const r = frameRef.current?.getBoundingClientRect()
    const pad = 60
    if (r && e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad) put(slot, st.id)
  }

  return (
    <div className={css.maker}>
      <div className={css.frame} ref={frameRef}>
        <Monster pick={pick} color={color} ghost focus={slot} phase="still" className={css.frameMon} onPart={(s) => choose(s)} />
        {kick && <span key={kick.n} className={css.kick}><PartIcon slot={kick.slot} id={kick.id} /></span>}
        {copy && (
          <div className={css.sample} aria-label="견본 괴물">
            <Monster pick={copy.target} color={copy.color} phase="idle" />
          </div>
        )}
      </div>

      <div className={css.tabs} role="group" aria-label="부위 고르기">
        {SLOTS.map((s) => (
          <Tap key={s} className={[css.tab, slot === s && css.tabOn, locked.includes(s) && css.tabLocked, hint === s && css.tabHint].filter(Boolean).join(' ')}
            aria-label={SLOT_NAME[s]} aria-pressed={slot === s} disabled={locked.includes(s)} onTap={() => choose(s)}>
            <SlotIcon slot={s} id={pick[s]} />
          </Tap>
        ))}
      </div>

      <div className={css.cards} key={slot}>
        {choices[slot].map((p) => (
          <button key={p.id} type="button" className={css.card + (pick[slot] === p.id ? ' ' + css.cardOn : '')} aria-label={p.name}
            onPointerDown={(e) => down(e, p.id)} onPointerMove={move} onPointerUp={up}
            onPointerCancel={(e) => { e.currentTarget.classList.remove('pressing'); start.current = null; setDrag(null) }}
            onClick={(e) => { if (e.detail === 0) put(slot, p.id) }}>
            <PartIcon slot={slot} id={p.id} color={slot === 'head' || slot === 'body' ? color : undefined} />
          </button>
        ))}
      </div>

      {paints && (
        <div className={css.paints} role="group" aria-label="물감 통">
          <Tap className={css.paint + ' ' + css.paintNone + (!color ? ' ' + css.paintOn : '')} aria-label="원래 색" onTap={() => { sfx.pop(); setColor(undefined) }}>✨</Tap>
          {PARTS.paints.map((c) => (
            <Tap key={c} className={css.paint + (color === c ? ' ' + css.paintOn : '')} style={{ background: c }} aria-label="물감" onTap={() => { sfx.bubble(); setColor(c) }} />
          ))}
        </div>
      )}

      <div className={css.mergeRow}>
        {settings.dice && !copy && <Tap className={css.dice + (spinning ? ' ' + css.spin : '')} aria-label="뒤죽박죽" onTap={dice}>🎲</Tap>}
        <Tap className={'big-btn ' + css.merge + (ready ? ' ' + css.mergeReady : '')} disabled={!ready} onTap={merge}>💥 합체!</Tap>
      </div>

      {drag && <span className={css.dragGhost} style={{ left: drag.x, top: drag.y }}><PartIcon slot={slot} id={drag.id} /></span>}
    </div>
  )
}

/* 부위 탭 그림: 고른 부품이 있으면 그 부품, 없으면 기본 그림을 흐리게 */
function SlotIcon({ slot, id }: { slot: Slot; id?: string }) {
  const show = id ?? PARTS[slot][0].id
  return <span className={css.slotIcon + (id ? '' : ' ' + css.slotEmpty)}><PartIcon slot={slot} id={show} /></span>
}
