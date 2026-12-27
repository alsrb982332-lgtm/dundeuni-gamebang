import { useEffect, useMemo, useRef, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { useClay } from '../../shared/art/clay'
import { Finish, QuizRun, type Q } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { say, speakParts, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { shuffle, sleep } from '../../shared/storage'
import { TRAIN, type Obj, type Place, type Subj, type Verb } from './data'
import { T } from './lines'
import { htStore } from './store'
import { flipFor } from '../../shared/art/facing'
import css from './hangul.module.css'

/* 13번 B 5. 문장 기차 — 낱말 칸을 이어 문장을 만들면 기차가 출발하고 장면이 움직임 (문장 사다리)
   칸 1 누가 + 해요 · 2 누가 + 무엇을 + 해요 · 3 꾸미는 말 넣기 · 4 어디에서 넣기 · 5 두 문장 잇기(○○해서 ○○해요)
   - 정답이 하나가 아님: 해요 칸이 맨 끝이고 꾸미는 말이 누가 바로 앞이면 어떤 순서든 받아 줌 (당근을 토끼가 먹어요 도 좋아요)
   - 엉뚱한 문장(공룡이 당근을 먹어요)도 문장이 되면 웃긴 장면
   - 말하기는 채점하지 않음: 「따라 말해 볼까?」 하고 3초 기다린 뒤 다시 들려줌
   - 사다리 칸: 같은 칸에서 2문장을 첫 시도에 만들면 한 칸 위로 (한글 단계가 허락하는 데까지: 1~2단계 2칸 · 3단계 4칸 · 4단계 5칸) */

type Card = { id: string; role: 'S' | 'A' | 'O' | 'V' | 'P'; text: string; e: string; ref: Subj | Obj | Verb | Place | string }
const maxLv = () => { const s = areaStage('ko'); return s <= 2 ? 2 : s === 3 ? 4 : 5 }

/** 15차: 장면 구석에서 안내하는 든든이 (형 방) — 기차가 떠나면 만세 */
function TrainDun({ go }: { go: boolean }) {
  return useClay() ? <Dundeuni act={go ? 'cheer' : 'point'} playKey={String(go)} className={css.trainDun} /> : null
}

export function Train({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  const lv = Math.min(htStore.get().trainLv, maxLv())
  if (lv >= 5) return <LinkRound key={n} onExit={onExit} onAgain={() => setN(n + 1)} />
  return <TrainRound key={n} lv={lv} onExit={onExit} onAgain={() => setN(n + 1)} />
}

function deal(lv: number) {
  const subs = shuffle(TRAIN.subjects).slice(0, 2)
  const cards: Card[] = subs.map((s) => ({ id: 'S' + s.w, role: 'S', text: s.w, e: s.e, ref: s }))
  if (lv >= 3) for (const s of subs) cards.push({ id: 'A' + s.adj, role: 'A', text: s.adj, e: '🎨', ref: s.adj })
  if (lv >= 2) {
    for (const o of shuffle(TRAIN.objects).slice(0, 2)) cards.push({ id: 'O' + o.w, role: 'O', text: o.w, e: o.e, ref: o })
    for (const v of shuffle(TRAIN.verbs2).slice(0, 2)) cards.push({ id: 'V' + v.w, role: 'V', text: v.w, e: v.e, ref: v })
  } else for (const v of shuffle(TRAIN.verbs1).slice(0, 2)) cards.push({ id: 'V' + v.w, role: 'V', text: v.w, e: v.e, ref: v })
  if (lv >= 4) for (const p of shuffle(TRAIN.places).slice(0, 2)) cards.push({ id: 'P' + p.w, role: 'P', text: p.w, e: p.e, ref: p })
  return shuffle(cards)
}
const need = (lv: number) => (lv === 1 ? 2 : lv === 2 ? 3 : lv === 3 ? 4 : 5)
/** 19차 3-3: 빈 칸 안에 들어갈 말 그림 (어떤 · 누가 · 어디에서 · 무엇을 · 뭐 해) */
const slotRoles = (lv: number): Card['role'][] => [...(lv >= 3 ? ['A', 'S'] : ['S']), ...(lv >= 4 ? ['P'] : []), ...(lv >= 2 ? ['O'] : []), 'V'] as Card['role'][]
const HINT: Record<string, [string, string]> = { S: ['🙂', '누가?'], A: ['✨', '어떤?'], P: ['📍', '어디서?'], O: ['🎁', '무엇을?'], V: ['🏃', '뭐 해?'] }
/** 낱말 칸 → 읽을 조각 (꾸미는 말은 누가와 한 조각) */
function pieces(cs: Card[]): string[] {
  const out: string[] = []
  cs.forEach((c, k) => {
    if (c.role === 'A') return
    const prev = cs[k - 1]
    if (c.role === 'S') out.push(prev?.role === 'A' ? T.subjAdj(prev.text, c.text) : T.subj(c.text))
    else if (c.role === 'O') out.push(T.obj(c.text))
    else if (c.role === 'P') out.push(T.place(c.text))
    else out.push(T.verb(c.text))
  })
  return out
}
function check(cs: Card[]): 'ok' | 'end' | 'adj' {
  if (cs.at(-1)?.role !== 'V') return 'end'
  for (let k = 0; k < cs.length; k++) if (cs[k].role === 'A' && cs[k + 1]?.role !== 'S') return 'adj'
  return 'ok'
}
function TrainRound({ lv, onExit, onAgain }: { lv: number; onExit: () => void; onAgain: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [cards, setCards] = useState(() => deal(lv))
  const [cars, setCars] = useState<Card[]>([])
  const [go, setGo] = useState<'' | 'run' | 'funny'>('')
  /* 21차 1-3: 뿌우 → 덜컹 → 낱말을 읽는 동안 천천히 → 다 읽으면 왼쪽 밖으로. 그 뒤엔 완성된 문장이 남음 */
  const [ride, setRide] = useState<'' | 'jolt' | 'slow' | 'gone'>('')
  const [made1, setMade1] = useState('')
  const [fin, setFin] = useState(false)
  const tries = useRef(0)
  const N = 3
  const made = useRef<{ e: string; ps: [string, string][] }[]>([])
  const [recap, setRecap] = useState(false)
  const [on, setOn] = useState(-1)
  useEffect(() => {
    if (!recap) return
    void (async () => {
      await say('ht_t_story')
      for (let j = 0; j < made.current.length; j++) { if (!alive()) return; setOn(j); await speakParts(made.current[j].ps, 'hangul-town'); await sleep(400) }
      if (!alive()) return
      setOn(-1); setRecap(false); setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') })
    })()
  }, [recap]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => void say('ht_t_pick'), 300); return () => clearTimeout(t) }, [k])
  const roleFull = (r: Card['role']) => cars.some((c) => c.role === r)
  const tap = async (c: Card) => {
    if (go || cars.includes(c) || roleFull(c.role)) return
    sfx.click()
    const next = [...cars, c]
    setCars(next)
    if (next.length < need(lv)) return
    const why = check(next)
    if (why !== 'ok') {
      tries.current++
      await sleep(400); sfx.boing()
      await say(why === 'end' ? 'ht_t_end' : 'ht_t_adj')
      if (alive()) setCars([])
      return
    }
    stopVoice()
    const s = next.find((x) => x.role === 'S')!.ref as Subj
    const o = next.find((x) => x.role === 'O')?.ref as Obj | undefined
    const v = next.find((x) => x.role === 'V')!.ref as Verb
    const funny = !!o && (!v.k?.includes(o.k) || (v.w === '먹어요' && !s.likes.includes(o.w)))
    const first = tries.current === 0
    recordAnswer({ skill: 'ko.sentence.3', item: next.map((x) => x.text).join(' '), firstTry: first, game: 'ht-train' })
    setGo(funny ? 'funny' : 'run'); setRide('jolt'); sfx.toot()
    const ps = pieces(next).map((t) => [t, 'ko-KR'] as [string, string])
    await sleep(700); if (!alive()) return
    setRide('slow')
    await say('ht_t_go')
    await speakParts(ps, 'hangul-town')
    if (!alive()) return
    sfx.whoosh(); setRide('gone'); setMade1(ps.map((p) => p[0]).join(' '))
    await sleep(900)
    if (funny) await say('ht_t_funny')
    await say('ht_t_say')
    await sleep(3000)
    if (!alive()) return
    await speakParts(ps, 'hangul-town')
    await sleep(500)
    if (!alive()) return
    if (first) htStore.set((st) => { const ok = st.trainOk + 1; return ok >= 2 ? { ...st, trainOk: 0, trainLv: Math.min(maxLv(), st.trainLv + 1) } : { ...st, trainOk: ok } })
    tries.current = 0
    made.current.push({ e: [s.e, o?.e ?? '', next.find((x) => x.role === 'P')?.e ?? ''].join(''), ps })
    if (k + 1 >= N) {
      if (lv >= 4) { setRecap(true); return } /* 19차 4-3 세 낱말 이야기: 4칸부터는 만든 문장 셋을 그림 이야기로 이어 읽음 */
      setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }); return
    }
    setK(k + 1); setCards(deal(lv)); setCars([]); setGo(''); setRide(''); setMade1('')
  }
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  if (recap) return (
    <div className={css.build}>
      <div className={css.bHead}><span className={css.qTitle}>📖 세 낱말 이야기</span></div>
      <div className={css.story3}>{made.current.map((m, j) => <span key={j} className={css.panel + (j === on ? ' ' + css.panelOn : '')}><b>{j + 1}</b><span className={css.emo}>{m.e}</span><small>{m.ps.map((p) => p[0]).join(' ')}</small></span>)}</div>
    </div>
  )
  const s = cars.find((x) => x.role === 'S')?.ref as Subj | undefined
  const v = cars.find((x) => x.role === 'V')?.ref as Verb | undefined
  const o = cars.find((x) => x.role === 'O')?.ref as Obj | undefined
  const p = cars.find((x) => x.role === 'P')?.ref as Place | undefined
  return (
    <div className={css.build}>
      <div className={css.bHead}>
        <span className={css.qTitle}>🚂 문장 기차 <small>{lv}칸</small></span>
        <span className={css.dotsRow}>{Array.from({ length: N }, (_, j) => <i key={j} className={j < k ? css.on : j === k ? css.now : ''} />)}</span>
        {cars.length > 0 && !go && <Tap className={css.again} aria-label="다시 놓기" onTap={() => setCars([])}>↺</Tap>}
      </div>
      <div className={css.scene} style={{ background: p?.bg }}>
        <TrainDun go={!!go} />
        {s && <span className={css.actor + (go ? ' ' + css['mv_' + (v?.move ?? 'hop')] : ' ' + css.arrive) + (go === 'funny' ? ' ' + css.funny : '')}>{<span className={v?.move === 'walk' && flipFor(s.e, 'right') ? css.flipX : undefined}>{s.e}</span>}{o && <span className={css.prop}>{o.e}</span>}</span>}
        {p && <span className={css.placeE}>{p.e}</span>}
      </div>
      <div className={css.trainRow + (ride ? ' ' + css['ride_' + ride] : '')} data-moving={ride ? 'left' : undefined}>
        <span className={css.engine} aria-hidden>🚂</span>
        {Array.from({ length: need(lv) }, (_, j) => { const h = HINT[slotRoles(lv)[j]]; return <span key={j} className={css.car + (cars[j] ? ' ' + css['r' + cars[j].role] : ' ' + css.carHint + (j === cars.length ? ' ' + css.carNext : ''))}>{cars[j] ? <><i>{cars[j].e}</i>{cars[j].text}</> : <><i>{h[0]}</i><small>{h[1]}</small></>}</span> })}
      </div>
      {made1 ? <p className={css.madeLine}>{made1}</p> : <div className={css.cardTray} data-gone={go ? '' : undefined}>
        {cards.map((c) => <Tap key={c.id} className={[css.wcard, css['r' + c.role], (cars.includes(c) || roleFull(c.role) || !!go) && css.off].filter(Boolean).join(' ')} onTap={() => void tap(c)}><i>{c.e}</i>{c.text}</Tap>)}
      </div>}
    </div>
  )
}

/* 칸 5: 두 문장 잇기 — 「배가 고파서」 + 「밥을 먹어요」 (공통 고르기 판) */
function LinkRound({ onExit, onAgain }: { onExit: () => void; onAgain: () => void }) {
  const qs = useMemo(() => shuffle(TRAIN.links).slice(0, 4).map((l): Q => {
    const wrong = shuffle(TRAIN.links.filter((x) => x !== l)).slice(0, 3) /* 18차 9번: 보기 4개 */
    return {
      skill: 'ko.sentence.2', item: l.why, cols: 2,
      top: <span className={css.wpic}><span className={css.emo}>{l.e}</span><b>{l.why}</b></span>,
      ask: async () => { await speakParts([[T.why(l.why), 'ko-KR']], 'hangul-town'); await say('ht_t_why') },
      opts: shuffle([l, ...wrong]).map((x) => ({ id: x.then, pic: TRAIN.thenPic[x.then], label: x.then })),
      ans: l.then,
      after: async () => { await speakParts([[T.link(l.why, l.then), 'ko-KR']], 'hangul-town'); await say('ht_t_say'); await sleep(3000); await speakParts([[T.link(l.why, l.then), 'ko-KR']], 'hangul-town') },
    }
  }), [])
  return <QuizRun qs={qs} game="ht-train" buddy={{ who: 'monster', right: 'cheer' }} onExit={onExit} onAgain={onAgain} title={<span className={css.qTitle}>🚂 문장 기차 <small>5칸</small></span>} />
}
