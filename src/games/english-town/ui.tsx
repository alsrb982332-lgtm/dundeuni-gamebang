import { ListenButton } from '../../shared/ListenButton'
import { useRef, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { Cheek as PCheek, Eye as PEye } from '../../shared/art/parts'
import css from './english.module.css'
import { useClay } from '../../shared/art/clay'
import { picURL } from '../../shared/art/pics'

/* 영어 마을 공통 부품: 낱말 그림 · 다시 듣기 · 끌어다 놓기 · 그림(풍선·앵무새·가구) */

/** 낱말 그림: 이모지 · 물감(color:#hex) · 숫자(num:3) · 탁자(svg:table) */
export function WordPic({ pic, className, style }: { pic: string; className?: string; style?: CSSProperties }) {
  if (pic.startsWith('color:')) {
    const c = pic.slice(6)
    return (
      <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
        <path d="M50 10 C72 8 92 26 90 50 C88 70 76 90 52 90 C30 92 10 76 12 52 C14 30 28 12 50 10 Z" fill={c} stroke="#3B3651" strokeWidth="4" />
        <ellipse cx="38" cy="34" rx="10" ry="6" fill="#fff" opacity=".55" />
      </svg>
    )
  }
  if (pic.startsWith('num:')) {
    const n = Number(pic.slice(4))
    return (
      <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
        <text x="50" y="62" textAnchor="middle" fontSize="58" fill="#2F7DE1" fontFamily="Jua, sans-serif">{n}</text>
        {Array.from({ length: n }, (_, i) => <circle key={i} cx={50 + (i - (n - 1) / 2) * 15} cy="84" r="6" fill="#F2B84B" stroke="#3B3651" strokeWidth="2" />)}
      </svg>
    )
  }
  if (pic.startsWith('txt:')) return <span className={(className ?? '') + ' ' + css.txtPic} style={style} lang="en" aria-hidden="true">{pic.slice(4)}</span>
  if (pic === 'svg:table') return <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true"><Table /></svg>
  return <span className={(className ?? '') + ' ' + css.emo} style={style} aria-hidden="true">{pic}</span>
}

export function Speaker({ onTap }: { onTap: () => void }) {
  return <ListenButton onTap={onTap} />
}

/* ---------- 끌어다 놓기 (손가락 하나, Pointer Events) ----------
   놓은 자리 아래의 data-drop 요소를 찾아 onDrop(이름, 그 요소 안의 세로 위치 0~1) → true 면 그대로 두고, false 면 제자리로 살살 돌아감
   조금만 움직이고 떼면 onTap (아기 모드·누르기) */
export function Drag({ children, onDrop, onTap, disabled, className, label }: {
  children: ReactNode; onDrop: (target: string | null, fy: number, el: HTMLElement | null) => boolean; onTap?: () => void; disabled?: boolean; className?: string; label?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const st = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const move = (dx: number, dy: number, anim: boolean) => {
    const el = ref.current
    if (!el) return
    el.style.transition = anim ? 'transform .45s cubic-bezier(.3,1.3,.5,1)' : 'none'
    el.style.transform = dx || dy ? `translate(${dx}px, ${dy}px) scale(1.08)` : ''
    el.classList.toggle(css.dragging, !anim && (!!dx || !!dy))
  }
  return (
    <button
      ref={ref} type="button" className={className} aria-label={label} disabled={disabled}
      onPointerDown={(e: RPE<HTMLButtonElement>) => {
        if (disabled || st.current) return
        st.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
      }}
      onPointerMove={(e) => {
        const s = st.current
        if (!s || s.id !== e.pointerId) return
        const dx = e.clientX - s.x, dy = e.clientY - s.y
        if (!s.moved && Math.hypot(dx, dy) < 10) return
        s.moved = true
        move(dx, dy, false)
      }}
      onPointerUp={(e) => {
        const s = st.current
        if (!s || s.id !== e.pointerId) return
        st.current = null
        if (!s.moved) { move(0, 0, true); onTap?.(); return }
        const el = ref.current
        if (el) el.style.visibility = 'hidden'
        const hit = (document.elementsFromPoint?.(e.clientX, e.clientY) ?? []).find((x) => (x as HTMLElement).dataset?.drop) as HTMLElement | undefined
        if (el) el.style.visibility = ''
        let fy = 0.5
        if (hit) { const r = hit.getBoundingClientRect(); fy = (e.clientY - r.top) / Math.max(1, r.height) }
        if (!onDrop(hit?.dataset.drop ?? null, fy, hit ?? null)) move(0, 0, true)
      }}
      onPointerCancel={() => { st.current = null; move(0, 0, true) }}
    >
      {children}
    </button>
  )
}

/* ---------- 그림 ---------- */
export function BalloonArt({ color, children, popped }: { color: string; children?: ReactNode; popped?: boolean }) {
  return (
    <span data-anim-scope="" className={css.balloonArt + (popped ? ' ' + css.popped : '')}>
      <svg viewBox="0 0 120 170" className={css.balloonSvg} aria-hidden="true">
        <path d="M60 128 Q54 146 62 168" fill="none" stroke="#7A7590" strokeWidth="2.5" />
        <path d="M60 6 C94 6 112 34 110 64 C108 96 84 122 60 124 C36 122 12 96 10 64 C8 34 26 6 60 6 Z" fill={color} stroke="#3B3651" strokeWidth="4" />
        <path d="M54 122 L66 122 L62 132 L58 132 Z" fill={color} stroke="#3B3651" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="36" cy="38" rx="11" ry="17" fill="#fff" opacity=".5" transform="rotate(-25 36 38)" />
      </svg>
      <span className={css.balloonIn}>{children}</span>
    </span>
  )
}

export function Table() {
  return (
    <g stroke="#3B3651" strokeWidth="4" strokeLinejoin="round">
      <rect x="6" y="30" width="88" height="14" rx="5" fill="#D9A066" />
      <rect x="14" y="44" width="10" height="50" rx="3" fill="#C08350" />
      <rect x="76" y="44" width="10" height="50" rx="3" fill="#C08350" />
    </g>
  )
}
/** 심부름 3단계 가구: 위치(in/on/under)를 가르기 쉽게 단순한 모양 (viewBox 0 0 100 100) */
export function Place({ id }: { id: string }) {
  if (id === 'table') return <svg viewBox="0 0 100 100" className={css.placeSvg} aria-hidden="true"><Table /></svg>
  if (id === 'chair') return (
    <svg viewBox="0 0 100 100" className={css.placeSvg} aria-hidden="true">
      <g stroke="#3B3651" strokeWidth="4" strokeLinejoin="round">
        <rect x="64" y="4" width="12" height="44" rx="4" fill="#7CC9D8" />
        <rect x="20" y="38" width="60" height="12" rx="4" fill="#7CC9D8" />
        <rect x="24" y="50" width="9" height="46" rx="3" fill="#5BAFC0" /><rect x="67" y="50" width="9" height="46" rx="3" fill="#5BAFC0" />
      </g>
    </svg>
  )
  if (id === 'basket') return (
    <svg viewBox="0 0 100 100" className={css.placeSvg} aria-hidden="true">
      <g stroke="#3B3651" strokeWidth="4" strokeLinejoin="round">
        <path d="M24 44 Q50 0 76 44" fill="none" strokeWidth="6" />
        <path d="M10 42 H90 L80 94 H20 Z" fill="#E9B56B" />
        <path d="M16 60 H84 M19 76 H81" fill="none" strokeWidth="3" />
      </g>
    </svg>
  )
  return (
    <svg viewBox="0 0 100 100" className={css.placeSvg} aria-hidden="true">
      <g stroke="#3B3651" strokeWidth="4" strokeLinejoin="round">
        <path d="M8 30 L30 14 L70 14 L92 30 Z" fill="#E8C690" />
        <rect x="8" y="30" width="84" height="64" rx="4" fill="#F2D3A0" />
        <path d="M50 30 V94" fill="none" strokeWidth="3" opacity=".4" />
      </g>
    </svg>
  )
}

/** 앵무새 (오리지널) — mood: listen 귀 쫑긋 · talk 부리 벌림 */
export function Parrot({ mood = 'idle', className }: { mood?: 'idle' | 'listen' | 'talk' | 'joy'; className?: string }) {
  /* 19차 5장: 점토 그림 방은 납작한 앵무새 대신 Fluent 3D 앵무새 + 나뭇가지 (기분은 몸 움직임으로) */
  if (useClay()) { const u = picURL('🦜'); if (u) return <span className={(className ?? '') + ' ' + css.parrotPic + ' ' + css['pp_' + mood]} aria-hidden="true"><img src={u} alt="" draggable={false} /><i /></span> }
  return (
    <svg viewBox="0 0 200 220" className={className + ' ' + css['p_' + mood]} aria-hidden="true">
      <path d="M96 176 L96 214 M112 176 L112 214" stroke="#F2A541" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 214 H170" stroke="#A8744A" strokeWidth="10" strokeLinecap="round" />
      <g className={css.pBody}>
        <path d="M70 120 Q56 190 90 200 Q120 196 132 150 Z" fill="#4FB6C9" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="104" cy="128" rx="44" ry="54" fill="#5DBB6B" stroke="#3B3651" strokeWidth="4" />
        <ellipse cx="112" cy="140" rx="24" ry="34" fill="#C8EBB5" />
        <path className={css.pWing} d="M70 108 Q50 150 78 178 Q98 150 92 112 Z" fill="#3FA055" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="110" cy="64" r="40" fill="#F07C6C" stroke="#3B3651" strokeWidth="4" />
        <path className={css.pCrest} d="M98 28 Q92 6 108 12 Q112 0 122 14 Q134 8 126 30" fill="#FFD166" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
        <PEye cx={121} cy={58} r={9} />
        <PCheek cx={100} cy={76} rx={9} />
        <g className={css.pBeak}>
          <path d="M136 62 Q166 64 160 90 Q150 80 136 78 Z" fill="#FFD166" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
        </g>
        <path className={css.pJaw} d="M136 80 Q152 84 152 94 Q142 94 134 86 Z" fill="#F2A541" stroke="#3B3651" strokeWidth="3.5" strokeLinejoin="round" />
      </g>
      {mood === 'listen' && <g className={css.pWaves} fill="none" stroke="#4FB6C9" strokeWidth="4" strokeLinecap="round"><path d="M56 50 Q46 64 56 78" /><path d="M44 42 Q30 64 44 86" /></g>}
    </svg>
  )
}

/** 별 (별 잇기) */
export const starPath = (r = 5) => {
  const pts = Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.45 : r; return `${(Math.cos(t) * q).toFixed(2)},${(Math.sin(t) * q).toFixed(2)}` })
  return 'M' + pts.join('L') + 'Z'
}
