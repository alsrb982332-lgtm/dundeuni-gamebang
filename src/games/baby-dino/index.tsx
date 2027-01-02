import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import { BabyStage } from '../../shared/baby/BabyStage'
import babyCss from '../../shared/baby/baby.module.css'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { aspectOf } from '../../shared/actor/moves'
import { pitchFor } from '../../shared/actor/cast'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { dinoImg } from '../../shared/myDino'
import { apart } from '../../shared/art/dinoGroups'
import { areaStage, learnState } from '../../shared/learn/engine'
import type { Q } from '../../shared/learn/Quiz'
import { useSettings } from '../../shared/settings'
import { shuffle, sleep } from '../../shared/storage'
import { sfx } from '../../shared/sfx'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import { Round, type PlayProps } from '../baby-play/Round'
import { BIG, dinosOf, eats, FOODS, FOOT, nameOf, NEEDS, SMALL, T, whoOf } from './data'
import { meet, museum, roundDone } from './store'
import css from './dino.module.css'

/* 17차 D-1 아기 공룡나라 (동생 방) — 먹이 나누기 · 크기 · 발자국 · 공룡 도와주기 + 나의 박물관
   예전 1단계 복사본(public/legacy/dino)은 형 방만 씀. 그림은 점토 공룡·동작 그림, 발자국만 복사본에 있던 그림 그대로 */
const dinoSay = (no: number, text: string) => say('__actor__', { text, pitch: pitchFor(whoOf(no)) })
const Still = ({ no, h = '100%' }: { no: number; h?: string }) => <img src={dinoImg(no)} alt="" draggable={false} className={css.still} style={{ height: h }} />
type P = PlayProps & { all: boolean }

function Food({ all, ...p }: P) {
  return <Round {...p} game="bd-food" scene="volcano" make={() => {
    const l = shuffle(dinosOf(all).filter((n) => eats(n))), meat = l.filter((n) => eats(n) === 'meat')
    const grass = l.filter((n) => eats(n) === 'grass')
    return shuffle([meat[0], ...grass.slice(0, 2)]).map((no): Q => {
      const f = eats(no)!
      return { skill: 'dino', item: 'food' + no, noRecord: true, hero: { who: whoOf(no), right: 'eat' }, ask: () => dinoSay(no, '배고파!'), ans: f, cols: 2,
        opts: shuffle(['grass', 'meat'] as const).map((k) => ({ id: k, word: FOODS[k].w, pic: <Pic e={FOODS[k].e} /> })), nameOf: (id) => FOODS[id as 'meat'].w,
        after: async () => { meet(no); sfx.nyam(); await sayText(T.eat(f)); await sleep(500) } }
    })
  }} />
}

function Size(p: P) {
  return <Round {...p} game="bd-size" scene="volcano" make={() => {
    const ok = learnState.get().skills['think.baby.size']?.ok ?? 0
    const ask: ('big' | 'small')[] = ok >= 3 ? ['big', 'small', 'big'] : ['big', 'big', 'big']
    const three = ok >= 9 || areaStage('think') >= 1
    const bigs = shuffle(p.all ? BIG : [26, 50]), smalls = apart(shuffle(p.all ? SMALL : SMALL.filter((n) => dinosOf(false).includes(n))))
    return ask.map((k, i): Q => {
      const b = bigs[i % bigs.length], s = smalls[i % smalls.length], m = smalls[(i + 1) % smalls.length]
      /* 카드 안 크기 차이 2배 이상 */
      const opts = [{ id: 'big', word: '커요', pic: <Still no={b} h="100%" /> }, { id: 'small', word: '작아요', pic: <Still no={s} h={three ? '28%' : '40%'} /> }, ...(three ? [{ id: 'mid', pic: <Still no={m} h="58%" /> }] : [])]
      return { skill: 'think.baby.size', item: k + b, ask: () => sayText(k === 'big' ? T.big : T.small), ans: k, cols: opts.length, opts: shuffle(opts), box: css.sizeOpt,
        nameOf: (id) => (id === 'big' ? T.bigName : id === 'small' ? T.smallName : nameOf(m)),
        after: async () => { const no = k === 'big' ? b : s; meet(no); await sayText(k === 'big' ? T.bigName + '!' : T.smallName + '!'); await sayText(T.name(no)) } }
    })
  }} />
}

/* 발자국 그림은 공룡나라 복사본의 footSVG(sharp3 · round) 그대로 */
const PRINT = {
  sharp: '<ellipse cx="50" cy="84" rx="20" ry="22"/><path d="M42 72 Q46 22 50 6 Q54 22 58 72 Z"/><path d="M38 78 Q20 46 12 26 Q30 40 48 70 Z"/><path d="M62 78 Q80 46 88 26 Q70 40 52 70 Z"/>',
  round: '<ellipse cx="50" cy="68" rx="40" ry="46"/><circle cx="28" cy="26" r="7"/><circle cx="50" cy="18" r="7"/><circle cx="72" cy="26" r="7"/>',
}
/** 발자국 자리 — 맞히면 공룡이 걸어와 발자국 위에 섬 */
function Print({ kind, no, go }: { kind: 'sharp' | 'round'; no: number; go: { on?: () => void } }) {
  const [walk, setWalk] = useState(false)
  const a = useRef<ActorHandle>(null)
  useEffect(() => { go.on = () => setWalk(true) }, [go])
  useEffect(() => { if (walk) void a.current?.play('walk').then(() => a.current?.play('laugh')) }, [walk])
  return (
    <div className={css.printBox}>
      <svg viewBox="0 0 100 120" className={css.print} fill="#6b4a2f" data-raw="" aria-label="발자국" dangerouslySetInnerHTML={{ __html: PRINT[kind] }} />
      {walk && <Actor ref={a} who={whoOf(no)} onTap="none" className={css.walker} style={{ aspectRatio: String(aspectOf(whoOf(no))) }} />}
    </div>
  )
}
function Foot({ all, ...p }: P) {
  return <Round {...p} game="bd-foot" scene="volcano" make={() => {
    const l = shuffle(dinosOf(all).filter((n) => FOOT[n]))
    const sharp = l.filter((n) => FOOT[n] === 'sharp'), round = l.filter((n) => FOOT[n] === 'round')
    return shuffle(['sharp', 'round', 'round'] as const).map((kind, i): Q => {
      const no = kind === 'sharp' ? sharp[i % sharp.length] : round[i % round.length], other = kind === 'sharp' ? round[i % round.length] : sharp[i % sharp.length]
      const go: { on?: () => void } = {}
      return { skill: 'dino', item: 'foot' + no, noRecord: true, hero: null, top: <Print key={i} kind={kind} no={no} go={go} />, ask: () => sayText(T.foot), ans: String(no), cols: 2,
        opts: shuffle([no, other]).map((n) => ({ id: String(n), word: nameOf(n), pic: <Still no={n} /> })), box: css.sizeOpt, nameOf: (id) => nameOf(+id),
        after: async () => { meet(no); go.on?.(); await sayText(T.name(no)); await sleep(1700) } }
    })
  }} />
}

const THINK: Record<string, string> = { hungry: '🍽️', thirsty: '💧', cold: '❄️', hurt: '🩹', sleepy: '💤' }
function Rescue({ all, ...p }: P) {
  return <Round {...p} game="bd-rescue" scene="field" make={() => {
    const ds = shuffle(dinosOf(all)), ns = shuffle([...NEEDS]).slice(0, 3)
    return ns.map((n, i): Q => {
      const no = ds[i], o = shuffle(NEEDS.filter((x) => x !== n && !(n.id !== 'hungry' && x.id === 'hungry' && n.id === 'thirsty') && !(n.id === 'hungry' && x.id === 'thirsty')))[0]
      return { skill: 'dino', item: 'help' + no, noRecord: true, hero: { who: whoOf(no), rest: 'cry', right: 'laugh', wrong: 'no', pale: true }, ask: () => dinoSay(no, n.say), ans: n.id, cols: 2,
        /* 19차 3-3: 말을 놓쳐도 알게 머리 위 생각 풍선 (눈송이·반창고·음식…) */
        top: <span className={css.think} aria-label={n.say}><Pic e={THINK[n.id]} /><i /><i /></span>,
        opts: shuffle([n, o]).map((x) => ({ id: x.id, word: x.w, pic: <Pic e={x.e} /> })), nameOf: (id) => NEEDS.find((x) => x.id === id)!.w,
        after: async () => { meet(no); await dinoSay(no, '고마워!'); await sleep(500) } }
    })
  }} />
}

/** 나의 박물관: 만난 공룡을 크게 한 마리씩. 누를 때마다 이름을 말함 (누르는 것이 놀이라 두 번 규칙은 세지 않음) */
const ACTS = ['laugh', 'roar', 'cheer'] as const
function Museum() {
  const list = useMemo(museum, [])
  const [i, setI] = useState(0)
  const no = list[i], who = whoOf(no)
  const act = useRef<ActorHandle>(null)
  const n = useRef(0)
  useEffect(() => { const t = setTimeout(() => void sayText(T.name(no)), 300); return () => clearTimeout(t) }, [no])
  const poke = () => { void act.current?.play(ACTS[n.current++ % 3]); stopVoice(); void sayText(T.name(no)) }
  const turn = (d: number) => { sfx.pop(); stopVoice(); setI((x) => (x + d + list.length) % list.length) }
  return (
    <BabyStage scene="volcano" onListen={() => { stopVoice(); void sayText(T.name(no)) }} stage={
      <div className={css.museum}>
        <Actor key={no} ref={act} who={who} onTap={poke} className={css.big} style={{ aspectRatio: String(aspectOf(who)), ['--ar' as string]: aspectOf(who) }} />
        <span className={css.plate}>{nameOf(no)}</span>
      </div>
    }>
      {list.length > 1 && <Tap className={babyCss.arrow + ' ' + css.nav} aria-label="앞 공룡" onTap={() => turn(-1)}><Pic e="⬅️" className={babyCss.arrowPic} /></Tap>}
      {list.length > 1 && <Tap className={babyCss.arrow + ' ' + css.nav} aria-label="다음 공룡" onTap={() => turn(1)}><Pic e="➡️" className={babyCss.arrowPic} /></Tap>}
    </BabyStage>
  )
}

const PLAYS = [
  { id: 'food', name: '먹이 주기', C: Food, art: <CardPics e={['🌿', '🍖']} /> },
  { id: 'size', name: '크다 작다', C: Size, art: <span className={css.duo}><Still no={26} h="82%" /><Still no={71} h="34%" /></span> },
  { id: 'foot', name: '누구 발자국', C: Foot, art: <svg viewBox="0 0 100 120" fill="#6b4a2f" data-raw="" dangerouslySetInnerHTML={{ __html: PRINT.sharp }} style={{ height: '78%' }} /> },
  { id: 'rescue', name: '공룡 도와주기', C: Rescue, art: <span className={css.duo}><Still no={71} h="78%" /><Pic e="🩹" className={css.aid} /></span> },
] as const

export default function BabyDino(_: GameProps) {
  const [cur, setCur] = useState<string | null>(null)
  const all = !!useSettings().babyAllDinos
  const back = () => { stopVoice(); setCur(null) }
  const p = PLAYS.find((x) => x.id === cur)
  if (cur === 'museum') return <><Museum /><BackButton onTap={back} /></>
  if (p) return <><p.C key={p.id} all={all} onExit={back} onDone={roundDone} /><BackButton onTap={back} /></>
  const open = (id: string, name: string) => { noteUse('dino', id, name); setCur(id) }
  return <BabyMenu title="아기 공룡나라" scene="volcano" who="dino:50" items={PLAYS.map(({ id, name, art }) => ({ id, name, art }))} onOpen={(id) => open(id, PLAYS.find((x) => x.id === id)!.name)}
    corner={<Tap className={css.museumBtn} aria-label="나의 박물관" onTap={() => { sfx.pop(); stopVoice(); open('museum', '나의 박물관') }}><Pic e="🏛️" /></Tap>} />
}
/* effects-ok-file: onDone 은 화면만 넘김 — 축하는 QuizRun(공통 완료 훅)이 함 */
