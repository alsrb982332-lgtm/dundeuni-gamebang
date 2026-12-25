import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { QuizRun, type Buddy, type Q } from '../../shared/learn/Quiz'
import { areaStage } from '../../shared/learn/engine'
import { say, sayText, speakParts } from '../../shared/useVoice'
import { shuffle } from '../../shared/storage'
import D from './data.json'
import { T } from './lines'
import css from './numthink.module.css'

/* 13번 C 수 놀이 5개 — 셈은 늘 물건 → 점·블록 → 숫자 순서로 보여 줌 (한 판 앞쪽 문제는 보기가 물건, 가운데는 점, 뒤쪽은 숫자)
   같은 문제가 한 판에 두 번 나오지 않음 (문제 이름표로 거름) */

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
type Mode = 'obj' | 'dots' | 'num'
const modeAt = (i: number, n: number): Mode => (i < Math.ceil(n / 3) ? 'obj' : i < Math.ceil((2 * n) / 3) ? 'dots' : 'num')

/** 점 (5 이하는 주사위 모양, 6~10 은 열 칸 틀) */
export function Dots({ n, size = 1 }: { n: number; size?: number }) {
  if (n <= 6 && n > 0) {
    const P: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] }
    return <svg viewBox="0 0 90 90" className={css.dots} style={{ width: 90 * size }} aria-label={n + '개'}><rect x="2" y="2" width="86" height="86" rx="16" fill="#fff" stroke="#E2D7C3" strokeWidth="3" />{P[n].map(([x, y], k) => <circle key={k} cx={17 + x * 28} cy={17 + y * 28} r="10" fill="#F28B82" />)}</svg>
  }
  return <svg viewBox="0 0 150 64" className={css.dots} style={{ width: 150 * size }} aria-label={n + '개'}><rect x="2" y="2" width="146" height="60" rx="10" fill="#fff" stroke="#E2D7C3" strokeWidth="3" />{Array.from({ length: 10 }, (_, k) => <g key={k}><rect x={6 + (k % 5) * 28} y={6 + Math.floor(k / 5) * 28} width="26" height="26" rx="5" fill="none" stroke="#EDE5D6" strokeWidth="2" />{k < n && <circle cx={19 + (k % 5) * 28} cy={19 + Math.floor(k / 5) * 28} r="9" fill="#6FA8E0" />}</g>)}</svg>
}
const Objs = ({ n, e }: { n: number; e: string }) => <span className={css.objs} aria-label={n + '개'}>{Array.from({ length: n }, (_, k) => <i key={k}>{e}</i>)}</span>
function numOpt(n: number, mode: Mode, e = '🍪') {
  const pic: ReactNode = mode === 'obj' ? <Objs n={n} e={e} /> : mode === 'dots' ? <Dots n={n} size={0.9} /> : <span className={css.numeral}>{n}</span>
  return { id: String(n), pic, label: mode === 'num' ? undefined : String(n) }
}
const near = (ans: number, lo: number, hi: number) => shuffle([...new Set([ans, ...shuffle([ans - 1, ans + 1, ans - 2, ans + 2].filter((x) => x >= lo && x <= hi))].slice(0, 3))])
function uniq<T>(make: () => [string, T], n: number) { const seen = new Set<string>(); const out: T[] = []; for (let t = 0; t < 200 && out.length < n; t++) { const [k, v] = make(); if (!seen.has(k)) { seen.add(k); out.push(v) } } return out }

/** 잠깐 보여 주고 덮는 점 (세지 않고 알아보기) */
function Flash({ n }: { n: number }) {
  const [hide, setHide] = useState(false)
  useEffect(() => { const t = setTimeout(() => setHide(true), 1600); return () => clearTimeout(t) }, [])
  return <span className={css.flash}>{hide ? <span className={css.cover}>?</span> : <Dots n={n} size={1.6} />}</span>
}

/** 15차 E: 놀이마다 같이 푸는 친구 (하나 더 = 곰이 과자를 냠냠 …) */
const BUDDY: Record<string, Buddy> = { 'nt-more': { who: 'bear', right: 'eat', wrong: 'no' }, 'nt-bus': { who: 'rabbit', right: 'cheer' }, 'nt-ord': { who: 'dino:71', right: 'cheer' }, 'nt-story': { who: 'chick', right: 'laugh' }, 'nt-measure': { who: 'monster', right: 'cheer' } }
function Wrap({ title, make, game }: { title: string; make: () => Q[]; game: string }) {
  const [k, setK] = useState(0)
  const qs = useMemo(make, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  return <QuizRun key={k} qs={qs} game={game} buddy={BUDDY[game]} scene={/bridge/.test(game) ? 'river' : 'field'} onExit={() => window.dispatchEvent(new CustomEvent('nt:back'))} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>{title}</span>} />
}

/* ---------- 하나 더 하나 덜 (+ 한눈에 알아보기) ---------- */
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
      if (kind === 'flash') return { skill: 'num.subitize', item: 'flash' + n, top: <Flash key={'f' + i} n={n} />, ask: () => say(i === 0 ? 'nt_look' : 'nt_howmany'), opts: near(ans, 1, 10).map((x) => numOpt(x, mode)), ans: String(ans), after: () => sayText(T.n(ans)) }
      return { skill: 'num.more1', item: kind + n, top: <span className={css.plate}><Objs n={n} e="🍪" /><b>{kind === 'more' ? '＋🍪' : '－🍪'}</b></span>, ask: () => sayText(kind === 'more' ? T.more(n) : T.less(n)), opts: near(ans, 0, 10).map((x) => numOpt(x, mode)), ans: String(ans), after: () => sayText(T.n(ans)) }
    })
  }} />
}

/* ---------- 열 칸 버스 (빈자리 = 10 만들기 / 5 가르기) ---------- */
const KIDS = ['🧒', '👧', '👦', '🐻', '🐰', '🐶', '🐱', '🐵', '🐸', '🐷']
export function Bus() {
  return <Wrap title="🚌 열 칸 버스" game="nt-bus" make={() => {
    const st = areaStage('num'), seats = st <= 2 ? 5 : 10, N = 6
    return uniq(() => { const count = Math.random() < 0.35; const n = rnd(1, seats - 1); return [(count ? 'c' : 'e') + n, { count, n }] }, N).map(({ count, n }, i): Q => {
      const ans = count ? n : seats - n
      const kids = shuffle(KIDS)
      return {
        skill: count ? 'num.count10' : seats === 5 ? 'num.split' : 'num.make10', item: `bus${seats}${count ? 'c' : 'e'}${n}`,
        top: <span className={css.bus} style={{ ['--seats' as string]: seats / (seats === 10 ? 2 : 1) }}>{Array.from({ length: seats }, (_, k) => <i key={k}>{k < n ? kids[k % kids.length] : ''}</i>)}</span>,
        ask: () => (count ? say('nt_bus_count') : sayText(T.bus(seats, n))), opts: near(ans, 0, seats).map((x) => numOpt(x, modeAt(i, N), '💺')), ans: String(ans), after: () => sayText(T.n(ans)),
      }
    })
  }} />
}

/* ---------- 몇 번째 줄 ---------- */
const LINE = ['🦖', '🦕', '🐊', '🦎', '🐢', '🐸', '🐉', '🐲']
export function Ordinal() {
  return <Wrap title="🚩 몇 번째 줄" game="nt-ord" make={() => {
    const st = areaStage('num'), L = st <= 2 ? 6 : 8
    return uniq(() => { const back = st >= 3 ? Math.random() < 0.3 : Math.random() < 0.2; const k = rnd(1, back ? Math.min(5, L) : L); return [(back ? 'b' : 'f') + k, { back, k }] }, 6).map(({ back, k }): Q => {
      const row = shuffle(LINE).slice(0, L)
      const idx = back ? L - k : k - 1
      return { skill: 'num.ordinal', item: (back ? 'b' : 'f') + k, cols: L, top: <span className={css.front}>🚩 앞 ← → 뒤</span>,
        ask: () => sayText(T.ord(k, back)), opts: row.map((e, x) => ({ id: String(x), pic: e, label: '' })), ans: String(idx) }
    })
  }} />
}

/* ---------- 이야기 셈 (직접 옮겨 보고 → 답 → 식은 답 뒤에) ---------- */
export function Story() {
  return <Wrap title="🍎 이야기 셈" game="nt-story" make={() => {
    const st = areaStage('num'), hi = st <= 2 ? 5 : 10, N = 5
    return uniq(() => {
      const sub = st >= 4 && Math.random() < 0.5
      const a = sub ? rnd(2, hi) : rnd(1, hi - 1), c = sub ? rnd(1, a - 1) : rnd(1, hi - a)
      return [(sub ? 's' : 'a') + a + '.' + c, { sub, a, c }]
    }, N).map(({ sub, a, c }, i): Q => {
      const th = D.things[rnd(0, D.things.length - 1)], giver = D.givers[rnd(0, D.givers.length - 1)]
      const ans = sub ? a - c : a + c
      const fly = th.w === '풍선'
      const parts: [string, string][] = sub ? [[T.have(th.w, a), 'ko-KR'], [T.eat(c, fly), 'ko-KR'], [T.left, 'ko-KR']] : [[T.have(th.w, a), 'ko-KR'], [T.give(giver, c), 'ko-KR'], [T.all, 'ko-KR']]
      return {
        skill: sub ? 'num.sub10' : 'num.add10', item: (sub ? 's' : 'a') + a + '.' + c,
        top: <span className={css.story}><Objs n={a} e={th.e} /><b>{sub ? '－' : '＋'}</b><span className={sub ? css.gone : ''}><Objs n={c} e={th.e} /></span></span>,
        ask: () => speakParts(parts, 'num-think'), opts: near(ans, 0, 10).map((x) => numOpt(x, modeAt(i, N), th.e)), ans: String(ans),
        after: () => sayText(sub ? T.subEq(a, c, ans) : T.addEq(a, c, ans)),
      }
    })
  }} />
}

/* ---------- 재어 보기 (무게·길이·높이·물) ---------- */
const COLORS = ['#F28B82', '#6FA8E0', '#7CC47F', '#F2B84B']
const Bar = ({ len, c }: { len: number; c: string }) => <svg viewBox="0 0 200 40" className={css.bar}><rect x="4" y="10" width={len * 19} height="20" rx="10" fill={c} stroke="#3B3651" strokeWidth="3" /><circle cx={len * 19 - 4} cy="20" r="3" fill="#3B3651" /></svg>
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
