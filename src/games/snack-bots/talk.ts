import { useEffect, useRef } from 'react'
import { isQuiet, onPointer, isHeld, sleepUnheld, withAuto } from '../../shared/audioBus'
import { freeRepeat, isPrefetching, prefetchSay, say, sayPieces, sayText, voiceStarted, voiceStops } from '../../shared/useVoice'
import { motionLevel } from '../../shared/actor/engine'
import { present } from '../../shared/presence'
import { sleep } from '../../shared/storage'
import SnackBots, { type BotId } from '../../shared/art/characters/snackbots/snackbots.js'
import type { Say } from './rounds'

/* 26번: 말·날아가기 도우미 */
/* '|' = 두 조각을 이어 붙이는 말 (28번 「The fox is|in the box.」) */
const raw = (t: string, l: 'en' | 'ko') => (t.includes('|') ? sayPieces(t.split('|'), { lang: l === 'en' ? 'en-US' : undefined }) : l === 'en' ? say('__en__', { text: t, lang: 'en-US' }) : sayText(t))
/** 한 마디. 소리가 끝내 안 오면 9초에 이어짐 (멈추지 않게).
    33번: 4초 → 9초 — 파일을 늦게 받으면 말이 나오기도 전에 다음 말이 밀어냈음. 소리가 아예 안 났으면 한 번 더 말함 */
export async function sp(t: string, l: 'en' | 'ko' = 'en', max = 9000): Promise<void> {
  /* 2027-01-02: 「누가 앵 하고 날아와서 물까?」가 안 나온 일 — 예전엔 다른 말이 난 것도 「났다」로 세어 다시 말하지 않았음 → 이 문장이 났는지 보고, 안 났으면 두 번까지 더 */
  const t0 = performance.now(), lang = l === 'en' ? 'en-US' : 'ko-KR', heard = () => t.split('|').some((x) => voiceStarted(x, lang, t0)), once = () => Promise.race([freeRepeat(() => raw(t, l)), sleepUnheld(max)])
  let p = once(), g = voiceStops() /* 이 말을 시작하며 앞말을 끊은 것까지 센 뒤 */
  await p
  for (const ms of [250, 900]) { if (heard() || g !== voiceStops() || isPrefetching() || isQuiet() || performance.now() - t0 > max) return; await sleep(ms); if (heard() || g !== voiceStops()) return; p = once(); g = voiceStops(); await p }
}
/** 로봇을 누를 때마다 크게 나오는 이름 */
export const nameSay = (id: BotId) => `I'm ${SnackBots.get(id).name}!`
/** 여러 마디를 차례로 — on() 이 false 면 멈춤 */
export async function saySeq(list: Say[], on: () => boolean) { for (const [t, l] of list) { if (!on()) return; await sp(t, l) } }
export const warm = (list: Say[]) => { for (const [t, l] of list) prefetchSay(() => raw(t, l)) }

/** 도움 차례: step 초마다 1 다시 들려줌 → 2 우리말 → 3 빛남. 누르면 처음부터 (이미 한 도움은 그 문제에서 다시 안 함) */
export function useHelp(step: number, key: unknown, active: boolean, on: (n: 1 | 2 | 3) => void, /** 말하는 동안은 세지 않음 (32번) */ busy?: () => boolean) {
  const f = useRef(on), b = useRef(busy); f.current = on; b.current = busy
  useEffect(() => {
    if (!active) return
    let t = 0, n = 0
    const off = onPointer(() => { t = 0 })
    const iv = setInterval(() => {
      if (document.hidden || !present() || isHeld()) return
      if (b.current?.()) { t = 0; return }
      t += 0.5
      if (n < 3 && t >= step) { t = 0; n++; const k = n as 1 | 2 | 3; withAuto('idle', () => f.current(k)) }
    }, 500)
    return () => { off(); clearInterval(iv) }
  }, [key, active, step])
}

const calm = () => motionLevel() === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
/** el 을 포물선으로 (dx, dy) 만큼. 계산한 점 + transform 만 씀. 아무것도 못 하는 태블릿이면 바로 끝 */
export function arc(el: Element | null | undefined, from: { x: number; y: number; s?: number }, to: { x: number; y: number; s?: number }, ms: number, o: { h?: number; fade?: boolean; spin?: number } = {}): Promise<void> {
  if (!el?.animate) return Promise.resolve()
  const quick = calm(), H = quick ? 0 : o.h ?? 140, N = 14, a = from.s ?? 1, b = to.s ?? 1
  const fr = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { transform: `translate(${from.x + (to.x - from.x) * t}px,${from.y + (to.y - from.y) * t - H * 4 * t * (1 - t)}px) scale(${a + (b - a) * t}) rotate(${quick ? 0 : (o.spin ?? 200) * t}deg)`, ...(o.fade ? { opacity: t > 0.9 ? 0 : 1 } : {}) } })
  const d = quick ? Math.min(ms, 300) : ms
  try { const an = el.animate(fr, { duration: d, fill: 'both' }); return Promise.race([an.finished.then(() => undefined, () => undefined), sleep(d + 200).then(() => undefined)]) } catch { return Promise.resolve() }
}
export const mid = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
