import { memo, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import SnackBots, { type BallColor, type BotAct, type BotFace, type BotForm, type BotId, type Mounted } from './snackbots.js'
import { onVoicePlay, voiceActive } from '../../../audioBus'
import { motionLevel } from '../../../actor/engine'
import { takeTap } from '../../../actor/react'

/* 26번 의뢰서 1장: 간식 로봇 부품 — 다른 놀이에서도 이 부품 하나만 씀 (그림을 복사하지 않음)
   <SnackBot id form face ref talks onTap />  움직이는 로봇은 한 화면에 3대까지, 나머지는 <BotPic>(멈춘 그림)
   - form 이 바뀌면 저절로 변신. 변신 중에 부른 동작은 버리고, 끝난 뒤 마지막 form 에 맞춤
   - talks: 말하는 동안 입이 움직임 · 누르면 반응은 한 화면에서 두 번까지 (15번 규칙) */
export type BotHandle = { act: (n: BotAct) => Promise<void>; to: (f: BotForm) => Promise<void>; face: (f: BotFace) => void; form: () => BotForm; /** 31번: 황금색으로 */ gold: (v: boolean) => void }
type Props = { id: BotId; gold?: boolean; form?: BotForm; face?: BotFace; talks?: boolean; className?: string; ref?: Ref<BotHandle>; /** 누름 — n = 이 화면에서 몇 번째 반응인지 (0 이면 이름만) */ onTap?: (n: number) => void }

export function SnackBot({ id, gold = false, form = 'bot', face = 'happy', talks, className, ref, onTap }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const m = useRef<Mounted | null>(null)
  const want = useRef(form)
  const first = useRef({ form, face })
  const go = async (f: BotForm) => {
    want.current = f
    const x = m.current
    if (!x || x.busy) return
    await x.transform(f)
    if (m.current === x && x.now !== want.current) await x.transform(want.current)
  }
  useEffect(() => {
    const x = (m.current = SnackBots.mount(host.current!, id, { form: first.current.form, face: first.current.face, gold }))
    want.current = first.current.form
    if (import.meta.env.MODE === 'check') ((window as unknown as { __snacks?: Mounted[] }).__snacks ??= []).push(x) /* check:bots 가 남은 타이머를 셈 */
    return () => { first.current = { form: x.now, face: first.current.face }; x.destroy(); m.current = null }
  }, [id, gold])
  useEffect(() => { first.current.form = form; void go(form) }, [form])
  useEffect(() => { first.current.face = face; const t = host.current?.querySelector('svg')?.getAttribute('data-face'); if (t !== face) m.current?.face(face) }, [face])
  useImperativeHandle(ref, () => ({
    act: async (n) => { if (motionLevel() !== 'off') await m.current?.act(n) },
    to: go, face: (f) => m.current?.face(f), form: () => m.current?.now ?? form, gold: (v) => m.current?.gold(v),
  }))
  /* 말하는 동안 입 움직이기 (끝이 있는 움직임을 이어 붙임) */
  useEffect(() => {
    if (!talks) return
    let t = 0
    const step = () => {
      for (const e of Array.from(host.current?.querySelectorAll<SVGGElement>('[data-p="mouth"]') ?? [])) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; e.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.12,1.9)' }, { transform: 'scale(1)' }], 260) }
    }
    const on = (o: boolean) => { clearInterval(t); t = 0; if (o && !matchMedia('(prefers-reduced-motion: reduce)').matches) { step(); t = window.setInterval(step, 280) } }
    if (voiceActive()) on(true)
    const off = onVoicePlay(on)
    return () => { off(); clearInterval(t) }
  }, [talks])
  return <div ref={host} className={className} data-snackbot={id} onPointerUp={onTap ? () => { if (!m.current?.busy) onTap(takeTap(location.hash, ('bot:' + id) as never)) } : undefined} />
}
/** 멈춘 로봇 그림 */
export const BotPic = memo(function BotPic({ id, form = 'bot', face = 'happy', className }: { id: BotId; form?: BotForm; face?: BotFace; className?: string }) {
  const html = useMemo(() => ({ __html: SnackBots.svg(id, { form, face }) }), [id, form, face])
  return <span className={className} data-snackpic={id} dangerouslySetInnerHTML={html} />
})
/** 공 */
export const Ball = memo(function Ball({ color = 'red', text, className }: { color?: BallColor; text?: string; className?: string }) {
  const html = useMemo(() => ({ __html: SnackBots.ball({ color, text }) }), [color, text])
  return <span className={className} dangerouslySetInnerHTML={html} />
})
export { SnackBots }
export type { BallColor, BotAct, BotFace, BotForm, BotId, BotInfo } from './snackbots.js'
