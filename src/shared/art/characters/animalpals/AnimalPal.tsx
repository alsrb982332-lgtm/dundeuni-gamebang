import { memo, useEffect, useMemo, useRef } from 'react'
import AnimalPals, { type PalFace, type PalMotion, type PalMounted } from './animalpals.js'

/* 27번 의뢰서 1장: 동물 친구 부품 — 다른 놀이에서도 이 부품 하나만 (그림을 복사하지 않음)
   <AnimalPal id motion face /> 움직이는 동물은 한 화면에 3마리까지 · 나머지는 <PalPic>(멈춘 그림) · 경주는 AnimalPals.sheet */
export function AnimalPal({ id, motion = 'idle', face = 'happy', className }: { id: string; motion?: PalMotion; face?: PalFace; className?: string }) {
  const host = useRef<HTMLSpanElement>(null), m = useRef<PalMounted | null>(null), now = useRef({ motion, face })
  now.current = { motion, face }
  useEffect(() => {
    const x = (m.current = AnimalPals.mount(host.current!, id, now.current))
    if (import.meta.env.MODE === 'check') ((window as unknown as { __pals?: PalMounted[] }).__pals ??= []).push(x)
    const vis = () => (document.hidden ? x.stop() : x.start())
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); x.destroy(); m.current = null }
  }, [id])
  useEffect(() => { m.current?.play(motion) }, [motion])
  useEffect(() => { m.current?.face(face) }, [face])
  return <span ref={host} className={className} data-palhost={id} style={{ display: 'block' }} />
}
export const PalPic = memo(function PalPic({ id, motion = 'idle', t = 0.1, face = 'happy', className }: { id: string; motion?: PalMotion; t?: number; face?: PalFace; className?: string }) {
  const html = useMemo(() => ({ __html: AnimalPals.svg(id, { motion, t, face, shadow: false }) }), [id, motion, t, face])
  return <span className={className} style={{ display: 'block' }} dangerouslySetInnerHTML={html} />
})
export { AnimalPals }
export type { PalFace, PalInfo, PalMotion, Sheet, Track } from './animalpals.js'
