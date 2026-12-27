/* 14차 E-3: 형 방 — 글자 이모지 대신 Fluent Emoji 3D 그림 (마이크로소프트, MIT — public/art/fluent/LICENSE.txt)
   - 그림 목록: public/art/fluent/index.json (scripts/copy-fluent.mjs 가 앱에 쓰는 이모지만 복사해 만듦)
   - 화면(게임방 + 1단계 복사본 iframe)에 붙는 글자를 살펴, 「이모지만 있는 글자」와 「글자 앞머리의 이모지」를 그림으로 바꿈
     · React 가 가진 글자 마디는 지우지 않고 비워 둔 채 바로 앞에 그림을 끼움 (React 가 나중에 글자를 바꾸면 다시 바꿈 — 화면이 깨지지 않게)
     · SVG 안 글자·입력 칸은 건드리지 않음
   - 그림은 글자 크기를 따라감 (1.2em, 200px 넘지 않게). 누르기는 그 아래 버튼이 받음 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const DIR = BASE + 'art/fluent/'
let index: Record<string, string> | null = null
let loading: Promise<void> | null = null
export function loadPics() {
  return (loading ??= fetch(DIR + 'index.json').then((r) => (r.ok ? r.json() : {})).then((j) => { index = j as Record<string, string> }).catch(() => { index = {} }))
}
/* 21차 2-1: 공룡은 이모지로 그리지 않음 — 🦖 = 티라노 점토, 🦕 = 목 긴 브라키오 점토. 다른 점토 그림은 이름표로: dino:98 · who:maeumi */
const CLAY_DIR = BASE + 'art/clay/'
const CLAY_EMOJI: Record<string, string> = { '🦖': 'dino:50', '🦕': 'dino:26' }
export function clayPic(e: string): string | null {
  const m = /^(dino|who):(\w+)$/.exec(CLAY_EMOJI[e.replace(/\uFE0F/g, '')] ?? e)
  return !m ? null : m[1] === 'dino' ? `${CLAY_DIR}dino/${m[2].padStart(3, '0')}.webp` : `${CLAY_DIR}friends/${m[2]}-stand.webp`
}
export const keyOf = (s: string) => [...s].map((c) => c.codePointAt(0)!.toString(16)).filter((h) => h !== 'fe0f').join('-')
/** 이모지 → 그림 주소 (없으면 null) */
export function picURL(e: string): string | null {
  const c = clayPic(e)
  if (c) return c
  if (!index) return null
  const k = keyOf(e)
  const f = index[k] ?? (k.includes('-') ? index[k.split('-')[0]] : undefined)
  return f ? DIR + f : null
}
export const EMOJI_RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*|[0-9#*]\uFE0F?\u20E3|(?:dino:\d{1,3}|who:[a-z]+)/gu
const HAS = /\p{Extended_Pictographic}|dino:\d|who:[a-z]/u
const LEAD = /^\s*((?:(?:(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*|dino:\d{1,3}|who:[a-z]+)\s*)+)/u

const made = new WeakMap<Text, HTMLImageElement[]>()
const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|TITLE|NOSCRIPT|CANVAS)$/

function imgFor(doc: Document, e: string, url: string) {
  const im = doc.createElement('img')
  im.src = url
  im.alt = e
  im.draggable = false
  im.decoding = 'async'
  im.className = 'dd-pic'
  im.setAttribute('aria-hidden', 'true')
  im.style.cssText = 'width:1.2em;height:1.2em;max-width:200px;max-height:200px;vertical-align:-.22em;display:inline-block;pointer-events:none;object-fit:contain'
  return im
}
function clear(t: Text) {
  const old = made.get(t)
  if (old) for (const im of old) im.remove()
  made.delete(t)
}
function doText(t: Text) {
  const p = t.parentElement
  if (!p || SKIP.test(p.tagName) || p.closest('svg,[contenteditable],[data-raw-emoji]')) return
  const s = t.data
  if (!HAS.test(s)) return
  /* 1단계 복사본(iframe — React 가 없는 화면)은 글자 가운데 이모지도 모두 그림으로 (글자 마디를 나눠도 안전) */
  if (t.ownerDocument !== document) {
    const doc = t.ownerDocument
    const frag = doc.createDocumentFragment()
    let last = 0
    let any = false
    for (const mm of s.matchAll(EMOJI_RE)) {
      const u = picURL(mm[0])
      if (!u) continue
      any = true
      if (mm.index! > last) frag.appendChild(doc.createTextNode(s.slice(last, mm.index)))
      frag.appendChild(imgFor(doc, mm[0], u))
      last = mm.index! + mm[0].length
    }
    if (!any) return
    if (last < s.length) frag.appendChild(doc.createTextNode(s.slice(last)))
    t.replaceWith(frag)
    return
  }
  const m = s.match(LEAD)
  if (!m) return
  const lead = m[1]
  const emojis = lead.match(EMOJI_RE) ?? []
  const urls = emojis.map((e) => picURL(e))
  if (!emojis.length || urls.some((u) => !u)) return /* 그림이 없는 것이 섞이면 그대로 둠 */
  clear(t)
  const doc = t.ownerDocument
  const ims = emojis.map((e, i) => imgFor(doc, e, urls[i]!))
  for (const im of ims) p.insertBefore(im, t)
  made.set(t, ims)
  const rest = s.slice(m[0].length)
  const v = rest ? (/\s$/.test(m[0]) ? '\u00a0' : '') + rest : ''
  mine.set(t, v)
  t.data = v
}
const mine = new WeakMap<Text, string>()
function scan(root: Node) {
  if (root.nodeType === 3) return doText(root as Text)
  if (root.nodeType !== 1 && root.nodeType !== 11) return
  const el = root as Element
  if (el.nodeType === 1 && (SKIP.test(el.tagName) || el.closest?.('svg'))) return
  if (!HAS.test(el.textContent ?? '')) return
  const doc = el.ownerDocument ?? (root as Document)
  const w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const list: Text[] = []
  for (let n = w.nextNode(); n; n = w.nextNode()) if (HAS.test((n as Text).data)) list.push(n as Text)
  for (const t of list) doText(t)
}

const watched = new WeakSet<Document>()
export function watchPics(doc: Document) {
  if (watched.has(doc) || !doc.body) return
  watched.add(doc)
  const go = () => {
    scan(doc.body)
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') { const t = m.target as Text; if (mine.get(t) === t.data) continue; if (made.has(t) || HAS.test(t.data)) { clear(t); doText(t) } continue }
        for (const n of Array.from(m.removedNodes)) if (n.nodeType === 3) clear(n as Text)
        for (const n of Array.from(m.addedNodes)) if (!(n instanceof HTMLImageElement && n.classList.contains('dd-pic'))) scan(n)
      }
    }).observe(doc.body, { childList: true, subtree: true, characterData: true })
  }
  void loadPics().then(go)
}
/** 게임방 + 1단계 복사본(iframe)이 열릴 때마다 */
export function installPics() {
  if (typeof document === 'undefined') return
  watchPics(document)
  const hook = (f: HTMLIFrameElement) => {
    const on = () => { try { if (f.contentDocument) watchPics(f.contentDocument) } catch { /* 다른 출처 */ } }
    f.addEventListener('load', on)
    on()
  }
  for (const f of Array.from(document.querySelectorAll('iframe'))) hook(f)
  new MutationObserver((ms) => { for (const m of ms) for (const n of Array.from(m.addedNodes)) { if (n instanceof HTMLIFrameElement) hook(n); else if (n instanceof Element) n.querySelectorAll('iframe').forEach(hook) } })
    .observe(document.body, { childList: true, subtree: true })
}

/* 18차 11번: 따라 쓰기 복사본·쓰기 미션이 낱말 그림 주소를 물을 때 */
if (typeof window !== 'undefined') (window as unknown as { ddPicURL?: (e: string) => string | null }).ddPicURL = picURL
