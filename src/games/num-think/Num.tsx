import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { QuizRun, type Buddy, type Q } from '../../shared/learn/Quiz'
import { areaStage, learnState, mastered } from '../../shared/learn/engine'
import { say, sayText, speakParts } from '../../shared/useVoice'
import { shuffle } from '../../shared/storage'
import D from './data.json'
import { dinoURL } from '../../shared/art/clay'
import { apart } from '../../shared/art/dinoGroups'
import { T } from './lines'
import { BusArt, RIDERS } from './BusArt'
import css from './numthink.module.css'

/* 13번 C 수 놀이 5개 — 셈은 늘 물건 → 점·블록 → 숫자 순서로 보여 줌 (한 판 앞쪽 문제는 보기가 물건, 가운데는 점, 뒤쪽은 숫자)
   같은 문제가 한 판에 두 번 나오지 않음 (문제 이름표로 거름) */

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
type Mode = 'obj' | 'dots' | 'num'
const modeAt = (i: number, n: number): Mode => (i < Math.ceil(n / 3) ? 'obj' : i < Math.ceil((2 * n) / 3) ? 'dots' : 'num')

/** 점 (5 이하는 주사위 모양, 6~10 은 열 칸 틀) */
export function Dots({ n, size = 1, frame = false }: { n: number; size?: number; frame?: boolean }) {
  if (n <= 6 && n > 0 && !frame) {
    const P: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] }
    return <svg viewBox="0 0 90 90" className={css.dots} style={{ width: 90 * size }} aria-label={n + '개'}><rect x="2" y="2" width="86" height="86" rx="16" fill="#fff" stroke="#E2D7C3" strokeWidth="3" />{P[n].map(([x, y], k) => <circle key={k} cx={17 + x * 28} cy={17 + y * 28} r="10" fill="#F28B82" />)}</svg>
  }
  return <svg viewBox="0 0 150 64" className={css.dots} style={{ width: 150 * size }} aria-label={n + '개'}><rect x="2" y="2" width="146" height="60" rx="10" fill="#fff" stroke="#E2D7C3" strokeWidth="3" />{Array.from({ length: 10 }, (_, k) => <g key={k}><rect x={6 + (k % 5) * 28} y={6 + Math.floor(k / 5) * 28} width="26" height="26" rx="5" fill="none" stroke="#EDE5D6" strokeWidth="2" />{k < n && <circle cx={19 + (k % 5) * 28} cy={19 + Math.floor(k / 5) * 28} r="9" fill="#6FA8E0" />}</g>)}</svg>
}
const Objs = ({ n, e }: { n: number; e: string }) => <span className={css.objs} aria-label={n + '개'}>{Array.from({ length: n }, (_, k) => <i key={k}>{e}</i>)}</span>
function numOpt(n: number, mode: Mode, e = '🍪', frame = false) {
  const pic: ReactNode = mode === 'obj' ? <Objs n={n} e={e} /> : mode === 'dots' ? <Dots n={n} size={0.9} frame={frame} /> : <span className={css.numeral}>{n}</span>
  /* 33번 2-3: 숫자를 크게(72px 이상), 그림은 그 위에 작게 */
  return { id: String(n), pic: mode === 'num' ? pic : <span className={css.numBox}>{pic}<b>{n}</b></span> }
}
const nameN = (id: string) => T.n(+id).replace(/!$/, '')
/** 19차 3-3: 한 문제의 보기는 한 가지 그림 — 점 보기에 6 넘는 수가 있으면 모두 열 칸 그림으로 */
const numOpts = (xs: number[], mode: Mode, e = '🍪') => { const f = xs.some((x) => x > 6); return xs.map((x) => numOpt(x, mode, e, f)) }
/* 18차 9번: 보기 4개 (가까운 수에서 — 범위 끝이면 ±3 까지) */
const near = (ans: number, lo: number, hi: number) => {
  const c = [ans - 1, ans + 1, ans - 2, ans + 2, ans - 3, ans + 3].filter((x) => x >= lo && x <= hi)
  const pick = [...shuffle(c.slice(0, 4)), ...c.slice(4)].slice(0, 3)
  return shuffle([ans, ...pick])
}
function uniq<T>(make: () => [string, T], n: number) { const seen = new Set<string>(); const out: T[] = []; for (let t = 0; t < 200 && out.length < n; t++) { const [k, v] = make(); if (!seen.has(k)) { seen.add(k); out.push(v) } } return out }

/** 잠깐 보여 주고 덮는 점 (세지 않고 알아보기) */
function Flash({ n }: { n: number }) {
  const [hide, setHide] = useState(false)
  useEffect(() => { const t = setTimeout(() => setHide(true), 1600); return () => clearTimeout(t) }, [])
  return <span className={css.flash}>{hide ? <span className={css.cover}>?</span> : <Dots n={n} size={1.6} />}</span>
}

/** 15차 E: 놀이마다 같이 푸는 친구 (하나 더 = 곰이 과자를 냠냠 …) */
const BUDDY: Record<string, Buddy> = { 'nt-more': { who: 'bear', right: 'eat', wrong: 'no' }, 'nt-bus': { who: 'rabbit', right: 'cheer' }, 'nt-ord': { who: 'bear', right: 'cheer' }, 'nt-story': { who: 'chick', right: 'laugh' }, 'nt-measure': { who: 'monster', right: 'cheer' } }
function Wrap({ title, make, game }: { title: string; make: () => Q[]; game: string }) {
  const [k, setK] = useState(0)
  const qs = useMemo(make, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  return <QuizRun key={k} qs={qs} game={game} buddy={BUDDY[game]} scene={/bridge/.test(game) ? 'river' : 'field'} onExit={() => window.dispatchEvent(new CustomEvent('nt:back'))} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>{title}</span>} />
}

/* ---------- 하나 더 하나 덜 (+ 한눈에 알아보기) ---------- */
/** 19차 3-3: 접시 과자 — 「하나 먹기」는 든든이가 마지막 과자를 정말 먹고(냠!), 「하나 더」는 과자가 하나 날아와 놓임. 식(3 － 1 = 2)은 답 뒤에 */
function Plate({ n, more }: { n: number; more: boolean }) {
  const [step, setStep] = useState(0)
  useEffect(() => { const t = setTimeout(() => setStep(1), 900); return () => clearTimeout(t) }, [])
  const total = more ? n + 1 : n
  return <span className={css.plate + ' ' + (more ? css.pMore : css.pLess) + (step ? ' ' + css.pGo : '')}>
    <span className={css.objs} aria-label={(more && !step ? n : !more && step ? n - 1 : total) + '개'}>{Array.from({ length: total }, (_, k) => <i key={k} className={k === total - 1 ? css.mover : undefined}>🍪</i>)}</span>
    {!more && <em className={css.yum} aria-hidden="true">냠!</em>}
    <b className={css.eq}>{n} {more ? '＋' : '－'} 1 = {more ? n + 1 : n - 1}</b>
  </span>
}
export function MoreLess() {
  return <Wrap title="🍪 하나 더 하나 덜" game="nt-more" make={() => {
    const st = areaStage('num'), hi = st <= 1 ? 5 : 10, N = 6
    const kinds = ['flash', 'more', 'less', 'flash', 'more', 'less']
    return uniq(() => {
      const kind = kinds[rnd(0, kinds.length - 1)]
      const n = kind === 'more' ? rnd(1, hi - 1) : kind === 'less' ? rnd(2, hi) : rnd(1, st <= 1 ? 5 : st === 2 ? 6 : 10)
      return [kind + n, { kind, n }]
    }, N).map(({ kind, n }, i): Q => {
      const ans = kind === 'more' ? n + 1 : kind === 'less' ? n - 1 : n
      const mode = modeAt(i, N)
      if (kind === 'flash') return { skill: 'num.subitize', item: 'flash' + n, top: <Flash key={'f' + i} n={n} />, ask: () => say(i === 0 ? 'nt_look' : 'nt_howmany'), nameOf: nameN, opts: numOpts(near(ans, 1, 10), mode), ans: String(ans), after: () => sayText(T.n(ans)) }
      return { skill: 'num.more1', item: kind + n, top: <Plate key={'p' + i} n={n} more={kind === 'more'} />, ask: () => sayText(kind === 'more' ? T.more(n) : T.less(n)), nameOf: nameN, opts: numOpts(near(ans, 0, 10), mode), ans: String(ans), after: () => { document.querySelector('.' + css.plate)?.classList.add(css.eqOn); return sayText(T.n(ans)) } }
    })
  }} />
}

/* ---------- 열 칸 버스 (빈자리 = 10 만들기 / 5 가르기) — 18차 1번: 옆에서 본 진짜 버스(BusArt) ---------- */
export function Bus() {
  return <Wrap title="🚌 열 칸 버스" game="nt-bus" make={() => {
    const st = areaStage('num'), seats = st <= 2 ? 5 : 10, N = 6
    return uniq(() => { const count = Math.random() < 0.35; const n = rnd(1, seats - 1); return [(count ? 'c' : 'e') + n, { count, n }] }, N).map(({ count, n }, i): Q => {
      const ans = count ? n : seats - n
      const riders = shuffle(RIDERS).slice(0, n)
      return {
        skill: count ? 'num.count10' : seats === 5 ? 'num.split' : 'num.make10', item: `bus${seats}${count ? 'c' : 'e'}${n}`,
        top: /* 33번: 문제마다 새 버스 (key 가 없으면 「출발」 표시가 남아 둘째 문제부터 버스가 안 보였음) */ <BusArt key={'b' + i} seats={seats as 5 | 10} riders={riders} />,
        ask: () => (count ? say('nt_bus_count') : sayText(T.bus(seats, n))), nameOf: nameN, opts: numOpts(near(ans, 0, seats), modeAt(i, N), '💺'), ans: String(ans),
        after: () => sayText(T.n(ans)).then(() => { document.querySelector('.' + css.busArt)?.classList.add(css.go); return sayText(T.vroom) }),
      }
    })
  }} />
}

/* ---------- 몇 번째 줄 ----------
   18차 8번: 예전 줄 그림(LINE)이 「초록 동물」 이모지 모음(🐊 악어 · 🦎 · 🐢 · 🐸 개구리 · 🐉)이라 「공룡」을 물어도 다른 동물이 섞여 나옴
   → 줄에 선 것은 모두 점토 공룡 (땅에 사는 공룡 중 서로 다르게 생긴 15마리 — 바다 파충류·익룡은 뺌), 모두 앞(깃발 쪽)을 봄.
   맞히면 앞에서부터 「하나, 둘, 셋! 셋째!」 하며 차례로 통통 */
export const ORD_DINOS = [14, 20, 23, 26, 50, 56, 57, 67, 71, 80, 82, 85, 101, 102, 103]
function hopRow(upto: number, back: boolean) {
  const els = [...document.querySelectorAll<HTMLElement>('[data-opt]')]
  const order = back ? els.slice().reverse() : els
  order.slice(0, upto).forEach((el, k) => setTimeout(() => { el.classList.remove(css.hop); void el.offsetWidth; el.classList.add(css.hop) }, k * 420))
}
export function Ordinal() {
  return <Wrap title="🚩 몇 번째 줄" game="nt-ord" make={() => {
    const st = areaStage('num'), L = st <= 2 ? 4 : 5 /* 19차 3-3: 처음엔 4마리, 크게 */
    return uniq(() => { const back = st >= 3 ? Math.random() < 0.3 : false; const k = rnd(1, back ? Math.min(3, L) : L); return [(back ? 'b' : 'f') + k, { back, k }] }, Math.min(6, L + 2)).map(({ back, k }): Q => {
      const row = apart(shuffle(ORD_DINOS), L)
      const idx = back ? L - k : k - 1
      return { skill: 'num.ordinal', item: (back ? 'b' : 'f') + k, cols: L, row: true, box: css.ordBox, hero: null,
        ask: () => sayText(T.ord(k, back)), opts: row.map((no, x) => ({ id: String(x), pic: <img className={css.ordDino} src={dinoURL(no)} alt="" />, label: '' })), ans: String(idx),
        hint: () => sayText(T.ordHint(back)),
        after: () => { hopRow(k, back); return sayText(T.ordCount(k, back)) } }
    })
  }} />
}

/* ---------- 이야기 셈 (직접 옮겨 보고 → 답 → 식은 답 뒤에) ---------- */
/** 19차 3-3: 두 무리는 같은 높이. 「더 줬어」면 친구 쪽 무리가 옆에서 들어오고, 「먹었어」면 그만큼 흐려짐. 맞히면 하나로 합쳐짐 */
function StoryPics({ a, c, sub, e }: { a: number; c: number; sub: boolean; e: string }) {
  const [go, setGo] = useState(false)
  useEffect(() => { const t = setTimeout(() => setGo(true), 1800); return () => clearTimeout(t) }, [])
  return <span className={css.story + (go ? ' ' + css.sGo : '') + (sub ? ' ' + css.sSub : '')}>
    <Objs n={a} e={e} /><b>{sub ? '－' : '＋'}</b><span className={css.sB}><Objs n={c} e={e} /></span>
  </span>
}
export function Story() {
  return <Wrap title="🍎 이야기 셈" game="nt-story" make={() => {
    const st = areaStage('num'), hi = st <= 2 ? 5 : 10, N = 5
    /* 19차 4-3: 구몬 순서처럼 +1 → +2 → +3 → 섞기. 「하나 더」를 해낸 뒤에 늘어남 (맞힌 이야기 셈 수로) */
    const okAdd = learnState.get().skills['num.add10']?.ok ?? 0
    const cap = !mastered('num.more1') || okAdd < 5 ? 1 : okAdd < 10 ? 2 : okAdd < 15 ? 3 : 9
    return uniq(() => {
      const sub = st >= 4 && cap >= 9 && Math.random() < 0.5
      const a = sub ? rnd(2, hi) : rnd(1, hi - Math.min(cap, hi - 1)), c = sub ? rnd(1, a - 1) : cap >= 9 ? rnd(1, hi - a) : Math.min(cap, hi - a)
      return [(sub ? 's' : 'a') + a + '.' + c, { sub, a, c }]
    }, N).map(({ sub, a, c }, i): Q => {
      const th = D.things[rnd(0, D.things.length - 1)], giver = D.givers[rnd(0, D.givers.length - 1)]
      const ans = sub ? a - c : a + c
      const fly = th.w === '풍선'
      const parts: [string, string][] = sub ? [[T.have(th.w, a), 'ko-KR'], [T.eat(c, fly), 'ko-KR'], [T.left, 'ko-KR']] : [[T.have(th.w, a), 'ko-KR'], [T.give(giver, c), 'ko-KR'], [T.all, 'ko-KR']]
      return {
        skill: sub ? 'num.sub10' : 'num.add10', item: (sub ? 's' : 'a') + a + '.' + c,
        top: <StoryPics key={'s' + i} a={a} c={c} sub={sub} e={th.e} />,
        ask: () => speakParts(parts, 'num-think'), lines: () => parts.map((p) => p[0]), short: () => sayText(sub ? T.left : T.all), nameOf: nameN, opts: numOpts(near(ans, 0, 10), modeAt(i, N), th.e), ans: String(ans),
        after: () => { document.querySelector('.' + css.story)?.classList.add(css.merged); return sayText(sub ? T.subEq(a, c, ans) : T.addEq(a, c, ans)) },
      }
    })
  }} />
}

/* ---------- 재어 보기 (무게·길이·높이·물) ---------- */
const COLORS = ['#F28B82', '#6FA8E0', '#7CC47F', '#F2B84B']
/** 19차 3-3: 길이 = 같은 출발선(왼쪽 점선)에 선 연필 — 막대가 점처럼 작아 보이지 않게 크게 */
const Bar = ({ len, c }: { len: number; c: string }) => { const L = 12 + len * 18, tip = Math.min(26, L - 34); return <svg viewBox="0 0 200 44" className={css.bar} aria-label={len + '칸 연필'}>
  <path d="M6 2 V42" stroke="#B9AE9A" strokeWidth="2.5" strokeDasharray="4 4" />
  <rect x="8" y="9" width="14" height="26" rx="5" fill="#F7A8B8" stroke="#3B3651" strokeWidth="2.5" />
  <rect x="20" y="9" width="6" height="26" fill="#C9CBD6" stroke="#3B3651" strokeWidth="2" />
  <rect x="26" y="9" width={Math.max(8, L - tip - 26)} height="26" fill={c} stroke="#3B3651" strokeWidth="2.5" />
  <rect x="26" y="12" width={Math.max(8, L - tip - 26)} height="6" fill="#fff" opacity=".35" />
  <path d={`M${L - tip} 9 L${L} 22 L${L - tip} 35 Z`} fill="#F3D9B1" stroke="#3B3651" strokeWidth="2.5" strokeLinejoin="round" />
  <path d={`M${L - 8} 18.3 L${L} 22 L${L - 8} 25.7 Z`} fill="#3B3651" />
</svg> }
const Tower = ({ h, c }: { h: number; c: string }) => <svg viewBox="0 0 60 200" className={css.tower}>{Array.from({ length: h }, (_, k) => <rect key={k} x="8" y={190 - (k + 1) * 20} width="44" height="18" rx="4" fill={c} stroke="#3B3651" strokeWidth="2.5" />)}</svg>
const Cup = ({ lv }: { lv: number }) => { const y = 100 - lv * 8.5, dx = (8 * (y - 10)) / 90; return <svg viewBox="0 0 80 110" className={css.cup}><path d="M10 10 L18 100 H62 L70 10 Z" fill="#F4FBFF" /><path d={`M${10 + dx} ${y} L18 100 H62 L${70 - dx} ${y} Z`} fill="#8FD0F2" /><path d="M10 10 L18 100 H62 L70 10 Z" fill="none" stroke="#3B3651" strokeWidth="3" /></svg> }
export function Measure() {
  return <Wrap title="⚖️ 재어 보기" game="nt-measure" make={() => {
    const st = areaStage('num'), three = st >= 3
    const kinds = ['heavy', 'long', 'tall', 'water']
    type MQ = { k: string; m?: { a: (string | number)[]; b: (string | number)[] }; vals?: number[] }
    return uniq<MQ>(() => {
      const k = kinds[rnd(0, 3)]
      if (k === 'heavy') { const m = D.measure.filter((x) => x.a)[rnd(0, 4)]; return ['h' + m.a![0], { k, m: m as MQ['m'] }] }
      const n = three && k !== 'water' ? 3 : 2
      const vals = shuffle(Array.from({ length: 9 }, (_, x) => x + 2)).slice(0, n)
      return [k + vals.join('.'), { k, vals }]
    }, 6).map((x): Q => {
      if (x.k === 'heavy') {
        const m = x.m!
        const opts = shuffle([m.a, m.b])
        return { skill: 'num.measure', item: 'heavy:' + m.a[0], cols: 2, top: <span className={css.seesaw}>⚖️</span>, ask: () => say('nt_heavy'), opts: opts.map((o) => ({ id: String(o[0]), pic: String(o[1]), label: String(o[0]) })), ans: String(m.a[0]), after: () => sayText(T.heavier(String(m.a[0]))) }
      }
      const vals = x.vals!
      const best = String(Math.max(...vals))
      const pic = (v: number, k2: number) => x.k === 'long' ? <Bar len={v} c={COLORS[k2]} /> : x.k === 'tall' ? <Tower h={v} c={COLORS[k2]} /> : <Cup lv={v} />
      const key = x.k === 'long' ? (vals.length > 2 ? 'nt_longest' : 'nt_long') : x.k === 'tall' ? (vals.length > 2 ? 'nt_tallest' : 'nt_tall') : 'nt_water'
      return { skill: 'num.measure', item: x.k + vals.join('.'), cols: x.k === 'long' ? 1 : vals.length, ask: () => say(key), opts: vals.map((v, k2) => ({ id: String(v), pic: pic(v, k2) })), ans: best }
    })
  }} />
}
