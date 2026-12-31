import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type CSSProperties, type PointerEvent as RPE, type Ref } from 'react'
import { addTicker, motionLevel, setOuterSpeaker } from '../../shared/actor/engine'
import { takeTap } from '../../shared/actor/react'
import { onVoicePlay, voiceActive } from '../../shared/audioBus'
import { sayPieces, type SayPiece } from '../../shared/useVoice'
import { bigText } from '../../shared/BigWord'
import { stopActorSound, actorSound } from '../../shared/sfx'
import { drawLook, isReady, loadLook, type Pose } from './draw'
import { isBabyRoom } from '../../shared/room'
import { labStore } from './store'
import { introEn, TICKLE } from './talk'
import { slotAt, TONE, parseRecipe, recipeId, type Recipe, type Slot } from './recipe'

/** 말하는 문장을 차례로 글자로도 (25번 3-2). show(글자, 말이 끝나는 때) */
export type ShowText = (t: string, said: Promise<void>) => void
export function sayLines(list: SayPiece[], tone: 'low' | 'mid' | 'high' | undefined, show?: ShowText): Promise<void> {
  let over = false
  const p: Promise<void> = sayPieces(list, { tone, onStart: (_ms, marks) => { if (show) list.forEach((x, i) => { if (x.lang?.startsWith('en')) setTimeout(() => { if (!over) show(bigText(x.t), p) }, marks[i] ?? 0) }) } })
  void p.then(() => { over = true })
  return p
}
const EN = (t: string): SayPiece => ({ t, lang: 'en-US' })
/** 도화지에 붙인 괴물이 자기소개: 이름을 지어 준 괴물은 그 이름을 부른 뒤 「I'm red! I'm a star! I have two horns!」 */
export function sayMonster(id: string, show?: ShowText) {
  const r = parseRecipe(id)
  if (!r) return Promise.resolve()
  const name = labStore.get().album.find((m) => !m.old && recipeId(m.r) === id)?.name ?? ''
  return sayLines([...(name.length === 2 ? [...name].map((t) => ({ t, lang: 'ko-KR' })) : []), ...introEn(r, isBabyRoom()).map(EN)], TONE[r.body] ?? 'mid', show)
}

/* <MonsterView recipe={…} /> — 형 방 괴물 (캔버스 하나). 움직임은 15차 배우 시계를 같이 씀
   깜빡임 0.13초(2~5초마다) · 말하기(입 1.22배) · 인사 1.5초 · 부품 바꿈 0.38초 — 모두 끝이 있음 */
export type MonsterHandle = {
  hello: () => Promise<void>
  pop: () => void
  /** 부위 하나가 살짝 통통 (8초 동안 못 찾을 때) */
  nudge: () => void
  /** 합체: 말랑한 점토 공으로 줄었다가 「뿅」 (끝나면 돌아옴) */
  merge: (next?: () => void) => Promise<void>
  skip: () => void
  say: (pieces: (string | SayPiece)[], show?: ShowText) => Promise<void>
}
type Props = {
  recipe: Recipe
  ref?: Ref<MonsterHandle>
  /** 만드는 화면: 누른 부위 */
  onSlot?: (s: Slot) => void
  /** 노는 화면: 누르면 반응 (한 화면에서 두 번까지) */
  react?: boolean
  /** 말하는 영어를 글자로 */
  onText?: ShowText
  /** 나올 때 인사 */
  hello?: boolean
  still?: boolean
  dance?: number
  className?: string
  style?: CSSProperties
  label?: string
}
const HELLO = 1500, POP = 380, BLINK = 130, MERGE = 1500
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t))

export function MonsterView({ recipe, ref, onSlot, react, onText, hello, still, dance, className, style, label }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef({ r: recipe, shown: recipe, px: 0, dirty: true, blinkAt: 0, blinkEnd: 0, popAt: -1e9, popK: 0.1, helloAt: -1e9, helloDone: null as null | (() => void), mergeAt: -1e9, mergeDone: null as null | (() => void), mergeMid: null as null | (() => void), talk: false, mine: false, wait: false, last: '' })

  useLayoutEffect(() => {
    const c = cv.current!, s = st.current
    const fit = () => {
      const w = c.clientWidth
      const px = Math.max(80, Math.min(900, Math.round(w * Math.min(2, window.devicePixelRatio || 1))))
      if (w && px !== s.px) { s.px = px; c.width = c.height = px; s.dirty = true; if (isReady(s.shown)) paint(performance.now()) }
    }
    const ctx = c.getContext('2d')!
    const paint = (now: number) => {
      const o: Pose = {}
      const h = (now - s.helloAt) / HELLO, m = (now - s.mergeAt) / MERGE, p = (now - s.popAt) / POP
      if (now < s.blinkEnd) o.blink = true
      if (m >= 0 && m < 1) {
        /* 눌려 작은 공처럼 → 뿅 하고 커짐 → 눈을 뜸 */
        if (m < 0.35) { const t = m / 0.35; o.sx = lerp(1, 0.34, t * t); o.sy = lerp(1, 0.26, t * t); o.blink = true }
        else if (m < 0.5) { const t = (m - 0.35) / 0.15; o.sx = 0.34 + Math.sin(t * 12) * 0.03; o.sy = 0.26 - Math.sin(t * 12) * 0.03; o.blink = true }
        else { const t = (m - 0.5) / 0.5, e = 1 - Math.pow(1 - t, 3); const w = Math.sin(t * 13) * (1 - t) * 0.16; o.sx = lerp(0.34, 1, e * 1.6) + w; o.sy = lerp(0.26, 1, e * 1.6) - w; o.blink = t < 0.62 }
      } else if (h >= 0 && h < 1) {
        o.wave = Math.sin(h * 18); o.dy = -Math.abs(Math.sin(h * 9)) * 22; if (h > 0.45 && h < 0.53) o.blink = true
      }
      if (p >= 0 && p < 1) { const w = Math.sin(p * Math.PI * 2.5) * (1 - p) * s.popK; o.sx = (o.sx ?? 1) + w; o.sy = (o.sy ?? 1) - w }
      if (s.talk && Math.floor(now / 125) % 2) o.talk = true
      const key = JSON.stringify(o)
      if (key === s.last && !s.dirty) return
      /* 그림이 덜 왔으면 반쪽 괴물을 보여 주지 않음 — 다 받은 뒤에 한꺼번에 */
      if (!isReady(s.shown)) { if (!s.wait) { s.wait = true; void loadLook(s.shown).then((ok) => { s.dirty = true; if (ok) s.wait = false; else setTimeout(() => { s.wait = false }, 3000) }) } return }
      s.last = key; s.dirty = false
      drawLook(ctx, s.px, s.shown, o)
    }
    s.blinkAt = performance.now() + 900 + Math.random() * 2500
    const off = addTicker((now) => {
      if (!c.isConnected) return
      if (s.mergeMid && now - s.mergeAt > MERGE * 0.42) { const f = s.mergeMid; s.mergeMid = null; f() }
      if (s.mergeDone && now - s.mergeAt >= MERGE) { const f = s.mergeDone; s.mergeDone = null; f() }
      if (s.helloDone && now - s.helloAt >= HELLO) { const f = s.helloDone; s.helloDone = null; c.removeAttribute('data-act'); f() }
      if (now > s.blinkAt) { s.blinkAt = now + 2000 + Math.random() * 3000; if (!still && motionLevel() !== 'off') s.blinkEnd = now + BLINK }
      paint(now)
    })
    const offV = onVoicePlay((on) => { s.talk = on && s.mine && motionLevel() !== 'off'; c.toggleAttribute('data-talking', s.talk) })
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null
    ro?.observe(c)
    fit()
    return () => { off(); offV(); ro?.disconnect(); s.helloDone?.(); s.mergeDone?.(); s.helloDone = s.mergeDone = null; if (s.mine) { s.mine = false; setOuterSpeaker(false) } }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 부품이 바뀜: 그림이 다 있으면 바로, 아니면 다 받은 뒤에 (그때까지 앞 모습 그대로) */
  useLayoutEffect(() => {
    const s = st.current
    s.r = recipe
    const show = () => { if (s.r === recipe) { s.shown = recipe; s.dirty = true } }
    if (isReady(recipe)) { show(); drawLook(cv.current!.getContext('2d')!, s.px, recipe) } else void loadLook(recipe).then(show)
  }, [recipe])

  const doHello = () => new Promise<void>((res) => {
    const s = st.current
    if (motionLevel() !== 'many') return res()
    s.helloDone?.()
    s.helloAt = performance.now(); s.helloDone = res; cv.current?.setAttribute('data-act', 'hello')
  })
  const doSay = async (pieces: (string | SayPiece)[], show?: ShowText) => {
    const s = st.current
    s.mine = true; setOuterSpeaker(true)
    try { await sayLines(pieces.map((p) => (typeof p === 'string' ? { t: p, lang: 'ko-KR' } : p)), TONE[s.r.body] ?? 'mid', show) } finally { s.mine = false; s.talk = false; s.dirty = true; cv.current?.removeAttribute('data-talking'); setOuterSpeaker(false) }
  }
  useImperativeHandle(ref, () => ({
    hello: doHello,
    pop: () => { if (motionLevel() === 'many') { st.current.popK = 0.1; st.current.popAt = performance.now() } },
    nudge: () => { if (motionLevel() === 'many') { st.current.popK = 0.05; st.current.popAt = performance.now() } },
    merge: (mid) => new Promise<void>((res) => {
      const s = st.current
      if (motionLevel() === 'off') { mid?.(); return res() }
      s.mergeAt = performance.now(); s.mergeMid = mid ?? null; s.mergeDone = res
    }),
    skip: () => { const s = st.current; s.mergeAt = -1e9; s.dirty = true; const m = s.mergeMid, d = s.mergeDone; s.mergeMid = s.mergeDone = null; m?.(); d?.() },
    say: doSay,
  }), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!hello) return; const t = setTimeout(() => void doHello(), 300); return () => clearTimeout(t) }, [hello]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (dance !== undefined && dance % 2 === 0 && !st.current.helloDone) void doHello() }, [dance]) // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: RPE<HTMLCanvasElement>) => {
    const s = st.current
    if (onSlot) {
      const b = e.currentTarget.getBoundingClientRect()
      onSlot(slotAt(s.r, ((e.clientX - b.left) / b.width) * 800, ((e.clientY - b.top) / b.height) * 800))
      return
    }
    if (!react || s.helloDone || s.mergeDone || motionLevel() === 'off') return
    const n = takeTap(location.hash + '#' + (label ?? 'lab'), 'monster')
    if (!n) return
    void doHello()
    if (voiceActive()) return /* 안내 목소리가 나오는 중이면 움직임만 */
    stopActorSound()
    if (n === 1) { actorSound('laugh1', 500); void doSay([EN(TICKLE)], onText) } else void doSay(introEn(s.r, isBabyRoom()).map(EN), onText)
  }
  return <canvas ref={cv} role="img" aria-label={label ?? '괴물'} data-monster="" data-actor-tap={onSlot ? undefined : ''} onPointerDown={onSlot || react ? down : undefined}
    className={className} style={{ aspectRatio: '1 / 1', display: 'block', cursor: onSlot || react ? 'pointer' : undefined, touchAction: 'manipulation', pointerEvents: onSlot || react ? 'auto' : 'none', ...style }} />
}
