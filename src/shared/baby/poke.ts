import { sfx } from '../sfx'

/* 17차 (2장 「어디를 눌러도 작은 반응」): 아기 방에서 빈 곳을 누르면 그 자리에 작은 별이 톡 — 목소리는 끊지 않음(말하는 중이면 소리 없이)
   버튼·캐릭터는 저마다 반응이 있으므로 빼고, 1단계 복사본(iframe) 화면도 같이 */
const SKIP = 'button,[role=button],a,input,select,[data-actor-tap],canvas,[data-nopoke],[onclick]'
let last = 0
function poke(doc: Document, x: number, y: number) {
  if (Date.now() - last < 180) return
  last = Date.now()
  const el = doc.createElement('i')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:${x - 34}px;top:${y - 34}px;width:68px;height:68px;border-radius:50%;pointer-events:none;z-index:90;background:radial-gradient(circle,rgba(255,232,140,.95) 0 22%,rgba(255,206,74,.55) 24% 44%,rgba(255,255,255,0) 70%)`
  doc.body.append(el)
  const a = el.animate?.([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 420, easing: 'ease-out' })
  if (a) a.onfinish = () => el.remove(); else setTimeout(() => el.remove(), 400)
  sfx.pop()
}
const seen = new WeakSet<Document>()
function watch(doc: Document | null) {
  if (!doc || seen.has(doc)) return
  seen.add(doc)
  doc.addEventListener('pointerdown', (e) => { if (!(e.target as Element | null)?.closest?.(SKIP)) poke(doc, e.clientX, e.clientY) }, { capture: true, passive: true })
}
export function installPoke() {
  watch(document)
  const hook = (f: HTMLIFrameElement) => { const on = () => { try { watch(f.contentDocument) } catch { /* 다른 출처 */ } }; f.addEventListener('load', on); on() }
  new MutationObserver((ms) => { for (const m of ms) for (const n of Array.from(m.addedNodes)) { if (n instanceof HTMLIFrameElement) hook(n); else if (n instanceof Element) n.querySelectorAll('iframe').forEach(hook) } }).observe(document.body, { childList: true, subtree: true })
}
