import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { areaStage } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { P } from './lines'
import { sayPair } from './pair'
import { clampStage, DIRS, go, heroes, inMap, LAMPS, LANDERS, makeHome, MAP, type Cell, type Dir } from './rules'
import { lastHeroes, setLast } from './store'
import { Dino, DinoStill, Done, Hand, Listen, Lost, noteAsk, PairText, sleep, useDemo, useFinish, useHear, useLive, useQuiet, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 32번 2-3: 엄마한테 가는 지도 (29번 아기 공룡아, 집에 가자를 바꿈) — 「Go up! Go right!」를 듣고 화살표를 차례대로 눌러 빈칸을 채우면 아기가 그대로 걸어감
   다르게 짜면 그 길로 가다 물웅덩이에 첨벙 → 돌아오고 등불 하나가 꺼짐. 셋 다 꺼지면 밤이 되어 엄마가 데리러 옴 */
const STEP = 480
export default function Home({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive(), { fin, finish, lost, lose, easy } = useFinish('dv:home')
  const map = useMemo(() => makeHome(stage), []), baby = useMemo(() => { const [d] = heroes(1, lastHeroes('home'), LANDERS); setLast('home', [d]); return d }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), [at, setAt] = useState<Cell>([0, 0]), [set, setSet] = useState<Dir[]>([]), [lamps, setLamps] = useState(LAMPS), [splash, setSplash] = useState<Cell | null>(null), [hint, setHint] = useState(false), [end, setEnd] = useState<'' | 'hug' | 'night'>('')
  const h = useHear(stage > 2), d = useWalker(), st = useRef({ miss: 0, lit: false, busy: false, left: LAMPS }), leg = map.legs[i], demo = useDemo('map', set.length > 0 || i > 0)
  useEffect(() => { st.current = { ...st.current, miss: 0, lit: false, busy: false }; setHint(false); setSet([]); const t = setTimeout(() => void h.hear(leg, { lead: i === 0 ? ['w.start'] : [], twice: easy }), 250); return () => clearTimeout(t) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useQuiet(i + '/' + lamps + set.length, h.ready && !end, (n) => { if (n === 1) void h.again(leg); else { st.current.lit = true; setHint(true) } })
  const walk = async (c: Cell, dir: Dir) => { d.w.face(dir === 'left'); void d.w.act('walk'); setAt(c); sfx.stamp(); await sleep(STEP) }
  const put = async (dir: Dir) => {
    const s = st.current
    if (s.busy || end || !h.can()) return
    sfx.pop(); setHint(false); const way = [...set, dir]; setSet(way)
    if (way.length < leg.length) return
    s.busy = true; h.close()
    const bad = way.findIndex((x, k) => x !== leg[k]), ok = bad < 0
    if (!s.miss) noteAsk({ skill: 'think.space', item: leg.join('-'), game: 'home', ok: ok && !s.lit, quick: h.quick() && leg.length === 1, ko: false })
    await sleep(300); let c = at
    for (let k = 0; k < (ok ? way.length : bad); k++) { c = go(c, way[k]); if (!live()) return; await walk(c, way[k]) }
    if (!live()) return
    if (ok) {
      if (i + 1 < map.legs.length) { setI(i + 1); return }
      setEnd('hug'); sfx.sparkle(); d.w.rest('smile'); void d.w.act('laugh'); await sayPair('w.mom'); await sleep(500); if (live()) finish(); return
    }
    /* 잘못 간 칸에 물웅덩이: 지도 밖이면 가장자리에서 */
    const to = go(c, way[bad]), edge: Cell = inMap(to) ? to : [c[0] + (to[0] - c[0]) * 0.35, c[1] + (to[1] - c[1]) * 0.35]
    setSplash(edge); await walk(edge, way[bad]); sfx.water(); void d.w.act('surprise'); await sleep(900); if (!live()) return
    s.miss++; s.left--; setLamps(s.left); setSplash(null); d.w.face(false); setAt(at); await sleep(STEP); if (!live()) return
    if (s.left <= 0) { setEnd('night'); d.w.rest('smile'); await sleep(900); await sayPair('w.mom'); await sleep(400); if (live()) lose(); return }
    setSet([]); s.busy = false; void h.hear(leg)
  }
  if (fin) return <Done who={baby} onAgain={onAgain} onExit={onExit} />
  if (lost) return <Lost onAgain={onAgain} onExit={onExit}><DinoStill no={baby} cell={4} /><span className={css.kid}><DinoStill no={baby} cell={1} /></span><Pic e="🌙" /></Lost>
  const pos = ([x, y]: Cell) => ({ transform: `translate(${x * 100}%, ${-y * 100}%)` })
  return (
    <div className={css.room} data-dv="home" data-i={end ? map.legs.length : i} data-end={end || undefined}>
      <div className={css.stars} aria-label={`등불 ${lamps}개`}>{Array.from({ length: LAMPS }, (_, k) => <span key={k} data-on={k < lamps ? '' : undefined}><Pic e="💡" /></span>)}</div>
      <PairText />
      <div className={css.map}>
        {Array.from({ length: MAP * MAP }, (_, k) => <i key={k} className={css.tileBox} data-odd={(k + Math.floor(k / MAP)) % 2 ? '' : undefined} />)}
        {map.deco.map((x) => <span key={x.at.join()} className={css.on} style={pos(x.at)}><span className={css.deco}><Pic e={x.e} /></span></span>)}
        {splash && <span className={css.on} style={pos(splash)}><span className={css.puddle} /><span className={css.drops}><Pic e="💦" /></span></span>}
        <span className={css.on + ' ' + css.momAt} style={end === 'night' ? pos([Math.min(MAP - 1, at[0] + 0.55), at[1]]) : pos([MAP - 1, MAP - 1])}><DinoStill no={baby} cell={end ? 4 : 0} className={css.mom} style={{ transform: 'scaleX(-1)' }} /></span>
        <span className={css.on + ' ' + css.babyAt} style={end === 'hug' ? pos([MAP - 1.5, MAP - 1]) : pos(at)}><Dino no={baby} walker={d} className={css.baby} /></span>
      </div>
      <div className={css.nightSky} />
      <div className={css.blanks} data-n={leg.length}>{leg.map((_, k) => <span key={k} data-full={set[k] ? '' : undefined}>{set[k] ? <Arrow dir={set[k]} /> : k + 1}</span>)}</div>
      <div className={css.pads} data-shut={!h.ready && !set.length ? '' : undefined}>{DIRS.map((x) => <Tap key={x} className={css.pad} data-opt={x} data-ok={x === leg[set.length] ? '' : undefined} data-hint={hint && x === leg[set.length] ? '' : undefined} aria-label={P[x][1]} onTap={() => void put(x)}><Arrow dir={x} />{demo && h.ready && x === leg[0] && <Hand />}</Tap>)}</div>
      <Listen hint={hint} onTap={() => { if (h.ready && h.can()) void h.again(leg, true) }} />
    </div>
  )
}
const Arrow = ({ dir }: { dir: Dir }) => <svg viewBox="0 0 100 100" className={css.arrow} data-dir={dir} data-raw="" aria-hidden="true"><path d="M50 12 L86 54 L64 54 L64 88 L36 88 L36 54 L14 54 Z" fill="#ffb347" stroke="#E58F3E" strokeWidth="6" strokeLinejoin="round" /></svg>
