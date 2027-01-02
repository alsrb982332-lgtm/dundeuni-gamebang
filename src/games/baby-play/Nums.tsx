import { useEffect, useMemo, useRef, useState } from 'react'
import type { Q } from '../../shared/learn/Quiz'
import { areaStage, learnState, recordAnswer } from '../../shared/learn/engine'
import { prefetchSay, say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { shuffle, sleep } from '../../shared/storage'
import { preferToday, todayTwo } from './todayTwo'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { friendURL } from '../../shared/art/clay'
import type { ActorHandle } from '../../shared/actor/Actor'
import { BabyStage } from '../../shared/baby/BabyStage'
import { useIdle } from '../../shared/baby/useIdle'
import { Round, type PlayProps } from './Round'
import { bword, COLORS, MANY, ONE, SHAPES, T, TWINS } from './data'
import css from './play.module.css'

/* 17차 D-3 아기 수·모양 놀이 5개 — 숫자 글자는 문제로 내지 않음 */
const good = (skill: string, n: number) => { const r = learnState.get().skills[skill]; return areaStage(skill.startsWith('num') ? 'num' : 'think') >= 1 || (!!r && r.ok >= n) }

/* ---------- 하나, 둘! : 과자를 접시에 놓으며 같이 셈 ---------- */
export function Count({ onExit, onDone }: PlayProps) {
  const alive = useAlive()
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [i, setI] = useState(0)
  const ns = useMemo(() => (good('num.baby.count3', 6) ? [2, 3, 3] : [2, 2, 3]), [k])
  const [put, setPut] = useState<number[]>([])
  const busy = useRef(false)
  const slow = useRef(false)
  const dun = useRef<ActorHandle>(null)
  const fin = i >= 3
  /* 19차 4-4 친구마다 하나: 「하나, 둘!」을 잘하면 마지막 판은 곰·토끼에게 과자를 하나씩 (하나씩 짝짓기) */
  const pals = useMemo(() => good('num.baby.count3', 6), [k]) && i === 2
  const n = pals ? 2 : ns[Math.min(2, i)]
  const ask = pals ? T.pals : T.plate
  useEffect(() => { if (fin) return; prefetchSay(() => ONE.forEach((t) => sayText(t))); const t = setTimeout(() => void sayText(ask), 350); return () => clearTimeout(t) }, [i, k]) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useIdle((x) => { if (x === 1) void sayText(ask); else slow.current = true }, [i, put.length, k], !fin && put.length < n)
  const tap = async (c: number) => {
    if (busy.current || put.includes(c)) return
    const p = [...put, c]
    setPut(p); sfx.pop(); stopVoice()
    if (p.length < n) { void sayText(ONE[p.length - 1]); return }
    busy.current = true
    await sayText(ONE[p.length - 1]); if (!alive()) return
    await sleep(300); if (!alive()) return
    await sayText(n === 2 ? '하나, 둘!' : '하나, 둘, 셋!'); if (!alive()) return
    recordAnswer({ skill: 'num.baby.count3', item: String(n), firstTry: !slow.current, game: 'bn-count' })
    slow.current = false
    void dun.current?.play('eat'); sfx.nyam()
    await sleep(1200); if (!alive()) return
    busy.current = false; setPut([]); setI(i + 1)
    if (i === 2) { complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }); onDone?.([]) }
  }
  if (fin) return <Round.End onAgain={() => { setI(0); setK(k + 1) }} onExit={onExit} />
  return (
    <BabyStage scene="room" onListen={() => void sayText(ask)} wiggle={hint === 1} stage={pals ? (
      <div className={css.count + ' ' + css.palsRow}>
        {(['bear', 'rabbit'] as const).map((w, x) => <div key={w} className={css.palBox}><img src={friendURL(w)} alt="" /><div className={css.palPlate}>{put.length > x && <Pic e="🍪" />}</div></div>)}
      </div>) :
      <div className={css.count}>
        <Dundeuni ref={dun} className={css.countDun} />
        <div className={css.plate} aria-label="접시"><Pic e="🍽️" className={css.plateBg} />{put.map((c, x) => <Pic key={c} e="🍪" className={css.onPlate} style={{ left: `${n === 2 ? [27, 53][x] : [16, 40, 64][x]}%` }} />)}</div>
      </div>
    }>
      {Array.from({ length: n }, (_, c) => (
        <Tap key={i + '-' + c} className={css.card + ' ' + css.cookie + (put.includes(c) ? ' ' + css.gone : '')} aria-label="과자" data-opt="" data-hear="" onTap={() => void tap(c)}>
          <Pic e="🍪" className={css.cardPic} />{hint === 2 && c === [0, 1, 2].find((x) => !put.includes(x)) && <Pic e="👆" className={css.finger} />}
        </Tap>
      ))}
    </BabyStage>
  )
}

/* ---------- 많다·적다 ---------- */
const Bunch = ({ e, n }: { e: string; n: number }) => <span className={css.bunch} data-n={n}>{Array.from({ length: n }, (_, i) => <Pic key={i} e={e} />)}</span>
/** 19차 오늘의 낱말 — 말놀이에서 만난 먹을 것·동물·탈것·물건이면 그 그림으로 먼저 */
const NOT_MANY = ['아빠', '엄마', '아기', '할머니', '할아버지', '눈', '코', '입', '귀', '손', '발', '머리']
const manyList = () => {
  const extra = todayTwo().filter((w) => !NOT_MANY.includes(w)).map((w) => bword(w)?.e).filter((e): e is string => !!e)
  return [...extra, ...shuffle(MANY.filter((e) => !extra.includes(e)))]
}
export function Many({ onExit, onDone }: PlayProps) {
  return <Round onExit={onExit} onDone={onDone} game="bn-many" scene="market" make={() => manyList().slice(0, 3).map((e, i): Q => {
    /* 「많은 쪽」부터 — 익숙해지면 「적은 쪽」도 */
    const few = good('num.baby.many', 4) && i === 1
    return { skill: 'num.baby.many', item: (few ? '적다' : '많다') + i, ask: () => sayText(few ? T.few : T.many), ans: few ? 'one' : 'many', cols: 2,
      nameOf: (id) => (id === 'many' ? T.manyName : T.fewName), after: () => sayText((few ? T.fewName : T.manyName) + '!'),
      opts: shuffle([{ id: 'many', word: '많아요', pic: <Bunch e={e} n={5} /> }, { id: 'one', word: '적어요', pic: <Bunch e={e} n={1} /> }]) }
  })} />
}

/* ---------- 똑같은 것 ---------- */
export function Same({ onExit, onDone }: PlayProps) {
  return <Round onExit={onExit} onDone={onDone} game="bn-same" make={() => preferToday(shuffle(TWINS), (w) => w).slice(0, 3).map((w): Q => {
    const n = areaStage('think') >= 1 ? 2 : 1
    const far = shuffle(TWINS.filter((x) => x !== w)).slice(0, n)
    return { skill: 'think.baby.same', item: w, top: <Pic e={bword(w).e} className={css.topPic} />, ask: () => sayText(T.same), ans: w, cols: n + 1, after: () => sayText(T.word(w)), opts: shuffle([w, ...far]).map((x) => ({ id: x, word: x, pic: <Pic e={bword(x).e} /> })), nameOf: (id) => id }
  })} />
}

/* ---------- 색깔 바구니 (색마다 무늬도 다르게: 빨강 하트 · 노랑 별 · 파랑 물방울) ---------- */
const Mark = ({ base, mark, cls }: { base: string; mark: string; cls?: string }) => <span className={css.mark + ' ' + (cls ?? '')}><Pic e={base} /><Pic e={mark} className={css.markPic} /></span>
export function Color({ onExit, onDone }: PlayProps) {
  return <Round onExit={onExit} onDone={onDone} game="bn-color" make={() => {
    const cs = good('think.baby.color', 6) ? COLORS : COLORS.slice(0, 2)
    const seq = shuffle(cs); while (seq.length < 3) seq.push(shuffle(cs)[0])
    return seq.map((c, i): Q => {
      const o = shuffle(cs.filter((x) => x !== c))[0]
      return { skill: 'think.baby.color', item: c.id + i, top: <Mark base={c.ball} mark={c.mark} cls={css.topPic} />, ask: () => sayText(T.ball(c.w)), ans: c.id, cols: 2, after: () => sayText(T.basket(c.w) + '!'),
        opts: shuffle([c, o]).map((x) => ({ id: x.id, word: x.w, pic: <Mark base="🧺" mark={x.mark} cls={css['c_' + x.id]} />, style: { ['--bc' as string]: { red: '#ffd9d6', yellow: '#fff0b8', blue: '#d3e8ff' }[x.id] } })), nameOf: (id) => T.basket(COLORS.find((x) => x.id === id)!.w) }
    })
  }} />
}

/* ---------- 모양 쏙 (구멍 = 같은 그림의 그림자) ---------- */
export function Shape({ onExit, onDone }: PlayProps) {
  return <Round onExit={onExit} onDone={onDone} game="bn-shape" make={() => shuffle(SHAPES).map((s): Q => {
    const n = areaStage('think') >= 1 ? 2 : 1
    return { skill: 'think.baby.shape', item: s.id, top: <Pic e={s.e} className={css.topPic + (s.id === 'tri' ? ' ' + css.triBig : '')} />, ask: () => sayText(T.shape(s.w)), ans: s.id, cols: n + 1, after: () => sayText(T.word(s.w)),
      opts: shuffle([s, ...shuffle(SHAPES.filter((x) => x !== s)).slice(0, n)]).map((x) => ({ id: x.id, word: x.w, pic: <span className={css.hole} data-shape={x.id}><Pic e={x.e} /></span> })), nameOf: (id) => SHAPES.find((x) => x.id === id)!.w }
  })} />
}
