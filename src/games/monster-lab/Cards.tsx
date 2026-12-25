import { memo, useEffect, useRef } from 'react'
import { CROP, cardLook, drawLook, isReady, loadLook, type Look } from './draw'
import type { Slot } from './recipe'

/** 부품 카드 그림 (작은 캔버스 하나, 한 번만 그림) */
export const LookPic = memo(function LookPic({ look, slot, className, px = 260 }: { look: Look; slot?: Slot; className?: string; px?: number }) {
  const c = useRef<HTMLCanvasElement>(null)
  const k = JSON.stringify(look) + slot
  useEffect(() => {
    let on = true
    const go = () => { const x = on && c.current?.getContext('2d'); if (x) drawLook(x, px, look, slot ? { crop: CROP[slot] } : {}) }
    if (isReady(look)) go(); else void loadLook(look).then((ok) => { if (ok) go(); else setTimeout(() => { if (on) void loadLook(look).then(go) }, 2500) })
    return () => { on = false }
  }, [k, px]) // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={c} width={px} height={px} className={className} aria-hidden="true" style={{ pointerEvents: 'none' }} />
})
export const PartPic = ({ slot, id, color, className, px }: { slot: Slot; id: string; color: string; className?: string; px?: number }) => <LookPic look={cardLook(slot, id, color)} slot={slot} className={className} px={px} />
