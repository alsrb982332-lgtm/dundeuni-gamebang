/* 21차 5장: 화면 안에서 도는 자 — 가림·겹침·삐져나감 찾기 (check-cover.mjs 가 글자로 넣음)
   window.__probe() → ['무엇 ↔ 무엇 12px', …]   window.__pics() → 같은 그림·닮은 공룡
   일부러 그런 것은 ALLOW 에 까닭과 함께 */
window.__layout = (() => {
  const TOL = 2 /* 테두리·반올림 */, GAP = 6
  /* 예외: 놀이 규칙상 겹치거나 나가는 것 */
  const ALLOW = [
    [/^(🔒|⭐|✨|👑|✔|✅|👆|💗|🎁|오늘|새로|\d+)$/, '카드 모서리에 일부러 걸친 표시'],
  ]
  const allowed = (s) => ALLOW.some(([re]) => re.test(s))
  const styleHidden = (e) => { for (let n = e; n; n = n.parentElement) { const w = n.ownerDocument.defaultView, cs = w.getComputedStyle(n); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.06) return true } return false }
  const name = (e) => ((e.getAttribute && e.getAttribute('aria-label')) || e.textContent || e.alt || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 16)
  const docs = () => { const o = [[document, 0, 0]]; document.querySelectorAll('iframe').forEach((f) => { try { const r = f.getBoundingClientRect(); if (f.contentDocument && r.width > 50) o.push([f.contentDocument, r.left, r.top]) } catch { /* 다른 곳 */ } }); return o }
  const shift = (r, dx, dy) => ({ left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy })
  const cut = (a, b) => [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)]
  /** 스스로 넘치는 것을 자르거나 밀어 보는 칸 안이면 그 칸만큼만 보임 */
  const clipped = (e, r, dx, dy) => {
    let R = { ...r }
    for (let n = e.parentElement; n && n !== n.ownerDocument.body; n = n.parentElement) {
      const cs = n.ownerDocument.defaultView.getComputedStyle(n)
      if (/(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflowY)) { const p = shift(n.getBoundingClientRect(), dx, dy); R = { left: Math.max(R.left, p.left), top: Math.max(R.top, p.top), right: Math.min(R.right, p.right), bottom: Math.min(R.bottom, p.bottom) } }
      if (cs.position === 'fixed') break
    }
    return R
  }
  /** 옆으로 밀어 보는 줄(글자 고르기 줄) */
  const sideways = (e) => { for (let n = e.parentElement; n; n = n.parentElement) if (/(auto|scroll)/.test(n.ownerDocument.defaultView.getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 4) return true; return false }
  const scrolls = (e) => { for (let n = e.parentElement; n; n = n.parentElement) { const cs = n.ownerDocument.defaultView.getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (n.scrollHeight > n.clientHeight + 4 || n.scrollWidth > n.clientWidth + 4)) return true } return false }
  /** 그림 상자 안에서 실제로 그려진 자리 (object-fit: contain) */
  const picBox = (e, r) => {
    const nw = e.naturalWidth, nh = e.naturalHeight
    if (!nw || !nh) return r
    const cs = e.ownerDocument.defaultView.getComputedStyle(e)
    if (cs.objectFit !== 'contain') return r
    const w = r.right - r.left, h = r.bottom - r.top, k = Math.min(w / nw, h / nh), pos = cs.objectPosition.split(' ')
    const fx = (parseFloat(pos[0]) || 0) / 100, fy = (parseFloat(pos[1]) || 0) / 100
    return { left: r.left + (w - nw * k) * fx, right: r.left + (w - nw * k) * fx + nw * k, top: r.top + (h - nh * k) * fy, bottom: r.top + (h - nh * k) * fy + nh * k }
  }
  /** 글자·그림 하나하나 (카드 안 속알맹이) */
  const leaves = (root, dx, dy) => {
    const out = [], doc = root.ownerDocument ?? root
    root.querySelectorAll('img,svg,canvas').forEach((e) => {
      if (e.parentElement.closest('svg')) return
      const r = e.getBoundingClientRect()
      out.push({ e, kind: 'pic', r: shift(picBox(e, r), dx, dy), raw: r })
    })
    const w = doc.createTreeWalker(root, 4)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.data.trim() || n.parentElement.closest('svg,script,style')) continue
      const g = doc.createRange(); g.selectNodeContents(n)
      const l = [...g.getClientRects()].filter((r) => r.width > 1)
      if (!l.length) continue
      const fs = parseFloat(doc.defaultView.getComputedStyle(n.parentElement).fontSize)
      /* 글자 줄 상자는 실제 글자보다 큼 → 글자 크기만큼만 */
      const top = Math.min(...l.map((r) => r.top)), bottom = Math.max(...l.map((r) => r.bottom)), pad = Math.max(0, (l[0].height - fs) / 2)
      out.push({ e: n.parentElement, kind: 'txt', txt: n.data.trim(), fs, r: shift({ left: Math.min(...l.map((r) => r.left)), right: Math.max(...l.map((r) => r.right)), top: top + pad, bottom: bottom - pad }, dx, dy) })
    }
    return out
  }
  function probe() {
    const W = innerWidth, H = innerHeight, out = []
    const say = (s) => out.push(s)
    for (const [doc, dx, dy] of docs()) {
      const legacy = doc !== document
      const cards = [...doc.querySelectorAll('button,[role=button],[data-opt],a.big-btn')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && !styleHidden(e) })
        .map((e) => ({ e, r: shift(e.getBoundingClientRect(), dx, dy) })).filter((c) => c.r.right - c.r.left < W * 0.97 || c.r.bottom - c.r.top < H * 0.6)
      /* 큰 창(팝업)이 떠 있으면 창 안만 (뒤 화면을 덮는 것은 잘못이 아님) */
      const dialog = doc.querySelector('[role=dialog]')
      const list = (dialog && !styleHidden(dialog) ? cards.filter((c) => dialog.contains(c.e)) : cards).filter((c) => !c.e.hasAttribute('data-probe-skip') && !c.e.closest('[data-probe-skip]'))
      for (const c of list) {
        const inner = leaves(c.e, dx, dy).filter((x) => !styleHidden(x.e) && !x.e.closest('[data-probe-skip]') && !allowed(x.txt ?? ''))
        for (const x of inner) {
          const cs = x.e.ownerDocument.defaultView.getComputedStyle(x.e)
          if (x.kind === 'pic' && (x.raw.width < 4 || x.raw.height < 4)) { say(`크기 0 그림 ↔ ${name(c.e)}`); continue }
          if (x.kind === 'pic' && x.e.tagName === 'IMG' && x.e.complete && !x.e.naturalWidth) { say(`안 뜬 그림 ↔ ${name(c.e)} (${(x.e.getAttribute('src') || '').slice(-30)})`); continue }
          /* ① 자기 카드 밖 */
          const v = clipped(x.e, x.r, dx, dy), o = Math.round(Math.max(c.r.left - v.left, v.right - c.r.right, c.r.top - v.top, v.bottom - c.r.bottom))
          if (o > TOL && v.right > v.left && cs.position !== 'absolute') say(`카드 밖 ${o}px ↔ ${name(c.e)} 의 ${x.kind === 'pic' ? '그림' : '글자 ' + x.txt.slice(0, 10)}`)
        }
        /* ③ 카드 안 그림과 글자 */
        const pics = inner.filter((x) => x.kind === 'pic'), txts = inner.filter((x) => x.kind === 'txt')
        for (const t of txts) for (const p of pics) { if (p.e.closest('[class*="badge"],[class*="Badge"]')) continue; const [ox, oy] = cut(t.r, p.r); if (ox > GAP && oy > GAP) say(`카드 안 겹침 ${Math.round(Math.min(ox, oy))}px ↔ ${name(c.e)} 의 「${t.txt.slice(0, 10)}」와 그림`) }
        for (let i = 0; i < txts.length; i++) for (let j = i + 1; j < txts.length; j++) { const [ox, oy] = cut(txts[i].r, txts[j].r); if (ox > GAP && oy > GAP) say(`글자끼리 겹침 ↔ ${txts[i].txt.slice(0, 10)} · ${txts[j].txt.slice(0, 10)}`) }
        /* ④ 화면 밖 (아래로 밀어 보는 화면은 옆으로만) */
        const s = scrolls(c.e), sx = sideways(c.e), off = Math.round(Math.max(sx ? 0 : -c.r.left, sx ? 0 : c.r.right - W, s ? 0 : c.r.bottom - H, s ? 0 : -c.r.top))
        if (off > 3) say(`화면 밖 ${off}px ↔ ${name(c.e)}`)
        /* 아이가 누르는 것·읽는 글자 크기 (알림만 — SMALL) */
      }
      /* ② 카드끼리 */
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j]
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue
        const [ox, oy] = cut(clipped(a.e, a.r, dx, dy), clipped(b.e, b.r, dx, dy))
        if (ox > GAP && oy > GAP) say(`카드끼리 겹침 ${Math.round(Math.min(ox, oy))}px ↔ ${name(a.e)} · ${name(b.e)}`)
      }
      /* 카드 밖에 뜬 글자(문장·「다음」 안내)가 카드를 덮나 */
      const inCard = (e) => e.closest('button,[role=button],[data-opt],a.big-btn,[data-probe-skip],[role=dialog]')
      if (!dialog || styleHidden(dialog)) for (const t of leaves(doc.body, dx, dy)) {
        if (t.kind !== 'txt' || t.fs < 16 || inCard(t.e) || styleHidden(t.e)) continue
        const v = clipped(t.e, t.r, dx, dy)
        for (const c of list) { const [ox, oy] = cut(v, clipped(c.e, c.r, dx, dy)); if (ox > GAP && oy > GAP && !t.e.contains(c.e)) say(`글자가 카드 위 ${Math.round(Math.min(ox, oy))}px ↔ 「${t.txt.slice(0, 12)}」 · ${name(c.e)}`) }
      }
      if (legacy) for (const c of list) for (const s of document.querySelectorAll('[aria-label="게임방으로"]')) { const r = s.getBoundingClientRect(), [ox, oy] = cut(r, clipped(c.e, c.r, dx, dy)); if (ox > GAP && oy > GAP) say(`집 버튼 ↔ ${name(c.e)}`) }
    }
    return [...new Set(out)]
  }
  /** 너무 작은 것: 누르는 것 96px, 글자 24px (부모용·집·뒤로 제외) */
  function small() {
    const out = []
    for (const [doc] of docs()) doc.querySelectorAll('button,[role=button],[data-opt]').forEach((e) => {
      const t = name(e), w = e.offsetWidth, h = e.offsetHeight
      if (w < 8 || styleHidden(e) || /게임방|뒤로|부모|어른|설정|그만|놀이터로|지도로|듣기/.test(t) || e.hasAttribute('data-parent')) return
      if (Math.min(w, h) < 95) out.push(`작은 단추 ${w}×${h} ↔ ${t} <${String(e.className).slice(0, 40)}>`)
      for (const x of leaves(e, 0, 0)) if (x.kind === 'txt' && x.fs < 23.5 && !/^[^가-힣A-Za-z0-9]+$/.test(x.txt) && !styleHidden(x.e)) out.push(`작은 글자 ${Math.round(x.fs)}px ↔ ${x.txt.slice(0, 12)} <${String(x.e.className).slice(0, 40)}>`)
    })
    return [...new Set(out)]
  }
  /** 카드마다 (이름, 그림) — check:pics */
  const picKey = (e) => e.tagName === 'IMG' ? (e.currentSrc || e.src).split('/').slice(-3).join('/') : e.tagName === 'svg' ? 'svg' + e.innerHTML.replace(/[a-z]?r?[0-9a-z]*[«»:_][0-9a-z«»:_]*/gi, '').slice(0, 4000) : ''
  function pics() {
    const cards = [], out = []
    for (const [doc] of docs()) doc.querySelectorAll('button,[role=button],[data-opt]').forEach((e) => {
      if (styleHidden(e) || e.offsetWidth < 60 || /게임방으로|놀이터로|지도로|뒤로/.test(name(e)) || e.closest('[data-same-pic]')) return
      const im = [...e.querySelectorAll('img')].filter((x) => x.getBoundingClientRect().width > 24 && !x.closest('[class*="badge"]')).map(picKey)
      const nm = (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ')
      if (im.length) cards.push({ nm, im: im.join('+'), dino: im.map((s) => /dino\/(\d{3})/.exec(s)?.[1]).filter(Boolean).map(Number), opt: e.hasAttribute('data-opt') || e.classList.contains('choice') })
    })
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) if (cards[i].im === cards[j].im && cards[i].nm !== cards[j].nm && cards[i].nm && cards[j].nm) out.push(`같은 그림 ↔ ${cards[i].nm.slice(0, 14)} · ${cards[j].nm.slice(0, 14)} (${cards[i].im.slice(-24)})`)
    const G = window.ddDinoGroup, ds = cards.flatMap((c) => [...new Set(c.dino)])
    if (G) { const seen = {}; for (const d of new Set(ds)) { const g = G(d); if (seen[g]) out.push(`닮은 공룡 ↔ ${seen[g]} · ${d}`); seen[g] = d } }
    return [...new Set(out)]
  }
  /** 공룡 그림이 있는 카드의 (이름, 공룡 번호) — 이름과 그림이 다른지 봄 */
  function dinos() {
    const out = []
    for (const [doc] of docs()) doc.querySelectorAll('button,[role=button],[data-opt]').forEach((e) => {
      if (styleHidden(e)) return
      const no = [...e.querySelectorAll('img')].map((x) => /dino\/(\d{3})/.exec(x.currentSrc || x.src)?.[1]).filter(Boolean).map(Number)
      if (no.length) out.push([(e.getAttribute('aria-label') || '') + ' ' + (e.innerText || ''), [...new Set(no)]])
    })
    return out
  }
  return { probe, small, pics, dinos }
})()
1
