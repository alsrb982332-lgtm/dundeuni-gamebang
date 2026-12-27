import { has } from '../roomFeatures'
import { present, quietNow } from '../presence'
import { ddActor } from './bridge'
import { motionLevel } from './engine'
import { aspectOf, type Who } from './moves'

/* 15차 E: 깜짝 손님 — 1분에 한 번쯤 하늘 공룡이나 브라키오사우루스가 조용히 지나감 (메인·공룡나라 지도에서만, 문제를 풀 때는 없음)
   카드 뒤로 지나가고(브라키오사우루스는 긴 목이 카드 위로 쏙), 누르면 웃으며 인사 (두 번까지). 소리는 눌렀을 때만. 6초쯤 뒤 사라짐 */
const GUESTS: Who[] = ['dino:98', 'dino:26', 'dino:42']
let turn = Math.floor(Math.random() * 3)
export function guestPass(box: HTMLElement, o: { top?: string; h?: number } = {}) {
  if (!present() || quietNow()) return /* 18차 12번: 아무도 없거나 조용한 시간엔 깜짝 손님도 쉼 */
  const doc = box.ownerDocument
  if (motionLevel() !== 'many' || document.hidden || box.querySelector('[data-guest]')) return
  const who = GUESTS[turn++ % GUESTS.length]
  const sky = who !== 'dino:26'
  const h = (o.h ?? 84) * (sky ? 1 : 2.4), w = Math.round(h * aspectOf(who))
  const el = doc.createElement('div')
  el.setAttribute('data-guest', who)
  el.style.cssText = `position:absolute;left:0;top:${o.top ?? '12%'};width:${w}px;height:${h}px;z-index:-1;pointer-events:none;transform:translateX(${-w}px)`
  const place = doc.createElement('span')
  place.style.cssText = 'display:block;position:relative;width:100%;height:100%'
  el.append(place)
  box.append(el)
  const a = ddActor(place, who, { noShadow: true, mouth: false, screen: 'guest' + turn })
  const W = box.clientWidth
  if (!a || typeof el.animate !== 'function') { a?.destroy(); el.remove(); return }
  let pass: Animation | null = null
  /* 카드 뒤에 있으므로 눌린 자리로 판단. 누르면 잠깐 멈춰서 인사하고 다시 감 */
  const hit = (e: PointerEvent) => {
    if (!pass || (e.target as HTMLElement).closest?.('button,[role=button],a,[data-actor-tap]')) return
    const r = el.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom || !a.tap()) return
    pass.pause()
    setTimeout(() => { pass?.play(); void a.play('pass') }, 1500)
  }
  box.addEventListener('pointerup', hit)
  /* 동작 그림을 받을 틈을 준 뒤 출발 */
  setTimeout(() => {
    void a.play('pass')
    pass = el.animate([{ transform: `translateX(${-w}px)` }, { transform: `translate(${W * 0.5}px, ${sky ? -14 : 0}px)` }, { transform: `translateX(${W + w}px)` }], { duration: 5600 })
    pass.onfinish = () => { box.removeEventListener('pointerup', hit); a.destroy(); el.remove() }
  }, 700)
}
/** 1분마다 (돌려준 함수를 부르면 그만) */
export function startGuests(box: () => HTMLElement | null, ok: () => boolean, o?: Parameters<typeof guestPass>[1]) {
  const t = setInterval(() => { const b = box(); if (b && ok()) guestPass(b, o) }, 60000)
  return () => clearInterval(t)
}
declare global { interface Window { ddGuest?: typeof guestPass } }
if (typeof window !== 'undefined' && has('actors')) window.ddGuest = guestPass
