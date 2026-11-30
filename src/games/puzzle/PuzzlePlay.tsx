import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { josa, say } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useAlive } from '../../shared/useAlive'
import { BW, clampAspect, GAP, makePieces, snaps, trayHeight, trayLayout, type Count } from './logic'
import type { Effect } from './pictures'
import css from './puzzle.module.css'

/* 맞추기 화면: 위 = 그림판(희미한 그림자), 아래 = 흩어진 조각
   - 끌어서 놓기: 제자리 근처(조각 크기의 40%)면 쏙, 아니면 도리도리 → 원래 자리로 통~ (벌 없음)
   - 동생(tapTap): 조각 탭 → 그림판 탭 → 조각이 알아서 제자리로
   - 엉뚱한 곳에 두 번 이어서 놓으면 제자리가 2초 반짝, 10초 동안 가만히 있으면 든든이가 조각 하나를 흔들어 줌
   - 💡 도와줘: 조각 하나가 저절로 쏙 (몇 번이든, 벌 없음) */
export type Src = { id: string; name: string; url: string; aspect: number; fact?: string; effect: Effect; sound?: string }
type Rules = { count: Count; jigsaw: boolean; shadow: number; tapTap: boolean; near: boolean; peek: boolean }
type P = { cx: number; cy: number; s: number; placed: boolean }
const OKS = ['pz_ok1', 'pz_ok2', 'pz_ok3', 'pz_ok4']

export function PuzzlePlay({ src, rules, both, onDone, buttons }: {
  src: Src; rules: Rules; both: boolean
  onDone: (helps: number) => void
  buttons: ReactNode
}) {
  const alive = useAlive()
  const uid = 'z' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const bh = Math.round(BW / clampAspect(src.aspect))
  const th = trayHeight(bh)
  const VH = bh + GAP + th
  const pieces = useMemo(() => makePieces(rules.count, bh, { jigsaw: rules.jigsaw, seed: src.id }), [rules.count, rules.jigsaw, bh, src.id])
  const spots = useMemo(() => trayLayout(pieces, bh, Math.random, rules.near), [pieces, bh, rules.near])
  const home = (i: number): P => ({ cx: pieces[i].x + pieces[i].w / 2, cy: pieces[i].y + pieces[i].h / 2, s: 1, placed: false })
  const [pos, setPos] = useState<P[]>(() => pieces.map((_, i) => home(i)))
  const [phase, setPhase] = useState<'preview' | 'scatter' | 'play' | 'done'>('preview')
  const [drag, setDrag] = useState<number | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null)
  const [glow, setGlow] = useState<number | null>(null)
  const [wiggle, setWiggle] = useState<{ i: number; n: number } | null>(null)
  const [peek, setPeek] = useState(false)
  const [sparks, setSparks] = useState<{ x: number; y: number; n: number }[]>([])
  const [showBtns, setShowBtns] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const act = useRef<{ i: number; pid: number; x0: number; y0: number; moved: boolean; t0: number; cx: number; cy: number } | null>(null)
  const helps = useRef(0)
  const wrongRow = useRef(0)
  const lastTouch = useRef(Date.now())
  const okN = useRef(0)
  const turn = useRef<'hyeong' | 'dong'>('hyeong')

  /* 미리 보기 → 퐁! 흩어지기 */
  useEffect(() => {
    void (async () => {
      await say('pz_preview', { text: `${src.name} 그림이야. 앗, 조각조각 흩어진대! 다시 맞춰 줄까?` })
      if (!alive()) return
      setPhase('scatter')
      sfx.boing()
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!alive()) return
        setPos(pieces.map((_, i) => ({ ...spots[i], placed: false })))
        setTimeout(() => { if (alive()) { setPhase('play'); lastTouch.current = Date.now(); if (both) void say('pz_turn_hyeong') } }, 700)
      }))
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 10초 동안 가만히 있으면 조각 하나 흔들어 주기 */
  useEffect(() => {
    if (phase !== 'play') return
    const t = setInterval(() => {
      if (Date.now() - lastTouch.current < 10000 || act.current) return
      lastTouch.current = Date.now()
      const left = pos.map((p, i) => (p.placed ? -1 : i)).filter((i) => i >= 0)
      if (!left.length) return
      const i = left[Math.floor(Math.random() * left.length)]
      setWiggle({ i, n: Date.now() })
      void say('pz_hint')
    }, 1000)
    return () => clearInterval(t)
  }, [phase, pos])

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const s = svg.current!
    const m = s.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const pt = s.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const r = pt.matrixTransform(m.inverse())
    return { x: r.x, y: r.y }
  }

  const place = (i: number, viaHelp = false) => {
    const next = pos.map((p, k) => (k === i ? { ...home(i), placed: true } : p))
    setPos(next)
    setSel(null); setGlow(null); wrongRow.current = 0
    const p = pieces[i]
    setSparks((sp) => [...sp, { x: p.x + p.w / 2, y: p.y + p.h / 2, n: Date.now() + i }])
    sfx.pop(); setTimeout(() => sfx.ding(), 90)
    const left = next.filter((x) => !x.placed).length
    if (!left) return finish()
    if (viaHelp) return
    if (left === 1) void say('pz_last')
    else if (both) { turn.current = turn.current === 'hyeong' ? 'dong' : 'hyeong'; void say('pz_turn_' + turn.current) }
    else if (Math.random() < 0.6) void say(OKS[okN.current++ % OKS.length])
  }
  const sendBack = (i: number) => {
    setPos((ps) => ps.map((p, k) => (k === i ? { ...spots[i], placed: false } : p)))
    setShake({ i, n: Date.now() })
    sfx.tong()
    wrongRow.current++
    if (wrongRow.current >= 2) { setGlow(i); wrongRow.current = 0; setTimeout(() => alive() && setGlow(null), 2000) }
  }
  const finish = () => {
    setPhase('done')
    onDone(helps.current)
    setTimeout(() => {
      if (!alive()) return
      celebrate()
      void (async () => {
        await say('pz_done', { text: `와~ 다 맞췄다! {이름가} ${josa(src.name, '을')} 완성했어!` })
        if (!alive()) return
        if (src.sound) await say('pz_sound', { text: src.sound })
        if (alive() && src.fact) await say('pz_fact', { text: src.fact })
      })()
      setTimeout(() => alive() && setShowBtns(true), 1800)
    }, 450)
  }
  const help = () => {
    if (phase !== 'play') return
    const left = pos.map((p, i) => (p.placed ? -1 : i)).filter((i) => i >= 0)
    if (!left.length) return
    helps.current++
    lastTouch.current = Date.now()
    void say('pz_help')
    place(sel != null && left.includes(sel) ? sel : left[0], true)
  }

  /* ---------- 손가락 ---------- */
  const down = (e: RPE<SVGSVGElement>) => {
    if (phase !== 'play' || act.current) return
    lastTouch.current = Date.now()
    const el = (e.target as Element).closest?.('[data-p]')
    const pt = toSvg(e)
    if (!el) {
      /* 동생: 조각을 고른 뒤 그림판을 누르면 제자리로 */
      if (rules.tapTap && sel != null && pt.y < bh + GAP / 2) place(sel)
      return
    }
    const i = Number(el.getAttribute('data-p'))
    if (pos[i].placed) return
    try { svg.current?.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    const lift = pieces[i].h * 0.12
    act.current = { i, pid: e.pointerId, x0: pt.x, y0: pt.y, moved: false, t0: Date.now(), cx: pt.x, cy: pt.y - lift }
    setDrag(i)
    sfx.click()
    setPos((ps) => ps.map((p, k) => (k === i ? { ...p, cx: pt.x, cy: pt.y - lift, s: 1.04 } : p)))
  }
  const move = (e: RPE<SVGSVGElement>) => {
    const a = act.current
    if (!a || a.pid !== e.pointerId) return
    const pt = toSvg(e)
    if (!a.moved && Math.hypot(pt.x - a.x0, pt.y - a.y0) > 14) a.moved = true
    const lift = pieces[a.i].h * 0.12
    /* 마지막 위치는 ref 에 (손을 빨리 떼면 화면이 다시 그려지기 전에 up 이 올 수 있음) */
    a.cx = Math.max(0, Math.min(BW, pt.x)); a.cy = Math.max(0, Math.min(VH, pt.y - lift))
    const { cx, cy } = a
    setPos((ps) => ps.map((p, k) => (k === a.i ? { ...p, cx, cy } : p)))
  }
  const up = (e: RPE<SVGSVGElement>) => {
    const a = act.current
    if (!a || a.pid !== e.pointerId) return
    act.current = null
    setDrag(null)
    lastTouch.current = Date.now()
    if (!a.moved) {
      /* 그냥 톡: 동생은 고르기, 형은 제자리로 */
      setPos((ps) => ps.map((q, k) => (k === a.i ? { ...spots[a.i], placed: false } : q)))
      if (rules.tapTap) { setSel(a.i); void say('pz_tap_pick') }
      return
    }
    if (snaps(pieces[a.i], a.cx, a.cy)) place(a.i)
    else sendBack(a.i)
  }

  const order = pos.map((_, i) => i).sort((a, b) => (pos[a].placed === pos[b].placed ? (a === drag ? 1 : b === drag ? -1 : 0) : pos[a].placed ? -1 : 1))
  const pieceStyle = (i: number): CSSProperties => {
    const p = pos[i], q = pieces[i]
    return {
      transform: `translate(${p.cx}px, ${p.cy}px) scale(${p.s}) translate(${-(q.x + q.w / 2)}px, ${-(q.y + q.h / 2)}px)`,
      transition: drag === i ? 'none' : phase === 'scatter' ? 'transform .65s cubic-bezier(.3,1.3,.5,1)' : 'transform .32s ease',
    }
  }

  return (
    <div className={css.play}>
      <div className={css.boardWrap}>
        <svg ref={svg} viewBox={`-10 -10 ${BW + 20} ${VH + 20}`} className={css.boardSvg} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <defs>
            {pieces.map((p) => <clipPath key={p.i} id={`${uid}-c${p.i}`}><path d={p.d} /></clipPath>)}
            <clipPath id={`${uid}-board`}><rect x="0" y="0" width={BW} height={bh} rx="18" /></clipPath>
          </defs>
          {/* 그림판 */}
          <rect x="-6" y="-6" width={BW + 12} height={bh + 12} rx="24" fill="#fff" className={css.boardBg} />
          <g clipPath={`url(#${uid}-board)`}>
            <image href={src.url} x="0" y="0" width={BW} height={bh} preserveAspectRatio="xMidYMid slice"
              opacity={phase === 'preview' || phase === 'done' || peek ? 1 : rules.shadow} className={phase === 'done' && src.effect === 'breathe' ? css.breathe : undefined} style={{ transition: 'opacity .6s ease' }} />
            {phase !== 'done' && pieces.map((p) => <path key={p.i} d={p.d} fill="none" stroke="#3B3651" strokeOpacity={phase === 'preview' ? 0 : 0.28} strokeWidth="3" strokeDasharray="10 8" />)}
            {glow != null && <path d={pieces[glow].d} className={css.glow} fill="#FFE27A" fillOpacity=".45" stroke="#FFCB2F" strokeWidth="8" />}
            {phase === 'done' && <EffectLayer effect={src.effect} h={bh} />}
          </g>
          {phase !== 'done' && <rect x="0" y={bh + GAP * 0.45} width={BW} height={th + GAP * 0.4} rx="28" className={css.tray} />}
          {/* 조각 */}
          {phase !== 'preview' && phase !== 'done' && order.map((i) => {
            const p = pieces[i]
            const st = pos[i]
            const cls = [css.piece, drag === i && css.lifted, sel === i && css.selected, st.placed && css.placed].filter(Boolean).join(' ')
            return (
              <g key={i} data-p={i} style={pieceStyle(i)} className={cls}>
                <g key={shake?.i === i ? shake.n : wiggle?.i === i ? wiggle.n : 0} className={shake?.i === i ? css.shake : wiggle?.i === i ? css.wiggle : undefined}>
                  {!st.placed && <path d={p.d} fill="#000" opacity=".18" transform="translate(6 10)" />}
                  <g clipPath={`url(#${uid}-c${i})`}><image href={src.url} x="0" y="0" width={BW} height={bh} preserveAspectRatio="xMidYMid slice" /></g>
                  {!st.placed && <><path d={p.d} fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" /><path d={p.d} fill="none" stroke="#3B3651" strokeWidth="3" strokeLinejoin="round" /></>}
                </g>
              </g>
            )
          })}
          {sparks.map((s) => (
            <g key={s.n} transform={`translate(${s.x} ${s.y})`}><g className={css.sparks}>
              {[0, 1, 2].map((k) => <path key={k} d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6Z" fill="#FFE27A" stroke="#F2B84B" strokeWidth="3" style={{ ['--a' as string]: k * 120 + 'deg' }} />)}
            </g></g>
          ))}
        </svg>
      </div>
      <div className={css.playBtns}>
        {phase === 'done' ? (
          <div className={css.doneBtns + (showBtns ? ' ' + css.show : '')}>{showBtns && buttons}</div>
        ) : (
          <>
            <Tap className={css.helpBtn} aria-label="도와줘" onTap={help}><Dundeuni face="cheer" className={css.helpDun} /><span>💡</span></Tap>
            {rules.peek && <Tap className={css.peekBtn} aria-label="그림 보기" onTap={() => { setPeek(true); setTimeout(() => alive() && setPeek(false), 2000) }}>👀</Tap>}
          </>
        )}
      </div>
    </div>
  )
}

/* 다 맞췄을 때 그림 위에 겹치는 가벼운 움직임 (번쩍임 없음) */
function EffectLayer({ effect, h }: { effect: Effect; h: number }) {
  const n = 16
  const xs = Array.from({ length: n }, (_, i) => (i * 617) % BW)
  if (effect === 'hearts') return <g>{xs.slice(0, 10).map((x, i) => <g key={i} transform={`translate(${x + 40} ${h + 30}) scale(1.4)`}><path className={css.rise} style={{ animationDelay: i * 0.35 + 's' }} d="M0 22 C-30 2 -26 -22 -12 -22 C-4 -22 0 -14 0 -10 C0 -14 4 -22 12 -22 C26 -22 30 2 0 22Z" fill="#FF8AB8" stroke="#fff" strokeWidth="3" /></g>)}</g>
  if (effect === 'snow') return <g>{xs.map((x, i) => <circle key={i} className={css.fall} style={{ animationDelay: i * 0.4 + 's' }} cx={x} cy={-20} r={8 + (i % 3) * 3} fill="#fff" />)}</g>
  if (effect === 'petals') return <g>{xs.map((x, i) => <ellipse key={i} className={css.fall} style={{ animationDelay: i * 0.4 + 's' }} cx={x} cy={-20} rx="12" ry="7" fill="#FFC0D9" />)}</g>
  if (effect === 'leaves') return <g>{xs.map((x, i) => <ellipse key={i} className={css.fall} style={{ animationDelay: i * 0.45 + 's' }} cx={x} cy={-20} rx="14" ry="8" fill={i % 2 ? '#F4A04E' : '#F7C64A'} />)}</g>
  if (effect === 'waves') return <g className={css.waveMove}>{[0.72, 0.82, 0.92].map((k, i) => <path key={i} d={`M-200 ${h * k} ` + Array.from({ length: 14 }, () => 'q50 -18 100 0 t100 0').join(' ')} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".75" />)}</g>
  return <g>{xs.slice(0, 12).map((x, i) => <g key={i} transform={`translate(${x + 30} ${((i * 271) % (h - 60)) + 30})`}><path className={css.twinkle} style={{ animationDelay: i * 0.3 + 's' }} d="M0 -18 L5 -5 L18 0 L5 5 L0 18 L-5 5 L-18 0 L-5 -5Z" fill="#FFF3A8" stroke="#F2B84B" strokeWidth="2.5" /></g>)}</g>
}
