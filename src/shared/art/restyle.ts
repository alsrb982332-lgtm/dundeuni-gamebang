/* 19차 B 3단계 — 공통 그림체 변환 (두 방 · 모든 게임 · 1단계 복사본 iframe 까지)
   옛날 그림(단색 + 굵은 남색 테두리)을 화면에 붙는 순간 새 그림체 기준(design/ART_STYLE.md)에 맞춤:
   - 단색 채우기 → 3톤 세로 그라디언트(빛·기본·그림자) — 그 문서 안 숨은 <svg><defs> 에 색마다 하나
   - 남색(진한) 테두리 → 채운 색의 진한 톤 (채우기가 없는 선 — 입·눈썹·아이가 그린 선 — 은 그대로)
   한 번만 바꾸고(속성 data-rs), 나중에 fill 이 바뀌면(색칠 놀이 등) 다시 맞춤. 움직임 없음 → 렉 없음.
   제외: 새 그림(이미 url(#…) 그라디언트)·흰색·아주 진한 색(눈동자)·글자·data-raw 안(인쇄 활동지 등)·예전 그림 설정 */

const NS = 'http://www.w3.org/2000/svg'
const SHAPES = new Set(['path', 'ellipse', 'circle', 'rect', 'polygon'])

function parse(c: string | null): [number, number, number] | null {
  if (!c) return null
  c = c.trim().toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(c)) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  if (/^#[0-9a-f]{3}$/.test(c)) return [1, 2, 3].map((i) => parseInt(c![i] + c![i], 16)) as [number, number, number]
  return null
}
const hex = (v: number[]) => '#' + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')
const lum = ([r, g, b]: number[]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
const tone = (v: number[], k: number) => hex(v.map((x) => (k < 0 ? x * (1 + k) : x + (255 - x) * k)))

type DocState = { defs: SVGDefsElement; made: Set<string> }
const states = new WeakMap<Document, DocState>()
function stateOf(doc: Document): DocState | null {
  let s = states.get(doc)
  if (s && s.defs.isConnected) return s
  if (!doc.body) return null
  const svg = doc.createElementNS(NS, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('data-raw', '')
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none')
  const defs = doc.createElementNS(NS, 'defs')
  svg.appendChild(defs)
  doc.body.appendChild(svg)
  s = { defs, made: new Set() }
  states.set(doc, s)
  return s
}
function gradient(doc: Document, rgb: number[]) {
  const st = stateOf(doc)
  if (!st) return null
  const id = 'rs' + hex(rgb).slice(1)
  if (!st.made.has(id)) {
    st.made.add(id)
    const g = doc.createElementNS(NS, 'linearGradient')
    g.setAttribute('id', id); g.setAttribute('x1', '0'); g.setAttribute('y1', '0'); g.setAttribute('x2', '0'); g.setAttribute('y2', '1')
    for (const [o, c] of [['0', tone(rgb, 0.42)], ['.5', hex(rgb)], ['1', tone(rgb, -0.14)]]) {
      const s = doc.createElementNS(NS, 'stop'); s.setAttribute('offset', o); s.setAttribute('stop-color', c); g.appendChild(s)
    }
    st.defs.appendChild(g)
  }
  return `url(#${id})`
}

let enabled = true
export const setRestyle = (on: boolean) => { enabled = on }

function restyleEl(el: Element) {
  if (!SHAPES.has(el.localName) || el.closest('[data-raw]')) return
  const fillAttr = el.getAttribute('fill')
  const fill = parse(fillAttr)
  const strokeAttr = el.getAttribute('stroke')
  const stroke = parse(strokeAttr)
  /* 테두리 판정: 진한 남색·회색 계열만 (진한 빨강 입 선·새 그림 눈 색 #2A2740 은 그대로) */
  const inkStroke = !!stroke && lum(stroke) < 0.3 && stroke[2] >= stroke[0] - 8 && strokeAttr!.toLowerCase() !== '#2a2740'
  if (fill) {
    const L = lum(fill)
    const plain = L > 0.94 || L < 0.22 /* 흰색·눈동자 같은 진한 색은 그대로 */
    if (inkStroke && !plain) el.setAttribute('stroke', tone(fill, -0.45))
    else if (inkStroke && L > 0.94) el.setAttribute('stroke', '#B7AFC6') /* 흰 물체 테두리는 연한 회보라 */
    if (!plain) { const g = gradient(el.ownerDocument, fill); if (g) { el.setAttribute('data-rs-fill', fillAttr!); el.setAttribute('fill', g) } }
  }
  /* 채우기 없는 선(입·눈썹·아이가 그린 선)은 그대로 */
}

function walk(root: ParentNode) {
  if (!enabled) return
  if (root instanceof Element && SHAPES.has(root.localName)) restyleEl(root)
  root.querySelectorAll?.('svg path, svg ellipse, svg circle, svg rect, svg polygon').forEach(restyleEl)
}

const watched = new WeakSet<Document>()
/** 그 문서(게임방 또는 1단계 복사본 iframe)를 지켜보며 새로 붙는 SVG 를 새 그림체로 */
export function watchRestyle(doc: Document = document) {
  if (watched.has(doc) || typeof MutationObserver === 'undefined') return
  watched.add(doc)
  const start = () => {
    walk(doc.body)
    new MutationObserver((list) => {
      if (!enabled) return
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach((n) => { if (n.nodeType === 1) walk(n as Element) })
        else if (m.type === 'attributes' && m.attributeName === 'fill') {
          const el = m.target as Element, v = el.getAttribute('fill')
          if (v && !v.startsWith('url(')) restyleEl(el)
        }
      }
    }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['fill'] })
  }
  if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start, { once: true })
}
