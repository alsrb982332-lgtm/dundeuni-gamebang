import { useEffect, useMemo, useRef, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { Finish, QuizRun, type Q } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer, readsKo } from '../../shared/learn/engine'
import { say, sayPieces, speakParts, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { shuffle, sleep } from '../../shared/storage'
import { flipFor } from '../../shared/art/facing'
import { Actor, TrainBoard, type Card, type Picks, type Slot } from '../../shared/train/TrainBoard'
import tcss from '../../shared/train/train.module.css'
import { EnTrain } from '../english-town/courses/sen-train/EnTrain'
import { TRAIN, type Verb } from './data'
import { T } from './lines'
import { htStore } from './store'
import css from './hangul.module.css'

/* 13번 B 5. 문장 기차 → 25번 5장: 기차 두 대 (English 기차 · 우리말 기차)
   우리말 기차 칸 1 누가 + 해요 · 2 누가 + 무엇을 + 해요 · 3 꾸미는 말 · 4 어디에서 · 5 두 문장 잇기(○○해서 ○○해요)
   - 고를 차례인 줄만 켜짐, 다 채우면 바로 출발하면서 읽음 (화면은 shared/train/TrainBoard)
   - 엉뚱한 문장(공룡이 당근을 먹어요)도 문장이 되면 웃긴 장면
   - 한 판 3문장: 첫째는 마음대로 (맞고 틀림 없음), 둘째·셋째는 듣고 만들기 → 기록
   - 사다리 칸: 듣고 만들기 2문장을 첫 시도에 맞히면 한 칸 위로 (한글 단계가 허락하는 데까지: 1~2단계 2칸 · 3단계 4칸 · 4단계 5칸) */
const maxLv = () => { const s = readsKo() ? areaStage('ko') : 1; return s <= 2 ? 2 : s === 3 ? 4 : 5 }
type R = 'A' | 'S' | 'P' | 'O' | 'V'
const rolesOf = (lv: number): R[] => [...(lv >= 3 ? ['A', 'S'] : ['S']), ...(lv >= 4 ? ['P'] : []), ...(lv >= 2 ? ['O'] : []), 'V'] as R[]
const SLOT: Record<R, Omit<Slot, 'role'>> = {
  S: { pic: '🙂', label: '누가', tone: 'S' }, A: { pic: '✨', label: '어떤', tone: 'A' }, P: { pic: '📍', label: '어디서', tone: 'P' }, O: { pic: '🎁', label: '무엇을', tone: 'O' }, V: { pic: '🏃', label: '뭐 해', tone: 'V' },
}
/** 꾸미는 말 그림 (친구 그림이면 누구를 고르는 줄 알아서 따로) */
const ADJ_PIC: Record<string, string> = { 하얀: '🤍', 커다란: '🐋', 통통한: '🎈', 작은: '🐜', 귀여운: '🎀', 장난꾸러기: '🤪' }
const LIST = (lv: number): Record<R, Card[]> => ({
  S: TRAIN.subjects.map((s) => ({ id: s.w, pic: s.e, text: s.w })),
  A: TRAIN.subjects.map((s) => ({ id: s.adj, pic: ADJ_PIC[s.adj] ?? '✨', text: s.adj })),
  P: TRAIN.places.map((p) => ({ id: p.w, pic: p.e, text: p.w })),
  O: TRAIN.objects.map((o) => ({ id: o.w, pic: o.e, text: o.w })),
  V: (lv >= 2 ? TRAIN.verbs2 : TRAIN.verbs1).map((v) => ({ id: v.w, pic: v.e, text: v.w })),
})
const subjOf = (x: Picks) => TRAIN.subjects.find((s) => s.w === x.S)
const objOf = (x: Picks) => TRAIN.objects.find((o) => o.w === x.O)
const verbOf = (x: Picks) => [...TRAIN.verbs1, ...TRAIN.verbs2].find((v) => v.w === x.V)
/** 읽을 조각 — 이어 붙여 한 문장처럼 (어떤 꾸미는 말이 어떤 친구와 만나도 되게 따로) */
const pieces = (x: Picks): string[] => [x.A && T.adjWord(x.A), x.S && T.subj(x.S), x.P && T.place(x.P), x.O && T.obj(x.O), x.V && T.verb(x.V)].filter(Boolean) as string[]
const goodPair = (x: Picks) => { const o = objOf(x), v = verbOf(x) as Verb | undefined; return !o || !v || !!v.k?.includes(o.k) }

export function Train({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  const [which, setWhich] = useState<'' | 'en' | 'ko'>('')
  const [fin, setFin] = useState(false)
  if (!which) return (
    <div className={tcss.choose}>
      <Tap className={tcss.choice + ' ' + tcss.first} data-which="en" style={{ ['--c' as string]: '#6FA8E0' }} onTap={() => { sfx.toot(); stopVoice(); setWhich('en') }}><i>🚂</i><span lang="en">English 기차</span></Tap>
      <Tap className={tcss.choice} data-which="ko" style={{ ['--c' as string]: '#F28B82' }} onTap={() => { sfx.toot(); stopVoice(); setWhich('ko') }}><i>🚃</i><span>우리말 기차</span></Tap>
    </div>
  )
  const again = () => { setFin(false); setN(n + 1) }
  if (which === 'en') return fin ? <Finish onAgain={again} onExit={onExit} /> : <EnTrain key={n} title="🚂 English 기차" onFin={() => setFin(true)} />
  const lv = Math.min(htStore.get().trainLv, maxLv())
  if (lv >= 5) return <LinkRound key={n} onExit={onExit} onAgain={again} />
  return <KoTrain key={n} lv={lv} onExit={onExit} onAgain={again} />
}

function deal(lv: number, listen: boolean) {
  const L = LIST(lv), rows = {} as Record<R, Card[]>
  for (const r of rolesOf(lv)) rows[r] = shuffle(L[r])
  if (!listen) return { rows, want: undefined as Picks | undefined }
  let want: Picks = {}
  do { want = {}; for (const r of rolesOf(lv)) want[r] = shuffle(L[r])[0].id } while (!goodPair(want))
  for (const r of rolesOf(lv)) { const o = rows[r].filter((c) => c.id !== want[r]).slice(0, 3); o.splice(Math.floor(Math.random() * (o.length + 1)), 0, L[r].find((c) => c.id === want[r])!); rows[r] = o }
  return { rows, want }
}
const N = 3
function KoTrain({ lv, onExit, onAgain }: { lv: number; onExit: () => void; onAgain: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [page, setPage] = useState<Record<string, number>>({})
  const d = useMemo(() => deal(lv, k > 0), [k, lv])
  const [fin, setFin] = useState(false)
  const made = useRef<{ e: string; ps: string[] }[]>([])
  const [recap, setRecap] = useState(false)
  const [on, setOn] = useState(-1)
  useEffect(() => {
    if (!recap) return
    void (async () => {
      await say('ht_t_story')
      for (let j = 0; j < made.current.length; j++) { if (!alive()) return; setOn(j); await sayPieces(made.current[j].ps); await sleep(400) }
      if (!alive()) return
      setOn(-1); setRecap(false); setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') })
    })()
  }, [recap]) // eslint-disable-line react-hooks/exhaustive-deps
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  if (recap) return (
    <div className={css.build}>
      <div className={css.bHead}><span className={css.qTitle}>📖 세 낱말 이야기</span></div>
      <div className={css.story3}>{made.current.map((m, j) => <span key={j} className={css.panel + (j === on ? ' ' + css.panelOn : '')}><b>{j + 1}</b><span className={css.emo}>{m.e}</span><small>{m.ps.join(' ')}</small></span>)}</div>
    </div>
  )
  const four = (r: R, x: Picks) => { const l = d.rows[r], at = ((page[r] ?? 0) * 4) % l.length, cut = l.length <= 4 ? l : [...l, ...l].slice(at, at + 4), cur = l.find((c) => c.id === x[r]); return cur && !cut.includes(cur) ? [cur, ...cut.slice(0, 3)] : cut }
  const word = (r: string, id: string) => (r === 'S' ? T.subj(id) : r === 'O' ? T.obj(id) : r === 'P' ? T.place(id) : r === 'A' ? T.adjWord(id) : T.verb(id))
  return (
    <TrainBoard key={k} lang="ko" slots={rolesOf(lv).map((role) => ({ role, ...SLOT[role] }))} want={d.want}
      cards={(r, x) => four(r as R, x)} more={d.want ? undefined : (r) => setPage((v) => ({ ...v, [r]: (v[r] ?? 0) + 1 }))}
      say={(r, id) => sayPieces([word(r, id)])} sayKo={(r, id) => sayPieces([word(r, id)])}
      ask={() => (d.want ? sayPieces(pieces(d.want)) : say('ht_t_pick'))}
      made={(x) => ({ text: pieces(x).join(' '), say: (onStart) => sayPieces(pieces(x), { onStart }) })}
      bg={(x) => TRAIN.places.find((p) => p.w === x.P)?.bg}
      scene={(x, go) => {
        const s = subjOf(x), v = verbOf(x), o = objOf(x), p = TRAIN.places.find((q) => q.w === x.P)
        return <><Actor pic={s?.e} move={v?.move ?? (go ? 'hop' : undefined)} prop={o?.e} flip={!!s && v?.move === 'walk' && flipFor(s.e, 'right')} />{p && <span className={css.placeE}>{p.e}</span>}</>
      }}
      onMade={(x, missed) => {
        made.current.push({ e: [subjOf(x)?.e, objOf(x)?.e, TRAIN.places.find((q) => q.w === x.P)?.e].filter(Boolean).join(''), ps: pieces(x) })
        if (!d.want) return
        const first = !missed.length
        recordAnswer({ skill: 'ko.sentence.3', item: rolesOf(lv).map((r) => x[r]).join(' '), firstTry: first, game: 'ht-train' })
        if (first) htStore.set((st) => { const ok = st.trainOk + 1; return ok >= 2 ? { ...st, trainOk: 0, trainLv: Math.min(maxLv(), st.trainLv + 1) } : { ...st, trainOk: ok } })
      }}
      onNext={() => {
        if (!alive()) return
        if (k + 1 < N) { setPage({}); setK(k + 1); return }
        if (lv >= 4) { setRecap(true); return } /* 19차 4-3 세 낱말 이야기: 4칸부터는 만든 문장 셋을 그림 이야기로 이어 읽음 */
        setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') })
      }}
      title={<span className={css.qTitle}>🚃 우리말 기차 <small>{lv}칸</small></span>}
      dots={<span className={css.dotsRow}>{Array.from({ length: N }, (_, j) => <i key={j} className={j < k ? css.on : j === k ? css.now : ''} />)}</span>} />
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
      after: async () => { await speakParts([[T.link(l.why, l.then), 'ko-KR']], 'hangul-town'); },
    }
  }), [])
  return <QuizRun qs={qs} game="ht-train" buddy={{ who: 'monster', right: 'cheer' }} onExit={onExit} onAgain={onAgain} title={<span className={css.qTitle}>🚂 문장 기차 <small>5칸</small></span>} />
}
