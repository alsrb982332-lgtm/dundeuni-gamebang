import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { useClay } from '../../shared/art/clay'
import { josa, say } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { whenIdle, type FxType } from '../../shared/effects'
import { useAlive } from '../../shared/useAlive'
import { BW, clampAspect, GAP, makePieces, SIDE_W, snaps, trayHeight, trayLayout, type Count } from './logic'
import { useLandscape } from '../../shared/useLandscape'
import { scopeKey } from '../../shared/room'
import { hintAfterAuto, hintFail, hintIdle, hintInit, hintPress, hintSelfPlace, type HintAt, type HintState } from './hint'
import type { Effect } from './pictures'
import css from './puzzle.module.css'

/* 맞추기 화면: 위 = 그림판(희미한 그림자), 아래 = 흩어진 조각
   - 끌어서 놓기: 제자리 근처(조각 크기의 40%)면 쏙, 아니면 도리도리 → 원래 자리로 통~ (벌 없음)
   - 동생(tapTap): 조각 탭 → 그림판 탭 → 조각이 알아서 제자리로
   - 엉뚱한 곳에 두 번 이어서 놓으면 제자리가 2초 반짝, 10초 동안 가만히 있으면 든든이가 조각 하나를 흔들어 줌
   - 💡 힌트 버튼 (앱개선 C, 2026-12-06): 처음엔 숨김 → 끌기 실패가 이어지거나 15초 가만히 있으면 그림판 오른쪽 아래에 나옴.
     누르면 ① 길 안내(손가락 시범) ② 또 누르거나 그 조각을 또 실패하면 대신 넣기. 규칙은 hint.ts */
export type Src = { id: string; name: string; url: string; aspect: number; fact?: string; effect: Effect; sound?: string }
type Rules = { count: Count; jigsaw: boolean; shadow: number; tapTap: boolean; near: boolean; peek: boolean }
type P = { cx: number; cy: number; s: number; placed: boolean }
const OKS = ['pz_ok1', 'pz_ok2', 'pz_ok3', 'pz_ok4']
const FAIL_PX = 20 /* 이만큼 넘게 끌어 그림판 위에 놓았는데 안 붙으면 실패 1번 */

export function PuzzlePlay({ src, rules, both, hintAt, onDone, buttons }: {
  src: Src; rules: Rules; both: boolean; hintAt: HintAt
  onDone: (helps: number, guides: number) => void
  buttons: ReactNode
}) {
  const alive = useAlive()
  const uid = 'z' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const bh = Math.round(BW / clampAspect(src.aspect))
  const th = trayHeight(bh)
  /* 21차: 가로 화면 = 조각 칸이 그림판 오른쪽 (세로 화면 = 아래) */
  const side = useLandscape()
  const VW = side ? BW + GAP + SIDE_W : BW
  const VH = side ? bh : bh + GAP + th
  const inBoard = (x: number, y: number) => (side ? x < BW + GAP / 2 : y < bh + GAP / 2)
  const pieces = useMemo(() => makePieces(rules.count, bh, { jigsaw: rules.jigsaw, seed: src.id }), [rules.count, rules.jigsaw, bh, src.id])
  const spots = useMemo(() => trayLayout(pieces, bh, Math.random, rules.near, side), [pieces, bh, rules.near, side])
  const home = (i: number): P => ({ cx: pieces[i].x + pieces[i].w / 2, cy: pieces[i].y + pieces[i].h / 2, s: 1, placed: false })
  const [pos, setPos] = useState<P[]>(() => pieces.map((_, i) => home(i)))
  const clay = useClay()
  const [phase, setPhase] = useState<'preview' | 'scatter' | 'play' | 'done'>('preview')
  const [drag, setDrag] = useState<number | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null)
  const [glow, setGlow] = useState<number | null>(null)
  const glowN = useRef(0)
  /** 정답 자리 반짝 (ms 뒤 꺼짐 — 나중에 켠 반짝을 앞의 타이머가 끄지 않게) */
  const flash = (i: number, ms: number) => { const n = ++glowN.current; setGlow(i); setTimeout(() => alive() && glowN.current === n && setGlow(null), ms) }
  const [wiggle, setWiggle] = useState<{ i: number; n: number } | null>(null)
  const [peek, setPeek] = useState(false)
  const [sparks, setSparks] = useState<{ x: number; y: number; n: number }[]>([])
  const [showBtns, setShowBtns] = useState(false)
  const [slow, setSlow] = useState<number | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const act = useRef<{ i: number; pid: number; x0: number; y0: number; moved: boolean; t0: number; cx: number; cy: number } | null>(null)
  const helps = useRef(0) /* 대신 넣기 (레벨에 셈) */
  const guides = useRef(0) /* 길 안내 (레벨에 안 셈) */
  const hs = useRef<HintState>(hintInit(hintAt))
  const [hint, setHint] = useState<{ shown: boolean; n: number }>({ shown: hintAt === 0, n: 0 })
  const [guide, setGuide] = useState<{ i: number; n: number } | null>(null)
  const idleSince = useRef(Date.now())
  const wrongRow = useRef(0)
  const lastTouch = useRef(Date.now())
  const okN = useRef(0)
  const turn = useRef<'hyeong' | 'dong'>('hyeong')

  /* 21차: 놀다가 태블릿을 돌리면 아직 안 맞춘 조각은 새 조각 칸으로 */
  const firstSide = useRef(true)
  useEffect(() => {
    if (firstSide.current) { firstSide.current = false; return }
    if (phase === 'preview') return
    act.current = null
    setDrag(null)
    setPos((ps) => ps.map((p, i) => (p.placed ? p : { ...spots[i], placed: false })))
  }, [side]) // eslint-disable-line react-hooks/exhaustive-deps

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
        setTimeout(() => { if (alive()) { setPhase('play'); lastTouch.current = Date.now(); if (both) void say('pz_turn_hyeong'); firstDemo() } }, 700)
      }))
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 10초 동안 가만히 있으면 조각 하나 흔들어 주기 */
  useEffect(() => {
    if (phase !== 'play') return
    const t = setInterval(() => {
      if (!act.current) {
        const [s, sh] = hintIdle(hs.current, Date.now() - idleSince.current)
        hs.current = s
        if (sh.show) offerHint(sh.speak)
      }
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

  /* 19차 3-1: 처음 들어갈 때 한 번만 손가락 시범 (조각 하나를 제자리까지 끌어 보임 — 넣기는 아이가, 길 안내 횟수에 안 셈) */
  const firstDemo = () => {
    try { if (localStorage.getItem(scopeKey('dundeuni:puzzleDemo'))) return; localStorage.setItem(scopeKey('dundeuni:puzzleDemo'), '1') } catch { return }
    setTimeout(() => { if (!alive() || act.current) return; const n = Date.now(); setGuide({ i: 0, n }); flash(0, 2600); setTimeout(() => alive() && setGuide((g) => (g?.n === n ? null : g)), 3800) }, 600)
  }
  const toSvg = (e: { clientX: number; clientY: number }) => {
    const s = svg.current!
    const m = s.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const pt = s.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const r = pt.matrixTransform(m.inverse())
    return { x: r.x, y: r.y }
  }

  const posRef = useRef(pos)
  posRef.current = pos
  const place = (i: number, viaHelp = false) => {
    const next = posRef.current.map((p, k) => (k === i ? { ...home(i), placed: true } : p))
    setPos(next)
    setSel(null); setGlow(null); wrongRow.current = 0
    setGuide((g) => (g?.i === i ? null : g))
    if (!viaHelp) {
      const was = hs.current.shown
      hs.current = hintSelfPlace(hs.current, i, hintAt)
      if (was !== hs.current.shown) setHint((h) => ({ ...h, shown: hs.current.shown }))
    }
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
  /** counted = 진짜 끌기 실패 (20px 넘게 끌어 그림판 위에 놓음). 조각 놓는 곳에 다시 둔 건 실패 아님 */
  const sendBack = (i: number, counted: boolean) => {
    setPos((ps) => ps.map((p, k) => (k === i ? { ...spots[i], placed: false } : p)))
    setShake({ i, n: Date.now() })
    sfx.tong()
    if (!counted) return
    const [s, r] = hintFail(hs.current, i, hintAt)
    hs.current = s
    if (r.auto) { setTimeout(() => alive() && autoPlace(i), 500); return } /* 길 안내 받은 조각을 또 실패 → 대신 넣기 */
    wrongRow.current++
    if (wrongRow.current >= 2) { flash(i, 2000); wrongRow.current = 0 }
    if (r.show) offerHint(r.speak)
  }
  /** 힌트 버튼 등장: 통! + 처음 2번만 음성, 그다음은 띠링 */
  const offerHint = (speak: boolean) => {
    setHint({ shown: true, n: Date.now() })
    sfx.boing()
    if (speak) setTimeout(() => alive() && void say('pz_hint_offer'), 250)
    else setTimeout(() => alive() && sfx.ding(), 200)
  }
  const autoPlace = (i: number) => {
    helps.current++
    hs.current = hintAfterAuto(hs.current, hintAt)
    setHint((h) => ({ ...h, shown: hs.current.shown }))
    setGuide(null)
    void say('pz_help')
    /* 조각이 천천히 날아가 제자리에 쏙 */
    setSlow(i)
    setTimeout(() => { if (alive()) { place(i, true); setTimeout(() => alive() && setSlow(null), 900) } }, 60)
  }
  const finish = () => {
    setPhase('done')
    const h = helps.current, g = guides.current
    setHint((x) => ({ ...x, shown: false })); setGuide(null)
    whenIdle(() => onDone(h, g)) /* 앱개선 A: 기록 저장은 한가할 때 */
    setTimeout(() => {
      if (!alive()) return
      celebrate({ big: true })
      /* 그림마다 어울리는 효과 (예전엔 그림 위에 계속 떨어지던 것 → 공통 이펙트로 짧게) */
      const fx = THEME_FX[src.effect]
      if (fx) setTimeout(() => alive() && celebrate(fx, { origin: svg.current, big: true }), 1300)
      void (async () => {
        /* 17차: 이름 없이 두 마디로 (고급 목소리 파일 — 실제 이름은 미리 만들 수 없음) */
        await say('pz_done', { text: '와~ 다 맞췄다!' })
        if (alive()) await say('pz_done2', { text: `${josa(src.name, '을')} 완성했어!` })
        if (!alive()) return
        if (src.sound) await say('pz_sound', { text: src.sound })
        if (alive() && src.fact) await say('pz_fact', { text: src.fact })
      })()
      setTimeout(() => alive() && setShowBtns(true), 1800)
    }, 450)
  }
  const help = () => {
    if (phase !== 'play' || act.current) return
    const left = pos.map((p, i) => (p.placed ? -1 : i)).filter((i) => i >= 0)
    lastTouch.current = idleSince.current = Date.now()
    /* 동생이 조각을 골라 둔 상태면 그 조각부터 */
    if (sel != null && left.includes(sel) && hs.current.guided == null) hs.current = { ...hs.current, last: sel }
    const [s, r] = hintPress(hs.current, left, rules.tapTap, hintAt)
    hs.current = s
    if (!r) return
    if (r.act === 'auto') return autoPlace(r.i)
    /* 길 안내: 조각이 통통 + 손가락이 정답 자리까지 끌어 보이기 + 자리 반짝. 넣기는 아이가 */
    guides.current++
    const n = Date.now()
    setGuide({ i: r.i, n })
    setTimeout(() => alive() && setGuide((g) => (g?.n === n ? null : g)), 3800)
    setWiggle({ i: r.i, n: Date.now() })
    flash(r.i, 2600)
    void say('pz_guide')
  }

  /* ---------- 손가락 ---------- */
  const down = (e: RPE<SVGSVGElement>) => {
    if (phase !== 'play' || act.current) return
    lastTouch.current = idleSince.current = Date.now()
    const el = (e.target as Element).closest?.('[data-p]')
    const pt = toSvg(e)
    if (!el) {
      /* 동생: 조각을 고른 뒤 그림판을 누르면 제자리로 */
      if (rules.tapTap && sel != null && inBoard(pt.x, pt.y)) place(sel)
      /* 19차 3-1 (형): 고른 조각의 반짝이는 자리를 누르면 쏙 — 다른 곳이면 자리가 한 번 더 반짝 */
      else if (!rules.tapTap && sel != null && !pos[sel].placed && inBoard(pt.x, pt.y)) {
        const q = pieces[sel], m = Math.max(q.w, q.h) * 0.25
        if (pt.x > q.x - m && pt.x < q.x + q.w + m && pt.y > q.y - m && pt.y < q.y + q.h + m) { setSel(null); place(sel) }
        else { sfx.tong(); flash(sel, 1800) }
      }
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
    a.cx = Math.max(0, Math.min(VW, pt.x)); a.cy = Math.max(0, Math.min(VH, pt.y - lift))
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
      /* 그냥 톡: 고르기 (동생은 말로 알려 줌 · 19차 3-1 형은 조각이 커지고 맞는 자리가 반짝 → 그 자리를 누르면 쏙) */
      setPos((ps) => ps.map((q, k) => (k === a.i ? { ...spots[a.i], placed: false, s: rules.tapTap ? 1 : 1.12 } : k === sel ? { ...q, s: 1 } : q)))
      setSel(a.i)
      if (rules.tapTap) void say('pz_tap_pick')
      else { sfx.pop(); flash(a.i, 2600) }
      return
    }
    if (snaps(pieces[a.i], a.cx, a.cy)) place(a.i)
    else sendBack(a.i, Math.hypot(a.cx - a.x0, a.cy + pieces[a.i].h * 0.12 - a.y0) > FAIL_PX && inBoard(a.cx, a.cy))
  }

  const order = pos.map((_, i) => i).sort((a, b) => (pos[a].placed === pos[b].placed ? (a === drag ? 1 : b === drag ? -1 : 0) : pos[a].placed ? -1 : 1))
  const pieceStyle = (i: number): CSSProperties => {
    const p = pos[i], q = pieces[i]
    return {
      transform: `translate(${p.cx}px, ${p.cy}px) scale(${p.s}) translate(${-(q.x + q.w / 2)}px, ${-(q.y + q.h / 2)}px)`,
      transition: drag === i ? 'none' : slow === i ? 'transform .9s cubic-bezier(.4,0,.3,1)' : phase === 'scatter' ? 'transform .65s cubic-bezier(.3,1.3,.5,1)' : 'transform .32s ease',
    }
  }

  return (
    <div className={css.play}>
      <div className={css.boardWrap}>
        <svg ref={svg} viewBox={`-10 -10 ${VW + 20} ${VH + 20}`} className={css.boardSvg} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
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
          {phase !== 'done' && (side
            ? <rect x={BW + GAP * 0.45} y="0" width={SIDE_W + GAP * 0.4} height={bh} rx="28" className={css.tray} />
            : <rect x="0" y={bh + GAP * 0.45} width={BW} height={th + GAP * 0.4} rx="28" className={css.tray} />)}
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
          {/* 길 안내: 점선 길 + 손가락이 조각 자리에서 정답 자리까지 */}
          {guide && !pos[guide.i].placed && (() => {
            const q = pieces[guide.i], from = pos[guide.i], tx = q.x + q.w / 2, ty = q.y + q.h / 2
            const v = { ['--x0' as string]: from.cx + 'px', ['--y0' as string]: from.cy + 'px', ['--x1' as string]: tx + 'px', ['--y1' as string]: ty + 'px' } as CSSProperties
            return (
              <g key={guide.n} pointerEvents="none">
                <line x1={from.cx} y1={from.cy} x2={tx} y2={ty} stroke="#F2B84B" strokeWidth="8" strokeLinecap="round" strokeDasharray="4 18" className={css.guideLine} />
                <g className={css.finger} style={v}><text x="-8" y="52" fontSize="72" textAnchor="middle">👆</text></g>
              </g>
            )
          })()}
          {sparks.map((s) => (
            <g key={s.n} transform={`translate(${s.x} ${s.y})`}><g className={css.sparks}>
              {[0, 1, 2].map((k) => <path key={k} d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6Z" fill="#FFE27A" stroke="#F2B84B" strokeWidth="3" style={{ ['--a' as string]: k * 120 + 'deg' }} />)}
            </g></g>
          ))}
        </svg>
      </div>
      <div className={css.playBtns}>
        {phase === 'done' ? (
          <div className={css.doneBtns + (showBtns ? ' ' + css.show : '')}>{clay && <Dundeuni act="clap" className={css.doneDun} />}{showBtns && buttons}</div>
        ) : (
          <>
            <span />
            <span className={css.peekSlot}>{rules.peek && <Tap className={css.peekBtn} aria-label="그림 보기" onTap={() => { setPeek(true); setTimeout(() => alive() && setPeek(false), 2000) }}>👀</Tap>}</span>
            {/* 힌트 버튼: 언제나 같은 자리(오른쪽), 필요할 때만 나옴 */}
            <span className={css.hintSlot}>
              {hint.shown && phase === 'play' && (
                <Tap key={hint.n} className={css.hintBtn} aria-label="힌트" onTap={help}>
                  <Dundeuni face="cheer" className={css.helpDun} /><span className={css.bulb}>💡</span>
                  {hint.n > 0 && <span className={css.point} aria-hidden="true">👆</span>}
                </Tap>
              )}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

/* 다 맞췄을 때 그림마다 어울리는 효과 — 앱개선 A (2026-12-06): 공통 이펙트 모듈로 합침 (계속 떨어지던 SVG 대신 1.2초 이펙트) */
const THEME_FX: Partial<Record<Effect, FxType>> = { hearts: 'hearts', snow: 'snow', petals: 'petals', leaves: 'leaves', sparkle: 'sparkle', waves: 'splash' }
/* 그림 위에 남는 가벼운 움직임: 물결만 (번쩍임 없음) */
function EffectLayer({ effect, h }: { effect: Effect; h: number }) {
  if (effect === 'waves') return <g className={css.waveMove}>{[0.72, 0.82, 0.92].map((k, i) => <path key={i} d={`M-200 ${h * k} ` + Array.from({ length: 14 }, () => 'q50 -18 100 0 t100 0').join(' ')} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".75" />)}</g>
  return null
}
